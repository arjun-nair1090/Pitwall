"use client";

import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/lib/apiError";
import type { LatestResult } from "@/lib/latestResult";

export type LatestState =
  | { status: "loading" }
  | { status: "ready"; data: LatestResult }
  | { status: "error"; message: string; empty: boolean };

// The landing page reads the latest race twice (the race tower and the calls to action), so the
// request is shared while it is fresh. A failed one is forgotten, so "Try again" really retries.
const FRESH_MS = 5 * 60 * 1000;
let shared: { at: number; request: Promise<LatestResult> } | null = null;

export function clearLatestResultCache() {
  shared = null;
}

function loadLatest(force: boolean): Promise<LatestResult> {
  if (!force && shared && Date.now() - shared.at < FRESH_MS) return shared.request;
  const request = axios.get<LatestResult>("/api/v1/races/latest-result").then((res) => res.data);
  const entry = { at: Date.now(), request };
  shared = entry;
  request.catch(() => {
    if (shared === entry) shared = null;
  });
  return request;
}

export function useLatestResult(): LatestState & { retry: () => void } {
  const [state, setState] = useState<LatestState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    loadLatest(attempt > 0)
      .then((data) => live && setState({ status: "ready", data }))
      .catch((err) => {
        if (!live) return;
        const empty = err?.response?.status === 404;
        setState({
          status: "error",
          empty,
          message: empty
            ? "No race has been classified yet this season."
            : getApiErrorMessage(err, "Couldn't load the latest race. Check your connection and try again."),
        });
      });
    return () => { live = false; };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
