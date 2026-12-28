import { z } from "zod";
import { LEAD_STAGES, PROPERTY_TYPES, PURCHASE_TIMELINES } from "@/types/enums";
import {
  archivedQuery,
  calendarDate,
  id,
  money,
  multi,
  optionalEmail,
  optionalText,
  orderQuery,
  pageQuery,
  phoneField,
  requiredText,
  searchQuery,
} from "./common";

export const BUDGET_MESSAGE = "Must be at least the minimum budget";

const leadShape = {
  fullName: requiredText("Full name"),
  phone: phoneField,
  email: optionalEmail,
  city: requiredText("City", 80),
  preferredLocation: optionalText(120),
  minBudget: money.nullish(),
  maxBudget: money.nullish(),
  propertyType: z.enum(PROPERTY_TYPES, { error: "Choose a property type" }),
  purchaseTimeline: z.enum(PURCHASE_TIMELINES).optional(),
  sourceId: requiredText("Lead source", 64),
  assignedToId: id.nullish(),
  requirements: optionalText(2000),
};

function checkBudget(
  value: { minBudget?: number | null; maxBudget?: number | null },
  ctx: z.RefinementCtx,
) {
  if (value.minBudget != null && value.maxBudget != null && value.minBudget > value.maxBudget) {
    ctx.addIssue({ code: "custom", path: ["maxBudget"], message: BUDGET_MESSAGE });
  }
}

/** POST /api/leads. `notes` becomes the first note. New leads always start in stage NEW. */
export const leadCreateSchema = z
  .strictObject({ ...leadShape, notes: optionalText(2000) })
  .superRefine(checkBudget);

/** PATCH /api/leads/[id]. Stage changes go through /stage; notes through /notes. */
export const leadUpdateSchema = z.strictObject(leadShape).partial().superRefine(checkBudget);

export const stageChangeSchema = z
  .strictObject({
    stage: z.enum(LEAD_STAGES, { error: "Choose a stage" }),
    closedDealValue: money.nullish(),
    closingDate: calendarDate.nullish(),
    lostReason: optionalText(500),
  })
  .superRefine((value, ctx) => {
    if (value.stage === "CLOSED_WON") {
      if (!value.closedDealValue) {
        ctx.addIssue({
          code: "custom",
          path: ["closedDealValue"],
          message: "Enter a deal value above zero",
        });
      }
      if (!value.closingDate) {
        ctx.addIssue({ code: "custom", path: ["closingDate"], message: "Enter the closing date" });
      }
    }
    if (value.stage === "CLOSED_LOST" && !value.lostReason) {
      ctx.addIssue({
        code: "custom",
        path: ["lostReason"],
        message: "Enter why the deal was lost",
      });
    }
  });

export const LEAD_SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "fullName",
  "code",
  "maxBudget",
] as const;

export const leadListQuerySchema = z.strictObject({
  q: searchQuery,
  stage: multi(z.enum(LEAD_STAGES)),
  sourceId: multi(id),
  /** A salesperson id, or "unassigned". */
  assignedToId: multi(id),
  propertyType: multi(z.enum(PROPERTY_TYPES)),
  city: searchQuery,
  archived: archivedQuery,
  sort: z.enum(LEAD_SORT_FIELDS).optional(),
  order: orderQuery,
  ...pageQuery,
});

export const noteCreateSchema = z.strictObject({
  body: requiredText("Note", 2000),
  authorId: id.nullish(),
});

export const propertyLinkSchema = z.strictObject({ propertyId: id });

export const activityQuerySchema = z.strictObject({ ...pageQuery });

export type LeadCreateInput = z.input<typeof leadCreateSchema>;
export type LeadUpdateInput = z.input<typeof leadUpdateSchema>;
export type StageChangeInput = z.input<typeof stageChangeSchema>;
export type NoteCreateInput = z.input<typeof noteCreateSchema>;
export type LeadListQuery = z.output<typeof leadListQuerySchema>;
