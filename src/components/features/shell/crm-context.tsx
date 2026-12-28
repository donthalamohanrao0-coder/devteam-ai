"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { ErrorState, TableSkeleton } from "@/components/shared/states";
import type { SelectOption } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { formatBudget, formatRupees } from "@/lib/format";
import type { AgencySettings, LeadSource, Salesperson } from "@/types";

type CrmContextValue = {
  settings: AgencySettings;
  salespeople: Salesperson[];
  sources: LeadSource[];
};

const CrmContext = createContext<CrmContextValue | null>(null);

/** Reference data shared by every page: settings, team and lead sources. */
export function CrmProvider({ children }: { children: ReactNode }) {
  const settings = useApi<AgencySettings>("/api/settings");
  const team = useApi<Salesperson[]>("/api/team");
  const sources = useApi<LeadSource[]>("/api/lead-sources");

  const value = useMemo(
    () =>
      settings.data && team.data && sources.data
        ? { settings: settings.data, salespeople: team.data, sources: sources.data }
        : null,
    [settings.data, team.data, sources.data],
  );

  if (!value) {
    const error = settings.error ?? team.error ?? sources.error;
    if (!error) return <TableSkeleton />;
    return (
      <ErrorState
        message={error.message}
        onRetry={() => {
          settings.reload();
          team.reload();
          sources.reload();
        }}
      />
    );
  }
  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const context = useContext(CrmContext);
  if (!context) throw new Error("useCrm must be used inside CrmProvider");
  return context;
}

/** Rupee formatting that follows the display preference saved in Settings. */
export function useMoney() {
  const style = useCrm().settings.currencyStyle === "FULL" ? "full" : "compact";
  return useMemo(
    () => ({
      money: (amount: number | null | undefined) => formatRupees(amount, style),
      budget: (min: number | null | undefined, max: number | null | undefined) =>
        formatBudget(min, max, style),
    }),
    [style],
  );
}

/**
 * Options for assignment dropdowns. Inactive people cannot take new work, so only
 * the current holder is kept when inactive.
 */
export function useAssigneeOptions(currentId?: string | null): SelectOption[] {
  return useCrm()
    .salespeople.filter((person) => person.isActive || person.id === currentId)
    .map((person) => ({
      value: person.id,
      label: person.isActive ? person.name : `${person.name} (inactive)`,
    }));
}

export function useSalespersonFilterOptions(): SelectOption[] {
  return useCrm().salespeople.map((person) => ({ value: person.id, label: person.name }));
}
