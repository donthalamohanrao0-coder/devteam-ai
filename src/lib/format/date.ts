/** Dates are stored in UTC and always shown in India time, whatever the browser timezone. */
export const TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

type DateInput = string | Date;

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
// en-CA yields YYYY-MM-DD
const keyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatDate(value: DateInput | null | undefined) {
  return value ? dateFormat.format(new Date(value)) : "—";
}

export function formatTime(value: DateInput | null | undefined) {
  return value ? timeFormat.format(new Date(value)) : "—";
}

export function formatDateTime(value: DateInput | null | undefined) {
  return value ? `${formatDate(value)}, ${formatTime(value)}` : "—";
}

/** IST calendar date as YYYY-MM-DD, for date inputs and grouping. */
export function istDateKey(value: DateInput = new Date()) {
  return keyFormat.format(new Date(value));
}

/** IST value for <input type="datetime-local">. */
export function toDateTimeInput(value: DateInput) {
  return `${istDateKey(value)}T${clockFormat.format(new Date(value))}`;
}

/** Read a datetime-local value as India time and return a UTC ISO string. */
export function istInputToIso(value: string) {
  return new Date(`${value}:00${IST_OFFSET}`).toISOString();
}
