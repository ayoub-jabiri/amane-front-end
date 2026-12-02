import { z } from "zod";
import { chatAnswerSchema, transcriptSchema } from "./chat";
import { CELL_ID, categoryIdSchema, periodIdSchema, reportBandSchema } from "./common";

/*
 * Himaya responses, validated loosely: only the fields the proxy reads are checked, unknown ones
 * are ignored. Laravel may serialize decimals as strings, so numbers accept numeric strings.
 */

const numeric = z.union([z.number(), z.string().trim().min(1).transform(Number)]).pipe(z.number());

/** `POST /chat`. */
export const backendChatSchema = z.object({ data: chatAnswerSchema });

/** `POST /chat/transcribe` (to be added on the backend): `{ data: { text } }`. */
export const backendTranscriptSchema = z.object({ data: transcriptSchema });

/** `GET /public/harassment/cells`: `{ data: Cell[] }`. Cells are checked one by one. */
export const backendPublicCellsSchema = z.object({ data: z.array(z.unknown()) });

/** A published cell: centre and band only (no counts, scores or timestamps). */
export const backendPublicCellSchema = z.object({
  cellId: z.string().regex(CELL_ID),
  centerLat: numeric,
  centerLng: numeric,
  band: reportBandSchema,
  topCategories: z.array(categoryIdSchema),
  periods: z.array(periodIdSchema),
});

/** `GET /centers/nearest`: `{ data: SupportCenter[] }`. Centers are checked one by one. */
export const backendCentersSchema = z.object({ data: z.array(z.unknown()) });

export const backendSupportCenterSchema = z.object({
  id: numeric,
  name: z.string(),
  type: z.string(),
  phone: z
    .string()
    .nullish()
    .transform((phone) => phone ?? ""),
  latitude: numeric,
  longitude: numeric,
});

export type PublicCell = z.infer<typeof backendPublicCellSchema>;
export type SupportCenter = z.infer<typeof backendSupportCenterSchema>;
