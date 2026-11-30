import { z } from "zod";
import { chatAnswerSchema } from "./chat";

/*
 * Himaya responses, validated loosely: only the fields the proxy reads are checked, unknown ones
 * are ignored. Laravel may serialize decimals as strings, so numbers accept numeric strings.
 */

const numeric = z.union([z.number(), z.string().trim().min(1).transform(Number)]).pipe(z.number());

/** `/login` and `/register`. */
export const backendTokenSchema = z.object({ data: z.object({ token: z.string().min(1) }) });

/** `POST /chat`. */
export const backendChatSchema = z.object({ data: chatAnswerSchema });

/** `GET /map/zones`: a plain GeoJSON FeatureCollection (no envelope). Features are checked one by one. */
export const backendZoneCollectionSchema = z.object({ features: z.array(z.unknown()) });

export const backendZoneFeatureSchema = z.object({
  properties: z.object({
    cell_id: z.string().min(1),
    report_count: numeric,
    top_categories: z.array(z.string()).optional(),
    periods: z.array(z.string()).optional(),
  }),
  geometry: z.object({ type: z.string().optional(), coordinates: z.tuple([numeric, numeric]) }),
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

export type ZoneFeature = z.infer<typeof backendZoneFeatureSchema>;
export type SupportCenter = z.infer<typeof backendSupportCenterSchema>;
