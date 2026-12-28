"use client";

import { ErrorState } from "@/components/shared/states";

export default function CrmError({ retry }: { error: Error; retry: () => void }) {
  return <ErrorState message="This page could not be displayed." onRetry={() => retry()} />;
}
