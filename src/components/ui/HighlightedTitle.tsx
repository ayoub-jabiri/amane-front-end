import type { ElementType } from "react";
import { cn } from "@/lib/utils";

interface HighlightedTitleProps {
  lines: readonly string[];
  /** Word(s) rendered in the accent color wherever they appear. */
  highlight?: string;
  as?: ElementType;
  id?: string;
  className?: string;
}

function renderLine(line: string, highlight?: string) {
  if (!highlight || !line.includes(highlight)) return line;
  const [before, ...after] = line.split(highlight);
  return (
    <>
      {before}
      <span className="text-accent">{highlight}</span>
      {after.join(highlight)}
    </>
  );
}

export function HighlightedTitle({ lines, highlight, as: Tag = "h1", id, className }: HighlightedTitleProps) {
  return (
    <Tag id={id} className={cn("heading-display text-balance", className)}>
      {lines.map((line) => (
        <span key={line} className="block">
          {renderLine(line, highlight)}
        </span>
      ))}
    </Tag>
  );
}
