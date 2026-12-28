import type { Prisma } from "@/generated/prisma/client";
import {
  followUpActionSchema,
  followUpCreateSchema,
  type FollowUpActionInput,
  type FollowUpCreateInput,
  type FollowUpListQuery,
} from "@/lib/validation/schedule";
import { FOLLOW_UP_TYPE_LABELS } from "@/types/labels";
import { db } from "../db";
import { invalidState, notFound } from "../lib/errors";
import { pageMeta, parse } from "../lib/http";
import { istDate, istInterval } from "../lib/ist";
import { followUpInclude, toFollowUp } from "./serialize";
import { logActivity, requireActiveLead, requireAssignee } from "./shared";

export async function listFollowUps(query: FollowUpListQuery, now = new Date()) {
  const and: Prisma.FollowUpWhereInput[] = [];
  const today = istDate(now);
  if (query.view === "today") {
    and.push({ status: "PENDING", dueAt: istInterval(today, today) });
  } else if (query.view === "upcoming") {
    and.push({ status: "PENDING", dueAt: { gte: now } });
  } else if (query.view === "overdue") {
    and.push({ status: "PENDING", dueAt: { lt: now } });
  } else if (query.view === "completed") {
    and.push({ status: "COMPLETED" });
  }
  if (query.status) and.push({ status: { in: query.status } });
  if (query.assignedToId) and.push({ assignedToId: query.assignedToId });
  if (query.leadId) and.push({ leadId: query.leadId });
  // Pending work for archived leads is hidden; history stays.
  else and.push({ OR: [{ status: { not: "PENDING" } }, { lead: { archivedAt: null } }] });

  const where = { AND: and };
  const orderBy: Prisma.FollowUpOrderByWithRelationInput[] =
    query.view === "completed"
      ? [{ completedAt: query.order ?? "desc" }, { id: "asc" }]
      : [{ dueAt: query.order ?? "asc" }, { id: "asc" }];
  const [rows, total] = await Promise.all([
    db.followUp.findMany({
      where,
      include: followUpInclude,
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db.followUp.count({ where }),
  ]);
  return {
    items: rows.map((row) => toFollowUp(row, now)),
    meta: pageMeta(query.page, query.pageSize, total),
  };
}

export async function createFollowUp(input: FollowUpCreateInput) {
  const data = parse(followUpCreateSchema, input);
  return db.$transaction(async (tx) => {
    await requireActiveLead(tx, data.leadId);
    await requireAssignee(tx, data.assignedToId);
    const row = await tx.followUp.create({ data, include: followUpInclude });
    await logActivity(
      tx,
      data.leadId,
      "FOLLOW_UP_SCHEDULED",
      `${FOLLOW_UP_TYPE_LABELS[data.type]} follow-up scheduled`,
      { followUpId: row.id, type: data.type, dueAt: data.dueAt.toISOString() },
    );
    return toFollowUp(row);
  });
}

export async function actOnFollowUp(id: string, input: FollowUpActionInput) {
  const data = parse(followUpActionSchema, input);
  return db.$transaction(async (tx) => {
    const current = await tx.followUp.findUnique({ where: { id } });
    if (!current) throw notFound("Follow-up");
    if (current.status !== "PENDING") {
      throw invalidState(`This follow-up is already ${current.status.toLowerCase()}.`);
    }
    const changes: Prisma.FollowUpUncheckedUpdateInput = {};
    if (data.action === "update") {
      if (data.assignedToId && data.assignedToId !== current.assignedToId) {
        await requireAssignee(tx, data.assignedToId);
      }
      changes.type = data.type;
      changes.assignedToId = data.assignedToId;
      changes.notes = data.notes;
    } else if (data.action === "reschedule") {
      changes.dueAt = data.dueAt;
      changes.notes = data.notes;
    } else if (data.action === "complete") {
      changes.status = "COMPLETED";
      changes.completedAt = new Date();
      changes.notes = data.notes;
    } else {
      changes.status = "CANCELLED";
      changes.cancelledAt = new Date();
    }
    const row = await tx.followUp.update({
      where: { id },
      data: changes,
      include: followUpInclude,
    });
    const [type, summary] =
      data.action === "complete"
        ? (["FOLLOW_UP_COMPLETED", "completed"] as const)
        : data.action === "cancel"
          ? (["FOLLOW_UP_CANCELLED", "cancelled"] as const)
          : data.action === "reschedule"
            ? (["FOLLOW_UP_UPDATED", "rescheduled"] as const)
            : (["FOLLOW_UP_UPDATED", "updated"] as const);
    await logActivity(
      tx,
      row.leadId,
      type,
      `${FOLLOW_UP_TYPE_LABELS[row.type]} follow-up ${summary}`,
      {
        followUpId: id,
        type: row.type,
        dueAt: row.dueAt.toISOString(),
        previousDueAt: current.dueAt.toISOString(),
      },
    );
    return toFollowUp(row);
  });
}
