import type { Metadata } from "next";
import { SiteVisitsView } from "@/components/features/site-visits/site-visits-view";

export const metadata: Metadata = { title: "Site Visits | UrbanNest CRM" };

export default function Page() {
  return <SiteVisitsView />;
}
