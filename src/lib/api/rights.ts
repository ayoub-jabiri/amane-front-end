import { cacheLife } from "next/cache";
import {
  internationalFramework,
  internationalFrameworkCopy,
  type InternationalFrameworkCopy,
  type InternationalInstrument,
} from "@/data/international-framework";
import { legalReferenceLinks, rightTopics } from "@/data/rights";
import { localize } from "@/lib/i18n";
import type { Locale, RightTopic } from "@/types";

export async function getRightTopics(locale: Locale): Promise<RightTopic[]> {
  "use cache";
  cacheLife("hours");
  return localize<RightTopic[]>([...rightTopics], locale).sort((a, b) => a.order - b.order);
}

export async function getRightTopicBySlug(slug: string, locale: Locale): Promise<RightTopic | undefined> {
  "use cache";
  cacheLife("hours");
  const topic = rightTopics.find((item) => item.slug === slug);
  if (topic) return localize<RightTopic>(topic, locale);
  return undefined;
}

/** International instruments on women's rights, in the order of the reference document. */
export async function getInternationalFramework(locale: Locale): Promise<InternationalInstrument[]> {
  "use cache";
  cacheLife("hours");
  return localize<InternationalInstrument[]>([...internationalFramework], locale);
}

export async function getInternationalFrameworkCopy(locale: Locale): Promise<InternationalFrameworkCopy> {
  "use cache";
  cacheLife("hours");
  return localize<InternationalFrameworkCopy>(internationalFrameworkCopy, locale);
}

/** Official portals behind the legal summaries (names are locale-independent). */
export async function getLegalReferenceLinks() {
  return legalReferenceLinks;
}

/** Slugs are locale-independent: one set of URLs, prefixed per language. */
export async function getRightSlugs(): Promise<string[]> {
  return (await getRightTopics("ar")).map((topic) => topic.slug);
}
