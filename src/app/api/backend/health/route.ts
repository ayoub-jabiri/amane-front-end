import { connection } from "next/server";
import { backendHealthy } from "@/lib/server/backend";

/**
 * GET /api/backend/health  ->  { status: "ok" | "unavailable" }
 * For deployment checks only (public pages never call it). Pings the backend's root `/up`; the
 * response carries no URL, headers or details.
 */
export async function GET() {
  // Always at request time, never prerendered or cached.
  await connection();
  const healthy = await backendHealthy();
  return Response.json(
    { status: healthy ? "ok" : "unavailable" },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
