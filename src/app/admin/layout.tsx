import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Arabic } from "next/font/google";
import { AdminI18nProvider } from "@/components/admin/AdminI18n";
import { cn } from "@/lib/utils";
import "../globals.css";

const notoArabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "700"], display: "swap" });
const notoLatin = Noto_Sans({ variable: "--font-latin", subsets: ["latin"], weight: ["400", "500", "700"], display: "swap" });

// Neutral on purpose and never indexed: the dashboard must not be discoverable.
export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

/** Root layout of the admin dashboard (a separate root from the public, locale-prefixed site). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr" className={cn(notoArabic.variable, notoLatin.variable, "h-full antialiased")}>
      <head>
        <link rel="icon" href="/images/favicon.png" />
      </head>
      <body className="min-h-full bg-surface text-navy">
        <AdminI18nProvider>{children}</AdminI18nProvider>
      </body>
    </html>
  );
}
