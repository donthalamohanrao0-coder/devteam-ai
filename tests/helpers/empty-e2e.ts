import { createPrismaClient } from "@/server/db";
import { testDatabaseUrl } from "./test-db";

/** Deletes every row of the E2E database while the server keeps running. */
async function main() {
  const db = createPrismaClient(testDatabaseUrl("e2e"));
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
  ]);
  await db.$disconnect();
}

void main();
