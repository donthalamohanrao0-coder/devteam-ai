import type { Metadata } from "next";
import { DashboardView } from "@/components/features/dashboard/dashboard-view";

export const metadata: Metadata = { title: "Overview | UrbanNest CRM" };

export default function Page() {
  return <DashboardView />;
}
