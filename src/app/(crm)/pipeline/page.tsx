import type { Metadata } from "next";
import { PipelineView } from "@/components/features/pipeline/pipeline-view";

export const metadata: Metadata = { title: "Pipeline | UrbanNest CRM" };

export default function Page() {
  return <PipelineView />;
}
