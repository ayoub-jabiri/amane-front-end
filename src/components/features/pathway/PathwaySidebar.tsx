import { Check, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";

export function PathwaySidebar({ t }: { t: Messages["pathway"] }) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-card bg-peach p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <MessageSquareText aria-hidden="true" size={18} strokeWidth={2} />
          {t.beforeTitle}
        </h2>
        <p className="mt-2 text-sm leading-7">{t.beforeBody}</p>
      </div>
      <div className="rounded-card border border-border p-6">
        <h2 className="font-bold text-navy">{t.bringTitle}</h2>
        <ul className="mt-4 space-y-3">
          {t.bringItems.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm leading-6">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
                <Check aria-hidden="true" size={13} strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs">{t.bringNote}</p>
        <Button href="/services" variant="secondary" className="mt-5 w-full">
          {t.findService}
        </Button>
      </div>
    </aside>
  );
}
