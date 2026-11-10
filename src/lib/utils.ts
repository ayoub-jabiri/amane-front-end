import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 4 → "04", matching the two-digit numbering used across the design. */
export function pad2(value: number) {
  return value.toString().padStart(2, "0");
}

const dateFormatter = new Intl.DateTimeFormat("ar-u-nu-latn", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
