import type { ReportBand } from "@/types";
import { cn } from "@/lib/utils";

/** Calm, non-alarming visual scale: bigger + darker navy for higher bands. Never red. */
export const bandStyles: Record<ReportBand, { size: string; fill: string }> = {
  "5-9": { size: "size-5", fill: "bg-navy/35" },
  "10-19": { size: "size-7", fill: "bg-navy/60" },
  "20+": { size: "size-9", fill: "bg-navy/90" },
};

/** Human-readable band, e.g. "10–19". */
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
