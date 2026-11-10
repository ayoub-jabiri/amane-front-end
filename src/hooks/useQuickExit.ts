"use client";

import { useCallback, useEffect, useRef } from "react";
import { QUICK_EXIT_ESC_PRESSES, QUICK_EXIT_URL, QUICK_EXIT_WINDOW_MS } from "@/lib/constants";

/**
 * Leaves the site immediately via `location.replace` (the current page is not kept in history).
 * Also triggers when Escape is pressed QUICK_EXIT_ESC_PRESSES times within QUICK_EXIT_WINDOW_MS.
 */
export function useQuickExit(url: string = QUICK_EXIT_URL) {
  const presses = useRef<number[]>([]);

  const exit = useCallback(() => {
    document.title = "";
    document.body.style.visibility = "hidden";
    window.location.replace(url);
  }, [url]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const now = event.timeStamp;
      presses.current = [...presses.current, now].filter((t) => now - t <= QUICK_EXIT_WINDOW_MS);
      if (presses.current.length >= QUICK_EXIT_ESC_PRESSES) exit();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exit]);

  return exit;
}
