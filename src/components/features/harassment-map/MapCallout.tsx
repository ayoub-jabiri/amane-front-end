import { Map as MapIcon, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface MapCalloutProps {
  t: Messages["mapCallout"];
  /** "compact" stacks for sidebars; "wide" spreads across a section. */
  variant?: "compact" | "wide";
  className?: string;
}

/** Reusable entry point to the anonymous harassment map from guides, rights, pathway, services… */
export function MapCallout({
  t,
  variant = "wide",
  className,
}: MapCalloutProps) {
  const compact = variant === "compact";

  return (
    <aside
      className={cn(
        "rounded-card bg-navy p-6 text-white",
        !compact &&
          "flex flex-col gap-6 sm:p-8 md:flex-row md:items-center md:justify-between",
        className,
      )}
    >
      <div className={cn(!compact && "max-w-xl")}>
        <p className="flex items-center gap-2 text-xs font-bold text-primary">
          <MapIcon aria-hidden="true" size={16} strokeWidth={2} />
          {t.eyebrow}
        </p>
        <h2
          className={cn(
            "mt-2 font-bold",
            compact ? "text-lg" : "text-xl sm:text-2xl",
          )}
        >
          {t.title}
        </h2>
        <p className="mt-2 text-sm leading-7 text-white/80">{t.body}</p>
      </div>
      <div
        className={cn(
          "flex flex-wrap gap-3",
          compact ? "mt-5 flex-col" : "shrink-0",
        )}
      >
        <Button href="/map" size="sm" className={cn(compact && "w-full")}>
          {t.explore}
        </Button>
        <Button
          href="/map/report"
          size="sm"
          variant="ghost"
          leftIcon={<Send aria-hidden="true" size={15} strokeWidth={2} />}
          className={cn(
            "text-white ring-1 ring-white/40 hover:bg-white/10",
            compact && "w-full",
          )}
        >
          {t.report}
        </Button>
      </div>
    </aside>
  );
}
