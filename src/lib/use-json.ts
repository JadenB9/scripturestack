"use client";

import { useCallback, useEffect, useState } from "react";

const kept = new Map<string, Promise<unknown>>();

export function getJson<T>(url: string): Promise<T> {
  let hit = kept.get(url);
  if (!hit) {
    hit = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${r.status} from ${url}`);
      return r.json();
    });
    hit.catch(() => kept.delete(url));
    kept.set(url, hit);
  }
  return hit as Promise<T>;
}

/** Loads a URL once per visit. Pass null to wait. */
export function useJson<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; data?: T; failed?: boolean }>({ url: null });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!url) return;
    let current = true;
    getJson<T>(url).then(
      (data) => current && setState({ url, data }),
      () => current && setState({ url, failed: true }),
    );
    return () => {
      current = false;
    };
  }, [url, tries]);
  const retry = useCallback(() => {
    setState({ url: null });
    setTries((t) => t + 1);
  }, []);
  const here = state.url === url ? state : { url };
  return { data: "data" in here ? here.data : undefined, failed: "failed" in here && !!here.failed, retry };
}
