import { cacheLife } from "next/cache";
import { violenceTypes } from "@/data/violence";
import { apiRequest, apiRequestOptional } from "@/lib/api/client";
import { USE_CONTENT_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, ViolenceType } from "@/types";

export async function getViolenceTypes(locale: Locale): Promise<ViolenceType[]> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequest<ViolenceType[]>("/topics", locale);
  return localize<ViolenceType[]>([...violenceTypes], locale).sort((a, b) => a.order - b.order);
}

export async function getViolenceTypeBySlug(slug: string, locale: Locale): Promise<ViolenceType | undefined> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequestOptional<ViolenceType>(`/topics/${encodeURIComponent(slug)}`, locale);
  const type = violenceTypes.find((item) => item.slug === slug);
  return type && localize<ViolenceType>(type, locale);
}

/** Slugs are locale-independent: one set of URLs, prefixed per language. */
export async function getViolenceSlugs(): Promise<string[]> {
  return (await getViolenceTypes("ar")).map((type) => type.slug);
}
