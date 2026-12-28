"use client";

import { useState, type ReactNode } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { ErrorSummary } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api-client";

/** register() options for inputs whose empty value means "not provided". */
export const asNumber = {
  setValueAs: (value: unknown) =>
    value === "" || value === null || value === undefined ? null : Number(value),
};
export const asId = { setValueAs: (value: unknown) => value || null };

/** Flatten react-hook-form errors into { fieldId: message }. */
export function errorMap<T extends FieldValues>(form: UseFormReturn<T>) {
  return Object.fromEntries(
    Object.entries(form.formState.errors).map(([key, value]) => [
      key,
      (value as { message?: string } | undefined)?.message,
    ]),
  );
}

/** Put server field errors on the form; return a form-level message for the rest. */
export function applyServerError<T extends FieldValues>(form: UseFormReturn<T>, error: unknown) {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  const known = Object.keys(form.getValues());
  let matched = false;
  for (const [field, message] of Object.entries(error.fields)) {
    if (!known.includes(field)) continue;
    matched = true;
    form.setError(field as FieldPath<T>, { message });
  }
  return matched ? undefined : error.message;
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

/** Dialog containing one react-hook-form form with error summary and footer actions. */
export function FormDialog<T extends FieldValues>({
  title,
  description,
  submitLabel,
  form,
  onSubmit,
  onClose,
  notice,
  size = "md",
  children,
}: {
  title: string;
  description?: ReactNode;
  submitLabel: string;
  form: UseFormReturn<T>;
  /** Receives the raw values that passed the client schema. */
  onSubmit: (values: T) => Promise<void>;
  onClose: () => void;
  notice?: ReactNode;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}) {
  const [message, setMessage] = useState<string>();
  const { isSubmitting, submitCount } = form.formState;
  const formId = "dialog-form";

  const submit = form.handleSubmit(async (values) => {
    setMessage(undefined);
    try {
      await onSubmit(values as T);
    } catch (error) {
      setMessage(applyServerError(form, error));
    }
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      description={description}
      size={size}
      dismissible={!isSubmitting}
      footer={
        <>
          <Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="space-y-4">
        <ErrorSummary errors={errorMap(form)} message={message} focusKey={submitCount} />
        {notice}
        {children}
      </form>
    </Dialog>
  );
}
