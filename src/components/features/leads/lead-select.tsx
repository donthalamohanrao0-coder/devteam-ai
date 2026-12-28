"use client";

import { useState } from "react";
import { FormField } from "@/components/shared/form-field";
import { Input, Select } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useDebounced } from "@/hooks/use-debounced";
import { withQuery } from "@/lib/api-client";
import type { Lead } from "@/types";

/** Search-then-pick a customer. */
export function LeadSelect({
  error,
  onSelect,
}: {
  error?: string;
  onSelect: (lead: Lead | undefined) => void;
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Lead>();
  const q = useDebounced(search.trim());
  const { data } = useApi<Lead[]>(
    withQuery("/api/leads", { q, pageSize: 50, sort: "fullName", order: "asc" }),
  );
  const leads = data ?? [];
  const options =
    selected && !leads.some((lead) => lead.id === selected.id) ? [selected, ...leads] : leads;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Find customer">
        {(control) => (
          <Input
            {...control}
            type="search"
            placeholder="Name or phone"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        )}
      </FormField>
      <FormField id="leadId" label="Customer" required error={error}>
        {(control) => (
          <Select
            {...control}
            placeholder={data ? "Choose a customer" : "Loading…"}
            value={selected?.id ?? ""}
            onChange={(event) => {
              const lead = options.find((item) => item.id === event.target.value);
              setSelected(lead);
              onSelect(lead);
            }}
            options={options.map((lead) => ({
              value: lead.id,
              label: `${lead.fullName} (${lead.code})`,
            }))}
          />
        )}
      </FormField>
    </div>
  );
}
