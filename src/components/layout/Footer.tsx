import { ShieldCheck } from "lucide-react";
import Image from "next/image";
import { Link } from "@/components/i18n/navigation";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { HighlightedTitle } from "@/components/ui/HighlightedTitle";
import { WhatsAppCard } from "@/components/ui/WhatsAppCard";
import { getMainNav } from "@/lib/api/navigation";
import { CONTENT_LAST_UPDATED } from "@/lib/constants";
import type { Messages } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import type { Locale } from "@/types";
import heroImage from "../../../public/images/hero-women-courtyard.jpg";

const linkClass = "inline-flex min-h-10 items-center hover:text-white hover:underline";

export function Footer({ locale, t }: { locale: Locale; t: Messages }) {
  const { cta } = t.footer;
  const mainNav = getMainNav(locale);

  return (
    <footer className="mt-16 sm:mt-24">
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 bottom-0 bg-navy" />
        <div className="container-page relative">
          <section
            aria-labelledby="footer-cta-title"
            className="relative rounded-card bg-white p-4 pb-16 text-center shadow-soft sm:p-5 sm:pb-20"
          >
            <div className="relative overflow-hidden rounded-[1.25rem]">
              <Image
                src={heroImage}
                alt={t.home.heroImageAlt}
                placeholder="blur"
                sizes="(min-width: 1152px) 1088px, calc(100vw - 2.5rem)"
                className="aspect-[16/9] w-full object-cover sm:aspect-[3/1]"
              />
              <Badge tone="white" className="absolute top-4 start-4 shadow-soft">
                {cta.badge}
              </Badge>
            </div>
            <HighlightedTitle
              id="footer-cta-title"
              as="h2"
              lines={cta.titleLines}
              highlight={cta.titleHighlight}
              className="heading-section mt-6 sm:mt-8"
            />
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base">{cta.lead}</p>
            <Button href="/chat" className="mt-5">
              {cta.button}
            </Button>

            <div
              aria-hidden="true"
              className="absolute left-1/2 -bottom-12 grid size-24 -translate-x-1/2 place-items-center rounded-full bg-navy"
            >
              <span className="grid size-16 place-items-center rounded-full bg-primary text-navy-deep">
                <ShieldCheck size={30} strokeWidth={2} />
              </span>
            </div>
          </section>
        </div>
      </div>

      <div className="bg-navy pt-20 pb-8 text-center text-sm text-white/70">
        <div className="container-page">
          <p className="mx-auto max-w-xl leading-7">{t.footer.about}</p>
          <nav aria-label={t.footer.navLabel} className="mt-5">
            <ul className="flex flex-wrap items-center justify-center gap-x-6">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={`${linkClass} font-bold text-white`}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <LanguageSwitcher label={t.common.language} placement="top" className="mx-auto mt-6" />
          <WhatsAppCard t={t.whatsapp} opensNewTab={t.common.opensNewTab} tone="dark" className="mx-auto mt-8 max-w-xl" />

          <div className="mt-6 border-t border-white/15 pt-5 text-xs">
            <p>{t.footer.disclaimer}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span>
                {t.footer.lastUpdate}{" "}
                <time dateTime={CONTENT_LAST_UPDATED}>{formatDate(CONTENT_LAST_UPDATED, locale)}</time>
              </span>
              <span aria-hidden="true">•</span>
              <nav aria-label={t.footer.legalLabel}>
                <ul className="flex items-center gap-4">
                  <li>
                    <Link href="/privacy" className={linkClass}>
                      {t.footer.privacy}
                    </Link>
                  </li>
                  <li>
                    <Link href="/sources" className={linkClass}>
                      {t.footer.sources}
                    </Link>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
