"use client";

import { useEffect, useEffectEvent } from "react";

type VisibleIntervalOptions = {
  /** Run once when the tab becomes visible again (and on mount while visible). */
  refreshOnVisible?: boolean;
  /** Also run when the window gains focus. */
  refreshOnFocus?: boolean;
};

/**
 * Runs `tick` on an interval only while the document is visible.
 * Pauses timers in background tabs to avoid waking the database.
 */
export function useIntervalWhenVisible(
  tick: () => unknown,
  intervalMs: number,
  options: VisibleIntervalOptions = {},
) {
  const { refreshOnVisible = true, refreshOnFocus = false } = options;

  // Read the latest callback without restarting the timer after each state update.
  const poll = useEffectEvent(tick);

  useEffect(() => {
    let timer: number | undefined;
    let pending = false;
    let lastStart = -Infinity;

    const run = async () => {
      if (document.hidden || pending) return;
      pending = true;
      lastStart = performance.now();
      try {
        await poll();
      } catch (error) {
        console.error("Admin refresh failed", error);
      } finally {
        pending = false;
      }
    };

    const schedule = (immediate: boolean) => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      // Focus and visibilitychange often arrive together when restoring a tab.
      const refresh = immediate && performance.now() - lastStart >= 500;
      timer = window.setTimeout(() => {
        if (document.hidden) return;
        void run();
        schedule(false);
      }, refresh ? 0 : intervalMs);
    };

    const onVisibility = () => schedule(refreshOnVisible);
    const onFocus = () => {
      if (!document.hidden && performance.now() - lastStart >= 500) schedule(true);
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (refreshOnFocus) window.addEventListener("focus", onFocus);
    schedule(true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [intervalMs, refreshOnFocus, refreshOnVisible]);
}
