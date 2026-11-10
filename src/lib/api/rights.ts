import { cacheLife } from "next/cache";
import { rightTopics } from "@/data/rights";
import { apiRequest, apiRequestOptional } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { RightTopic } from "@/types";

export async function getRightTopics(): Promise<RightTopic[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<RightTopic[]>("/rights");
  return [...rightTopics].sort((a, b) => a.order - b.order);
}

export async function getRightTopicBySlug(slug: string): Promise<RightTopic | undefined> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequestOptional<RightTopic>(`/rights/${encodeURIComponent(slug)}`);
  return rightTopics.find((item) => item.slug === slug);
}
