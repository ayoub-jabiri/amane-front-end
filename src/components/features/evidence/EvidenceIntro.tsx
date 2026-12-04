import { EyeOff, LockKeyhole, Phone, Fingerprint, ShieldAlert } from "lucide-react";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { Card } from "@/components/ui/Card";
import type { Messages } from "@/lib/i18n";

interface EvidenceIntroProps {
  t: Messages["evidence"];
  emergency: Messages["community"]["emergency"];
  common: Pick<Messages["common"], "quickExit" | "quickExitHint">;
}

const icons = [LockKeyhole, EyeOff, Fingerprint] as const;

/** Reassurance and safety first: what is kept and how, what to do before filming, emergency numbers and quick exit (Esc ×3). */
export function EvidenceIntro({ t, emergency, common }: EvidenceIntroProps) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 md:grid-cols-3">
        {t.points.map((point, index) => {
          const Icon = icons[index] ?? LockKeyhole;
          return (
            <li key={point}>
              <Card tone={index === 0 ? "peach" : "surface"} className="flex h-full gap-4 sm:p-6">
                <Icon aria-hidden="true" size={24} strokeWidth={1.75} className="mt-1 shrink-0 text-navy" />
                <p className="text-sm leading-7">{point}</p>
              </Card>
            </li>
          );
        })}
      </ul>

      <Card tone="outline" className="flex gap-4 sm:p-6">
        <ShieldAlert aria-hidden="true" size={24} strokeWidth={1.75} className="mt-1 shrink-0 text-navy" />
        <div>
          <h2 className="text-lg font-bold text-navy">{t.safety.title}</h2>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 ps-5 text-sm leading-7 marker:text-primary">
            {t.safety.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-white p-4 sm:px-6">
        <p className="flex items-center gap-3 text-sm text-navy">
          <Phone aria-hidden="true" size={18} className="shrink-0" />
          {emergency.text}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a href="tel:19" className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-navy-deep transition-colors hover:bg-primary-hover">
            {emergency.call19}
          </a>
          <a href="tel:177" className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-navy-deep transition-colors hover:bg-primary-hover">
            {emergency.call177}
          </a>
          <QuickExitButton label={common.quickExit} hint={common.quickExitHint} className="min-h-10 px-4" />
        </div>
      </div>
    </div>
  );
}
