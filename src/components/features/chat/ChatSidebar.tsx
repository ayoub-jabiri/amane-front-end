import { Check, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";

export function ChatSidebar({ t }: { t: Messages["chat"] }) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-card bg-peach p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <ShieldCheck aria-hidden="true" size={18} strokeWidth={2} />
          {t.privacyTitle}
        </h2>
        <p className="mt-2 text-sm leading-7">{t.privacyBody}</p>
      </div>
      <div className="rounded-card border border-border p-6">
        <h2 className="font-bold text-navy">{t.helpTitle}</h2>
        <ul className="mt-4 space-y-3">
          {t.helpItems.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm leading-6">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
                <Check aria-hidden="true" size={13} strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <Button href="/services" variant="secondary" className="mt-5 w-full">
          {t.servicesLink}
        </Button>
        <Button href="/map" variant="outline" className="mt-3 w-full">
          {t.mapLink}
        </Button>
      </div>
    </aside>
  );
}
