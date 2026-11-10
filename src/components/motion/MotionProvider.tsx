"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Honors `prefers-reduced-motion`: transform animations are skipped, opacity fades remain. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
