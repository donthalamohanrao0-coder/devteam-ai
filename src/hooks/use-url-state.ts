"use client";

import { useCallback, useMemo, useOptimistic, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Updates = Record<string, string | number | readonly string[] | null | undefined>;

/** Keep filters, sort and page in the URL so views survive refresh and can be linked. */
export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams().toString();
  // Controls reflect a change at once, before the navigation commits.
  const [search, setSearch] = useOptimistic(current);
  const [, startTransition] = useTransition();
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const update = useCallback(
    (updates: Updates) => {
      const next = new URLSearchParams(search);
      for (const [key, value] of Object.entries(updates)) {
        next.delete(key);
        if (value === null || value === undefined || value === "") continue;
        if (typeof value === "object") value.forEach((item) => next.append(key, item));
        else next.set(key, String(value));
      }
      const query = next.toString();
      startTransition(() => {
        setSearch(query);
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [search, pathname, router, setSearch],
  );

  return { params, update };
}
