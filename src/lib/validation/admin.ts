import { z } from "zod";
import { CURRENCY_STYLES, DATE_RANGE_PRESETS, REPORT_TYPES } from "@/types/enums";
import { calendarDate, id, phoneField, requiredEmail, requiredText, searchQuery } from "./common";

const salespersonShape = {
  name: requiredText("Name"),
  email: requiredEmail,
  phone: phoneField,
  jobTitle: requiredText("Job title", 80),
};

export const salespersonCreateSchema = z.strictObject(salespersonShape);
export const salespersonUpdateSchema = z
  .strictObject({ ...salespersonShape, isActive: z.boolean() })
  .partial();
export const teamListQuerySchema = z.strictObject({ active: z.enum(["true", "false"]).optional() });

export const settingsUpdateSchema = z
  .strictObject({
    agencyName: requiredText("Agency name"),
    email: requiredEmail,
    phone: requiredText("Phone", 30),
    address: z.string().trim().max(300),
    pageSize: z.number().int().min(5, "At least 5 rows").max(100, "At most 100 rows"),
    currencyStyle: z.enum(CURRENCY_STYLES),
  })
  .partial();

export const leadSourceCreateSchema = z.strictObject({ name: requiredText("Name", 60) });
export const leadSourceUpdateSchema = z
  .strictObject({
    name: requiredText("Name", 60),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0).max(1000),
  })
  .partial();

const rangeShape = {
  range: z.enum(DATE_RANGE_PRESETS).optional(),
  from: calendarDate.optional(),
  to: calendarDate.optional(),
};

const MAX_SPAN_MS = 1830 * 86_400_000;

function checkRange(value: { range?: string; from?: string; to?: string }, ctx: z.RefinementCtx) {
  if (value.range === "custom") {
    if (!value.from)
      ctx.addIssue({ code: "custom", path: ["from"], message: "Choose a start date" });
    if (!value.to) ctx.addIssue({ code: "custom", path: ["to"], message: "Choose an end date" });
  }
  if (value.from && value.to && value.from > value.to) {
    ctx.addIssue({ code: "custom", path: ["to"], message: "Must not be before the start date" });
  } else if (
    value.from &&
    value.to &&
    Date.parse(value.to) - Date.parse(value.from) > MAX_SPAN_MS
  ) {
    ctx.addIssue({ code: "custom", path: ["to"], message: "Choose a range of five years or less" });
  }
}

export const dashboardQuerySchema = z.strictObject(rangeShape).superRefine(checkRange);

export const reportQuerySchema = z
  .strictObject({ type: z.enum(REPORT_TYPES), ...rangeShape })
  .superRefine(checkRange);

export const pipelineQuerySchema = z.strictObject({
  q: searchQuery,
  assignedToId: id.optional(),
});

export type SalespersonCreateInput = z.input<typeof salespersonCreateSchema>;
export type SalespersonUpdateInput = z.input<typeof salespersonUpdateSchema>;
export type SettingsUpdateInput = z.input<typeof settingsUpdateSchema>;
export type LeadSourceCreateInput = z.input<typeof leadSourceCreateSchema>;
export type LeadSourceUpdateInput = z.input<typeof leadSourceUpdateSchema>;
export type DashboardQuery = z.output<typeof dashboardQuerySchema>;
export type ReportQuery = z.output<typeof reportQuerySchema>;
