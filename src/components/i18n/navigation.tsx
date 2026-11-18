"use client";

import NextLink from "next/link";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { useMemo, type ComponentProps } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { localizeHref, splitLocale } from "@/lib/i18n";
import type { Locale } from "@/types";

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href" | "locale"> & {
  /** Locale-free internal path ("/map") or an external URL. */
  href: string;
  /** Link to another language version; defaults to the active locale. */
  locale?: Locale;
};

/** `next/link` that keeps the active locale prefix on internal links. */
export function Link({ href, locale, ...props }: LinkProps) {
  const active = useLocale();
  return <NextLink href={localizeHref(href, locale ?? active)} {...props} />;
}

/** Current path without its locale prefix ("/fr/map" → "/map"), for active-link checks. */
export function usePathname(): string {
  return splitLocale(useNextPathname() ?? "/").path;
}

type NavigateArgs = Parameters<ReturnType<typeof useNextRouter>["push"]> extends [string, ...infer Rest] ? Rest : never;

/** `useRouter` whose `push`/`replace` take locale-free paths and keep the active locale. */
export function useRouter() {
  const router = useNextRouter();
  const locale = useLocale();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, ...options: NavigateArgs) => router.push(localizeHref(href, locale), ...options),
      replace: (href: string, ...options: NavigateArgs) => router.replace(localizeHref(href, locale), ...options),
    }),
    [router, locale],
  );
}
