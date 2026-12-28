import { db } from "@/server/db";

/** Empties every table of the test database, children first. */
export async function clearDatabase(): Promise<void> {
  if (!/(e2e-)?test\.db$/.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("clearDatabase only runs against a test database");
  }
  await db.$transaction([
    db.activity.deleteMany(),
    db.note.deleteMany(),
    db.followUp.deleteMany(),
    db.siteVisit.deleteMany(),
    db.leadProperty.deleteMany(),
    db.lead.deleteMany(),
    db.property.deleteMany(),
    db.salesperson.deleteMany(),
    db.leadSource.deleteMany(),
    db.agencySettings.deleteMany(),
    db.counter.deleteMany(),
  ]);
}
