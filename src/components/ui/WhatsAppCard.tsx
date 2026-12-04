import { ExternalLink } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { WHATSAPP_URL } from "@/lib/constants";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import qrImage from "../../../public/images/whatsapp-qr.png";

interface WhatsAppCardProps {
  t: Messages["whatsapp"];
  opensNewTab: string;
  /** `dark` sits on the navy footer, `light` on page content. */
  tone?: "light" | "dark";
  className?: string;
}

/** Amane's WhatsApp chatbot: a QR code to scan from a computer, and a link for phones. */
export function WhatsAppCard({ t, opensNewTab, tone = "light", className }: WhatsAppCardProps) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-card p-5 text-center sm:flex-row sm:text-start",
        dark ? "border border-white/15 bg-white/5" : "border border-border bg-white",
        className,
      )}
    >
      <div className={cn("shrink-0 rounded-2xl bg-white p-2", dark ? "" : "border border-border")}>
        <Image src={qrImage} alt={t.qrAlt} sizes="7rem" className="size-28" />
      </div>
      <div className="min-w-0">
        <h2 className={cn("font-bold", dark ? "text-white" : "text-navy")}>{t.title}</h2>
        <p className={cn("mt-1 text-sm leading-6", dark ? "text-white/70" : "")}>{t.body}</p>
        <Button
          href={WHATSAPP_URL}
          external
          variant={dark ? "primary" : "secondary"}
          size="sm"
          className="mt-3"
          rightIcon={<ExternalLink aria-hidden="true" size={16} strokeWidth={2} />}
        >
          {t.button}
          <span className="sr-only">{opensNewTab}</span>
        </Button>
        <p className={cn("mt-3 text-xs leading-5", dark ? "text-white/60" : "text-muted")}>{t.privacy}</p>
      </div>
    </div>
  );
}
