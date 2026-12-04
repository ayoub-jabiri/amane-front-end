import { ShieldCheck, TriangleAlert } from "lucide-react";
import { ChatHelplines } from "@/components/features/chat/ChatHelplines";
import { Button } from "@/components/ui/Button";
import { WhatsAppCard } from "@/components/ui/WhatsAppCard";
import type { Messages } from "@/lib/i18n";
import type { SupportService } from "@/types";

interface ChatSidebarProps {
  helplines: SupportService[];
  t: Messages["chat"];
  servicesT: Messages["services"];
  whatsappT: Messages["whatsapp"];
  opensNewTab: string;
}

export function ChatSidebar({ helplines, t, servicesT, whatsappT, opensNewTab }: ChatSidebarProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-card bg-peach p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <TriangleAlert aria-hidden="true" size={18} strokeWidth={2} />
          {t.emergencyTitle}
        </h2>
        <p className="mt-2 text-sm leading-7">{t.emergencyBody}</p>
        <ChatHelplines helplines={helplines} callLabel={servicesT.call} className="mt-4" />
      </div>
      <div className="rounded-card border border-border p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy">
          <ShieldCheck aria-hidden="true" size={18} strokeWidth={2} />
          {t.privacyTitle}
        </h2>
        <p className="mt-2 text-sm leading-7">{t.privacyBody}</p>
      </div>
      <WhatsAppCard t={whatsappT} opensNewTab={opensNewTab} className="p-6 sm:flex-col sm:text-center" />
      <div className="rounded-card border border-border p-6">
        <h2 className="font-bold text-navy">{t.supportTitle}</h2>
        <Button href="/services" variant="secondary" className="mt-4 w-full">
          {t.servicesLink}
        </Button>
        <Button href="/map" variant="outline" className="mt-3 w-full">
          {t.mapLink}
        </Button>
        <p className="mt-4 text-xs leading-6">{t.disclaimer}</p>
      </div>
    </aside>
  );
}
