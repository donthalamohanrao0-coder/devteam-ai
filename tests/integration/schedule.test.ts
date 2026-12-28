import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as followUp from "@/app/api/follow-ups/[id]/route";
import * as followUps from "@/app/api/follow-ups/route";
import * as visit from "@/app/api/site-visits/[id]/route";
import * as visits from "@/app/api/site-visits/route";
import { db } from "@/server/db";
import { listFollowUps } from "@/server/services/follow-ups";
import { createLead, setLeadArchived } from "@/server/services/leads";
import { call } from "../helpers/api";
import { baseData, type BaseData } from "../helpers/fixtures";
import { clearDatabase } from "../helpers/reset-db";

let data: BaseData;
let leadId: string;
let otherLeadId: string;

beforeEach(async () => {
  await clearDatabase();
  data = await baseData();
  const make = (phone: string) =>
    createLead({
      fullName: `Lead ${phone}`,
      phone,
      city: "Hyderabad",
      propertyType: "APARTMENT",
      sourceId: data.source.id,
    });
  leadId = (await make("6000000001")).id;
  otherLeadId = (await make("6000000002")).id;
});
afterAll(() => db.$disconnect());

const schedule = (extra: object = {}) =>
  call(followUps.POST, {
    method: "POST",
    body: {
      leadId,
      assignedToId: data.asha.id,
      type: "PHONE_CALL",
      dueAt: "2030-01-15T05:00:00Z",
      ...extra,
    },
  });
const act = (id: string, body: object) =>
  call(followUp.PATCH, { method: "PATCH", body, params: { id } });
const book = (startAt: string, extra: object = {}) =>
  call(visits.POST, {
    method: "POST",
    body: {
      leadId,
      propertyId: data.flat.id,
      assignedToId: data.asha.id,
      startAt,
      ...extra,
    },
  });
const actVisit = (id: string, body: object) =>
  call(visit.PATCH, { method: "PATCH", body, params: { id } });
const activityTypes = async () =>
  (await db.activity.findMany({ where: { leadId } })).map((a) => a.type);

describe("follow-ups (AC-12, scenarios 8-9)", () => {
  it("schedules, edits, reschedules and completes, recording each", async () => {
    const id = (await schedule()).json.data.id;
    expect((await act(id, { action: "update", type: "MEETING" })).json.data.type).toBe("MEETING");
    const moved = await act(id, { action: "reschedule", dueAt: "2030-02-01T05:00:00Z" });
    expect(moved.json.data.dueAt).toBe("2030-02-01T05:00:00.000Z");
    const done = await act(id, { action: "complete" });
    expect(done.json.data.status).toBe("COMPLETED");
    expect((await act(id, { action: "cancel" })).json.error.code).toBe("INVALID_STATE");
    expect(await activityTypes()).toEqual(
      expect.arrayContaining([
        "FOLLOW_UP_SCHEDULED",
        "FOLLOW_UP_UPDATED",
        "FOLLOW_UP_COMPLETED",
      ]),
    );
  });

  it("cancels and refuses to complete a cancelled one", async () => {
    const id = (await schedule()).json.data.id;
    await act(id, { action: "cancel" });
    expect((await act(id, { action: "complete" })).status).toBe(409);
    expect(await activityTypes()).toContain("FOLLOW_UP_CANCELLED");
  });

  it("rejects an inactive salesperson and an archived lead", async () => {
    expect((await schedule({ assignedToId: data.gone.id })).status).toBe(400);
    await setLeadArchived(leadId, true);
    expect((await schedule()).status).toBe(409);
  });

  it("puts items in the right views at IST boundaries", async () => {
    // now is 10:00 IST on 15 January.
    const now = new Date("2030-01-15T04:30:00Z");
    const due = {
      yesterdayLate: "2030-01-14T18:29:59Z",
      todayEarly: "2030-01-14T18:30:00Z",
      todayLate: "2030-01-15T18:29:59Z",
      tomorrow: "2030-01-15T18:30:00Z",
    };
    const ids: Record<string, string> = {};
    for (const [name, dueAt] of Object.entries(due)) {
      ids[(await schedule({ dueAt })).json.data.id] = name;
    }
    const view = async (name: "today" | "upcoming" | "overdue") =>
      (await listFollowUps({ view: name, page: 1, pageSize: 20 }, now)).items.map(
        (item) => ids[item.id],
      );
    expect(await view("today")).toEqual(["todayEarly", "todayLate"]);
    expect(await view("upcoming")).toEqual(["todayLate", "tomorrow"]);
    expect(await view("overdue")).toEqual(["yesterdayLate", "todayEarly"]);
  });

  it("lists completed ones and hides pending work of archived leads", async () => {
    const id = (await schedule()).json.data.id;
    await act(id, { action: "complete" });
    await schedule();
    const completed = await call(followUps.GET, { path: "/api/follow-ups?view=completed" });
    expect(completed.json.meta.total).toBe(1);
    await setLeadArchived(leadId, true);
    expect((await call(followUps.GET, { path: "/api/follow-ups" })).json.meta.total).toBe(1);
  });
});

describe("site visits (AC-13, AC-14, scenarios 10-11)", () => {
  const TEN = "2030-03-10T10:00:00Z";

  it("books a visit and moves an early-stage lead (BR-13)", async () => {
    const response = await book(TEN);
    expect(response.status).toBe(201);
    expect(response.json.data.durationMinutes).toBe(60);
    expect((await db.lead.findUniqueOrThrow({ where: { id: leadId } })).stage).toBe(
      "SITE_VISIT_SCHEDULED",
    );
    expect(await activityTypes()).toEqual(
      expect.arrayContaining(["VISIT_SCHEDULED", "STAGE_CHANGED"]),
    );
  });

  it("does not move a lead that is in negotiation", async () => {
    await db.lead.update({ where: { id: leadId }, data: { stage: "NEGOTIATION" } });
    await book(TEN);
    expect((await db.lead.findUniqueOrThrow({ where: { id: leadId } })).stage).toBe("NEGOTIATION");
  });

  it.each([
    ["identical", "2030-03-10T10:00:00Z", 60],
    ["starting inside", "2030-03-10T10:30:00Z", 60],
    ["ending inside", "2030-03-10T09:30:00Z", 60],
    ["contained", "2030-03-10T10:15:00Z", 15],
    ["containing", "2030-03-10T09:00:00Z", 180],
  ])("rejects an overlap: %s", async (_name, startAt, durationMinutes) => {
    const first = (await book(TEN)).json.data;
    const clash = await book(startAt, { leadId: otherLeadId, durationMinutes });
    expect(clash.status).toBe(409);
    expect(clash.json.error.code).toBe("SCHEDULE_CONFLICT");
    expect(clash.json.meta.conflictingVisitId).toBe(first.id);
    expect(await db.siteVisit.count()).toBe(1);
  });

  it("allows back-to-back visits and another salesperson at the same time", async () => {
    await book(TEN);
    expect((await book("2030-03-10T09:00:00Z")).status).toBe(201);
    expect((await book("2030-03-10T11:00:00Z")).status).toBe(201);
    expect((await book(TEN, { assignedToId: data.bala.id })).status).toBe(201);
  });

  it("frees the slot on cancel", async () => {
    const id = (await book(TEN)).json.data.id;
    await actVisit(id, { action: "cancel" });
    expect((await book(TEN)).status).toBe(201);
    expect((await actVisit(id, { action: "complete" })).json.error.code).toBe("INVALID_STATE");
    expect(await activityTypes()).toContain("VISIT_CANCELLED");
  });

  it("reschedules over itself but not over another visit", async () => {
    const id = (await book(TEN)).json.data.id;
    await book("2030-03-10T13:00:00Z");
    const shifted = await actVisit(id, { action: "reschedule", startAt: "2030-03-10T10:30:00Z" });
    expect(shifted.status).toBe(200);
    const clash = await actVisit(id, { action: "reschedule", startAt: "2030-03-10T12:30:00Z" });
    expect(clash.status).toBe(409);
    expect(await activityTypes()).toContain("VISIT_RESCHEDULED");
  });

  it("rejects reassigning into a clash", async () => {
    await book(TEN, { assignedToId: data.bala.id });
    const id = (await book(TEN)).json.data.id;
    const response = await actVisit(id, { action: "update", assignedToId: data.bala.id });
    expect(response.status).toBe(409);
  });

  it("completes with feedback", async () => {
    const id = (await book(TEN)).json.data.id;
    const done = await actVisit(id, { action: "complete", feedback: "Liked the view" });
    expect(done.json.data).toMatchObject({ status: "COMPLETED", feedback: "Liked the view" });
    expect(await activityTypes()).toContain("VISIT_COMPLETED");
  });

  it("refuses a sold property (BR-15), an inactive salesperson (BR-12) and bad input", async () => {
    expect((await book(TEN, { propertyId: data.sold.id })).status).toBe(400);
    expect((await book(TEN, { assignedToId: data.gone.id })).status).toBe(400);
    expect((await book("tomorrow")).status).toBe(400);
    expect((await book(TEN, { durationMinutes: 0 })).status).toBe(400);
  });

  it("filters the list by IST calendar dates", async () => {
    await book("2030-03-09T18:30:00Z");
    await book("2030-03-10T18:30:00Z");
    const result = await call(visits.GET, {
      path: "/api/site-visits?from=2030-03-10&to=2030-03-10",
    });
    expect(result.json.meta.total).toBe(1);
  });
});
