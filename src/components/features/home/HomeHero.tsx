import Image from "next/image";
import { Lock, Map as MapIcon, Send } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Badge } from "@/components/ui/Badge";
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
            <Badge icon={<MapIcon aria-hidden="true" size={14} strokeWidth={2} />} className="mb-5">
              {t.heroBadge}
            </Badge>
            <HighlightedTitle id="home-title" lines={t.titleLines} highlight={t.titleHighlight} />
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-lead max-w-lg">{t.lead}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/map" leftIcon={<MapIcon aria-hidden="true" size={18} strokeWidth={2} />}>
                {t.mapCta}
              </Button>
              <Button href="/map/report" variant="outline" leftIcon={<Send aria-hidden="true" size={16} strokeWidth={2} />}>
                {t.reportCta}
              </Button>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-6">
              <Lock aria-hidden="true" size={14} strokeWidth={2} className="mt-1 shrink-0" />
              {t.reassurance}
            </p>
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
