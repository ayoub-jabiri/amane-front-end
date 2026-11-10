import Link from "next/link";
import { CONTENT_LAST_UPDATED } from "@/lib/constants";
import { getMessages } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";

export function Footer() {
  const t = getMessages();

  return (
    <footer className="container-page mt-16 sm:mt-24">
      <div className="border-t border-border py-8 sm:py-10">
        <p className="text-lg font-bold text-navy sm:text-xl">{t.brand.footerTitle}</p>
        <p className="mt-3 text-sm">{t.footer.disclaimer}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span>
            {t.footer.lastUpdate} <time dateTime={CONTENT_LAST_UPDATED}>{formatDate(CONTENT_LAST_UPDATED)}</time>
          </span>
          <span aria-hidden="true">•</span>
          <nav aria-label={t.footer.privacy + " / " + t.footer.sources}>
            <ul className="flex items-center gap-2">
              <li>
                <Link href="/privacy" className="inline-flex min-h-8 items-center hover:text-navy hover:underline">
                  {t.footer.privacy}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/sources" className="inline-flex min-h-8 items-center hover:text-navy hover:underline">
                  {t.footer.sources}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
