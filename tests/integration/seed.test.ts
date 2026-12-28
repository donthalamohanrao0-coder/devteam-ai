import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedDemo } from "../../prisma/demo/seed-demo";
import { db } from "@/server/db";
import { istDate, istStartOfDay } from "@/server/lib/ist";
import { overlaps } from "@/server/lib/schedule";
import { clearDatabase } from "../helpers/reset-db";
import { ROOT } from "../helpers/test-db";

const now = new Date();

beforeAll(async () => {
  await clearDatabase();
  await db.$transaction((tx) => seedDemo(tx, now), { timeout: 60_000 });
}, 90_000);

afterAll(async () => {
  await clearDatabase();
  await db.$disconnect();
});

describe("demo seed (AC-26)", () => {
  it("meets the minimum counts", async () => {
    expect(await db.lead.count()).toBeGreaterThanOrEqual(120);
    expect(await db.property.count()).toBeGreaterThanOrEqual(24);
    expect(await db.salesperson.count()).toBeGreaterThanOrEqual(8);
    expect(await db.followUp.count()).toBeGreaterThanOrEqual(60);
    expect(await db.siteVisit.count()).toBeGreaterThanOrEqual(30);
    expect(await db.activity.count()).toBeGreaterThanOrEqual(150);
    expect(await db.note.count()).toBeGreaterThanOrEqual(40);
  });

  it("has no overlapping scheduled visits for a salesperson", async () => {
    const visits = await db.siteVisit.findMany({ where: { status: "SCHEDULED" } });
    const clashes = visits.filter((a, i) =>
      visits.slice(i + 1).some((b) => a.assignedToId === b.assignedToId && overlaps(a, b)),
    );
    expect(clashes).toEqual([]);
  });

  it("uses only synthetic phones and example.com emails", async () => {
    const leads = await db.lead.findMany({ select: { phoneNormalized: true, email: true } });
    expect(leads.filter((l) => !/^\+9160000\d{5}$/.test(l.phoneNormalized))).toEqual([]);
    expect(leads.filter((l) => l.email && !l.email.endsWith("@example.com"))).toEqual([]);
  });

  it("closes deals consistently and never in the future", async () => {
    const leads = await db.lead.findMany();
    const endOfToday = istStartOfDay(istDate(now));
    for (const lead of leads) {
      if (lead.stage === "CLOSED_WON") {
        expect(lead.closedDealValue).toBeGreaterThan(0);
        expect(lead.closingDate!.getTime()).toBeLessThanOrEqual(endOfToday.getTime());
      } else {
        expect(lead.closedDealValue).toBeNull();
        expect(lead.closingDate).toBeNull();
      }
      if (lead.stage === "CLOSED_LOST") expect(lead.lostReason).toBeTruthy();
    }
  });

  it("refuses to seed a database that already has data", () => {
    expect(() =>
      execFileSync("npx", ["tsx", "prisma/seed.ts"], { cwd: ROOT, stdio: "pipe" }),
    ).toThrow(/not empty/);
  });
});
