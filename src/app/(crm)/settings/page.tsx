import type { Metadata } from "next";
import { SettingsView } from "@/components/features/settings/settings-view";

export const metadata: Metadata = { title: "Settings | UrbanNest CRM" };

export default function Page() {
  return <SettingsView />;
}
