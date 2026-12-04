/** Shared by the proxy (middleware), the admin route handlers and the admin UI. No secrets here. */
export const ADMIN_COOKIE = "amane_admin_session";
export const ADMIN_HOME_PATH = "/admin";
export const ADMIN_LOGIN_PATH = "/admin/login";
/** Upper bound of the session cookie; the backend token lifetime (ADMIN_TOKEN_TTL_MINUTES) can only shorten it. */
export const ADMIN_SESSION_MAX_AGE_S = 8 * 60 * 60;

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_HOME_PATH || pathname.startsWith(ADMIN_HOME_PATH + "/");
}
