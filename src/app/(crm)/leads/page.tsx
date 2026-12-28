import type { Metadata } from "next";
import { LeadsView } from "@/components/features/leads/leads-view";

export const metadata: Metadata = { title: "Leads | UrbanNest CRM" };

export default function Page() {
  return <LeadsView />;
}
