import { z } from "zod";
import { INVALID_PHONE_MESSAGE, normalizePhone } from "./phone";

export const MAX_MONEY = 2_000_000_000;

export const requiredText = (label: string, max = 120) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

/** Trimmed text; an empty string becomes null. */
export const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .transform((value) => value || null)
    .nullish();

export const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((value) => value === "" || z.email().safeParse(value).success, "Enter a valid email")
  .transform((value) => value.toLowerCase() || null)
  .nullish();

export const requiredEmail = z
  .string()
  .trim()
  .max(200)
  .pipe(z.email("Enter a valid email"))
  .transform((value) => value.toLowerCase());

export const phoneField = requiredText("Phone", 30).refine(
  (value) => normalizePhone(value) !== null,
  { message: INVALID_PHONE_MESSAGE, params: { code: "INVALID_PHONE" } },
);

export const money = z
  .number({ error: "Enter an amount in whole rupees" })
  .int("Enter whole rupees")
  .min(0, "Cannot be negative")
  .max(MAX_MONEY, "Amount is too large");

export const id = z.string().trim().min(1, "Required").max(64);

export const isoDateTime = z.iso
  .datetime({ offset: true, error: "Enter a valid date and time" })
  .transform((value) => new Date(value));

export const calendarDate = z.iso.date("Enter a date as YYYY-MM-DD");

/** Query-string value that may repeat: ?stage=NEW&stage=CONTACTED */
export const multi = <T extends z.ZodType>(item: T) =>
  z.union([item.transform((value) => [value]), z.array(item)]).optional();

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const orderQuery = z.enum(["asc", "desc"]).optional();
export const archivedQuery = z.enum(["true", "false", "all"]).optional();
export const searchQuery = z.string().trim().max(100).optional();
