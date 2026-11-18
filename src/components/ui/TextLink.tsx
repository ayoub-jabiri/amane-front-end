import { ArrowRight } from "lucide-react";
import { Link } from "@/components/i18n/navigation";
import { cn } from "@/lib/utils";

interface TextLinkProps {
  href: string;
  children: string;
  className?: string;
}

/** Underlined "discover more ←" style link; the arrow flips for RTL and nudges forward on hover. */
export function TextLink({ href, children, className }: TextLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group/link inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-navy underline decoration-[1.5px] underline-offset-[6px] hover:text-navy-deep",
        className,
      )}
    >
      {children}
      <ArrowIcon />
    </Link>
  );
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <ArrowRight
      aria-hidden="true"
      size={16}
      strokeWidth={2}
      className={cn(
        "shrink-0 transition-transform duration-200 ease-out-soft rtl:rotate-180",
        "group-hover/link:translate-x-1 rtl:group-hover/link:-translate-x-1",
        "group-hover/card:translate-x-1 rtl:group-hover/card:-translate-x-1",
        "motion-reduce:transition-none",
        className,
      )}
    />
  );
}
