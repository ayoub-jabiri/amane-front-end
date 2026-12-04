import { adminFailure, adminStream, readAdminToken } from "@/lib/server/admin";
import { clientIp } from "@/lib/server/backend";

export const maxDuration = 120;

/**
 * GET /api/admin/evidences/[id]/stream: the evidence photo or video, for the dashboard's preview only. Needs the admin
 * session cookie (a plain `<img>`/`<video>` request carries it) and is streamed from the backend's private storage
 * with the admin's token: the file never gets a public URL.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) return Response.json({ success: false, message: "Not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });

  const token = readAdminToken(request.headers);
  if (!token) return Response.json({ success: false, message: "Unauthenticated." }, { status: 401, headers: { "Cache-Control": "no-store" } });

  try {
    return await adminStream(`/admin/evidences/${id}/stream`, { token, ip: clientIp(request.headers), range: request.headers.get("range") });
  } catch (error) {
    return adminFailure(error);
  }
}
