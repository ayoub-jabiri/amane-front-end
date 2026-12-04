/** Himaya paths, relative to the normalized `BACKEND_URL` (`…/api/v1`), except `health`. */
export const backendEndpoints = {
  chat: "/chat",
  /** Multipart `audio` (+ optional `language`) -> `{ data: { text } }`. Anonymous, rate-limited per IP by the backend. */
  chatTranscribe: "/chat/transcribe",
  publicCells: "/public/harassment/cells",
  publicReports: "/public/harassment/reports",
  /** `cellId` must already be validated (geohash-7). */
  publicFlag: (cellId: string) => `/public/harassment/cells/${encodeURIComponent(cellId)}/flag`,
  /** Official support directory (read-only, anonymous): optional province, city, category, q, latitude, longitude. */
  publicCenters: "/public/centers",
  /** Anonymous community space: list/create posts, one post with its thread, comments, reactions, flags. */
  communityPosts: "/public/community/posts",
  communityPost: (id: number | string) => `/public/community/posts/${encodeURIComponent(String(id))}`,
  communityComments: (id: number | string) => `/public/community/posts/${encodeURIComponent(String(id))}/comments`,
  communityReactions: (id: number | string) => `/public/community/posts/${encodeURIComponent(String(id))}/reactions`,
  communityFlag: "/public/community/flag",
  /** Anonymous digital evidence: multipart `file` (+ optional `category`, `description`) -> the receipt. */
  publicEvidences: "/public/evidences",
  /** Lives at the backend root, outside `/api/v1`. */
  health: "/up",
} as const;