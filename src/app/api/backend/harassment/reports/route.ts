import { reportBodySchema } from "@/lib/schemas/harassment";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { route } from "@/lib/server/handler";
import { BACKEND_CATEGORY, occurredAtFor } from "@/lib/server/mappers";
import type { HarassmentReportResult } from "@/types";

/** Above BACKEND_TIMEOUT_MS plus a possible login. */
export const maxDuration = 30;

/** POST /api/backend/harassment/reports  { lat, lng, category, period, consent } */
export const POST = route({
  source: "json",
  schema: reportBodySchema,
  status: 201,
  run: async ({ position, category, period }, { slot }): Promise<HarassmentReportResult> => {
    await backendRequest(backendEndpoints.incidents, slot, {
      method: "POST",
      body: {
        latitude: position.lat,
        longitude: position.lng,
        category: BACKEND_CATEGORY[category],
        threat_level: 2,
        occurred_at: occurredAtFor(period),
        source: "app",
      },
    });
    // The backend publishes reports after its privacy delay; to the visitor this is always "pending".
    return { status: "pending" };
  },
});
