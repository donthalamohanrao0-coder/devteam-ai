import type { ReportQuery } from "@/lib/validation/admin";
import type { Report, ReportRow } from "@/types/entities";
import { PROPERTY_TYPES } from "@/types/enums";
import { PROPERTY_TYPE_LABELS } from "@/types/labels";
import { db } from "../db";
import { toCsv } from "../lib/csv";
import { addMonths, istDate, istInterval, istMonth, resolveRange } from "../lib/ist";
import { conversionRate } from "../lib/metrics";

type Column = Report["columns"][number];
type Body = Pick<Report, "columns" | "rows" | "totals">;
type Interval = ReturnType<typeof istInterval>;

const text = (key: string, name: string): Column => ({ key, label: name, kind: "text" });
const num = (key: string, name: string): Column => ({ key, label: name, kind: "number" });
const money = (key: string, name: string): Column => ({ key, label: name, kind: "currency" });
const percent = (key: string, name: string): Column => ({ key, label: name, kind: "percent" });

/** Sums the numeric columns; the first column reads "Total". */
function totalsFor(columns: Column[], rows: ReportRow[]): ReportRow {
  const totals: ReportRow = {};
  columns.forEach((column, index) => {
    if (index === 0) totals[column.key] = "Total";
    else if (column.kind === "number" || column.kind === "currency") {
      totals[column.key] = rows.reduce((sum, row) => sum + Number(row[column.key] ?? 0), 0);
    } else totals[column.key] = null;
  });
  return totals;
}

const within = ({ gte, lt }: Interval, date: Date | null) =>
  date !== null && date >= gte && date < lt;

// Open work of archived leads is left out, as on the dashboard; history stays.
const liveFollowUp = {
  OR: [{ status: { not: "PENDING" as const } }, { lead: { archivedAt: null } }],
};
const liveVisit = {
  OR: [{ status: { not: "SCHEDULED" as const } }, { lead: { archivedAt: null } }],
};

async function closedLeads() {
  return db.lead.findMany({
    select: {
      code: true,
      fullName: true,
      stage: true,
      sourceId: true,
      assignedToId: true,
      createdAt: true,
      archivedAt: true,
      closingDate: true,
      closedDealValue: true,
      lostAt: true,
      source: { select: { name: true } },
      assignedTo: { select: { name: true } },
    },
    orderBy: { closingDate: "desc" },
  });
}

type LeadRow = Awaited<ReturnType<typeof closedLeads>>[number];

function outcome(leads: LeadRow[], interval: Interval) {
  const won = leads.filter(
    (lead) => lead.stage === "CLOSED_WON" && within(interval, lead.closingDate),
  );
  const lost = leads.filter(
    (lead) => lead.stage === "CLOSED_LOST" && within(interval, lead.lostAt),
  );
  return {
    leads: leads.filter((lead) => !lead.archivedAt && within(interval, lead.createdAt)).length,
    won: won.length,
    lost: lost.length,
    conversionRate: conversionRate(won.length, lost.length),
    closedValue: won.reduce((sum, lead) => sum + (lead.closedDealValue ?? 0), 0),
  };
}

const outcomeColumns = [
  num("leads", "New leads"),
  num("won", "Won"),
  num("lost", "Lost"),
  percent("conversionRate", "Conversion %"),
  money("closedValue", "Closed deal value"),
];

function withOutcomeTotals(columns: Column[], rows: ReportRow[]): Body {
  const totals = totalsFor(columns, rows);
  totals["conversionRate"] = conversionRate(Number(totals["won"]), Number(totals["lost"]));
  return { columns, rows, totals };
}

async function sources(interval: Interval): Promise<Body> {
  const [list, leads] = await Promise.all([
    db.leadSource.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    closedLeads(),
  ]);
  const rows = list.map((source) => ({
    source: source.name,
    ...outcome(
      leads.filter((lead) => lead.sourceId === source.id),
      interval,
    ),
  }));
  return withOutcomeTotals([text("source", "Lead source"), ...outcomeColumns], rows);
}

async function salespeople(interval: Interval): Promise<Body> {
  const [people, leads, followUps, visits] = await Promise.all([
    db.salesperson.findMany({ orderBy: { name: "asc" } }),
    closedLeads(),
    db.followUp.groupBy({
      by: ["assignedToId"],
      where: { status: "COMPLETED", completedAt: interval },
      _count: true,
    }),
    db.siteVisit.groupBy({
      by: ["assignedToId"],
      where: { status: "COMPLETED", completedAt: interval },
      _count: true,
    }),
  ]);
  const rows = people.map((person) => ({
    salesperson: person.name,
    ...outcome(
      leads.filter((lead) => lead.assignedToId === person.id),
      interval,
    ),
    followUpsCompleted: followUps.find((row) => row.assignedToId === person.id)?._count ?? 0,
    visitsCompleted: visits.find((row) => row.assignedToId === person.id)?._count ?? 0,
  }));
  return withOutcomeTotals(
    [
      text("salesperson", "Salesperson"),
      ...outcomeColumns,
      num("followUpsCompleted", "Follow-ups completed"),
      num("visitsCompleted", "Visits completed"),
    ],
    rows,
  );
}

async function conversion(interval: Interval, from: string, to: string): Promise<Body> {
  const leads = await closedLeads();
  const rows: ReportRow[] = [];
  for (let month = from.slice(0, 7); month <= to.slice(0, 7); month = addMonths(month, 1)) {
    const ofMonth = (date: Date | null) =>
      date !== null && within(interval, date) && istMonth(date) === month;
    const won = leads.filter((l) => l.stage === "CLOSED_WON" && ofMonth(l.closingDate));
    const lost = leads.filter((l) => l.stage === "CLOSED_LOST" && ofMonth(l.lostAt));
    rows.push({
      month,
      leads: leads.filter((l) => !l.archivedAt && ofMonth(l.createdAt)).length,
      won: won.length,
      lost: lost.length,
      conversionRate: conversionRate(won.length, lost.length),
      closedValue: won.reduce((sum, l) => sum + (l.closedDealValue ?? 0), 0),
    });
  }
  return withOutcomeTotals([text("month", "Month"), ...outcomeColumns], rows);
}

async function propertyDemand(interval: Interval): Promise<Body> {
  const [leads, links, visits] = await Promise.all([
    db.lead.findMany({
      where: { archivedAt: null, createdAt: interval },
      select: { propertyType: true },
    }),
    db.leadProperty.findMany({
      where: { createdAt: interval },
      select: { property: { select: { type: true } } },
    }),
    db.siteVisit.findMany({
      where: { status: { not: "CANCELLED" }, startAt: interval, ...liveVisit },
      select: { property: { select: { type: true } } },
    }),
  ]);
  const columns = [
    text("propertyType", "Property type"),
    num("leads", "Leads preferring"),
    num("links", "Properties linked"),
    num("visits", "Site visits"),
  ];
  const rows = PROPERTY_TYPES.map((type) => ({
    propertyType: PROPERTY_TYPE_LABELS[type],
    leads: leads.filter((lead) => lead.propertyType === type).length,
    links: links.filter((link) => link.property.type === type).length,
    visits: visits.filter((visit) => visit.property.type === type).length,
  }));
  return { columns, rows, totals: totalsFor(columns, rows) };
}

async function dealValue(interval: Interval): Promise<Body> {
  const leads = await closedLeads();
  const columns = [
    text("closingDate", "Closing date"),
    text("code", "Lead ID"),
    text("customer", "Customer"),
    text("salesperson", "Salesperson"),
    text("source", "Lead source"),
    money("closedValue", "Closed deal value"),
  ];
  const rows = leads
    .filter((lead) => lead.stage === "CLOSED_WON" && within(interval, lead.closingDate))
    .map((lead) => ({
      closingDate: lead.closingDate ? istDate(lead.closingDate) : null,
      code: lead.code,
      customer: lead.fullName,
      salesperson: lead.assignedTo?.name ?? "Unassigned",
      source: lead.source.name,
      closedValue: lead.closedDealValue ?? 0,
    }));
  return { columns, rows, totals: totalsFor(columns, rows) };
}

async function followUpReport(interval: Interval, now: Date): Promise<Body> {
  const [people, items] = await Promise.all([
    db.salesperson.findMany({ orderBy: { name: "asc" } }),
    db.followUp.findMany({ where: { dueAt: interval, ...liveFollowUp } }),
  ]);
  const columns = [
    text("salesperson", "Salesperson"),
    num("total", "Due in range"),
    num("completed", "Completed"),
    num("pending", "Pending"),
    num("overdue", "Of which overdue"),
    num("cancelled", "Cancelled"),
    percent("completionRate", "Completion %"),
  ];
  // Cancelled follow-ups are left out of the completion rate.
  const rate = (completed: number, pending: number) => conversionRate(completed, pending);
  const rows = people.map((person) => {
    const mine = items.filter((item) => item.assignedToId === person.id);
    const completed = mine.filter((item) => item.status === "COMPLETED").length;
    const pending = mine.filter((item) => item.status === "PENDING");
    return {
      salesperson: person.name,
      total: mine.length,
      completed,
      pending: pending.length,
      overdue: pending.filter((item) => item.dueAt < now).length,
      cancelled: mine.filter((item) => item.status === "CANCELLED").length,
      completionRate: rate(completed, pending.length),
    };
  });
  const totals = totalsFor(columns, rows);
  totals["completionRate"] = rate(Number(totals["completed"]), Number(totals["pending"]));
  return { columns, rows, totals };
}

async function visitReport(interval: Interval): Promise<Body> {
  const [people, visits] = await Promise.all([
    db.salesperson.findMany({ orderBy: { name: "asc" } }),
    db.siteVisit.findMany({ where: { startAt: interval, ...liveVisit } }),
  ]);
  const columns = [
    text("salesperson", "Salesperson"),
    num("total", "Visits in range"),
    num("scheduled", "Scheduled"),
    num("completed", "Completed"),
    num("cancelled", "Cancelled"),
  ];
  const rows = people.map((person) => {
    const mine = visits.filter((visit) => visit.assignedToId === person.id);
    return {
      salesperson: person.name,
      total: mine.length,
      scheduled: mine.filter((visit) => visit.status === "SCHEDULED").length,
      completed: mine.filter((visit) => visit.status === "COMPLETED").length,
      cancelled: mine.filter((visit) => visit.status === "CANCELLED").length,
    };
  });
  return { columns, rows, totals: totalsFor(columns, rows) };
}

export async function getReport(query: ReportQuery, now = new Date()): Promise<Report> {
  const range = resolveRange(query, now);
  const interval = istInterval(range.from, range.to);
  const builders: Record<ReportQuery["type"], () => Promise<Body>> = {
    sources: () => sources(interval),
    salespeople: () => salespeople(interval),
    conversion: () => conversion(interval, range.from, range.to),
    "property-demand": () => propertyDemand(interval),
    "deal-value": () => dealValue(interval),
    "follow-ups": () => followUpReport(interval, now),
    "site-visits": () => visitReport(interval),
  };
  return { type: query.type, range, ...(await builders[query.type]()) };
}

export function reportToCsv(report: Report): string {
  const rows = report.totals ? [...report.rows, report.totals] : report.rows;
  return toCsv(
    report.columns.map((column) => column.label),
    rows.map((row) => report.columns.map((column) => row[column.key])),
  );
}
