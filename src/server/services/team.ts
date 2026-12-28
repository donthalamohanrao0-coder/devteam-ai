import type { Prisma } from "@/generated/prisma/client";
import {
  salespersonCreateSchema,
  salespersonUpdateSchema,
  type SalespersonCreateInput,
  type SalespersonUpdateInput,
} from "@/lib/validation/admin";
import { normalizePhone } from "@/lib/validation/phone";
import type { Salesperson, SalespersonDetail } from "@/types/entities";
import { db } from "../db";
import { invalid, notFound } from "../lib/errors";
import { parse } from "../lib/http";
import { conversionRate } from "../lib/metrics";
import { leadInclude, toLead } from "./serialize";
import { isUniqueViolation } from "./shared";

const statsInclude = {
  leads: { select: { stage: true, archivedAt: true, closedDealValue: true } },
  followUps: {
    where: { status: "PENDING", lead: { archivedAt: null } },
    select: { dueAt: true },
  },
  siteVisits: {
    where: { status: "SCHEDULED", lead: { archivedAt: null } },
    select: { startAt: true },
  },
} satisfies Prisma.SalespersonInclude;

function toSalesperson(
  row: Prisma.SalespersonGetPayload<{ include: typeof statsInclude }>,
  now = new Date(),
): Salesperson {
  const active = row.leads.filter((lead) => !lead.archivedAt);
  // Closed history counts archived leads too.
  const won = row.leads.filter((lead) => lead.stage === "CLOSED_WON");
  const lost = row.leads.filter((lead) => lead.stage === "CLOSED_LOST");
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    jobTitle: row.jobTitle,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    stats: {
      assignedLeads: active.length,
      openLeads: active.filter(
        (lead) => lead.stage !== "CLOSED_WON" && lead.stage !== "CLOSED_LOST",
      ).length,
      closedWon: won.length,
      closedLost: lost.length,
      conversionRate: conversionRate(won.length, lost.length),
      closedValue: won.reduce((sum, lead) => sum + (lead.closedDealValue ?? 0), 0),
      pendingFollowUps: row.followUps.length,
      overdueFollowUps: row.followUps.filter((item) => item.dueAt < now).length,
      upcomingVisits: row.siteVisits.filter((visit) => visit.startAt >= now).length,
    },
  };
}

export async function listTeam(active?: "true" | "false") {
  const rows = await db.salesperson.findMany({
    where: active ? { isActive: active === "true" } : undefined,
    include: statsInclude,
    orderBy: { name: "asc" },
  });
  return rows.map((row) => toSalesperson(row));
}

export async function getSalesperson(id: string): Promise<SalespersonDetail> {
  const row = await db.salesperson.findUnique({ where: { id }, include: statsInclude });
  if (!row) throw notFound("Salesperson");
  const leads = await db.lead.findMany({
    where: { assignedToId: id, archivedAt: null },
    include: leadInclude,
    orderBy: { updatedAt: "desc" },
  });
  return { ...toSalesperson(row), leads: leads.map(toLead) };
}

async function guardEmail<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw invalid({ email: "Another salesperson already uses this email" });
    }
    throw error;
  }
}

export async function createSalesperson(input: SalespersonCreateInput) {
  const data = parse(salespersonCreateSchema, input);
  const phone = normalizePhone(data.phone) ?? data.phone;
  return guardEmail(async () =>
    toSalesperson(await db.salesperson.create({ data: { ...data, phone }, include: statsInclude })),
  );
}

export async function updateSalesperson(id: string, input: SalespersonUpdateInput) {
  const data = parse(salespersonUpdateSchema, input);
  if (!(await db.salesperson.findUnique({ where: { id } }))) throw notFound("Salesperson");
  const phone = data.phone ? (normalizePhone(data.phone) ?? data.phone) : undefined;
  return guardEmail(async () =>
    toSalesperson(
      await db.salesperson.update({
        where: { id },
        data: { ...data, phone },
        include: statsInclude,
      }),
    ),
  );
}
