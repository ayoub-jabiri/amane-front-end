import { communityFlagBodySchema } from "@/lib/schemas/community";
import { COMMUNITY_CACHE, flagContent, orGone } from "@/lib/server/community";
import { route } from "@/lib/server/handler";
import { ok } from "@/lib/server/respond";

export const maxDuration = 30;

/** POST /api/backend/community/flag  { type: "post" | "comment", id, reason? } -> { status: "received" | "already-flagged" } */
export const POST = route({
  source: "json",
  schema: communityFlagBodySchema,
  run: async (body, { ip }) => orGone(async () => ok(await flagContent(body, ip), 200, COMMUNITY_CACHE)),
});
