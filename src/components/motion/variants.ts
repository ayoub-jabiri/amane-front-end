import type { Transition, Variants } from "motion/react";

export const easeOutSoft: Transition["ease"] = [0.22, 1, 0.36, 1];

export const revealViewport = { once: true, amount: 0.2 } as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOutSoft } },
};

export const staggerContainer = (stagger = 0.08): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger } },
});
