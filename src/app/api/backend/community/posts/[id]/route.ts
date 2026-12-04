import { communityIdParamsSchema } from "@/lib/schemas/community";
import { COMMUNITY_CACHE, loadThread } from "@/lib/server/community";
import { route } from "@/lib/server/handler";
import { ok } from "@/lib/server/respond";

export const maxDuration = 30;

/** GET /api/backend/community/posts/[id] -> the story with its comments and replies */
export const GET = route({
  source: "params",
  schema: communityIdParamsSchema,
  run: async ({ id }, { ip }) => {
    const thread = await loadThread(id, ip);
    return thread
      ? ok(thread, 200, COMMUNITY_CACHE)
      : Response.json({ success: false, message: "Not found" }, { status: 404, headers: COMMUNITY_CACHE });
  },
});
