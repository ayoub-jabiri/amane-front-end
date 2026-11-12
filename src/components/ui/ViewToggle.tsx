"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ViewToggleOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface ViewToggleProps<T extends string> {
  options: readonly ViewToggleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

/** Segmented control for switching between alternative views (cards/map, map/list…). */
export function ViewToggle<T extends string>({ options, value, onChange, label, className }: ViewToggleProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-1 rounded-full bg-surface p-1", className)}>
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => (
        <button
          key={optionValue}
          type="button"
          aria-pressed={value === optionValue}
          onClick={() => onChange(optionValue)}
          className={cn(
            "inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors",
            value === optionValue ? "bg-navy text-white" : "text-navy hover:bg-white",
          )}
        >
          <Icon aria-hidden="true" size={16} strokeWidth={2} />
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
