import { communityReactionBodySchema } from "@/lib/schemas/community";
import { COMMUNITY_CACHE, orGone, postIdOf, toggleReaction } from "@/lib/server/community";
import { route } from "@/lib/server/handler";
import { invalid, ok } from "@/lib/server/respond";

export const maxDuration = 30;

/** POST /api/backend/community/posts/[id]/reactions  { type: "heart" | "strength" | "hug" } -> toggles it for this visitor */
export const POST = route({
  source: "json",
  schema: communityReactionBodySchema,
  run: async ({ type }, { ip, params }) => {
    const id = await postIdOf(params);
    return id ? orGone(async () => ok(await toggleReaction(id, type, ip), 200, COMMUNITY_CACHE)) : invalid("Invalid id");
  },
});
