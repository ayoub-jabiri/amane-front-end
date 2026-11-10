import { cacheLife } from "next/cache";
import { violenceTypes } from "@/data/violence";
import { apiRequest, apiRequestOptional } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { ViolenceType } from "@/types";

export async function getViolenceTypes(): Promise<ViolenceType[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<ViolenceType[]>("/topics");
  return [...violenceTypes].sort((a, b) => a.order - b.order);
}

export async function getViolenceTypeBySlug(slug: string): Promise<ViolenceType | undefined> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequestOptional<ViolenceType>(`/topics/${encodeURIComponent(slug)}`);
  return violenceTypes.find((item) => item.slug === slug);
}
