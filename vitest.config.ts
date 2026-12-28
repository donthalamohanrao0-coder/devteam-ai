import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./tests/helpers/test-db";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}", "tests/integration/**/*.test.{ts,tsx}"],
    // Every test process is pointed at the disposable database, never prisma/dev.db.
    env: { DATABASE_URL: testDatabaseUrl(), TZ: "UTC" },
    globalSetup: ["tests/helpers/global-setup.ts"],
    // Integration files share one SQLite file.
    fileParallelism: false,
  },
});
