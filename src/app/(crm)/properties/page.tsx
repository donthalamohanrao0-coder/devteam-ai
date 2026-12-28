import type { Metadata } from "next";
import { PropertiesView } from "@/components/features/properties/properties-view";

export const metadata: Metadata = { title: "Properties | UrbanNest CRM" };

export default function Page() {
  return <PropertiesView />;
}
