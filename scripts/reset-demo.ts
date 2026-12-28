/**
 * Replaces demo data with a fresh demo seed. Never runs automatically.
 * Refuses unless the database was created by the demo seed, and refuses if anything has
 * been added or edited since, unless --discard-changes is passed with the owner's permission.
 */
import "dotenv/config";

import { seedDemo } from "../prisma/demo/seed-demo";
import { clearAll, countChangesSince, countRecords, isEmpty } from "../prisma/demo/state";
import { createPrismaClient, resolveDatabaseUrl } from "@/server/db";

async function main(): Promise<void> {
  const discard = process.argv.includes("--discard-changes");
  const url = resolveDatabaseUrl();
  const db = createPrismaClient(url);
  try {
    await db.$transaction(
      async (tx) => {
        if (!(await isEmpty(tx))) {
          const settings = await tx.agencySettings.findUnique({ where: { id: "default" } });
          if (!settings?.demoSeededAt) {
            throw new Error(`${url} is not marked as demo data. Nothing was changed.`);
          }
          const changes = await countChangesSince(tx, settings.demoSeededAt);
          if (changes > 0 && !discard) {
            throw new Error(
              `${url} has ${changes} record(s) added or edited since seeding. Nothing was changed.\n` +
                "Only with the owner's permission: run again with --discard-changes.",
            );
          }
          await clearAll(tx);
        }
        await seedDemo(tx, new Date());
      },
      { timeout: 60_000 },
    );
    console.log(`Demo data reset in ${url}:`, await countRecords(db));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
