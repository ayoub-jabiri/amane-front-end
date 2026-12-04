import { ExternalLink, MessageCircle } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { WHATSAPP_URL } from "@/lib/constants";
import type { Messages } from "@/lib/i18n";

interface ChatPreviewProps {
  t: Messages["home"]["chatCta"];
  whatsappT: Messages["whatsapp"];
  opensNewTab: string;
}

export function ChatPreview({ t, whatsappT, opensNewTab }: ChatPreviewProps) {
  return (
    <section aria-labelledby="chat-cta-title" className="pt-6 sm:pt-10">
      <Container>
        <FadeIn className="flex flex-col gap-6 rounded-card bg-peach p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="chat-cta-title" className="heading-card">
              {t.title}
            </h2>
            <p className="mt-3 text-[0.9375rem]">{t.body}</p>
          </div>
          <div className="flex flex-wrap gap-3 self-start md:self-auto">
            <Button href="/chat" leftIcon={<MessageCircle aria-hidden="true" size={18} strokeWidth={2} />}>
              {t.button}
            </Button>
            <Button
              href={WHATSAPP_URL}
              external
              variant="outline"
              rightIcon={<ExternalLink aria-hidden="true" size={16} strokeWidth={2} />}
            >
              {whatsappT.title}
              <span className="sr-only">{opensNewTab}</span>
            </Button>
          </div>
        </FadeIn>
      </Container>
    </section>
  );
}
