import Image from "next/image";
import { FadeIn } from "@/components/motion/FadeIn";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Container } from "@/components/ui/Container";
import { HighlightedTitle } from "@/components/ui/HighlightedTitle";
import { TextLink } from "@/components/ui/TextLink";
import type { Messages } from "@/lib/i18n";
import cafeImage from "../../../../public/images/women-reading-cafe.jpg";
import riadImage from "../../../../public/images/women-talking-riad.jpg";

/** "Understand. Protect yourself. Choose your step." — text + photo collage. */
export function StepsShowcase({ t }: { t: Messages["home"]["showcase"] }) {
  return (
    <section aria-labelledby="showcase-title" className="py-6 sm:py-10">
      <Container>
        <div className="relative grid gap-8 overflow-hidden rounded-card bg-surface p-5 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-12">
          <span aria-hidden="true" className="bg-dots absolute top-8 hidden h-8 w-12 end-[calc(50%+1rem)] lg:block" />
          <FadeIn className="px-1 py-2 sm:px-2 lg:py-8">
            <HighlightedTitle id="showcase-title" as="h2" lines={t.titleLines} className="heading-section" />
            <p className="mt-5 text-[0.9375rem] leading-8">{t.body}</p>
            <p className="mt-5 font-bold text-navy">{t.emphasis}</p>
            <TextLink href="/pathway" className="mt-3">
              {t.link}
            </TextLink>
          </FadeIn>

          <Stagger className="grid grid-cols-[1.15fr_1fr] gap-4">
            <StaggerItem className="col-span-2">
              <Image
                src={cafeImage}
                alt={t.imageAlt1}
                placeholder="blur"
                sizes="(min-width: 1024px) 520px, calc(100vw - 4rem)"
                className="aspect-[2.4/1] w-full rounded-card object-cover"
              />
            </StaggerItem>
            <StaggerItem>
              <div className="flex h-full min-h-36 flex-col justify-between rounded-card bg-primary p-5 sm:p-6">
                <p className="text-end text-4xl font-bold text-navy-deep sm:text-5xl">{t.stepNumber}</p>
                <p className="text-sm font-bold text-navy-deep">{t.stepLabel}</p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <Image
                src={riadImage}
                alt={t.imageAlt2}
                placeholder="blur"
                sizes="(min-width: 1024px) 240px, 45vw"
                className="aspect-[1.35/1] h-full w-full rounded-card object-cover"
              />
            </StaggerItem>
          </Stagger>
        </div>
      </Container>
    </section>
  );
}
