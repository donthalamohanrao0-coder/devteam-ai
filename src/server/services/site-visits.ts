import type { Prisma } from "@/generated/prisma/client";
import {
  siteVisitActionSchema,
  siteVisitCreateSchema,
  type SiteVisitActionInput,
  type SiteVisitCreateInput,
  type SiteVisitListQuery,
} from "@/lib/validation/schedule";
import { LEAD_STAGE_LABELS, PROPERTY_STATUS_LABELS } from "@/types/labels";
import { db } from "../db";
import { AppError, invalid, invalidState, notFound } from "../lib/errors";
import { pageMeta, parse } from "../lib/http";
import { istStartOfDay, addDays } from "../lib/ist";
import { overlaps, slotFrom, type Slot } from "../lib/schedule";
import { toSiteVisit, visitInclude } from "./serialize";
import { logActivity, requireActiveLead, requireAssignee, type Tx } from "./shared";

export async function listSiteVisits(query: SiteVisitListQuery) {
  const and: Prisma.SiteVisitWhereInput[] = [];
  if (query.from) and.push({ startAt: { gte: istStartOfDay(query.from) } });
  if (query.to) and.push({ startAt: { lt: istStartOfDay(addDays(query.to, 1)) } });
  if (query.status) and.push({ status: { in: query.status } });
  if (query.assignedToId) and.push({ assignedToId: query.assignedToId });
  if (query.leadId) and.push({ leadId: query.leadId });
  else and.push({ OR: [{ status: { not: "SCHEDULED" } }, { lead: { archivedAt: null } }] });

  const where = { AND: and };
  const [rows, total] = await Promise.all([
    db.siteVisit.findMany({
      where,
      include: visitInclude,
      orderBy: [{ startAt: query.order ?? "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db.siteVisit.count({ where }),
  ]);
  return { items: rows.map(toSiteVisit), meta: pageMeta(query.page, query.pageSize, total) };
}

/** BR-11. Runs inside the transaction that writes the visit. */
async function assertSlotFree(
  tx: Tx,
  assignedToId: string,
  slot: Slot,
  exceptId?: string,
): Promise<void> {
  const nearby = await tx.siteVisit.findMany({
    where: {
      assignedToId,
      status: "SCHEDULED",
      startAt: { lt: slot.endAt },
      endAt: { gt: slot.startAt },
      id: exceptId ? { not: exceptId } : undefined,
    },
    include: { lead: { select: { fullName: true } } },
  });
  const clash = nearby.find((visit) => overlaps(visit, slot));
  if (clash) {
    const message = `This salesperson already has a visit with ${clash.lead.fullName} at that time.`;
    throw new AppError(
      "SCHEDULE_CONFLICT",
      message,
      { startAt: message },
      { conflictingVisitId: clash.id },
    );
  }
}

/** BR-15. */
async function requireVisitableProperty(tx: Tx, id: string) {
  const property = await tx.property.findUnique({ where: { id } });
  if (!property) throw invalid({ propertyId: "This property does not exist" });
  if (property.archivedAt) throw invalid({ propertyId: "This property is archived" });
  if (property.status === "SOLD" || property.status === "INACTIVE") {
    throw invalid({
      propertyId: `This property is ${PROPERTY_STATUS_LABELS[property.status].toLowerCase()}`,
    });
  }
  return property;
}

export async function createSiteVisit(input: SiteVisitCreateInput) {
  const { durationMinutes, startAt, ...data } = parse(siteVisitCreateSchema, input);
  const slot = slotFrom(startAt, durationMinutes);
  return db.$transaction(async (tx) => {
    const lead = await requireActiveLead(tx, data.leadId);
    const property = await requireVisitableProperty(tx, data.propertyId);
    await requireAssignee(tx, data.assignedToId);
    await assertSlotFree(tx, data.assignedToId, slot);
    const row = await tx.siteVisit.create({ data: { ...data, ...slot } });
    await logActivity(tx, lead.id, "VISIT_SCHEDULED", `Site visit scheduled: ${property.name}`, {
      visitId: row.id,
      propertyId: property.id,
      startAt: slot.startAt.toISOString(),
    });
    // BR-13
    if (["NEW", "CONTACTED", "QUALIFIED"].includes(lead.stage)) {
      await tx.lead.update({ where: { id: lead.id }, data: { stage: "SITE_VISIT_SCHEDULED" } });
      await logActivity(
        tx,
        lead.id,
        "STAGE_CHANGED",
        `Stage changed from ${LEAD_STAGE_LABELS[lead.stage]} to Site Visit Scheduled`,
        { from: lead.stage, to: "SITE_VISIT_SCHEDULED" },
      );
    }
    return toSiteVisit(
      await tx.siteVisit.findUniqueOrThrow({ where: { id: row.id }, include: visitInclude }),
    );
  });
}

export async function actOnSiteVisit(id: string, input: SiteVisitActionInput) {
  const data = parse(siteVisitActionSchema, input);
  return db.$transaction(async (tx) => {
    const current = await tx.siteVisit.findUnique({ where: { id } });
    if (!current) throw notFound("Site visit");
    // Feedback and meeting details may still be edited after completion.
    const editingCompleted =
      data.action === "update" &&
      current.status === "COMPLETED" &&
      !data.propertyId &&
      !data.assignedToId;
    if (current.status !== "SCHEDULED" && !editingCompleted) {
      throw invalidState(`This visit is already ${current.status.toLowerCase()}.`);
    }

    const changes: Prisma.SiteVisitUncheckedUpdateInput = {};
    if (data.action === "update") {
      if (data.propertyId && data.propertyId !== current.propertyId) {
        await requireVisitableProperty(tx, data.propertyId);
      }
      if (data.assignedToId && data.assignedToId !== current.assignedToId) {
        await requireAssignee(tx, data.assignedToId);
        await assertSlotFree(tx, data.assignedToId, current, id);
      }
      changes.propertyId = data.propertyId;
      changes.assignedToId = data.assignedToId;
      changes.meetingDetails = data.meetingDetails;
      changes.feedback = data.feedback;
    } else if (data.action === "reschedule") {
      const minutes =
        data.durationMinutes ?? (current.endAt.getTime() - current.startAt.getTime()) / 60_000;
      const slot = slotFrom(data.startAt, minutes);
      await assertSlotFree(tx, current.assignedToId, slot, id);
      changes.startAt = slot.startAt;
      changes.endAt = slot.endAt;
      changes.meetingDetails = data.meetingDetails;
    } else if (data.action === "complete") {
      changes.status = "COMPLETED";
      changes.completedAt = new Date();
      changes.feedback = data.feedback;
    } else {
      changes.status = "CANCELLED";
      changes.cancelledAt = new Date();
    }
    const row = await tx.siteVisit.update({ where: { id }, data: changes, include: visitInclude });

    const metadata = {
      visitId: id,
      propertyId: row.propertyId,
      startAt: row.startAt.toISOString(),
    };
    if (data.action === "reschedule") {
      await logActivity(tx, row.leadId, "VISIT_RESCHEDULED", "Site visit rescheduled", {
        ...metadata,
        previousStartAt: current.startAt.toISOString(),
      });
    } else if (data.action === "complete") {
      await logActivity(
        tx,
        row.leadId,
        "VISIT_COMPLETED",
        `Site visit completed: ${row.property.name}`,
        metadata,
      );
    } else if (data.action === "cancel") {
      await logActivity(
        tx,
        row.leadId,
        "VISIT_CANCELLED",
        `Site visit cancelled: ${row.property.name}`,
        metadata,
      );
    } else {
      await logActivity(tx, row.leadId, "LEAD_UPDATED", "Site visit details updated", metadata);
    }
    return toSiteVisit(row);
  });
}
