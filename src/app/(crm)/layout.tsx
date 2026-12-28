import { Suspense, type ReactNode } from "react";
import { LeadDrawer } from "@/components/features/leads/lead-drawer";
import { PropertyDrawer } from "@/components/features/properties/property-drawer";
import { CrmProvider } from "@/components/features/shell/crm-context";
import { AppShell } from "@/components/shared/app-shell";
import { TableSkeleton } from "@/components/shared/states";

export default function CrmLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <CrmProvider>
        <Suspense fallback={<TableSkeleton />}>{children}</Suspense>
        <Suspense>
          <LeadDrawer />
          <PropertyDrawer />
        </Suspense>
      </CrmProvider>
    </AppShell>
  );
}
