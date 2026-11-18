import Image from "next/image";
import { getDirection } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

/* Both files share the same height, so a fixed height keeps the mark the same size in every language. */
const logos = {
  rtl: { src: "/images/rtl-logo.png", width: 2506, height: 1336 },
  ltr: { src: "/images/ltr-logo.png", width: 3109, height: 1336 },
} as const;

interface LogoProps {
  /** Resolved on the server from the route, so the right file is in the first HTML (no flicker). */
  locale: Locale;
  alt: string;
  /** Above-the-fold usage (header). */
  preload?: boolean;
  className?: string;
}

/** Amane logo: Arabic-first artwork in RTL, Latin-first artwork in LTR. */
export function Logo({ locale, alt, preload = false, className }: LogoProps) {
  const logo = logos[getDirection(locale)];
  return (
    <Image
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt={alt}
      preload={preload}
      sizes="128px"
      className={cn("h-[3.33rem] w-auto", className)}
    />
  );
}
