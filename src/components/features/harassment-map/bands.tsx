import type { ReportBand } from "@/types";
import { cn } from "@/lib/utils";

/** Calm, non-alarming visual scale: bigger + darker navy for higher bands. Never red. */
export const bandStyles: Record<ReportBand, { size: string; fill: string }> = {
  "1-2": { size: "size-4", fill: "bg-navy/20" },
  "3-5": { size: "size-5", fill: "bg-navy/35" },
  "6-10": { size: "size-7", fill: "bg-navy/60" },
  "11+": { size: "size-9", fill: "bg-navy/90" },
};

/** Human-readable band, e.g. "6–10". */
export function formatBand(band: ReportBand) {
  return band.replace("-", "–");
}

export function BandDot({
  band,
  className,
}: {
  band: ReportBand;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block shrink-0 rounded-full border-2 border-white",
        bandStyles[band].size,
        bandStyles[band].fill,
        className,
      )}
    />
  );
}
