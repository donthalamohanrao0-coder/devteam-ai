import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as sourceRoute from "@/app/api/lead-sources/[id]/route";
import * as sources from "@/app/api/lead-sources/route";
import * as propertyArchive from "@/app/api/properties/[id]/archive/route";
import * as property from "@/app/api/properties/[id]/route";
import * as properties from "@/app/api/properties/route";
import * as settings from "@/app/api/settings/route";
import * as member from "@/app/api/team/[id]/route";
import * as team from "@/app/api/team/route";
import { db } from "@/server/db";
import { call } from "../helpers/api";
import { baseData, type BaseData } from "../helpers/fixtures";
import { clearDatabase } from "../helpers/reset-db";

let data: BaseData;
beforeEach(async () => {
  await clearDatabase();
  data = await baseData();
});
afterAll(() => db.$disconnect());

const plot = {
  name: "Lake Plot",
  type: "RESIDENTIAL_PLOT",
  location: "Kokapet",
  city: "Hyderabad",
  builder: "Test Builder",
  price: 7_000_000,
  areaSqft: 2000,
  status: "AVAILABLE",
  description: "Corner plot",
  amenities: ["Park"],
};
const listed = async (query = "") =>
  (await call(properties.GET, { path: `/api/properties${query}` })).json;

describe("properties (AC-10)", () => {
  it("adds, views, edits, searches, filters and archives", async () => {
    const created = await call(properties.POST, { method: "POST", body: plot });
    expect(created.status).toBe(201);
    const { id, code } = created.json.data;
    expect(code).toMatch(/^PR-\d{4}$/);
    const params = { id };
    expect((await call(property.GET, { params })).json.data.interestedLeads).toEqual([]);
    const edited = await call(property.PATCH, {
      method: "PATCH",
      body: { price: 7_500_000 },
      params,
    });
    expect(edited.json.data).toMatchObject({ price: 7_500_000, amenities: ["Park"] });
    expect((await listed("?q=lake")).meta.total).toBe(1);
    expect((await listed("?type=RESIDENTIAL_PLOT&status=AVAILABLE")).meta.total).toBe(1);
    expect((await listed("?minPrice=8000000")).data.map((p: { id: string }) => p.id)).not.toContain(
      id,
    );
    await call(propertyArchive.POST, { method: "POST", params });
    expect((await listed("?q=lake")).meta.total).toBe(0);
    expect((await listed("?q=lake&archived=true")).meta.total).toBe(1);
  });

  it("validates input", async () => {
    const bad = await call(properties.POST, {
      method: "POST",
      body: { ...plot, price: 0, imageRef: "https://example.com/x.png" },
    });
    expect(Object.keys(bad.json.error.fields).sort()).toEqual(["imageRef", "price"]);
  });
});

describe("team (AC-16)", () => {
  const person = {
    name: "Chitra",
    email: "chitra@example.com",
    phone: "60000 09009",
    jobTitle: "Sales Executive",
  };

  it("adds, edits and deactivates", async () => {
    const created = await call(team.POST, { method: "POST", body: person });
    expect(created.status).toBe(201);
    const params = { id: created.json.data.id };
    const edited = await call(member.PATCH, {
      method: "PATCH",
      body: { jobTitle: "Manager", isActive: false },
      params,
    });
    expect(edited.json.data).toMatchObject({ jobTitle: "Manager", isActive: false });
    const inactive = (await call(team.GET, { path: "/api/team?active=false" })).json.data;
    expect(inactive.map((p: { name: string }) => p.name).sort()).toEqual(["Chitra", "Gone"]);
  });

  it("rejects a duplicate email and a bad phone", async () => {
    await call(team.POST, { method: "POST", body: person });
    const duplicate = await call(team.POST, { method: "POST", body: person });
    expect(duplicate.json.error.fields).toHaveProperty("email");
    const bad = await call(team.POST, { method: "POST", body: { ...person, phone: "1" } });
    expect(bad.status).toBe(400);
  });
});

describe("settings and lead sources (AC-18)", () => {
  it("saves settings and reads them back", async () => {
    await call(settings.PATCH, {
      method: "PATCH",
      body: { agencyName: "UrbanNest Test", pageSize: 50, currencyStyle: "FULL" },
    });
    expect((await call(settings.GET)).json.data).toMatchObject({
      agencyName: "UrbanNest Test",
      pageSize: 50,
      currencyStyle: "FULL",
      currency: "INR",
    });
    const bad = await call(settings.PATCH, { method: "PATCH", body: { pageSize: 500 } });
    expect(bad.status).toBe(400);
  });

  it("adds, renames and deactivates a source, refusing duplicates", async () => {
    const created = await call(sources.POST, { method: "POST", body: { name: "Hoarding" } });
    const params = { id: created.json.data.id };
    const duplicate = await call(sources.POST, { method: "POST", body: { name: "website" } });
    expect(duplicate.status).toBe(400);
    await call(sourceRoute.PATCH, {
      method: "PATCH",
      body: { name: "Billboard", isActive: false },
      params,
    });
    const all = (await call(sources.GET)).json.data;
    expect(all).toContainEqual(expect.objectContaining({ name: "Billboard", isActive: false }));
    expect(all.find((s: { id: string }) => s.id === data.source.id).leadCount).toBe(0);
  });
});
