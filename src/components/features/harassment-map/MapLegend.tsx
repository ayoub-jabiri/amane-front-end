import { BandDot } from "@/components/features/harassment-map/bands";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ReportBand } from "@/types";

interface MapLegendProps {
  bands: readonly ReportBand[];
  t: Messages["harassmentMap"]["legend"];
  className?: string;
}

export function MapLegend({ bands, t, className }: MapLegendProps) {
  return (
    <div className={cn("rounded-card border border-border p-5", className)}>
      <p className="text-sm font-bold text-navy">{t.title}</p>
      <ul className="mt-3 space-y-2">
        {bands.map((band) => (
          <li key={band} className="flex items-center gap-3 text-sm">
            <span className="grid size-9 place-items-center">
              <BandDot band={band} />
            </span>
            {t.bands[band]}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-6">{t.hidden}</p>
    </div>
  );
}
