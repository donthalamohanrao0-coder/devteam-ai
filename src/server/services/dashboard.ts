import type { DashboardQuery } from "@/lib/validation/admin";
import type { Dashboard, SalespersonPerformance } from "@/types/entities";
import { LEAD_STAGES, PROPERTY_TYPES } from "@/types/enums";
import { db } from "../db";
import {
  addMonths,
  eachDay,
  istDate,
  istInterval,
  istMonth,
  istStartOfDay,
  resolveRange,
} from "../lib/ist";
import { conversionRate } from "../lib/metrics";
import {
  followUpInclude,
  leadInclude,
  leadRefSelect,
  personSelect,
  toActivityWithLead,
  toFollowUp,
  toLead,
  toSiteVisit,
  visitInclude,
} from "./serialize";

export async function getDashboard(query: DashboardQuery, now = new Date()): Promise<Dashboard> {
  const range = resolveRange(query, now);
  const { gte, lt } = istInterval(range.from, range.to);
  const inRange = (date: Date | null) => date !== null && date >= gte && date < lt;
  const month = istMonth(now);
  const monthStart = istStartOfDay(`${month}-01`);
  const nextMonthStart = istStartOfDay(`${addMonths(month, 1)}-01`);
  const activeLead = { lead: { archivedAt: null } };

  const [leads, sources, people, visitCount, upcomingCount, overdueCount] = await Promise.all([
    db.lead.findMany({
      select: {
        stage: true,
        sourceId: true,
        assignedToId: true,
        propertyType: true,
        createdAt: true,
        archivedAt: true,
        closingDate: true,
        closedDealValue: true,
        lostAt: true,
      },
    }),
    db.leadSource.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.salesperson.findMany({ orderBy: { name: "asc" } }),
    db.siteVisit.count({
      where: { status: "SCHEDULED", startAt: { gte: now }, ...activeLead },
    }),
    db.followUp.count({ where: { status: "PENDING", dueAt: { gte: now }, ...activeLead } }),
    db.followUp.count({ where: { status: "PENDING", dueAt: { lt: now }, ...activeLead } }),
  ]);
  const [activities, visits, followUps, recent] = await Promise.all([
    db.activity.findMany({
      where: { occurredAt: { lte: now } },
      include: { actor: { select: personSelect }, lead: { select: leadRefSelect } },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      take: 10,
    }),
    db.siteVisit.findMany({
      where: { status: "SCHEDULED", startAt: { gte: now }, ...activeLead },
      include: visitInclude,
      orderBy: { startAt: "asc" },
      take: 5,
    }),
    db.followUp.findMany({
      where: { status: "PENDING", ...activeLead },
      include: followUpInclude,
      orderBy: { dueAt: "asc" },
      take: 8,
    }),
    db.lead.findMany({
      where: { archivedAt: null },
      include: leadInclude,
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  // Current figures exclude archived leads; closed history does not.
  const current = leads.filter((lead) => !lead.archivedAt);
  const acquired = current.filter((lead) => inRange(lead.createdAt));
  const won = leads.filter((lead) => lead.stage === "CLOSED_WON" && inRange(lead.closingDate));
  const lost = leads.filter((lead) => lead.stage === "CLOSED_LOST" && inRange(lead.lostAt));
  const valueOf = (rows: typeof leads) =>
    rows.reduce((sum, lead) => sum + (lead.closedDealValue ?? 0), 0);

  const mine = (rows: typeof leads, id: string) => rows.filter((lead) => lead.assignedToId === id);
  const performance: SalespersonPerformance[] = people.flatMap((person) => {
    const mineLeads = mine(acquired, person.id);
    const mineWon = mine(won, person.id);
    const mineLost = mine(lost, person.id);
    // Inactive people appear only when they have activity in the range.
    if (!person.isActive && mineLeads.length + mineWon.length + mineLost.length === 0) return [];
    return [
      {
        salespersonId: person.id,
        name: person.name,
        leads: mineLeads.length,
        won: mineWon.length,
        lost: mineLost.length,
        closedValue: valueOf(mineWon),
        conversionRate: conversionRate(mineWon.length, mineLost.length),
      },
    ];
  });

  const trend = new Map(eachDay(range.from, range.to).map((day) => [day, 0]));
  for (const lead of acquired) {
    const day = istDate(lead.createdAt);
    trend.set(day, (trend.get(day) ?? 0) + 1);
  }

  const months = Array.from({ length: 12 }, (_, index) => addMonths(month, index - 11));
  const monthlyClosedValue = months.map((value) => {
    const deals = leads.filter(
      (lead) =>
        lead.stage === "CLOSED_WON" && lead.closingDate && istMonth(lead.closingDate) === value,
    );
    return { month: value, value: valueOf(deals), deals: deals.length };
  });

  const stageCount = (stage: string) => current.filter((lead) => lead.stage === stage).length;

  return {
    range,
    metrics: {
      totalLeads: current.length,
      newLeadsThisMonth: current.filter(
        (lead) => lead.createdAt >= monthStart && lead.createdAt < nextMonthStart,
      ).length,
      qualifiedLeads:
        stageCount("QUALIFIED") + stageCount("SITE_VISIT_SCHEDULED") + stageCount("NEGOTIATION"),
      scheduledSiteVisits: visitCount,
      activeOpportunities: stageCount("SITE_VISIT_SCHEDULED") + stageCount("NEGOTIATION"),
      closedDeals: won.length,
      closedDealValue: valueOf(won),
      conversionRate: conversionRate(won.length, lost.length),
      upcomingFollowUps: upcomingCount,
      overdueFollowUps: overdueCount,
    },
    charts: {
      leadTrend: [...trend].map(([date, count]) => ({ date, count })),
      leadsBySource: sources
        .map((source) => ({
          sourceId: source.id,
          name: source.name,
          count: acquired.filter((lead) => lead.sourceId === source.id).length,
        }))
        .filter((row) => row.count > 0),
      pipeline: LEAD_STAGES.map((stage) => ({ stage, count: stageCount(stage) })),
      monthlyClosedValue,
      salespersonPerformance: performance,
      propertyPreferences: PROPERTY_TYPES.map((propertyType) => ({
        propertyType,
        count: acquired.filter((lead) => lead.propertyType === propertyType).length,
      })),
    },
    sections: {
      recentActivity: activities.map(toActivityWithLead),
      upcomingVisits: visits.map(toSiteVisit),
      priorityFollowUps: followUps.map((row) => toFollowUp(row, now)),
      recentLeads: recent.map(toLead),
      topSalespeople: performance
        .filter((row) => row.won > 0)
        .sort((a, b) => b.closedValue - a.closedValue || b.won - a.won)
        .slice(0, 5),
    },
  };
}
