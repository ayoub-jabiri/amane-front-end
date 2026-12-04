import { communityFeedQuerySchema, communityPostBodySchema } from "@/lib/schemas/community";
import { COMMUNITY_CACHE, createPost, loadFeed } from "@/lib/server/community";
import { route } from "@/lib/server/handler";
import { ok } from "@/lib/server/respond";

/** Above BACKEND_TIMEOUT_MS plus one cold-start retry. */
export const maxDuration = 30;

/** GET /api/backend/community/posts?category=&sort=&q=&page= -> { posts, page, lastPage, total } */
export const GET = route({
  source: "query",
  schema: communityFeedQuerySchema,
  run: async (query, { ip }) => ok(await loadFeed(query, ip), 200, COMMUNITY_CACHE),
});

/** POST /api/backend/community/posts  { category, alias?, title?, body } */
export const POST = route({
  source: "json",
  schema: communityPostBodySchema,
  run: async (body, { ip }) => ok(await createPost(body, ip), 201, COMMUNITY_CACHE),
});
