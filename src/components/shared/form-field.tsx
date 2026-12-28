"use client";

import { CircleAlert } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type FieldControlProps = {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
  "aria-required": true | undefined;
};

export function FormField({
  label,
  error,
  hint,
  required = false,
  id,
  className,
  children,
}: {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  /** Set this (usually to the field name) so <ErrorSummary> links can target it. */
  id?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={fieldId}>
        {label}
        {required ? (
          <span aria-hidden className="ml-0.5 text-destructive-text">
            *
          </span>
        ) : null}
      </Label>
      {children({
        id: fieldId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": [errorId, hintId].filter(Boolean).join(" ") || undefined,
        "aria-required": required ? true : undefined,
      })}
      {error ? (
        <p id={errorId} className="flex items-center gap-1 text-xs text-destructive-text">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Lists all errors above a form and takes focus when `focusKey` changes
 * (pass react-hook-form's submitCount). Keys are field ids.
 */
export function ErrorSummary({
  errors,
  message,
  focusKey,
}: {
  errors: Record<string, string | undefined>;
  /** A form-level error, for example a server failure. */
  message?: ReactNode;
  focusKey?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const entries = Object.entries(errors).filter((entry): entry is [string, string] =>
    Boolean(entry[1]),
  );
  const visible = entries.length > 0 || Boolean(message);
  useEffect(() => {
    if (visible) ref.current?.focus();
  }, [focusKey, visible]);
  if (!visible) return null;
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="rounded-lg border border-destructive bg-destructive-soft px-3 py-2 text-[13px] text-destructive-text"
    >
      <div className="font-medium">{message ?? "Please fix the following:"}</div>
      {entries.length ? (
        <ul className="mt-1 list-disc pl-5">
          {entries.map(([field, text]) => (
            <li key={field}>
              <a
                href={`#${field}`}
                className="underline"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(field)?.focus();
                }}
              >
                {text}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function FormSection({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="mb-3 text-[13px] font-semibold">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
