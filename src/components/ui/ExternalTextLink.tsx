import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExternalTextLinkProps {
  href: string;
  children: string;
  /** Screen-reader hint, e.g. "(opens in a new tab)". */
  newTabHint: string;
  className?: string;
}

export function ExternalTextLink({ href, children, newTabHint, className }: ExternalTextLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "relative z-10 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-navy underline decoration-[1.5px] underline-offset-[6px] hover:text-navy-deep",
        className,
      )}
    >
      <ExternalLink aria-hidden="true" size={15} strokeWidth={2} className="rtl:-scale-x-100" />
      {children}
      <span className="sr-only">{newTabHint}</span>
    </a>
  );
}
