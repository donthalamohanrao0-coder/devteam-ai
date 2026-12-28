import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** Absolute file of a `file:` URL, refusing anything that could be the development database. */
export function assertTestDatabase(url: string | undefined): string {
  if (!url?.startsWith("file:")) throw new Error(`Test database must be a file: URL, got ${url}`);
  const file = path.resolve(ROOT, url.slice("file:".length));
  const insidePrisma = path.dirname(file) === path.join(ROOT, "prisma");
  if (!insidePrisma || !/^(e2e-)?test\.db$/.test(path.basename(file))) {
    throw new Error(`Refusing to use ${file}: only prisma/test.db or prisma/e2e-test.db`);
  }
  return file;
}

/** `file:` URL from TEST_DATABASE_URL, or its E2E sibling. */
export function testDatabaseUrl(kind: "vitest" | "e2e" = "vitest"): string {
  config({ path: path.join(ROOT, ".env"), quiet: true });
  const base = process.env.TEST_DATABASE_URL ?? "file:./prisma/test.db";
  const url = kind === "e2e" ? base.replace(/test\.db$/, "e2e-test.db") : base;
  assertTestDatabase(url);
  return url;
}

/** Deletes the test database and rebuilds it from the migrations. */
export function recreateDatabase(url: string): void {
  const file = assertTestDatabase(url);
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(file + suffix, { force: true });
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
