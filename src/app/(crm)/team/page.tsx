import type { Metadata } from "next";
import { TeamView } from "@/components/features/team/team-view";

export const metadata: Metadata = { title: "Team | UrbanNest CRM" };

export default function Page() {
  return <TeamView />;
}
