"use client";

import { ArrowUpLeft } from "lucide-react";
import { useQuickExit } from "@/hooks/useQuickExit";
import { cn } from "@/lib/utils";

interface QuickExitButtonProps {
  label: string;
  hint: string;
  className?: string;
}

export function QuickExitButton({ label, hint, className }: QuickExitButtonProps) {
  const exit = useQuickExit();

  return (
    <button
      type="button"
      onClick={exit}
      title={hint}
      aria-describedby="quick-exit-hint"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-navy bg-white px-5 text-sm font-bold whitespace-nowrap text-navy",
        "transition-[background-color,color,transform] duration-200 hover:bg-navy hover:text-white active:scale-[0.98] motion-reduce:transition-none",
        className,
      )}
    >
      <span>{label}</span>
      <ArrowUpLeft aria-hidden="true" size={18} strokeWidth={2} className="ltr:-scale-x-100" />
      <span id="quick-exit-hint" className="sr-only">
        {hint}
      </span>
    </button>
  );
}
