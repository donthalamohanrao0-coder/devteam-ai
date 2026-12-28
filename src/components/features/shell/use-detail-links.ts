"use client";

import { useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Detail drawers are addressed by ?lead= and ?property= on whichever page is open. */
function useDetailHref(key: "lead" | "property") {
  const pathname = usePathname();
  const params = useSearchParams();
  return useCallback(
    (id: string | null) => {
      const next = new URLSearchParams(params.toString());
      next.delete("lead");
      next.delete("property");
      if (id) next.set(key, id);
      const search = next.toString();
      return search ? `${pathname}?${search}` : pathname;
    },
    [key, params, pathname],
  );
}

export const useLeadHref = () => useDetailHref("lead");
export const usePropertyHref = () => useDetailHref("property");
