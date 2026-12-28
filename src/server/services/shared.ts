import { Prisma } from "@/generated/prisma/client";
import type { ActivityType } from "@/types/enums";
import { invalid, invalidState, notFound } from "../lib/errors";

export type Tx = Prisma.TransactionClient;

export async function logActivity(
  tx: Tx,
  leadId: string,
  type: ActivityType,
  summary: string,
  metadata?: Prisma.InputJsonObject,
  actorId?: string | null,
): Promise<void> {
  await tx.activity.create({
    data: { leadId, type, summary, metadata, actorId: actorId ?? null },
  });
}

export async function requireLead(tx: Tx, id: string) {
  const lead = await tx.lead.findUnique({ where: { id } });
  if (!lead) throw notFound("Lead");
  return lead;
}

export async function requireActiveLead(tx: Tx, id: string) {
  const lead = await requireLead(tx, id);
  if (lead.archivedAt) throw invalidState("Restore this archived lead first.");
  return lead;
}

/** BR-12: inactive salespeople cannot receive new assignments. */
export async function requireAssignee(tx: Tx, id: string, field = "assignedToId") {
  const person = await tx.salesperson.findUnique({ where: { id } });
  if (!person) throw invalid({ [field]: "This salesperson does not exist" });
  if (!person.isActive) throw invalid({ [field]: `${person.name} is inactive` });
  return person;
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
