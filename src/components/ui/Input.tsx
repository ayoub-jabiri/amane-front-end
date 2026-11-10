import { Search } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends Omit<ComponentPropsWithoutRef<"input">, "className"> {
  label: string;
  /** Show the leading search icon. */
  withIcon?: boolean;
  className?: string;
  inputClassName?: string;
}

/** Rounded input with a visually hidden label. */
export function Input({ label, withIcon = true, className, inputClassName, id, ...props }: InputProps) {
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {withIcon ? (
        <Search
          aria-hidden="true"
          size={20}
          strokeWidth={1.75}
          className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-navy"
        />
      ) : null}
      <input
        id={id}
        className={cn(
          "min-h-13 w-full rounded-full border border-border bg-white text-[0.9375rem] text-navy placeholder:text-muted",
          "transition-[border-color,box-shadow] duration-200 hover:border-navy/40 focus:border-navy focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-navy/15",
          withIcon ? "ps-13 pe-5" : "px-5",
          inputClassName,
        )}
        {...props}
      />
    </div>
  );
}
