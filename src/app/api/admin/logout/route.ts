import { adminRequest, clearedSessionCookie, forbidden, isSameOrigin, readAdminToken } from "@/lib/server/admin";
import { clientIp } from "@/lib/server/backend";

export const maxDuration = 30;

/** POST /api/admin/logout: revokes the token on the backend (best effort) and always clears the cookie. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return forbidden();

  const token = readAdminToken(request.headers);
  if (token) {
    try {
      await adminRequest("/admin/logout", { method: "POST", token, ip: clientIp(request.headers) });
    } catch (error) {
      // The cookie is cleared anyway; an unreachable backend must not trap the admin in a session.
      console.warn("[admin proxy] logout could not reach the backend", error);
    }
  }

  return Response.json(
    { success: true, message: "OK", data: null },
    { headers: { "Cache-Control": "no-store", "Set-Cookie": clearedSessionCookie() } },
  );
}
