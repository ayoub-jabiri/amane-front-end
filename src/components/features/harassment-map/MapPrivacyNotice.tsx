import { Info, ShieldCheck } from "lucide-react";
import type { Messages } from "@/lib/i18n";

/** Demo-data disclosure, privacy guarantees and limitations shown above the map. */
export function MapPrivacyNotice({ t }: { t: Messages["harassmentMap"] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-card bg-peach p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <ShieldCheck aria-hidden="true" size={18} strokeWidth={2} />
          {t.privacyTitle}
        </h2>
        <ul className="mt-3 grid gap-2 text-sm leading-7 sm:grid-cols-2 sm:gap-x-6">
          {t.privacyPoints.map((point) => (
            <li key={point} className="flex gap-2">
              <span
                aria-hidden="true"
                className="mt-3 size-1.5 shrink-0 rounded-full bg-navy"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-card border border-border p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <Info aria-hidden="true" size={18} strokeWidth={2} />
          {t.limitationsTitle}
        </h2>
        <p className="mt-3 text-sm leading-7">{t.limitationsBody}</p>
        <p className="mt-3 text-xs leading-6 font-bold text-navy">
          {t.demoNotice}
        </p>
      </div>
    </div>
  );
}
