import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { Navbar } from "@/components/layout/Navbar";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { mainNav } from "@/data/navigation";
import { getMessages } from "@/lib/i18n";

export function Header() {
    const t = getMessages();

    return (
        <header className="sticky top-0 z-30 border-b border-transparent bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
            <div className="container-page flex items-center justify-between gap-4 pt-4 pb-3 lg:pt-6">
                <div className="flex items-center gap-1">
                    <MobileMenu
                        items={mainNav}
                        label={t.common.mainNav}
                        openLabel={t.common.menuOpen}
                        closeLabel={t.common.menuClose}
                        footer={
                            <LanguageSwitcher
                                label={t.common.language}
                                comingSoon={t.common.comingSoon}
                                variant="inline"
                            />
                        }
                    />
                    <Link
                        href="/"
                        className="flex flex-col leading-none"
                        aria-label={`${t.brand.name} — ${t.common.home}`}
                    >
                        {/* <span className="text-[1.75rem] font-bold text-navy sm:text-[2rem]">
                            {t.brand.name}
                        </span>
                        <span className="mt-1.5 text-[0.6875rem] text-muted sm:text-xs">
                            {t.brand.tagline}
                        </span> */}
                        <img
                            src="/images/rtl-logo.png"
                            alt={`${t.brand.name} logo`}
                            className="w-[100px] h-auto"
                        />
                    </Link>
                </div>

                <Navbar items={mainNav} label={t.common.mainNav} />

                <div className="flex items-center gap-2.5">
                    <QuickExitButton
                        label={t.common.quickExit}
                        hint={t.common.quickExitHint}
                    />
                    <LanguageSwitcher
                        label={t.common.language}
                        comingSoon={t.common.comingSoon}
                        className="hidden lg:block"
                    />
                </div>
            </div>
        </header>
    );
}
