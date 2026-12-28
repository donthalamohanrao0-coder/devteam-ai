import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as activities from "@/app/api/leads/[id]/activities/route";
import * as archive from "@/app/api/leads/[id]/archive/route";
import * as notes from "@/app/api/leads/[id]/notes/route";
import * as unlink from "@/app/api/leads/[id]/properties/[propertyId]/route";
import * as links from "@/app/api/leads/[id]/properties/route";
import * as restore from "@/app/api/leads/[id]/restore/route";
import * as lead from "@/app/api/leads/[id]/route";
import * as stage from "@/app/api/leads/[id]/stage/route";
import * as exportRoute from "@/app/api/leads/export/route";
import * as leads from "@/app/api/leads/route";
import * as pipeline from "@/app/api/pipeline/route";
import { db } from "@/server/db";
import { addDays, istDate } from "@/server/lib/ist";
import { call } from "../helpers/api";
import { baseData, type BaseData } from "../helpers/fixtures";
import { clearDatabase } from "../helpers/reset-db";

let data: BaseData;
beforeEach(async () => {
  await clearDatabase();
  data = await baseData();
});
afterAll(() => db.$disconnect());

const input = (extra: object = {}) => ({
  fullName: "Ananya Rao",
  phone: "60000 00001",
  city: "Hyderabad",
  propertyType: "APARTMENT",
  sourceId: data.source.id,
  ...extra,
});
const post = (extra: object = {}) =>
  call(leads.POST, { method: "POST", body: input(extra) });
const create = async (extra: object = {}) => (await post(extra)).json.data;
const list = async (query = "") => (await call(leads.GET, { path: `/api/leads${query}` })).json;
const move = (id: string, body: object) =>
  call(stage.PATCH, { method: "PATCH", body, params: { id } });
const patch = (id: string, body: object) =>
  call(lead.PATCH, { method: "PATCH", body, params: { id } });
const byId = (handler: Parameters<typeof call>[0], id: string, body?: unknown) =>
  call(handler, { method: "POST", body, params: { id } });
const types = async (id: string) =>
  (await call(activities.GET, { params: { id } })).json.data.map((a: { type: string }) => a.type);

describe("create and duplicates (AC-01, AC-02, scenarios 1-2)", () => {
  it("creates a lead with code, stage and normalised phone, and lists it", async () => {
    const response = await post({ notes: "Met at office", assignedToId: data.asha.id });
    expect(response.status).toBe(201);
    expect(response.json.data).toMatchObject({
      code: "LD-0001",
      stage: "NEW",
      phoneNormalized: "+916000000001",
    });
    expect((await list()).meta.total).toBe(1);
    expect((await types(response.json.data.id)).sort()).toEqual(
      ["LEAD_CREATED", "NOTE_ADDED", "SALESPERSON_ASSIGNED"].sort(),
    );
  });

  it.each(["6000000001", "+91-60000-00001", "06000000001", "916000000001"])(
    "rejects the same number written as %s",
    async (phone) => {
      const first = await create();
      const second = await post({ phone });
      expect(second.status).toBe(409);
      expect(second.json.error.code).toBe("DUPLICATE_PHONE");
      expect(second.json.meta).toMatchObject({ existingLeadId: first.id, archived: false });
      expect(second.json.error.message).toContain("Ananya Rao");
    },
  );

  it("reports an archived duplicate as archived", async () => {
    const first = await create();
    await byId(archive.POST, first.id);
    const second = await post();
    expect(second.json.meta).toMatchObject({ existingLeadId: first.id, archived: true });
  });

  it("rejects editing a lead into another lead's number", async () => {
    await create();
    const other = await create({ phone: "6000000002" });
    const response = await patch(other.id, { phone: "+91 60000 00001" });
    expect(response.json.error.code).toBe("DUPLICATE_PHONE");
  });
});

describe("server validation (AC-03, scenario 3)", () => {
  it("returns INVALID_PHONE for a bad number", async () => {
    const response = await post({ phone: "12345" });
    expect(response.status).toBe(400);
    expect(response.json.error.code).toBe("INVALID_PHONE");
    expect(response.json.error.fields).toHaveProperty("phone");
  });

  it("maps every bad field and writes nothing", async () => {
    const response = await post({
      fullName: "",
      email: "bad",
      minBudget: 9,
      maxBudget: 1,
      hacker: true,
    });
    expect(response.json.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(response.json.error.fields)).toEqual(
      expect.arrayContaining(["fullName", "email", "hacker"]),
    );
    expect(await db.lead.count()).toBe(0);
  });

  it("reports the budget range on its own", async () => {
    const response = await post({ minBudget: 9, maxBudget: 1 });
    expect(response.json.error.fields).toHaveProperty("maxBudget");
  });

  it("checks a partial budget edit against the stored value", async () => {
    const created = await create({ minBudget: 100, maxBudget: 200 });
    const response = await patch(created.id, { maxBudget: 50 });
    expect(response.json.error.fields).toHaveProperty("maxBudget");
  });

  it("rejects malformed JSON, unknown source and inactive salesperson", async () => {
    expect((await call(leads.POST, { method: "POST", body: "{" })).status).toBe(400);
    expect((await post({ sourceId: "nope" })).json.error.fields).toHaveProperty("sourceId");
    expect((await post({ assignedToId: data.gone.id })).json.error.fields).toHaveProperty(
      "assignedToId",
    );
  });

  it("returns 404 for a missing lead", async () => {
    expect((await call(lead.GET, { params: { id: "missing" } })).status).toBe(404);
  });
});

describe("edit, archive, restore (AC-04, AC-05, scenarios 4-5)", () => {
  it("edits fields and records history", async () => {
    const created = await create({ preferredLocation: "Kondapur" });
    const response = await patch(created.id, {
      city: "Secunderabad",
      preferredLocation: "",
      assignedToId: data.bala.id,
    });
    expect(response.json.data).toMatchObject({
      city: "Secunderabad",
      preferredLocation: null,
      assignedToId: data.bala.id,
    });
    expect(await types(created.id)).toEqual(
      expect.arrayContaining(["LEAD_UPDATED", "SALESPERSON_ASSIGNED"]),
    );
  });

  it("hides archived leads by default and restores them", async () => {
    const created = await create();
    await byId(archive.POST, created.id);
    expect((await list()).meta.total).toBe(0);
    expect((await list("?archived=true")).meta.total).toBe(1);
    expect((await list("?archived=all")).meta.total).toBe(1);
    expect((await byId(archive.POST, created.id)).status).toBe(409);
    expect((await move(created.id, { stage: "CONTACTED" })).json.error.code).toBe("INVALID_STATE");
    await byId(restore.POST, created.id);
    expect((await list()).meta.total).toBe(1);
    expect(await types(created.id)).toEqual(
      expect.arrayContaining(["LEAD_ARCHIVED", "LEAD_RESTORED"]),
    );
  });
});

describe("search, filter, sort, paginate (AC-06)", () => {
  beforeEach(async () => {
    for (let n = 1; n <= 5; n += 1) {
      await create({
        fullName: `Lead ${n}`,
        phone: `600000000${n}`,
        maxBudget: n * 100,
        assignedToId: n <= 3 ? data.asha.id : null,
        sourceId: n === 2 ? data.referral.id : data.source.id,
      });
    }
  });

  it("combines search, filters, sort and pages", async () => {
    const query = `?q=Lead&stage=NEW&sourceId=${data.source.id}&assignedToId=${data.asha.id}&sort=maxBudget&order=desc&pageSize=1&page=2`;
    const result = await list(query);
    expect(result.meta).toMatchObject({ total: 2, totalPages: 2, page: 2 });
    expect(result.data.map((l: { fullName: string }) => l.fullName)).toEqual(["Lead 1"]);
  });

  it("finds by phone digits and by unassigned", async () => {
    expect((await list("?q=%2B91%2060000%2000004")).meta.total).toBe(1);
    expect((await list("?assignedToId=unassigned")).meta.total).toBe(2);
  });

  it("rejects a sort field that is not allowed", async () => {
    expect((await list("?sort=phone")).error.code).toBe("VALIDATION_ERROR");
  });
});

describe("stages and closing (AC-09, scenarios 6, 15)", () => {
  it("requires value, date and reason", async () => {
    const created = await create();
    const won = await move(created.id, { stage: "CLOSED_WON" });
    expect(Object.keys(won.json.error.fields).sort()).toEqual([
      "closedDealValue",
      "closingDate",
    ]);
    const lost = await move(created.id, { stage: "CLOSED_LOST" });
    expect(lost.json.error.fields).toHaveProperty("lostReason");
  });

  it("rejects a future closing date and accepts today in IST", async () => {
    const created = await create();
    const body = { stage: "CLOSED_WON", closedDealValue: 5_000_000 };
    const future = await move(created.id, { ...body, closingDate: addDays(istDate(new Date()), 1) });
    expect(future.json.error.fields).toHaveProperty("closingDate");
    const today = await move(created.id, { ...body, closingDate: istDate(new Date()) });
    expect(today.status).toBe(200);
    expect(today.json.data.closedDealValue).toBe(5_000_000);
    expect(await types(created.id)).toEqual(
      expect.arrayContaining(["STAGE_CHANGED", "DEAL_CLOSED_WON"]),
    );
  });

  it("clears closing details on reopen but keeps them in history", async () => {
    const created = await create();
    await move(created.id, { stage: "CLOSED_LOST", lostReason: "Budget" });
    const reopened = await move(created.id, { stage: "NEGOTIATION" });
    expect(reopened.json.data).toMatchObject({ lostReason: null, lostAt: null });
    const history = (await call(activities.GET, { params: { id: created.id } })).json.data;
    expect(JSON.stringify(history)).toContain("Budget");
  });

  it("shows counts and values per pipeline column", async () => {
    await create({ maxBudget: 300 });
    const second = await create({ phone: "6000000002", maxBudget: 200 });
    await move(second.id, {
      stage: "CLOSED_WON",
      closedDealValue: 150,
      closingDate: istDate(new Date()),
    });
    const columns = (await call(pipeline.GET)).json.data.columns;
    expect(columns).toHaveLength(7);
    expect(columns[0]).toMatchObject({ stage: "NEW", count: 1, value: 300 });
    expect(columns[5]).toMatchObject({ stage: "CLOSED_WON", count: 1, value: 150 });
  });
});

describe("property links, notes, history (AC-11, AC-15, scenarios 12-14)", () => {
  it("links once, unlinks and records both", async () => {
    const created = await create();
    const body = { propertyId: data.flat.id };
    expect((await byId(links.POST, created.id, body)).status).toBeLessThan(300);
    expect((await byId(links.POST, created.id, body)).status).toBe(409);
    const detail = (await call(lead.GET, { params: { id: created.id } })).json.data;
    expect(detail.properties).toHaveLength(1);
    const removed = await call(unlink.DELETE, {
      method: "DELETE",
      params: { id: created.id, propertyId: data.flat.id },
    });
    expect(removed.status).toBe(200);
    expect(await types(created.id)).toEqual(
      expect.arrayContaining(["PROPERTY_LINKED", "PROPERTY_UNLINKED"]),
    );
  });

  it("adds a note to the timeline and rejects a blank one", async () => {
    const created = await create();
    expect((await byId(notes.POST, created.id, { body: "  " })).status).toBe(400);
    expect((await byId(notes.POST, created.id, { body: "Call evenings" })).status).toBe(201);
    expect(await types(created.id)).toContain("NOTE_ADDED");
  });
});

describe("lead CSV (AC-21, scenario 17)", () => {
  it("exports filtered rows with a BOM and neutralised formulas", async () => {
    await create({ fullName: '=HYPERLINK("x")', requirements: "@sum, 3BHK" });
    const response = await call(exportRoute.GET, { path: "/api/leads/export" });
    expect(response.status).toBe(200);
    expect(response.text).toContain(`"'=HYPERLINK(""x"")"`);
    expect(response.text).toContain(`"'@sum, 3BHK"`);
    expect(response.text).toContain("LD-0001");
  });
});
