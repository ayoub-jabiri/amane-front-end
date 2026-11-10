import { defaultLocale, localeConfig, locales } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

interface LanguageSwitcherProps {
  label: string;
  comingSoon: string;
  current?: Locale;
  className?: string;
}

/**
 * AR / الدارجة / FR switcher. Only Arabic content exists for now, so the other
 * locales are rendered as disabled "coming soon" items until i18n routing lands.
 */
export function LanguageSwitcher({ label, comingSoon, current = defaultLocale, className }: LanguageSwitcherProps) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex items-center gap-2 text-xs font-bold text-navy">
        {locales.map((locale, index) => {
          const config = localeConfig[locale];
          const isCurrent = locale === current;
          return (
            <li key={locale} className="flex items-center gap-2">
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {isCurrent ? (
                <span aria-current="true" lang={config.htmlLang} className="underline underline-offset-4">
                  {config.label}
                </span>
              ) : (
                <span
                  lang={config.htmlLang}
                  aria-disabled="true"
                  title={comingSoon}
                  className={cn(!config.available && "cursor-not-allowed opacity-70")}
                >
                  {config.label}
                  <span className="sr-only"> ({comingSoon})</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
