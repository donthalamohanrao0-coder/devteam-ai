import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as exportRoute from "@/app/api/reports/export/route";
import * as dashboardRoute from "@/app/api/dashboard/route";
import { db } from "@/server/db";
import { getDashboard } from "@/server/services/dashboard";
import { getReport } from "@/server/services/reports";
import { listTeam } from "@/server/services/team";
import { REPORT_TYPES, type ReportType } from "@/types/enums";
import { call } from "../helpers/api";
import { baseData, type BaseData } from "../helpers/fixtures";
import { clearDatabase } from "../helpers/reset-db";

/** 11:30 IST on 15 April 2030. */
const NOW = new Date("2030-04-15T06:00:00Z");
/** 00:00 IST of a date. */
const ist = (date: string) => new Date(`${date}T00:00:00+05:30`);

let data: BaseData;

beforeAll(async () => {
  await clearDatabase();
  data = await baseData();
  const { asha, bala, source, referral, flat } = data;
  let n = 0;
  const lead = (key: string, extra: object) => {
    n += 1;
    return db.lead.create({
      data: {
        id: key,
        code: `LD-${String(n).padStart(4, "0")}`,
        fullName: `Lead ${key}`,
        phone: `+91600000000${n}`,
        phoneNormalized: `+91600000000${n}`,
        city: "Hyderabad",
        propertyType: "APARTMENT",
        sourceId: source.id,
        createdAt: ist("2030-01-01"),
        ...extra,
      },
    });
  };
  await lead("A", { createdAt: ist("2030-04-15"), assignedToId: asha.id });
  await lead("B", {
    stage: "QUALIFIED",
    createdAt: ist("2030-04-01"),
    assignedToId: bala.id,
    propertyType: "VILLA",
  });
  await lead("C", {
    stage: "NEGOTIATION",
    createdAt: new Date(ist("2030-04-01").getTime() - 1000),
    assignedToId: asha.id,
    sourceId: referral.id,
  });
  await lead("D", { stage: "SITE_VISIT_SCHEDULED", sourceId: referral.id });
  const won = (value: number, date: string) => ({
    stage: "CLOSED_WON",
    closedDealValue: value,
    closingDate: ist(date),
  });
  await lead("E", { ...won(2_000_000_000, "2030-04-10"), assignedToId: asha.id });
  await lead("F", { ...won(500_000_000, "2030-04-01"), assignedToId: asha.id, archivedAt: NOW });
  await lead("G", { ...won(1_000_000, "2030-02-10"), assignedToId: bala.id, sourceId: referral.id });
  await lead("H", {
    stage: "CLOSED_LOST",
    lostAt: ist("2030-04-12"),
    lostReason: "Budget",
    assignedToId: bala.id,
  });
  await lead("I", { createdAt: ist("2030-04-15"), archivedAt: NOW });

  const follow = (leadId: string, dueAt: Date, status = "PENDING") =>
    db.followUp.create({
      data: {
        leadId,
        assignedToId: asha.id,
        type: "PHONE_CALL",
        dueAt,
        status: status as "PENDING",
      },
    });
  await follow("A", ist("2030-04-20"));
  await follow("B", ist("2030-04-14"));
  await follow("C", ist("2030-04-02"));
  await follow("I", ist("2030-04-03")); // archived lead
  await follow("D", ist("2030-04-05"), "COMPLETED");

  const visit = (leadId: string, startAt: Date) =>
    db.siteVisit.create({
      data: {
        leadId,
        propertyId: flat.id,
        assignedToId: asha.id,
        startAt,
        endAt: new Date(startAt.getTime() + 3_600_000),
      },
    });
  await visit("D", ist("2030-04-18"));
  await visit("C", ist("2030-04-11"));
  await visit("I", ist("2030-04-19")); // archived lead
});
afterAll(() => db.$disconnect());

describe("dashboard maths (AC-19, scenario 16)", () => {
  it("matches hand-calculated metrics for the last 30 days", async () => {
    const { metrics } = await getDashboard({}, NOW);
    expect(metrics).toEqual({
      totalLeads: 7,
      newLeadsThisMonth: 2,
      qualifiedLeads: 3,
      scheduledSiteVisits: 1,
      activeOpportunities: 2,
      closedDeals: 2,
      closedDealValue: 2_500_000_000,
      conversionRate: 66.7,
      upcomingFollowUps: 1,
      overdueFollowUps: 2,
    });
  });

  it("matches the charts", async () => {
    const { charts } = await getDashboard({}, NOW);
    expect(charts.leadTrend).toHaveLength(30);
    expect(charts.leadTrend.reduce((sum, day) => sum + day.count, 0)).toBe(3);
    expect(charts.leadsBySource.map((row) => [row.name, row.count])).toEqual([
      ["Website", 2],
      ["Referral", 1],
    ]);
    expect(Object.fromEntries(charts.pipeline.map((r) => [r.stage, r.count]))).toMatchObject({
      NEW: 1,
      CLOSED_WON: 2,
      CLOSED_LOST: 1,
    });
    expect(charts.monthlyClosedValue).toHaveLength(12);
    expect(charts.monthlyClosedValue.slice(-3)).toEqual([
      { month: "2030-02", value: 1_000_000, deals: 1 },
      { month: "2030-03", value: 0, deals: 0 },
      { month: "2030-04", value: 2_500_000_000, deals: 2 },
    ]);
    expect(charts.propertyPreferences.filter((row) => row.count > 0)).toEqual([
      { propertyType: "APARTMENT", count: 2 },
      { propertyType: "VILLA", count: 1 },
    ]);
  });
});

describe("IST date filter (AC-20)", () => {
  it.each([
    ["today", {}, 0, null],
    ["7d", {}, 1, 50],
    ["month", {}, 2, 66.7],
    ["custom", { from: "2030-02-01", to: "2030-02-28" }, 1, 100],
    ["custom", { from: "2030-04-10", to: "2030-04-10" }, 1, 100],
  ] as const)("%s %j", async (range, dates, deals, rate) => {
    const { metrics } = await getDashboard({ range, ...dates }, NOW);
    expect(metrics.closedDeals).toBe(deals);
    expect(metrics.conversionRate).toBe(rate);
  });

  it("splits leads created either side of IST midnight", async () => {
    const count = async (from: string, to: string) => {
      const { charts } = await getDashboard({ range: "custom", from, to }, NOW);
      return charts.leadTrend.reduce((sum, day) => sum + day.count, 0);
    };
    expect(await count("2030-03-31", "2030-03-31")).toBe(1);
    expect(await count("2030-04-01", "2030-04-01")).toBe(1);
  });

  it("validates the query", async () => {
    const bad = await call(dashboardRoute.GET, { path: "/api/dashboard?range=custom" });
    expect(bad.status).toBe(400);
  });
});

describe("reports (AC-17)", () => {
  const report = (type: ReportType) => getReport({ type }, NOW);
  const row = async (type: ReportType, key: string, value: string) =>
    (await report(type)).rows.find((r) => r[key] === value);

  it("lead sources", async () => {
    expect(await row("sources", "source", "Website")).toMatchObject({
      leads: 2,
      won: 2,
      lost: 1,
      closedValue: 2_500_000_000,
    });
    expect(await row("sources", "source", "Referral")).toMatchObject({ leads: 1, won: 0 });
  });

  it("salespeople and conversion", async () => {
    expect(await row("salespeople", "salesperson", "Asha")).toMatchObject({
      leads: 2,
      won: 2,
      conversionRate: 100,
    });
    expect((await report("conversion")).totals).toMatchObject({
      won: 2,
      lost: 1,
      conversionRate: 66.7,
    });
  });

  it("deal value", async () => {
    const result = await report("deal-value");
    expect(result.rows).toHaveLength(2);
    expect(result.totals?.["closedValue"]).toBe(2_500_000_000);
  });

  it("property demand", async () => {
    expect(await row("property-demand", "propertyType", "Apartment")).toMatchObject({
      leads: 2,
      visits: 1,
    });
  });

  it("follow-up completion agrees with the dashboard on archived leads", async () => {
    // Range is 17 March to 15 April: B and C are pending and overdue, D completed,
    // I belongs to an archived lead and is not counted on the dashboard.
    expect((await report("follow-ups")).totals).toMatchObject({
      completed: 1,
      pending: 2,
      overdue: 2,
    });
  });

  it("site visit outcomes ignore visits outside the range", async () => {
    expect((await report("site-visits")).totals).toMatchObject({ total: 1, scheduled: 1 });
  });

  it("leaves scheduled visits of archived leads out of visit reports", async () => {
    // D and C belong to live leads, I (19 April) to an archived one.
    const april = { range: "custom", from: "2030-04-01", to: "2030-04-30" } as const;
    const visits = await getReport({ type: "site-visits", ...april }, NOW);
    expect(visits.totals).toMatchObject({ total: 2, scheduled: 2 });
    const demand = await getReport({ type: "property-demand", ...april }, NOW);
    expect(demand.totals).toMatchObject({ visits: 2 });
  });

  it.each(REPORT_TYPES)("exports %s as CSV", async (type) => {
    const response = await call(exportRoute.GET, {
      path: `/api/reports/export?type=${type}&range=custom&from=2030-04-01&to=2030-04-15`,
    });
    expect(response.status).toBe(200);
    expect(response.text.split("\r\n").length).toBeGreaterThan(2);
    expect(response.text).toContain(",");
  });
});

describe("team statistics (AC-16)", () => {
  it("matches hand counts, keeping archived won deals", async () => {
    const asha = (await listTeam()).find((person) => person.name === "Asha");
    expect(asha?.stats).toMatchObject({
      assignedLeads: 3,
      openLeads: 2,
      closedWon: 2,
      closedLost: 0,
      conversionRate: 100,
      closedValue: 2_500_000_000,
    });
  });
});
