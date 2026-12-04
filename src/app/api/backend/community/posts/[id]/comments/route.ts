import { communityCommentBodySchema } from "@/lib/schemas/community";
import { COMMUNITY_CACHE, createComment, orGone, postIdOf } from "@/lib/server/community";
import { route } from "@/lib/server/handler";
import { invalid, ok } from "@/lib/server/respond";

export const maxDuration = 30;

/** POST /api/backend/community/posts/[id]/comments  { body, alias?, parent_id? } */
export const POST = route({
  source: "json",
  schema: communityCommentBodySchema,
  run: async (body, { ip, params }) => {
    const id = await postIdOf(params);
    return id ? orGone(async () => ok(await createComment(id, body, ip), 201, COMMUNITY_CACHE)) : invalid("Invalid id");
  },
});
