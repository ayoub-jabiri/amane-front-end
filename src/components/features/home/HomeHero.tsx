import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { HighlightedTitle } from "@/components/ui/HighlightedTitle";
import type { Messages } from "@/lib/i18n";
import heroImage from "../../../../public/images/hero-women-courtyard.jpg";

export function HomeHero({ t }: { t: Messages["home"] }) {
  return (
    <section aria-labelledby="home-title" className="pt-8 sm:pt-14">
      <Container>
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <FadeIn>
            <HighlightedTitle id="home-title" lines={t.titleLines} highlight={t.titleHighlight} />
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-lead max-w-lg">{t.lead}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/chat" leftIcon={<MessageCircle aria-hidden="true" size={18} strokeWidth={2} />}>
                {t.askCta}
              </Button>
              <Button href="/violence" variant="outline">
                {t.exploreCta}
              </Button>
            </div>
            <p className="mt-4 text-xs">{t.reassurance}</p>
          </FadeIn>
        </div>

        <FadeIn delay={0.15} y={24} className="mt-10 sm:mt-14">
          <Image
            src={heroImage}
            alt={t.heroImageAlt}
            priority
            placeholder="blur"
            sizes="(min-width: 1152px) 1088px, calc(100vw - 2.5rem)"
            className="aspect-[4/3] w-full rounded-card object-cover sm:aspect-[2.6/1]"
          />
        </FadeIn>
      </Container>
    </section>
  );
}
