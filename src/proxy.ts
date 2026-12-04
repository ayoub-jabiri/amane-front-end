import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, ADMIN_HOME_PATH, ADMIN_LOGIN_PATH, isAdminPath } from "@/lib/admin/session";
import { detectLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, localizeHref, splitLocale } from "@/lib/i18n";

/**
 * The admin dashboard (/admin/*) has no locale prefix and is never indexed: a visitor without the admin session
 * cookie is sent to /admin/login (a signed-in one skips the login page). This only checks that the cookie exists;
 * the backend validates the token on every call, and a 401 there clears the cookie.
 */
function adminProxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = Boolean(request.cookies.get(ADMIN_COOKIE)?.value);
  const onLogin = pathname === ADMIN_LOGIN_PATH || pathname === ADMIN_LOGIN_PATH + "/";

  if (!signedIn && !onLogin) {
    const url = request.nextUrl.clone();
    url.pathname = ADMIN_LOGIN_PATH;
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (signedIn && onLogin) {
    const url = request.nextUrl.clone();
    url.pathname = ADMIN_HOME_PATH;
    url.search = "";
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/**
 * Every page lives under a locale prefix. Requests without one are redirected to the saved
 * preference, else the best `Accept-Language` match, else Arabic. Visiting a prefixed URL
 * makes it the saved preference. Nothing else is read or stored.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return adminProxy(request);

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
