"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type CalendarEvent = {
  id: string;
  /** IST calendar date, YYYY-MM-DD. */
  date: string;
  /** For example "10:30 AM". */
  time: string;
  title: string;
  status?: "SCHEDULED" | "COMPLETED" | "CANCELLED";
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS_CLASSES = {
  SCHEDULED: "bg-accent text-accent-foreground",
  COMPLETED: "bg-success-soft text-success-text",
  CANCELLED: "bg-secondary text-muted-foreground line-through",
};
const MAX_PER_DAY = 3;

/** Date keys are handled as UTC midnights so the browser timezone cannot shift days. */
function utc(key: string) {
  return new Date(`${key}T00:00:00Z`);
}

function format(key: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...options }).format(utc(key));
}

function todayInIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function shiftMonth(month: string, delta: number) {
  const date = utc(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

/** All day keys of the Monday-first weeks covering the month. Exported for fetching. */
export function calendarDays(month: string): string[] {
  const start = utc(`${month}-01`);
  start.setUTCDate(1 - ((start.getUTCDay() + 6) % 7));
  const days: string[] = [];
  const cursor = new Date(start);
  do {
    for (let index = 0; index < 7; index++) {
      days.push(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  } while (cursor.toISOString().slice(0, 7) === month);
  return days;
}

/** Month grid on wider screens, day-by-day agenda below 768px. */
export function MonthCalendar({
  month,
  onMonthChange,
  events,
  onSelectEvent,
}: {
  /** YYYY-MM. */
  month: string;
  onMonthChange: (month: string) => void;
  events: readonly CalendarEvent[];
  onSelectEvent: (id: string) => void;
}) {
  const today = todayInIndia();
  const days = calendarDays(month);
  const title = format(`${month}-01`, { month: "long", year: "numeric" });
  const byDay = new Map<string, CalendarEvent[]>();
  for (const event of events) byDay.set(event.date, [...(byDay.get(event.date) ?? []), event]);
  const agenda = days.filter((day) => day.startsWith(month) && byDay.has(day));

  function eventButton(event: CalendarEvent) {
    return (
      <button
        key={event.id}
        type="button"
        onClick={() => onSelectEvent(event.id)}
        title={`${event.time} ${event.title}`}
        className={cn(
          "relative block w-full truncate rounded px-1.5 py-0.5 text-left text-xs",
          STATUS_CLASSES[event.status ?? "SCHEDULED"],
        )}
      >
        {/* Time and title stack in the narrow 768-1023px cells so both stay readable. */}
        <span className="font-medium md:max-lg:block">{event.time}</span>{" "}
        <span className="md:max-lg:block md:max-lg:truncate">{event.title}</span>
        {event.status && event.status !== "SCHEDULED" ? (
          <span className="sr-only">, {event.status.toLowerCase()}</span>
        ) : null}
      </button>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <h2 aria-live="polite" className="mr-auto text-sm font-semibold">
          {title}
        </h2>
        <Button variant="secondary" size="sm" onClick={() => onMonthChange(today.slice(0, 7))}>
          Today
        </Button>
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      <div className="hidden md:block">
        <div aria-hidden className="grid grid-cols-7 border-b border-border bg-[#f9fafb]">
          {WEEKDAYS.map((day) => (
            <div key={day} className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>
        <ul className="grid grid-cols-7">
          {days.map((day) => {
            const list = byDay.get(day) ?? [];
            const inMonth = day.startsWith(month);
            return (
              <li
                key={day}
                className={cn(
                  "min-h-28 min-w-0 space-y-1 border-r border-b border-border p-1.5 [&:nth-child(7n)]:border-r-0",
                  !inMonth && "bg-background",
                )}
              >
                <p
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    !inMonth && "text-muted-foreground",
                    day === today && "bg-primary font-semibold text-primary-foreground",
                  )}
                >
                  <span aria-hidden>{Number(day.slice(8))}</span>
                  <span className="sr-only">
                    {format(day, { day: "numeric", month: "long", weekday: "long" })}
                    {day === today ? ", today" : ""}
                  </span>
                </p>
                {list.slice(0, MAX_PER_DAY).map(eventButton)}
                {list.length > MAX_PER_DAY ? (
                  <details>
                    <summary className="px-1.5 text-xs font-medium text-muted-foreground">
                      {list.length - MAX_PER_DAY} more
                    </summary>
                    <div className="space-y-1 pt-1">{list.slice(MAX_PER_DAY).map(eventButton)}</div>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {agenda.length === 0 ? (
          <li className="p-4 text-center text-muted-foreground">No visits this month.</li>
        ) : (
          agenda.map((day) => (
            <li key={day} className="space-y-1 p-3">
              <p className="text-xs font-semibold">
                {format(day, { weekday: "short", day: "numeric", month: "short" })}
                {day === today ? " (today)" : ""}
              </p>
              {byDay.get(day)?.map(eventButton)}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
