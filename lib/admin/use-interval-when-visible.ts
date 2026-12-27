"use client";

import { useEffect } from "react";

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
  tick: () => void,
  intervalMs: number,
  options: VisibleIntervalOptions = {},
) {
  const { refreshOnVisible = true, refreshOnFocus = false } = options;

  useEffect(() => {
    let paused = document.visibilityState === "hidden";

    const runIfActive = () => {
      if (!paused) tick();
    };

    const onVisibility = () => {
      const wasPaused = paused;
      paused = document.visibilityState === "hidden";
      if (refreshOnVisible && wasPaused && !paused) {
        tick();
      }
    };

    const onFocus = () => {
      if (refreshOnFocus && !paused) tick();
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (refreshOnFocus) {
      window.addEventListener("focus", onFocus);
    }

    const boot = window.setTimeout(runIfActive, 0);
    const id = window.setInterval(runIfActive, intervalMs);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (refreshOnFocus) {
        window.removeEventListener("focus", onFocus);
      }
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, [tick, intervalMs, refreshOnFocus, refreshOnVisible]);
}