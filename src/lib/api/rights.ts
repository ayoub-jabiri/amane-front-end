import { cacheLife } from "next/cache";
import { legalReferenceLinks, rightTopics } from "@/data/rights";
import { apiRequest, apiRequestOptional } from "@/lib/api/client";
import { USE_CONTENT_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, RightTopic } from "@/types";

export async function getRightTopics(locale: Locale): Promise<RightTopic[]> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequest<RightTopic[]>("/rights", locale);
  return localize<RightTopic[]>([...rightTopics], locale).sort((a, b) => a.order - b.order);
}

export async function getRightTopicBySlug(slug: string, locale: Locale): Promise<RightTopic | undefined> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequestOptional<RightTopic>(`/rights/${encodeURIComponent(slug)}`, locale);
  const topic = rightTopics.find((item) => item.slug === slug);
  if (topic) return localize<RightTopic>(topic, locale);
  return undefined;
}

/** Official portals behind the legal summaries (names are locale-independent). */
export async function getLegalReferenceLinks() {
  return legalReferenceLinks;
}

/** Slugs are locale-independent: one set of URLs, prefixed per language. */
export async function getRightSlugs(): Promise<string[]> {
  return (await getRightTopics("ar")).map((topic) => topic.slug);
}
