import type { ReactNode } from "react";
import { Link } from "@/components/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { ArrowIcon } from "@/components/ui/TextLink";
import { cn } from "@/lib/utils";

interface InfoCardProps {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  /** Extra content between description and link (e.g. a source badge). */
  children?: ReactNode;
  /** Custom footer replacing the default "discover more" link (keeps the stretched title link). */
  footer?: ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
}

/**
 * Gray content card ("01 / افهمي" eyebrow, title, text, underlined link).
 * The title link is stretched over the whole card for a larger touch target.
 */
export function InfoCard({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  children,
  footer,
  headingLevel: Heading = "h3",
  className,
}: InfoCardProps) {
  return (
    <Card as="article" interactive className={cn("group/card flex h-full flex-col", className)}>
      <p className="text-xs font-bold text-navy sm:text-sm">{eyebrow}</p>
      <Heading className="heading-card mt-3 sm:mt-4">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-navy">
          {title}
        </Link>
      </Heading>
      <p className="mt-3 flex-1 text-[0.9375rem] leading-8 sm:mt-4">{description}</p>
      {children}
      {footer ?? (
        <span className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-bold text-navy underline decoration-[1.5px] underline-offset-[6px]" aria-hidden="true">
          {linkLabel}
          <ArrowIcon />
        </span>
      )}
    </Card>
  );
}
