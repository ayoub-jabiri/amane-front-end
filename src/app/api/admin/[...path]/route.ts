import {
  adminBackendPath,
  adminFailure,
  adminRequest,
  adminResponse,
  forbidden,
  isAdminMethod,
  isSameOrigin,
  readAdminToken,
  readJsonBody,
  validQueryString,
} from "@/lib/server/admin";
import { clientIp } from "@/lib/server/backend";

export const maxDuration = 30;

type Segment = { params: Promise<{ path: string[] }> };

/**
 * /api/admin/<path>: same-origin proxy to the backend's `/api/v1/admin/<path>`. Requires the admin session
 * cookie, attaches it as `Authorization: Bearer` (plus `X-Amane-Proxy-Key` and the visitor IP), and only
 * forwards the documented admin areas (see `adminBackendPath`).
 */
async function handle(request: Request, { params }: Segment): Promise<Response> {
  const notFound = () => Response.json({ success: false, message: "Not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });

  const method = request.method.toUpperCase();
  if (!isAdminMethod(method)) return Response.json({ success: false, message: "Method not allowed." }, { status: 405 });
  if (!isSameOrigin(request)) return forbidden();

  const path = adminBackendPath((await params).path);
  const search = new URL(request.url).search;
  if (!path || !validQueryString(search)) return notFound();

  const token = readAdminToken(request.headers);
  if (!token) {
    return Response.json({ success: false, message: "Unauthenticated." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  let body: unknown;
  if (method !== "GET") {
    body = await readJsonBody(request);
    if (body === null) return Response.json({ success: false, message: "The request body must be valid JSON." }, { status: 422, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const reply = await adminRequest(path, { method, token, query: search, body, ip: clientIp(request.headers) });
    return adminResponse(reply);
  } catch (error) {
    return adminFailure(error);
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
