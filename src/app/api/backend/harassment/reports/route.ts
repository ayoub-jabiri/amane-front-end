import { reportBodySchema } from "@/lib/schemas/harassment";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { route } from "@/lib/server/handler";
import type { HarassmentReportResult } from "@/types";

/** Above BACKEND_TIMEOUT_MS (POSTs are never retried). */
export const maxDuration = 30;

/** POST /api/backend/harassment/reports  { lat, lng, category, period, consent } */
export const POST = route({
  source: "json",
  schema: reportBodySchema,
  status: 201,
  run: async ({ position, category, period }, { ip }): Promise<HarassmentReportResult> => {
    // Only the public fields the backend accepts (it rejects any other): no identifying data.
    await backendRequest(backendEndpoints.publicReports, {
      method: "POST",
      body: { lat: position.lat, lng: position.lng, category, period, consent: true },
      ip,
    });
    // The backend answers "pending" even for duplicates; to the visitor this is always "pending".
    return { status: "pending" };
  },
});