import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Schematic outline of Morocco (including its southern provinces) in a 0–100 box. */
const MOROCCO_OUTLINE =
  "M78 6 L92 12 L96 24 L88 34 L84 46 L70 52 L58 60 L46 70 L36 80 L22 92 L8 96 L4 88 L12 76 L18 64 L24 56 L34 46 L46 36 L58 24 L68 14 Z";

interface MoroccoMapProps {
  title?: string;
  note?: string;
  className?: string;
  /** Overlay positioned with `left/top` percentages of the map box. */
  children: ReactNode;
}

/** Shared schematic map frame. Intentionally approximate: it orients, it does not locate. */
export function MoroccoMap({ title, note, className, children }: MoroccoMapProps) {
  return (
    <figure className={cn("rounded-card bg-surface p-5 sm:p-6", className)}>
      {title ? <figcaption className="text-sm font-bold text-navy">{title}</figcaption> : null}
      <div dir="ltr" className="relative mx-auto mt-4 aspect-[4/3] w-full max-w-md">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
          <path d={MOROCCO_OUTLINE} className="fill-white stroke-border" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
        </svg>
        {children}
      </div>
      {note ? <p className="mt-4 text-xs leading-6">{note}</p> : null}
    </figure>
  );
}
