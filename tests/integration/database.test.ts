import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db, nextCode, resolveDatabaseUrl } from "@/server/db";
import { clearDatabase } from "../helpers/reset-db";
import { assertTestDatabase } from "../helpers/test-db";

beforeEach(clearDatabase);
afterAll(() => db.$disconnect());

describe("test database isolation", () => {
  it("points at prisma/test.db", () => {
    expect(resolveDatabaseUrl()).toMatch(/prisma\/test\.db$/);
  });

  it("refuses the development database and other paths", () => {
    expect(() => assertTestDatabase("file:./prisma/dev.db")).toThrow(/Refusing/);
    expect(() => assertTestDatabase("file:./test.db")).toThrow(/Refusing/);
    expect(() => assertTestDatabase(undefined)).toThrow();
  });
});

describe("schema guarantees", () => {
  async function leadData(phoneNormalized: string) {
    const source = await db.leadSource.upsert({
      where: { name: "Website" },
      create: { name: "Website" },
      update: {},
    });
    return {
      code: await db.$transaction((tx) => nextCode(tx, "lead")),
      fullName: "Test Lead",
      phone: phoneNormalized,
      phoneNormalized,
      city: "Hyderabad",
      propertyType: "APARTMENT" as const,
      sourceId: source.id,
    };
  }

  it("issues sequential lead codes", async () => {
    expect((await leadData("+916000000001")).code).toBe("LD-0001");
    expect((await leadData("+916000000002")).code).toBe("LD-0002");
  });

  it("rejects a second lead with the same phone, even when the first is archived", async () => {
    await db.lead.create({
      data: { ...(await leadData("+916000000001")), archivedAt: new Date() },
    });
    await expect(
      db.lead.create({ data: await leadData("+916000000001") }),
    ).rejects.toMatchObject({ code: "P2002" });
  });

  it("sums money above the 32-bit limit", async () => {
    for (const phone of ["+916000000001", "+916000000002"]) {
      await db.lead.create({
        data: { ...(await leadData(phone)), closedDealValue: 2_000_000_000 },
      });
    }
    const total = await db.lead.aggregate({ _sum: { closedDealValue: true } });
    expect(total._sum.closedDealValue).toBe(4_000_000_000);
  });
});
