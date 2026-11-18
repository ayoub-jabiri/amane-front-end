import { ChevronDown, Search } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<ComponentPropsWithoutRef<"select">, "className" | "children"> {
  label: string;
  options: SelectOption[];
  className?: string;
}

/** Native select styled as a pill: "🔍 label: value ⌄". Keeps full keyboard/screen-reader support. */
export function Select({ label, options, className, id, ...props }: SelectProps) {
  return (
    <div
      className={cn(
        "relative flex min-h-13 min-w-0 items-center gap-2 rounded-full border border-border bg-white ps-5 text-sm text-navy",
        "transition-[border-color,box-shadow] duration-200 hover:border-navy/40 focus-within:border-navy focus-within:ring-2 focus-within:ring-navy/15",
        className,
      )}
    >
      <Search aria-hidden="true" size={18} strokeWidth={1.75} className="shrink-0" />
      <label htmlFor={id} className="shrink-0 whitespace-nowrap">
        {label}:
      </label>
      <select
        id={id}
        className="min-h-13 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-transparent pe-10 text-navy focus:outline-none focus-visible:outline-none"
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        size={16}
        strokeWidth={2}
        className="pointer-events-none absolute end-5 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
