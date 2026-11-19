import { isInsideMorocco } from "@/lib/geo/morocco";
import { backendRequest, pickSlot } from "@/lib/server/backend";
import { BACKEND_CATEGORY, isCategoryId, isPeriodId, occurredAtFor } from "@/lib/server/mappers";
import { fail, invalid, ok } from "@/lib/server/respond";
import type { HarassmentReportResult } from "@/types";

/** POST /api/backend/harassment/reports  { lat, lng, category, period, consent } */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || body.consent !== true) return invalid("Consent is required");
  const { lat, lng, category, period } = body;
  if (typeof lat !== "number" || typeof lng !== "number" || !isInsideMorocco(lat, lng)) {
    return invalid("The position must be inside Morocco");
  }
  if (!isCategoryId(category)) return invalid("Unknown category");
  if (!isPeriodId(period)) return invalid("Unknown period");

  try {
    await backendRequest("/incidents", pickSlot(request.headers), {
      method: "POST",
      body: {
        latitude: lat,
        longitude: lng,
        category: BACKEND_CATEGORY[category],
        threat_level: 2,
        occurred_at: occurredAtFor(period),
        source: "app",
      },
    });
    // The backend publishes reports after its privacy delay; to the visitor this is always "pending".
    return ok<HarassmentReportResult>({ status: "pending" }, 201);
  } catch (error) {
    return fail(error);
  }
}
