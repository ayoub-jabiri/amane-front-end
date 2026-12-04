import { z } from "zod";
import {
  adminFailure,
  adminRequest,
  adminResponse,
  forbidden,
  isSameOrigin,
  readJsonBody,
  sessionCookie,
  sessionMaxAge,
} from "@/lib/server/admin";
import { clientIp } from "@/lib/server/backend";

/** Above BACKEND_TIMEOUT_MS (a login is never retried). */
export const maxDuration = 30;

const loginSchema = z.object({
  phone: z.string().trim().min(1).max(32),
  password: z.string().min(1).max(255),
});

const loginResponseSchema = z.object({
  data: z.object({
    token: z.string().min(1),
    expires_at: z.string().optional(),
    user: z.object({ id: z.number(), name: z.string(), phone: z.string(), is_admin: z.literal(true) }),
  }),
});

/**
 * POST /api/admin/login  { phone, password }
 * Signs in on the backend (`POST /admin/login`), then keeps the token in an HttpOnly cookie. The browser only
 * gets the public profile back, never the token.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return forbidden();

  const input = loginSchema.safeParse(await readJsonBody(request));
  if (!input.success) {
    return Response.json({ success: false, message: "Phone and password are required." }, { status: 422, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const reply = await adminRequest("/admin/login", { method: "POST", body: input.data, ip: clientIp(request.headers) });
    if (reply.status !== 200) return adminResponse(reply);

    const parsed = loginResponseSchema.safeParse(reply.body);
    if (!parsed.success) {
      console.error("[admin proxy] unexpected login response", parsed.error);
      return Response.json({ success: false, message: "The service is temporarily unavailable." }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }

    const { token, expires_at, user } = parsed.data.data;
    return Response.json(
      { success: true, message: "OK", data: { user } },
      { headers: { "Cache-Control": "no-store", "Set-Cookie": sessionCookie(token, sessionMaxAge(expires_at)) } },
    );
  } catch (error) {
    return adminFailure(error);
  }
}
