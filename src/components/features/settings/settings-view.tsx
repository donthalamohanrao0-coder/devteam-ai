"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useCrm } from "@/components/features/shell/crm-context";
import { applyServerError, errorMap, errorText } from "@/components/features/shell/form";
import { ErrorSummary, FormField, FormSection } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { ActiveBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api-client";
import {
  leadSourceCreateSchema,
  settingsUpdateSchema,
  type SettingsUpdateInput,
} from "@/lib/validation";
import type { LeadSource } from "@/types";

export function SettingsView() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-3 xl:grid-cols-2">
        <AgencyForm />
        <LeadSources />
      </div>
    </>
  );
}

function AgencyForm() {
  const { settings } = useCrm();
  const [message, setMessage] = useState<string>();
  const form = useForm<SettingsUpdateInput>({
    resolver: zodResolver(settingsUpdateSchema, undefined, { raw: true }),
    defaultValues: {
      agencyName: settings.agencyName,
      email: settings.email,
      phone: settings.phone,
      address: settings.address,
      pageSize: settings.pageSize,
      currencyStyle: settings.currencyStyle,
    },
  });
  const { register } = form;
  const errors = form.formState.errors;

  const submit = form.handleSubmit(async (values) => {
    setMessage(undefined);
    try {
      await api.patch("/api/settings", values);
      toast.success("Settings saved");
    } catch (error) {
      setMessage(applyServerError(form, error));
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agency and display</CardTitle>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={submit} className="space-y-4">
          <ErrorSummary
            errors={errorMap(form)}
            message={message}
            focusKey={form.formState.submitCount}
          />
          <FormSection title="Contact details">
            <FormField
              id="agencyName"
              label="Agency name"
              required
              error={errors.agencyName?.message}
            >
              {(control) => <Input {...control} {...register("agencyName")} />}
            </FormField>
            <FormField id="email" label="Email" required error={errors.email?.message}>
              {(control) => <Input {...control} type="email" {...register("email")} />}
            </FormField>
            <FormField id="phone" label="Phone" required error={errors.phone?.message}>
              {(control) => <Input {...control} {...register("phone")} />}
            </FormField>
            <FormField id="address" label="Address" error={errors.address?.message}>
              {(control) => <Textarea {...control} rows={2} {...register("address")} />}
            </FormField>
          </FormSection>
          <FormSection title="Display">
            <FormField label="Currency">
              {(control) => <Input {...control} readOnly value="Indian Rupee (INR)" />}
            </FormField>
            <FormField label="Timezone">
              {(control) => <Input {...control} readOnly value="Asia/Kolkata (IST)" />}
            </FormField>
            <FormField
              id="currencyStyle"
              label="Rupee format"
              error={errors.currencyStyle?.message}
            >
              {(control) => (
                <Select
                  {...control}
                  options={[
                    { value: "COMPACT", label: "Compact (₹1.25 Cr)" },
                    { value: "FULL", label: "Full (₹1,25,00,000)" },
                  ]}
                  {...register("currencyStyle")}
                />
              )}
            </FormField>
            <FormField id="pageSize" label="Table rows per page" error={errors.pageSize?.message}>
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  min={5}
                  max={100}
                  {...register("pageSize", { valueAsNumber: true })}
                />
              )}
            </FormField>
          </FormSection>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function LeadSources() {
  const { sources } = useCrm();
  const ordered = [...sources].sort((a, b) => a.sortOrder - b.sortOrder);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      toast.success(done);
      return true;
    } catch (cause) {
      setError(errorText(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    const parsed = leadSourceCreateSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    if (await run(() => api.post("/api/lead-sources", { name }), "Lead source added")) setName("");
  }

  async function rename() {
    if (!editing) return;
    const ok = await run(
      () => api.patch(`/api/lead-sources/${editing.id}`, { name: editing.name }),
      "Lead source renamed",
    );
    if (ok) setEditing(null);
  }

  /** Renumber the whole list so ties in sortOrder cannot block a move. */
  function move(index: number, delta: number) {
    const next: LeadSource[] = [...ordered];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    void run(async () => {
      for (const [position, source] of next.entries()) {
        if (source.sortOrder !== position) {
          await api.patch(`/api/lead-sources/${source.id}`, { sortOrder: position });
        }
      }
    }, "Order updated");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lead sources</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <FormField label="New source" error={error} className="flex-1">
            {(control) => (
              <Input {...control} value={name} onChange={(event) => setName(event.target.value)} />
            )}
          </FormField>
          <Button type="submit" loading={busy}>
            Add
          </Button>
        </form>
        <ul className="divide-y divide-border">
          {ordered.map((source, index) => (
            <li key={source.id} className="flex flex-wrap items-center gap-2 py-2">
              {editing?.id === source.id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void rename();
                  }}
                >
                  <Input
                    autoFocus
                    aria-label={`New name for ${source.name}`}
                    value={editing.name}
                    onChange={(event) => setEditing({ id: source.id, name: event.target.value })}
                  />
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{source.name}</p>
                    <p className="text-xs text-muted-foreground">{source.leadCount} leads</p>
                  </div>
                  <ActiveBadge active={source.isActive} />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Move ${source.name} up`}
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Move ${source.name} down`}
                    disabled={busy || index === ordered.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing({ id: source.id, name: source.name })}
                  >
                    Rename
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () =>
                          api.patch(`/api/lead-sources/${source.id}`, {
                            isActive: !source.isActive,
                          }),
                        source.isActive ? "Source deactivated" : "Source activated",
                      )
                    }
                  >
                    {source.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
