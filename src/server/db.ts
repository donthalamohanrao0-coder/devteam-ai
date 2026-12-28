import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient, type Prisma } from "@/generated/prisma/client";

const DEFAULT_DATABASE_URL = "file:./prisma/dev.db";

/** Under Vitest the development database is refused, so tests cannot touch its data. */
export function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL;
  if (process.env.VITEST && /(^|[/:])dev\.db$/.test(url)) {
    throw new Error(
      "Tests must not use the development database. Set DATABASE_URL to the test one.",
    );
  }
  return url;
}

export function createPrismaClient(url: string = resolveDatabaseUrl()): PrismaClient {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

// One client per process; kept on globalThis so dev hot reload does not open new connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

const CODE_PREFIXES = { lead: "LD", property: "PR" } as const;

export function formatCode(entity: keyof typeof CODE_PREFIXES, value: number): string {
  return `${CODE_PREFIXES[entity]}-${String(value).padStart(4, "0")}`;
}

/** Next LD-/PR- code. Call with the transaction client that creates the record. */
export async function nextCode(
  tx: Prisma.TransactionClient,
  entity: keyof typeof CODE_PREFIXES,
): Promise<string> {
  const counter = await tx.counter.upsert({
    where: { name: entity },
    create: { name: entity, value: 1 },
    update: { value: { increment: 1 } },
  });
  return formatCode(entity, counter.value);
}
