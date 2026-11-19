import { Link } from "@/components/i18n/navigation";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { Navbar } from "@/components/layout/Navbar";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { getMainNav } from "@/lib/api/navigation";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types";

export function Header({ locale, t }: { locale: Locale; t: Messages }) {
    const mainNav = getMainNav(locale);

    return (
        <header className="sticky top-0 z-30 border-b border-transparent bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
            <div className="container-page flex items-center justify-between gap-4 pt-4 pb-3 lg:pt-6">
                <div className="flex min-w-0 items-center gap-1">
                    <MobileMenu
                        items={mainNav}
                        label={t.common.mainNav}
                        openLabel={t.common.menuOpen}
                        closeLabel={t.common.menuClose}
                        footer={
                            <LanguageSwitcher
                                label={t.common.language}
                                variant="inline"
                            />
                        }
                    />
                    <Link
                        href="/"
                        className="flex shrink-0 flex-col leading-none"
                        aria-label={`${t.brand.name} — ${t.common.home}`}
                    >
                        <Logo locale={locale} alt={t.brand.logoAlt} preload />
                    </Link>
                </div>

                <Navbar items={mainNav} label={t.common.mainNav} />

                <div className="flex items-center gap-2.5">
                    {/* <QuickExitButton
                        label={t.common.quickExit}
                        hint={t.common.quickExitHint}
                    /> */}
                    <LanguageSwitcher
                        label={t.common.language}
                        className="hidden lg:block"
                    />
                </div>
            </div>
        </header>
    );
}
