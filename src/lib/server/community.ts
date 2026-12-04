import "server-only";
import {
  backendCommentSchema,
  backendFeedSchema,
  backendFlagSchema,
  backendPostSchema,
  backendReactionSchema,
  backendThreadSchema,
  communityPostSchema,
  communityIdParamsSchema,
  communityThreadSchema,
  type CommunityComment,
  type CommunityFeed,
  type CommunityPost,
  type CommunityThread,
  type ReactionState,
} from "@/lib/schemas/community";
import { BackendError, backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { validItems } from "@/lib/server/validate";
import type { z } from "zod";
import type {
  communityCommentBodySchema,
  communityFeedQuerySchema,
  communityFlagBodySchema,
  communityPostBodySchema,
} from "@/lib/schemas/community";

/*
 * Server side of the anonymous community space. Every call forwards the visitor's IP (the backend only keeps its
 * HMAC) so reactions, flags and rate limits are scoped per visitor. Answers depend on the visitor, so the proxy
 * routes mark them `no-store`.
 */

/** Never cached: `viewer_reactions` is different for every visitor. */
export const COMMUNITY_CACHE = { "Cache-Control": "private, no-store" } as const;

export async function loadFeed(query: z.infer<typeof communityFeedQuerySchema>, ip?: string): Promise<CommunityFeed> {
  const params = new URLSearchParams({ per_page: "10" });
  if (query.category) params.set("category", query.category);
  if (query.sort) params.set("sort", query.sort);
  if (query.q) params.set("q", query.q);
  if (query.page) params.set("page", String(query.page));

  const reply = await backendRequest(backendEndpoints.communityPosts, { query: params, ip, schema: backendFeedSchema });
  return {
    posts: validItems(reply.data, communityPostSchema, "community posts"),
    page: reply.meta.current_page,
    lastPage: reply.meta.last_page,
    total: reply.meta.total,
  };
}

/** `null` when the story does not exist (or is not public anymore). */
export async function loadThread(id: string, ip?: string): Promise<CommunityThread | null> {
  try {
    const reply = await backendRequest(backendEndpoints.communityPost(id), { ip, schema: backendThreadSchema });
    const thread = communityThreadSchema.safeParse(reply.data);
    if (!thread.success) throw new BackendError("Unexpected community thread", 502, undefined, { cause: thread.error });
    return thread.data;
  } catch (error) {
    if (error instanceof BackendError && error.status === 404) return null;
    throw error;
  }
}

export async function createPost(body: z.infer<typeof communityPostBodySchema>, ip?: string): Promise<CommunityPost> {
  const reply = await backendRequest(backendEndpoints.communityPosts, { method: "POST", body, ip, schema: backendPostSchema });
  return reply.data;
}

export async function createComment(id: string, body: z.infer<typeof communityCommentBodySchema>, ip?: string): Promise<CommunityComment> {
  const reply = await backendRequest(backendEndpoints.communityComments(id), { method: "POST", body, ip, schema: backendCommentSchema });
  return reply.data;
}

export async function toggleReaction(id: string, type: string, ip?: string): Promise<ReactionState> {
  const reply = await backendRequest(backendEndpoints.communityReactions(id), { method: "POST", body: { type }, ip, schema: backendReactionSchema });
  return reply.data;
}

export async function flagContent(body: z.infer<typeof communityFlagBodySchema>, ip?: string) {
  const reply = await backendRequest(backendEndpoints.communityFlag, { method: "POST", body, ip, schema: backendFlagSchema });
  return reply.data;
}

/** A story or comment that was removed in the meantime answers 404 (not the generic error). */
export async function orGone(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof BackendError && error.status === 404) {
      return Response.json({ success: false, message: "Not found" }, { status: 404, headers: COMMUNITY_CACHE });
    }
    throw error;
  }
}

/** The validated numeric `[id]` of a route, or `null` for anything else. */
export async function postIdOf(params: Promise<Record<string, string>>): Promise<string | null> {
  const parsed = communityIdParamsSchema.safeParse(await params);
  return parsed.success ? parsed.data.id : null;
}
