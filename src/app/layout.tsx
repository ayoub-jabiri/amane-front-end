import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Arabic } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { defaultLocale, getMessages, localeConfig } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import "./globals.css";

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

// Neutral title and description on purpose: browser tabs and history should not reveal the topic.
export const metadata: Metadata = {
  title: { default: "أمان", template: "%s · أمان" },
  description: "دليل معلومات ودعم.",
  referrer: "no-referrer",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const t = getMessages();
  const locale = localeConfig[defaultLocale];

  return (
    <html
      lang={locale.htmlLang}
      dir={locale.dir}
      className={cn(notoArabic.variable, notoLatin.variable, "h-full antialiased")}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only z-50 rounded-full bg-navy px-5 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
        >
          {t.common.skipToContent}
        </a>
        <MotionProvider>
          <Header />
          <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
        </MotionProvider>
      </body>
    </html>
  );
}
