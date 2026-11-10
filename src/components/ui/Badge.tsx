import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "peach" | "white" | "outline" | "primary";

const tones: Record<Tone, string> = {
  peach: "bg-peach text-navy",
  white: "bg-white text-navy",
  outline: "border border-border text-navy",
  primary: "bg-primary text-navy-deep",
};

interface BadgeProps {
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Small rounded label used for eyebrows, sources and chips. */
export function Badge({ tone = "peach", icon, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs leading-6 font-medium sm:text-[0.8125rem]",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
