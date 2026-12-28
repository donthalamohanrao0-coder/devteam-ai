import { execFileSync } from "node:child_process";
import { recreateDatabase, ROOT, testDatabaseUrl } from "./test-db";

const url = testDatabaseUrl("e2e");
recreateDatabase(url);
execFileSync("npx", ["tsx", "prisma/seed.ts"], {
  cwd: ROOT,
  env: { ...process.env, DATABASE_URL: url },
  stdio: "inherit",
});
