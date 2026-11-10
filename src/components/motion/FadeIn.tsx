"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { easeOutSoft, revealViewport } from "@/components/motion/variants";

interface FadeInProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Vertical offset in px. */
  y?: number;
}

/** Fades and lifts its content into view once, when scrolled into the viewport. */
export function FadeIn({ children, className, delay = 0, y = 20 }: FadeInProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={revealViewport}
      transition={{ duration: 0.55, ease: easeOutSoft, delay }}
    >
      {children}
    </motion.div>
  );
}
