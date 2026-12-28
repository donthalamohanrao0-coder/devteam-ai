import type { Prisma } from "@/generated/prisma/client";
import type {
  Activity,
  ActivityWithLead,
  FollowUp,
  Lead,
  LeadRef,
  Note,
  Property,
  SalespersonRef,
  SiteVisit,
} from "@/types/entities";

export const personSelect = { id: true, name: true, isActive: true } as const;

export const leadRefSelect = {
  id: true,
  code: true,
  fullName: true,
  phone: true,
  stage: true,
  archivedAt: true,
} as const;

export const leadInclude = {
  source: { select: { id: true, name: true } },
  assignedTo: { select: personSelect },
  followUps: {
    where: { status: "PENDING" },
    orderBy: { dueAt: "asc" },
    take: 1,
    select: { id: true, type: true, dueAt: true },
  },
} satisfies Prisma.LeadInclude;

export const followUpInclude = {
  lead: { select: leadRefSelect },
  assignedTo: { select: personSelect },
} satisfies Prisma.FollowUpInclude;

export const visitInclude = {
  lead: { select: leadRefSelect },
  assignedTo: { select: personSelect },
  property: { select: { id: true, code: true, name: true, location: true } },
} satisfies Prisma.SiteVisitInclude;

export const propertyInclude = {
  _count: { select: { leads: { where: { lead: { archivedAt: null } } } } },
} satisfies Prisma.PropertyInclude;

const iso = (value: Date | null) => value?.toISOString() ?? null;

export function toLeadRef(row: Prisma.LeadGetPayload<{ select: typeof leadRefSelect }>): LeadRef {
  return { ...row, archivedAt: iso(row.archivedAt) };
}

export function toLead(row: Prisma.LeadGetPayload<{ include: typeof leadInclude }>): Lead {
  const { followUps, ...lead } = row;
  const next = followUps[0];
  return {
    ...lead,
    closingDate: iso(lead.closingDate),
    lostAt: iso(lead.lostAt),
    archivedAt: iso(lead.archivedAt),
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    nextFollowUp: next ? { ...next, dueAt: next.dueAt.toISOString() } : null,
  };
}

export function toNote(
  row: Prisma.NoteGetPayload<{ include: { author: { select: typeof personSelect } } }>,
): Note {
  return {
    id: row.id,
    leadId: row.leadId,
    body: row.body,
    authorId: row.authorId,
    author: row.author,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toActivity(
  row: Prisma.ActivityGetPayload<{ include: { actor: { select: typeof personSelect } } }>,
): Activity {
  return {
    id: row.id,
    leadId: row.leadId,
    type: row.type,
    summary: row.summary,
    metadata: row.metadata as Record<string, unknown> | null,
    actor: row.actor as SalespersonRef | null,
    occurredAt: row.occurredAt.toISOString(),
  };
}

export function toActivityWithLead(
  row: Prisma.ActivityGetPayload<{
    include: {
      actor: { select: typeof personSelect };
      lead: { select: typeof leadRefSelect };
    };
  }>,
): ActivityWithLead {
  return { ...toActivity(row), lead: toLeadRef(row.lead) };
}

export function toFollowUp(
  row: Prisma.FollowUpGetPayload<{ include: typeof followUpInclude }>,
  now = new Date(),
): FollowUp {
  return {
    id: row.id,
    leadId: row.leadId,
    lead: toLeadRef(row.lead),
    assignedToId: row.assignedToId,
    assignedTo: row.assignedTo,
    type: row.type,
    dueAt: row.dueAt.toISOString(),
    status: row.status,
    isOverdue: row.status === "PENDING" && row.dueAt < now,
    notes: row.notes,
    completedAt: iso(row.completedAt),
    cancelledAt: iso(row.cancelledAt),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toSiteVisit(
  row: Prisma.SiteVisitGetPayload<{ include: typeof visitInclude }>,
): SiteVisit {
  return {
    id: row.id,
    leadId: row.leadId,
    lead: toLeadRef(row.lead),
    propertyId: row.propertyId,
    property: row.property,
    assignedToId: row.assignedToId,
    assignedTo: row.assignedTo,
    startAt: row.startAt.toISOString(),
    endAt: row.endAt.toISOString(),
    durationMinutes: Math.round((row.endAt.getTime() - row.startAt.getTime()) / 60_000),
    status: row.status,
    meetingDetails: row.meetingDetails,
    feedback: row.feedback,
    completedAt: iso(row.completedAt),
    cancelledAt: iso(row.cancelledAt),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toProperty(
  row: Prisma.PropertyGetPayload<{ include: typeof propertyInclude }>,
): Property {
  const { _count, amenities, ...property } = row;
  return {
    ...property,
    amenities: Array.isArray(amenities)
      ? amenities.filter((item): item is string => typeof item === "string")
      : [],
    interestedCount: _count.leads,
    archivedAt: iso(property.archivedAt),
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
  };
}
