"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface UseFullscreenOptions {
  /** Called on Escape before exiting; return `true` if it handled the key (e.g. closed a popup). */
  onEscape?: () => boolean;
  /** Text for the polite live region when the mode changes. */
  messages?: { opened: string; closed: string };
}

/**
 * CSS-overlay full-screen state for a modal region (works on iOS Safari, unlike the Fullscreen API).
 * Locks page scroll, traps focus, exits on Escape and returns focus to whatever opened it.
 * Escape is never stopped, so the global triple-Escape quick exit keeps working.
 */
export function useFullscreen<T extends HTMLElement = HTMLDivElement>({
  onEscape,
  messages,
}: UseFullscreenOptions = {}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const containerRef = useRef<T>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const latest = useRef({ onEscape, messages });

  useEffect(() => {
    latest.current = { onEscape, messages };
  });

  const enter = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      returnFocus.current = document.activeElement;
    }
    setIsFullscreen(true);
    setAnnouncement(latest.current.messages?.opened ?? "");
  }, []);

  const exit = useCallback(() => {
    setIsFullscreen(false);
    setAnnouncement(latest.current.messages?.closed ?? "");
  }, []);

  const toggle = useCallback(() => {
    if (isFullscreen) exit();
    else enter();
  }, [isFullscreen, enter, exit]);

  useEffect(() => {
    if (!isFullscreen) return;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const scrollY = window.scrollY;
    body.style.overflow = "hidden";
    containerRef.current?.focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      const container = containerRef.current;
      if (!container) return;
      if (event.key === "Escape") {
        if (!latest.current.onEscape?.()) exit();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => !el.closest("[inert], [aria-hidden='true']"));
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const outside = !(active instanceof Node) || !container.contains(active);
      if (
        event.shiftKey &&
        (outside || active === first || active === container)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      body.style.overflow = previousOverflow;
      if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
      // The opener may have unmounted (e.g. after switching to the list view).
      const target = returnFocus.current;
      returnFocus.current = null;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [isFullscreen, exit]);

  return { isFullscreen, enter, exit, toggle, containerRef, announcement };
}
