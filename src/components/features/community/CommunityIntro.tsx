import { LockKeyhole, Phone, ShieldCheck } from "lucide-react";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { Card } from "@/components/ui/Card";
import type { Messages } from "@/lib/i18n";

interface CommunityIntroProps {
  t: Messages["community"];
  common: Pick<Messages["common"], "quickExit" | "quickExitHint">;
}

/**
 * Reassurance first: the space is anonymous, what not to share, emergency numbers, and the quick exit (the button
 * and Esc pressed three times both leave the site at once).
 */
export function CommunityIntro({ t, common }: CommunityIntroProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Card tone="peach" className="flex gap-4 sm:p-6">
          <LockKeyhole aria-hidden="true" size={26} strokeWidth={1.75} className="mt-1 shrink-0 text-navy" />
          <div>
            <h2 className="text-lg font-bold text-navy">{t.anonymous.title}</h2>
            <p className="mt-1 text-sm leading-7">{t.anonymous.body}</p>
          </div>
        </Card>
        <Card tone="surface" className="flex gap-4 sm:p-6">
          <ShieldCheck aria-hidden="true" size={26} strokeWidth={1.75} className="mt-1 shrink-0 text-navy" />
          <div>
            <h2 className="text-lg font-bold text-navy">{t.guidelines.title}</h2>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 ps-5 text-sm leading-7 marker:text-primary">
              {t.guidelines.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-white p-4 sm:px-6">
        <p className="flex items-center gap-3 text-sm text-navy">
          <Phone aria-hidden="true" size={18} className="shrink-0" />
          {t.emergency.text}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:19"
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-navy-deep transition-colors hover:bg-primary-hover"
          >
            {t.emergency.call19}
          </a>
          <a
            href="tel:177"
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-bold text-navy-deep transition-colors hover:bg-primary-hover"
          >
            {t.emergency.call177}
          </a>
          <QuickExitButton label={common.quickExit} hint={common.quickExitHint} className="min-h-10 px-4" />
        </div>
      </div>
    </div>
  );
}
