import { NextResponse, type NextRequest } from "next/server";
import { detectLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, localizeHref, splitLocale } from "@/lib/i18n";

/**
 * Every page lives under a locale prefix. Requests without one are redirected to the saved
 * preference, else the best `Accept-Language` match, else Arabic. Visiting a prefixed URL
 * makes it the saved preference. Nothing else is read or stored.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const { locale } = splitLocale(pathname);

  if (locale) {
    const response = NextResponse.next();
    if (saved !== locale) {
      response.cookies.set(LOCALE_COOKIE, locale, {
        path: "/",
        maxAge: LOCALE_COOKIE_MAX_AGE,
        sameSite: "lax",
      });
    }
    return response;
  }

  const target = detectLocale({ cookie: saved, acceptLanguage: request.headers.get("accept-language") });
  const url = request.nextUrl.clone();
  url.pathname = localizeHref(pathname, target);
  return NextResponse.redirect(url);
}

export const config = {
  // Pages only: skip Next internals and any file with an extension (images, map style, icons).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
