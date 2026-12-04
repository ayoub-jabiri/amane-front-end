"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch, AdminApiError, queryString } from "@/lib/admin/api";
import type { PageMeta } from "@/lib/admin/types";

interface Settled<T, M> {
  key: string;
  data?: T;
  meta?: M;
  error?: AdminApiError;
}

/**
 * GET a resource of the admin API and refetch when the path, the query or `reload()` changes.
 * `loading` is derived (the stored result belongs to another key), so no state is set synchronously in the effect;
 * the previous `data` stays available while a new page loads.
 */
export function useAdminQuery<T, M = PageMeta>(path: string, query?: Record<string, string | number | undefined | null>) {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T, M> | null>(null);
  const key = path + queryString(query) + "#" + version;

  useEffect(() => {
    const controller = new AbortController();
    adminFetch<T, M>(path, { query, signal: controller.signal })
      .then((result) => setSettled((previous) => ({ key, data: result.data, meta: result.meta ?? previous?.meta })))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setSettled((previous) => ({ key, data: previous?.data, meta: previous?.meta, error: error instanceof AdminApiError ? error : new AdminApiError("network", 0) }));
      });
    return () => controller.abort();
    // `query` is covered by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const current = settled?.key === key;

  return {
    data: settled?.data,
    meta: settled?.meta,
    error: current ? settled?.error : undefined,
    loading: !current,
    reload,
  };
}
