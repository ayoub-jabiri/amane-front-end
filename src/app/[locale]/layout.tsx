import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Tifinagh } from "next/font/google";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ChatShortcut } from "@/components/layout/ChatShortcut";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { localeConfig, locales } from "@/lib/i18n";
import { getLocale, getMessages } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";
import "../globals.css";

const notoArabic = Noto_Sans_Arabic({
    variable: "--font-arabic",
    subsets: ["arabic"],
    weight: ["400", "500", "700"],
    display: "swap",
});

const notoLatin = Noto_Sans({
    variable: "--font-latin",
    subsets: ["latin"],
    weight: ["400", "500", "700"],
    display: "swap",
});

// Only published in regular weight: bold Tifinagh is synthesized by the browser.
const notoTifinagh = Noto_Sans_Tifinagh({
    variable: "--font-tifinagh",
    subsets: ["tifinagh"],
    weight: "400",
    display: "swap",
    preload: false,
});

export async function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

// Neutral title and description on purpose: browser tabs and history should not reveal the topic.
export async function generateMetadata(): Promise<Metadata> {
    const t = await getMessages();
    return {
        title: { default: t.meta.title, template: `%s · ${t.meta.title}` },
        description: t.meta.description,
        referrer: "no-referrer",
        formatDetection: { telephone: false },
        ...(process.env.NEXT_PUBLIC_SITE_URL
            ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) }
            : {}),
    };
}

export const viewport: Viewport = {
    themeColor: "#ffffff",
};

export default async function LocaleLayout({
    children,
}: LayoutProps<"/[locale]">) {
    const locale = await getLocale();
    const t = await getMessages(locale);
    const config = localeConfig[locale];

    return (
        <html
            lang={config.htmlLang}
            dir={config.dir}
            className={cn(
                notoArabic.variable,
                notoLatin.variable,
                notoTifinagh.variable,
                "h-full antialiased"
            )}
        >
            <head>
                <link rel="icon" href="/images/favicon.png" />
            </head>
            <body className="flex min-h-full flex-col">
                <a
                    href="#main-content"
                    className="sr-only z-50 rounded-full bg-navy px-5 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
                >
                    {t.common.skipToContent}
                </a>
                <LocaleProvider locale={locale} messages={{ states: t.states }}>
                    <MotionProvider>
                        <Header locale={locale} t={t} />
                        <main
                            id="main-content"
                            tabIndex={-1}
                            className="flex-1 focus:outline-none"
                        >
                            {children}
                        </main>
                        <Footer locale={locale} t={t} />
                        <ChatShortcut
                            label={t.common.chatShortcut}
                            hint={t.common.chatShortcutHint}
                        />
                    </MotionProvider>
                </LocaleProvider>
            </body>
        </html>
    );
}
