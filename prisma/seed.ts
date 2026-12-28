import "dotenv/config";

import { createPrismaClient } from "@/server/db";

import { seedDemo } from "./demo/seed-demo";
import { countRecords, isEmpty } from "./demo/state";

async function main(): Promise<void> {
  const db = createPrismaClient();
  try {
    await db.$transaction(
      async (tx) => {
        if (!(await isEmpty(tx))) {
          throw new Error(
            "The database is not empty, so nothing was written. To rebuild demo data see docs/database.md.",
          );
        }
        await seedDemo(tx, new Date());
      },
      { timeout: 60_000 },
    );
    console.log("Demo data created:", await countRecords(db));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
