import type { Prisma } from "@/generated/prisma/client";
import type {
  LeadCreateInput,
  LeadListQuery,
  LeadUpdateInput,
  StageChangeInput,
} from "@/lib/validation/lead";
import {
  BUDGET_MESSAGE,
  leadCreateSchema,
  leadUpdateSchema,
  noteCreateSchema,
  stageChangeSchema,
} from "@/lib/validation/lead";
import { INVALID_PHONE_MESSAGE, normalizePhone } from "@/lib/validation/phone";
import type { LeadDetail } from "@/types/entities";
import { LEAD_STAGE_LABELS, PROPERTY_TYPE_LABELS, PURCHASE_TIMELINE_LABELS } from "@/types/labels";
import { db, nextCode } from "../db";
import { toCsv } from "../lib/csv";
import { AppError, invalid, invalidState, notFound } from "../lib/errors";
import { pageMeta, parse } from "../lib/http";
import { istDate, istStartOfDay } from "../lib/ist";
import {
  followUpInclude,
  leadInclude,
  personSelect,
  propertyInclude,
  toActivity,
  toFollowUp,
  toLead,
  toNote,
  toProperty,
  toSiteVisit,
  visitInclude,
} from "./serialize";
import {
  isUniqueViolation,
  logActivity,
  requireActiveLead,
  requireAssignee,
  requireLead,
  type Tx,
} from "./shared";

export type LeadFilters = Omit<LeadListQuery, "page" | "pageSize">;

function leadWhere(query: LeadFilters): Prisma.LeadWhereInput {
  const and: Prisma.LeadWhereInput[] = [];
  if (query.archived === "true") and.push({ archivedAt: { not: null } });
  else if (query.archived !== "all") and.push({ archivedAt: null });
  if (query.q) {
    const q = query.q;
    const digits = q.replace(/[\s\-()+]/g, "");
    and.push({
      OR: [
        { fullName: { contains: q } },
        { code: { contains: q } },
        { email: { contains: q } },
        { city: { contains: q } },
        { preferredLocation: { contains: q } },
        { phone: { contains: q } },
        ...(/^\d{3,}$/.test(digits) ? [{ phoneNormalized: { contains: digits } }] : []),
      ],
    });
  }
  if (query.stage) and.push({ stage: { in: query.stage } });
  if (query.sourceId) and.push({ sourceId: { in: query.sourceId } });
  if (query.propertyType) and.push({ propertyType: { in: query.propertyType } });
  if (query.city) and.push({ city: { contains: query.city } });
  if (query.assignedToId) {
    const ids = query.assignedToId.filter((value) => value !== "unassigned");
    const or: Prisma.LeadWhereInput[] = [{ assignedToId: { in: ids } }];
    if (ids.length !== query.assignedToId.length) or.push({ assignedToId: null });
    and.push({ OR: or });
  }
  return { AND: and };
}

function leadOrder(query: LeadFilters): Prisma.LeadOrderByWithRelationInput[] {
  const field = query.sort ?? "createdAt";
  const direction = query.order ?? (field === "fullName" || field === "code" ? "asc" : "desc");
  const primary: Prisma.LeadOrderByWithRelationInput =
    field === "maxBudget"
      ? { maxBudget: { sort: direction, nulls: "last" } }
      : { [field]: direction };
  return [primary, { id: "asc" }];
}

export async function listLeads(query: LeadListQuery) {
  const where = leadWhere(query);
  const [rows, total] = await Promise.all([
    db.lead.findMany({
      where,
      include: leadInclude,
      orderBy: leadOrder(query),
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    db.lead.count({ where }),
  ]);
  return { items: rows.map(toLead), meta: pageMeta(query.page, query.pageSize, total) };
}

export async function exportLeadsCsv(query: LeadFilters): Promise<string> {
  const rows = await db.lead.findMany({
    where: leadWhere(query),
    include: leadInclude,
    orderBy: leadOrder(query),
  });
  const date = (value: Date | null) => (value ? istDate(value) : "");
  return toCsv(
    [
      "Lead ID",
      "Full name",
      "Phone",
      "Email",
      "City",
      "Preferred location",
      "Minimum budget",
      "Maximum budget",
      "Property type",
      "Purchase timeline",
      "Source",
      "Stage",
      "Salesperson",
      "Requirements",
      "Closed deal value",
      "Closing date",
      "Lost reason",
      "Created",
      "Updated",
    ],
    rows.map((lead) => [
      lead.code,
      lead.fullName,
      lead.phoneNormalized,
      lead.email,
      lead.city,
      lead.preferredLocation,
      lead.minBudget,
      lead.maxBudget,
      PROPERTY_TYPE_LABELS[lead.propertyType],
      PURCHASE_TIMELINE_LABELS[lead.purchaseTimeline],
      lead.source.name,
      LEAD_STAGE_LABELS[lead.stage],
      lead.assignedTo?.name,
      lead.requirements,
      lead.closedDealValue,
      date(lead.closingDate),
      lead.lostReason,
      date(lead.createdAt),
      date(lead.updatedAt),
    ]),
  );
}

async function findLead(tx: Tx, id: string) {
  const row = await tx.lead.findUnique({ where: { id }, include: leadInclude });
  if (!row) throw notFound("Lead");
  return toLead(row);
}

export async function getLeadDetail(id: string): Promise<LeadDetail> {
  const lead = await findLead(db, id);
  const [notes, links, followUps, visits] = await Promise.all([
    db.note.findMany({
      where: { leadId: id },
      include: { author: { select: personSelect } },
      orderBy: { createdAt: "desc" },
    }),
    db.leadProperty.findMany({
      where: { leadId: id },
      include: { property: { include: propertyInclude } },
      orderBy: { createdAt: "desc" },
    }),
    db.followUp.findMany({
      where: { leadId: id },
      include: followUpInclude,
      orderBy: { dueAt: "desc" },
    }),
    db.siteVisit.findMany({
      where: { leadId: id },
      include: visitInclude,
      orderBy: { startAt: "desc" },
    }),
  ]);
  return {
    ...lead,
    notes: notes.map(toNote),
    properties: links.map((link) => ({
      ...toProperty(link.property),
      linkedAt: link.createdAt.toISOString(),
    })),
    followUps: followUps.map((row) => toFollowUp(row)),
    siteVisits: visits.map(toSiteVisit),
  };
}

function toPhone(value: string): string {
  const phone = normalizePhone(value);
  if (!phone) {
    throw new AppError("INVALID_PHONE", INVALID_PHONE_MESSAGE, { phone: INVALID_PHONE_MESSAGE });
  }
  return phone;
}

/** BR-03: one lead per normalised phone, archived leads included. */
async function assertPhoneFree(tx: Tx, phoneNormalized: string, exceptId?: string): Promise<void> {
  const existing = await tx.lead.findUnique({ where: { phoneNormalized } });
  if (!existing || existing.id === exceptId) return;
  const archived = existing.archivedAt !== null;
  const message = `${existing.fullName} (${existing.code}) already has this phone number${
    archived ? " and is archived" : ""
  }.`;
  throw new AppError(
    "DUPLICATE_PHONE",
    message,
    { phone: message },
    { existingLeadId: existing.id, existingLeadName: existing.fullName, archived },
  );
}

async function requireSource(tx: Tx, id: string) {
  const source = await tx.leadSource.findUnique({ where: { id } });
  if (!source) throw invalid({ sourceId: "This lead source does not exist" });
  if (!source.isActive) throw invalid({ sourceId: `${source.name} is inactive` });
  return source;
}

/** A concurrent insert can pass the check above; report it as a duplicate too. */
async function withPhoneGuard<T>(
  phoneNormalized: string | undefined,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (phoneNormalized && isUniqueViolation(error)) await assertPhoneFree(db, phoneNormalized);
    throw error;
  }
}

export async function createLead(input: LeadCreateInput) {
  const { notes, ...data } = parse(leadCreateSchema, input);
  const phoneNormalized = toPhone(data.phone);
  return withPhoneGuard(phoneNormalized, () =>
    db.$transaction(async (tx) => {
      await assertPhoneFree(tx, phoneNormalized);
      const source = await requireSource(tx, data.sourceId);
      const assignee = data.assignedToId ? await requireAssignee(tx, data.assignedToId) : null;
      const lead = await tx.lead.create({
        data: { ...data, phoneNormalized, code: await nextCode(tx, "lead") },
      });
      await logActivity(tx, lead.id, "LEAD_CREATED", `Lead created from ${source.name}`, {
        sourceId: source.id,
      });
      if (assignee) {
        await logActivity(tx, lead.id, "SALESPERSON_ASSIGNED", `Assigned to ${assignee.name}`, {
          toId: assignee.id,
          toName: assignee.name,
        });
      }
      if (notes) {
        const note = await tx.note.create({ data: { leadId: lead.id, body: notes } });
        await logActivity(tx, lead.id, "NOTE_ADDED", "Note added", { noteId: note.id });
      }
      return findLead(tx, lead.id);
    }),
  );
}

export async function updateLead(id: string, input: LeadUpdateInput) {
  const data = parse(leadUpdateSchema, input);
  const phoneNormalized = data.phone === undefined ? undefined : toPhone(data.phone);
  return withPhoneGuard(phoneNormalized, () =>
    db.$transaction(async (tx) => {
      const current = await requireLead(tx, id);
      const min = data.minBudget === undefined ? current.minBudget : data.minBudget;
      const max = data.maxBudget === undefined ? current.maxBudget : data.maxBudget;
      if (min != null && max != null && min > max) throw invalid({ maxBudget: BUDGET_MESSAGE });

      const changed = Object.entries(data)
        .filter(
          ([key, value]) => value !== undefined && current[key as keyof typeof data] !== value,
        )
        .map(([key]) => key);
      if (changed.length === 0) return findLead(tx, id);

      if (phoneNormalized) await assertPhoneFree(tx, phoneNormalized, id);
      if (changed.includes("sourceId") && data.sourceId) await requireSource(tx, data.sourceId);
      const reassigned = changed.includes("assignedToId");
      const assignee =
        reassigned && data.assignedToId ? await requireAssignee(tx, data.assignedToId) : null;

      await tx.lead.update({ where: { id }, data: { ...data, phoneNormalized } });
      if (reassigned) {
        await logActivity(
          tx,
          id,
          "SALESPERSON_ASSIGNED",
          assignee ? `Assigned to ${assignee.name}` : "Salesperson removed",
          {
            fromId: current.assignedToId,
            toId: assignee?.id ?? null,
            toName: assignee?.name ?? null,
          },
        );
      }
      const fields = changed.filter((key) => key !== "assignedToId");
      if (fields.length > 0) {
        await logActivity(tx, id, "LEAD_UPDATED", "Lead details updated", { fields });
      }
      return findLead(tx, id);
    }),
  );
}

export async function setLeadArchived(id: string, archive: boolean) {
  return db.$transaction(async (tx) => {
    const lead = await requireLead(tx, id);
    if ((lead.archivedAt !== null) === archive) {
      throw invalidState(archive ? "This lead is already archived." : "This lead is not archived.");
    }
    await tx.lead.update({ where: { id }, data: { archivedAt: archive ? new Date() : null } });
    await logActivity(
      tx,
      id,
      archive ? "LEAD_ARCHIVED" : "LEAD_RESTORED",
      archive ? "Lead archived" : "Lead restored",
    );
    return findLead(tx, id);
  });
}

export async function changeStage(id: string, input: StageChangeInput, now = new Date()) {
  const data = parse(stageChangeSchema, input);
  if (data.stage === "CLOSED_WON" && data.closingDate && data.closingDate > istDate(now)) {
    throw invalid({ closingDate: "The closing date cannot be in the future" });
  }
  const won = data.stage === "CLOSED_WON";
  const lost = data.stage === "CLOSED_LOST";
  const closingDate = won && data.closingDate ? istStartOfDay(data.closingDate) : null;
  const closedDealValue = won ? (data.closedDealValue ?? null) : null;
  const lostReason = lost ? (data.lostReason ?? null) : null;

  return db.$transaction(async (tx) => {
    const lead = await requireActiveLead(tx, id);
    const moved = lead.stage !== data.stage;
    const edited =
      lead.closedDealValue !== closedDealValue ||
      lead.closingDate?.getTime() !== closingDate?.getTime() ||
      lead.lostReason !== lostReason;
    if (!moved && !edited) return findLead(tx, id);

    await tx.lead.update({
      where: { id },
      data: {
        stage: data.stage,
        closedDealValue,
        closingDate,
        lostReason,
        lostAt: lost ? (moved ? now : lead.lostAt) : null,
      },
    });
    // The history keeps closing details that are cleared or replaced (BR-10).
    const previous = {
      closedDealValue: lead.closedDealValue,
      closingDate: lead.closingDate?.toISOString() ?? null,
      lostReason: lead.lostReason,
    };
    if (moved) {
      await logActivity(
        tx,
        id,
        "STAGE_CHANGED",
        `Stage changed from ${LEAD_STAGE_LABELS[lead.stage]} to ${LEAD_STAGE_LABELS[data.stage]}`,
        { from: lead.stage, to: data.stage, previous },
      );
      if (won) {
        await logActivity(tx, id, "DEAL_CLOSED_WON", "Deal closed won", {
          closedDealValue,
          closingDate: data.closingDate ?? null,
        });
      }
      if (lost) {
        await logActivity(tx, id, "DEAL_CLOSED_LOST", "Deal closed lost", { lostReason });
      }
    } else {
      await logActivity(tx, id, "LEAD_UPDATED", "Closing details updated", { previous });
    }
    return findLead(tx, id);
  });
}

export async function listActivities(leadId: string, page: number, pageSize: number) {
  await requireLead(db, leadId);
  const [rows, total] = await Promise.all([
    db.activity.findMany({
      where: { leadId },
      include: { actor: { select: personSelect } },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.activity.count({ where: { leadId } }),
  ]);
  return { items: rows.map(toActivity), meta: pageMeta(page, pageSize, total) };
}

export async function addNote(leadId: string, input: unknown) {
  const data = parse(noteCreateSchema, input);
  return db.$transaction(async (tx) => {
    await requireLead(tx, leadId);
    if (data.authorId && !(await tx.salesperson.findUnique({ where: { id: data.authorId } }))) {
      throw invalid({ authorId: "This salesperson does not exist" });
    }
    const note = await tx.note.create({
      data: { leadId, body: data.body, authorId: data.authorId ?? null },
      include: { author: { select: personSelect } },
    });
    await logActivity(tx, leadId, "NOTE_ADDED", "Note added", { noteId: note.id }, data.authorId);
    return toNote(note);
  });
}

export async function linkProperty(leadId: string, propertyId: string) {
  return db.$transaction(async (tx) => {
    await requireActiveLead(tx, leadId);
    const property = await tx.property.findUnique({ where: { id: propertyId } });
    if (!property) throw notFound("Property");
    if (property.archivedAt) throw invalidState("This property is archived.");
    const existing = await tx.leadProperty.findUnique({
      where: { leadId_propertyId: { leadId, propertyId } },
    });
    if (existing) throw invalidState("This property is already linked to the lead.");
    const link = await tx.leadProperty.create({ data: { leadId, propertyId } });
    await logActivity(tx, leadId, "PROPERTY_LINKED", `Linked property ${property.name}`, {
      propertyId,
    });
    return { leadId, propertyId, linkedAt: link.createdAt.toISOString() };
  });
}

export async function unlinkProperty(leadId: string, propertyId: string): Promise<void> {
  await db.$transaction(async (tx) => {
    const link = await tx.leadProperty.findUnique({
      where: { leadId_propertyId: { leadId, propertyId } },
      include: { property: true },
    });
    if (!link) throw notFound("Property link");
    await tx.leadProperty.delete({ where: { id: link.id } });
    await logActivity(tx, leadId, "PROPERTY_UNLINKED", `Removed property ${link.property.name}`, {
      propertyId,
    });
  });
}
