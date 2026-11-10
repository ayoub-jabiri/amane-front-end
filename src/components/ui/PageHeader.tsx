import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { HighlightedTitle } from "@/components/ui/HighlightedTitle";
import { FadeIn } from "@/components/motion/FadeIn";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: ReactNode;
  titleLines: readonly string[];
  highlight?: string;
  lead?: string;
  /** Rendered above the eyebrow (e.g. breadcrumbs). */
  before?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/** Shared hero for inner pages: eyebrow chip, two-line title with accent word, lead. */
export function PageHeader({ eyebrow, titleLines, highlight, lead, before, className, children }: PageHeaderProps) {
  return (
    <header className={cn("pt-10 pb-8 sm:pt-16 sm:pb-12", className)}>
      <Container>
        <FadeIn className="max-w-3xl">
          {before}
          {eyebrow ? <Badge className="mb-5 sm:mb-7">{eyebrow}</Badge> : null}
          <HighlightedTitle lines={titleLines} highlight={highlight} />
          {lead ? <p className="text-lead mt-5 max-w-2xl sm:mt-7">{lead}</p> : null}
          {children}
        </FadeIn>
      </Container>
    </header>
  );
}
