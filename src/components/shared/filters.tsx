"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox, controlClasses, Select, type SelectOption } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

/** Debounced search box. */
export function SearchInput({
  value,
  onChange,
  label,
  placeholder,
  delay = 300,
  icon = true,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  delay?: number;
  /** Set false for text filters that are not searches, such as a price. */
  icon?: boolean;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  // Follow external changes (clear filters, URL navigation).
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onChangeRef.current(draft), delay);
    return () => window.clearTimeout(timer);
  }, [draft, value, delay]);

  return (
    <div className={cn("relative w-full sm:w-64", className)}>
      {icon ? (
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      ) : null}
      <input
        type="search"
        value={draft}
        aria-label={label}
        placeholder={placeholder ?? label}
        onChange={(event) => setDraft(event.target.value)}
        className={cn(controlClasses, "h-9", icon && "pl-9")}
      />
    </div>
  );
}

/** Multi-select filter rendered as a button with a checkbox panel. */
export function MultiSelectFilter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly SelectOption[];
  value: readonly string[];
  onChange: (value: string[]) => void;
}) {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={id}
        className={buttonVariants({ variant: "secondary" })}
      >
        {label}
        {value.length ? (
          <span className="rounded bg-accent px-1.5 text-xs text-accent-foreground tabular-nums">
            {value.length}
            <span className="sr-only"> selected</span>
          </span>
        ) : null}
        <ChevronDown aria-hidden />
      </button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="group"
        aria-label={label}
        onToggle={(event) => {
          const panel = panelRef.current;
          const trigger = triggerRef.current;
          if (event.newState !== "open" || !panel || !trigger) return;
          const rect = trigger.getBoundingClientRect();
          const left = Math.min(rect.left, window.innerWidth - panel.offsetWidth - 8);
          panel.style.left = `${Math.max(8, left)}px`;
          panel.style.top = `${rect.bottom + 4}px`;
          panel.querySelector("input")?.focus();
        }}
        className="fixed inset-auto m-0 max-h-72 w-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-overlay"
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm hover:bg-secondary"
          >
            <Checkbox
              checked={value.includes(option.value)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, option.value]
                    : value.filter((item) => item !== option.value),
                )
              }
            />
            {option.label}
          </label>
        ))}
        {value.length ? (
          <Button variant="link" size="sm" onClick={() => onChange([])}>
            Clear selection
          </Button>
        ) : null}
      </div>
    </>
  );
}

export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      <X aria-hidden />
      Clear filters
    </Button>
  );
}

export type DateRangeValue = {
  range: "today" | "7d" | "30d" | "month" | "custom";
  from?: string;
  to?: string;
};

const RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom range" },
];

/**
 * Matches the API's range/from/to. `onChange` fires with range "custom" as soon as it
 * is chosen: only request data once both `from` and `to` are set.
 */
export function DateRangeFilter({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        aria-label="Date range"
        className="w-40"
        options={RANGE_OPTIONS}
        value={value.range}
        onChange={(event) =>
          onChange({ ...value, range: event.target.value as DateRangeValue["range"] })
        }
      />
      {value.range === "custom" ? (
        <>
          <input
            type="date"
            aria-label="From date"
            className={cn(controlClasses, "h-9 w-40")}
            value={value.from ?? ""}
            max={value.to || undefined}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="date"
            aria-label="To date"
            className={cn(controlClasses, "h-9 w-40")}
            value={value.to ?? ""}
            min={value.from || undefined}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
          />
        </>
      ) : null}
    </div>
  );
}
