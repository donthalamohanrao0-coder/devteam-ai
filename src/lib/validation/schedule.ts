import { z } from "zod";
import { FOLLOW_UP_STATUSES, FOLLOW_UP_TYPES, VISIT_STATUSES } from "@/types/enums";
import {
  calendarDate,
  id,
  isoDateTime,
  multi,
  optionalText,
  orderQuery,
  pageQuery,
} from "./common";

export const followUpCreateSchema = z.strictObject({
  leadId: id,
  assignedToId: id,
  type: z.enum(FOLLOW_UP_TYPES, { error: "Choose a category" }),
  dueAt: isoDateTime,
  notes: optionalText(2000),
});

export const followUpActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("update"),
    type: z.enum(FOLLOW_UP_TYPES).optional(),
    assignedToId: id.optional(),
    notes: optionalText(2000),
  }),
  z.strictObject({
    action: z.literal("reschedule"),
    dueAt: isoDateTime,
    notes: optionalText(2000),
  }),
  z.strictObject({ action: z.literal("complete"), notes: optionalText(2000) }),
  z.strictObject({ action: z.literal("cancel") }),
]);

export const followUpListQuerySchema = z.strictObject({
  view: z.enum(["today", "upcoming", "overdue", "completed"]).optional(),
  assignedToId: id.optional(),
  status: multi(z.enum(FOLLOW_UP_STATUSES)),
  leadId: id.optional(),
  order: orderQuery,
  ...pageQuery,
});

const duration = z.number().int().min(15, "At least 15 minutes").max(480, "At most 8 hours");

export const siteVisitCreateSchema = z.strictObject({
  leadId: id,
  propertyId: id,
  assignedToId: id,
  startAt: isoDateTime,
  durationMinutes: duration.default(60),
  meetingDetails: optionalText(2000),
});

export const siteVisitActionSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("update"),
    propertyId: id.optional(),
    assignedToId: id.optional(),
    meetingDetails: optionalText(2000),
    feedback: optionalText(2000),
  }),
  z.strictObject({
    action: z.literal("reschedule"),
    startAt: isoDateTime,
    durationMinutes: duration.optional(),
    meetingDetails: optionalText(2000),
  }),
  z.strictObject({ action: z.literal("complete"), feedback: optionalText(2000) }),
  z.strictObject({ action: z.literal("cancel") }),
]);

export const siteVisitListQuerySchema = z.strictObject({
  /** IST calendar dates, inclusive. */
  from: calendarDate.optional(),
  to: calendarDate.optional(),
  status: multi(z.enum(VISIT_STATUSES)),
  assignedToId: id.optional(),
  leadId: id.optional(),
  order: orderQuery,
  ...pageQuery,
});

export type FollowUpCreateInput = z.input<typeof followUpCreateSchema>;
export type FollowUpActionInput = z.input<typeof followUpActionSchema>;
export type FollowUpListQuery = z.output<typeof followUpListQuerySchema>;
export type SiteVisitCreateInput = z.input<typeof siteVisitCreateSchema>;
export type SiteVisitActionInput = z.input<typeof siteVisitActionSchema>;
export type SiteVisitListQuery = z.output<typeof siteVisitListQuerySchema>;
