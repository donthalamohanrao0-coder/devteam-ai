import type { Metadata } from "next";
import { FollowUpsView } from "@/components/features/follow-ups/follow-ups-view";

export const metadata: Metadata = { title: "Follow-ups | UrbanNest CRM" };

export default function Page() {
  return <FollowUpsView />;
}
