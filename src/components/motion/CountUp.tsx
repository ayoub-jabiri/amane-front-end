"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { pad2 } from "@/lib/utils";

/** Counts up to `value` (two-digit formatted) the first time it scrolls into view. */
export function CountUp({ value, duration = 1.2 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView || reduceMotion) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        node.textContent = pad2(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [inView, reduceMotion, value, duration]);

  // Server/initial render shows the final value, so it's correct without JS.
  return (
    <span ref={ref} className="tabular-nums">
      {pad2(value)}
    </span>
  );
}
