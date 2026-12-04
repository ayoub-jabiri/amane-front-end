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
  /** Lives at the backend root, outside `/api/v1`. */
  health: "/up",
} as const;