"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface PillOption {
  value: string;
  label: string;
}

interface PillFilterProps {
  options: PillOption[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
}

/** Single-select pill group; the active background slides between pills. Scrolls horizontally on mobile. */
export function PillFilter({ options, value, onChange, label, className }: PillFilterProps) {
  const layoutId = useId();

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("scrollbar-none -mx-5 flex gap-3 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative min-h-10 shrink-0 rounded-full bg-peach px-4 text-sm transition-colors duration-200",
              active ? "font-bold text-navy-deep" : "text-navy hover:bg-primary/20",
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
