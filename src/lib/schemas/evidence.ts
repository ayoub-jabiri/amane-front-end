import { z } from "zod";

/*
 * Digital evidence declaration: a photo or video is uploaded anonymously, kept privately by the backend, and the
 * visitor gets a tamper-proof receipt (reference code, SHA-256 fingerprint, UTC time). Limits mirror the backend
 * (config/safety.php `evidence`).
 */

export const EVIDENCE_MAX_BYTES = 50 * 1024 * 1024;
export const EVIDENCE_DESCRIPTION_MAX = 500;
export const EVIDENCE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime"] as const;
export const EVIDENCE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "mp4", "mov"] as const;
/** Value of the file input's `accept` attribute. */
export const EVIDENCE_ACCEPT = [...EVIDENCE_MIME_TYPES, ...EVIDENCE_EXTENSIONS.map((extension) => `.${extension}`)].join(",");
export const evidenceCategories = ["verbal", "following", "unwanted-contact", "work-study", "domestic", "cyber", "other"] as const;

export type EvidenceCategory = (typeof evidenceCategories)[number];
export type EvidenceFileProblem = "empty" | "tooLarge" | "type";

/** `EV-2026-K7M2QX`: the receipt code (no 0, 1, I, L, O). */
export const EVIDENCE_REFERENCE = /^EV-\d{4}-[A-HJKMNP-Z2-9]{6}$/;

/**
 * Client-side pre-check (the backend is the authority and checks the real content). Some systems report no MIME type
 * for `.mov` files, so the extension is accepted when the type is empty.
 */
export function checkEvidenceFile(file: { name: string; type: string; size: number }): EvidenceFileProblem | null {
  if (file.size <= 0) return "empty";
  if (file.size > EVIDENCE_MAX_BYTES) return "tooLarge";
  const type = file.type.toLowerCase();
  if ((EVIDENCE_MIME_TYPES as readonly string[]).includes(type)) return null;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!type && (EVIDENCE_EXTENSIONS as readonly string[]).includes(extension)) return null;
  return "type";
}

export const evidenceReceiptSchema = z.object({
  reference_code: z.string().regex(EVIDENCE_REFERENCE),
  file_hash: z.string().regex(/^[0-9a-f]{64}$/),
  file_type: z.string(),
  file_size: z.number().int().nonnegative(),
  recorded_at: z.string(),
});

export type EvidenceReceipt = z.infer<typeof evidenceReceiptSchema>;

/** Backend answer of `POST /public/evidences` (server only). */
export const backendEvidenceSchema = z.object({ data: evidenceReceiptSchema });
