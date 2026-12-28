"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, dataStore, request } from "@/lib/api-client";

type State<T> = {
  url: string | null;
  data?: T;
  meta?: Record<string, unknown>;
  error?: ApiError;
};

/**
 * GET a resource. While a new URL or a reload is in flight the previous data stays
 * available, so tables do not flash. Pass null to skip.
 */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<State<T>>({ url: null });
  const [retries, setRetries] = useState(0);
  const writes = useSyncExternalStore(dataStore.subscribe, dataStore.getVersion, () => 0);
  const version = `${writes}.${retries}`;
  const key = url === null ? null : `${version}:${url}`;

  useEffect(() => {
    if (url === null) return;
    const controller = new AbortController();
    const current = `${version}:${url}`;
    request<T>(url, { signal: controller.signal })
      .then(({ data, meta }) => setState({ url: current, data, meta }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const apiError =
          error instanceof ApiError ? error : new ApiError("Something went wrong.", "UNKNOWN", 0);
        setState((previous) => ({ ...previous, url: current, error: apiError }));
      });
    return () => controller.abort();
  }, [url, version]);

  const isLoading = key !== null && state.url !== key;
  const reload = useCallback(() => setRetries((value) => value + 1), []);

  return {
    data: state.data,
    meta: state.meta,
    error: isLoading ? undefined : state.error,
    isLoading,
    reload,
  };
}
