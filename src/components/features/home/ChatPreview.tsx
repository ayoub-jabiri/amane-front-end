import { MessageCircle } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import type { Messages } from "@/lib/i18n";

export function ChatPreview({ t }: { t: Messages["home"]["chatCta"] }) {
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
          <Button
            href="/chat"
            className="self-start md:self-auto"
            leftIcon={<MessageCircle aria-hidden="true" size={18} strokeWidth={2} />}
          >
            {t.button}
          </Button>
        </FadeIn>
      </Container>
    </section>
  );
}
