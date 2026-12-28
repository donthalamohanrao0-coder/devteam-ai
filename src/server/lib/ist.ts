/** Asia/Kolkata calendar arithmetic. IST is UTC+05:30 all year, with no daylight saving. */
import type { DateRangePreset } from "@/types/enums";

const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;

/** IST calendar date (YYYY-MM-DD) of an instant. */
export function istDate(instant: Date): string {
  return new Date(instant.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** IST month (YYYY-MM) of an instant. */
export function istMonth(instant: Date): string {
  return istDate(instant).slice(0, 7);
}

/** The UTC instant of 00:00 IST on a calendar date. */
export function istStartOfDay(date: string): Date {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) - IST_OFFSET_MS);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function addMonths(month: string, months: number): string {
  const [year, value] = month.split("-").map(Number);
  return new Date(Date.UTC(year!, value! - 1 + months, 1)).toISOString().slice(0, 7);
}

/** Half-open instant interval covering inclusive IST dates: gte start, lt end. */
export function istInterval(from: string, to: string): { gte: Date; lt: Date } {
  return { gte: istStartOfDay(from), lt: istStartOfDay(addDays(to, 1)) };
}

export function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export interface DateRange {
  preset: DateRangePreset;
  from: string;
  to: string;
}

export function resolveRange(
  query: { range?: DateRangePreset; from?: string; to?: string },
  now: Date,
): DateRange {
  const today = istDate(now);
  const preset = query.range ?? (query.from || query.to ? "custom" : "30d");
  switch (preset) {
    case "today":
      return { preset, from: today, to: today };
    case "7d":
      return { preset, from: addDays(today, -6), to: today };
    case "30d":
      return { preset, from: addDays(today, -29), to: today };
    case "month":
      return { preset, from: `${today.slice(0, 7)}-01`, to: today };
    case "custom": {
      const to = query.to ?? today;
      return { preset, from: query.from ?? addDays(to, -29), to };
    }
  }
}
