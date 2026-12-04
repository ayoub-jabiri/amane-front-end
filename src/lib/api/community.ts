import {
  communityCommentSchema,
  communityFeedSchema,
  communityFlagResultSchema,
  communityPostSchema,
  communityThreadSchema,
  reactionStateSchema,
  type CommunityCategory,
  type CommunityComment,
  type CommunityFeed,
  type CommunityPost,
  type CommunitySort,
  type CommunityThread,
  type ReactionState,
  type ReactionType,
} from "@/lib/schemas/community";
import { apiRequest } from "./client";

/*
 * Client data layer of the anonymous community space, through the same-origin proxy (src/app/api/backend/community).
 * No account, token or cookie: the backend scopes reactions and flags by the visitor's IP (forwarded by the proxy),
 * of which it only keeps an HMAC. Failures are `ApiError`s: `rateLimited` (429), `invalid` (422; a message containing
 * "contact-details" means a phone number or an email was found), `unavailable` (503/504).
 */

export interface FeedQuery {
  category: CommunityCategory | "all";
  sort: CommunitySort;
  q: string;
  page: number;
}

export function getFeed({ category, sort, q, page }: FeedQuery, signal?: AbortSignal): Promise<CommunityFeed> {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", category);
  if (sort !== "recent") params.set("sort", sort);
  if (q.trim()) params.set("q", q.trim());
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return apiRequest(`/community/posts${query ? `?${query}` : ""}`, { schema: communityFeedSchema, signal });
}

export function getThread(id: number | string, signal?: AbortSignal): Promise<CommunityThread> {
  return apiRequest(`/community/posts/${encodeURIComponent(String(id))}`, { schema: communityThreadSchema, signal });
}

export interface NewPost {
  category: CommunityCategory;
  alias?: string;
  title?: string;
  body: string;
}

export function createPost(input: NewPost): Promise<CommunityPost> {
  return apiRequest("/community/posts", { method: "POST", body: input, schema: communityPostSchema });
}

export interface NewComment {
  body: string;
  alias?: string;
  parent_id?: number;
}

export function createComment(postId: number, input: NewComment): Promise<CommunityComment> {
  return apiRequest(`/community/posts/${postId}/comments`, { method: "POST", body: input, schema: communityCommentSchema });
}

/** Adds the visitor's reaction, or removes it when it was already there. */
export function toggleReaction(postId: number, type: ReactionType): Promise<ReactionState> {
  return apiRequest(`/community/posts/${postId}/reactions`, { method: "POST", body: { type }, schema: reactionStateSchema });
}

export function flagContent(type: "post" | "comment", id: number, reason?: string) {
  return apiRequest("/community/flag", { method: "POST", body: { type, id, reason }, schema: communityFlagResultSchema });
}
