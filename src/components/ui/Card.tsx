import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "surface" | "peach" | "white" | "outline";

const tones: Record<Tone, string> = {
  surface: "bg-surface",
  peach: "bg-peach",
  white: "bg-white",
  outline: "border border-border bg-white",
};

interface CardProps {
  as?: ElementType;
  tone?: Tone;
  /** Adds the shared hover lift (use on clickable cards). */
  interactive?: boolean;
  className?: string;
  id?: string;
  "aria-labelledby"?: string;
  children: ReactNode;
}

export function Card({ as: Tag = "div", tone = "surface", interactive, className, children, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        "relative rounded-card p-6 sm:p-8",
        tones[tone],
        interactive &&
          "transition-[transform,box-shadow] duration-300 ease-out-soft hover:-translate-y-1 hover:shadow-soft focus-within:shadow-soft motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
