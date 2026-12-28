import type { Metadata } from "next";
import { ReportsView } from "@/components/features/reports/reports-view";

export const metadata: Metadata = { title: "Reports | UrbanNest CRM" };

export default function Page() {
  return <ReportsView />;
}
