import { ShieldCheck } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";

export function ViolenceSafetyCta({ t }: { t: Messages["violence"]["cta"] }) {
  return (
    <FadeIn className="grid gap-6 rounded-card bg-surface p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
      <div>
        <h2 className="heading-card">{t.title}</h2>
        <p className="mt-3 text-[0.9375rem] leading-8">{t.body}</p>
        <Button href="/pathway" className="mt-5">
          {t.button}
        </Button>
      </div>
      <aside className="rounded-card bg-peach p-5 sm:p-6" aria-labelledby="device-safety-title">
        <h3 id="device-safety-title" className="flex items-center gap-2 font-bold text-navy">
          <ShieldCheck aria-hidden="true" size={20} strokeWidth={2} />
          {t.deviceTitle}
        </h3>
        <p className="mt-2 text-sm leading-7">{t.deviceBody}</p>
      </aside>
    </FadeIn>
  );
}
