import { homeEntryTiles, mainNav, type EntryTile } from "@/data/navigation";
import { localize } from "@/lib/i18n";
import type { Locale, NavEntry, NavItem } from "@/types";

/** Grouped under one "Explore" dropdown in the header; the footer keeps them as plain links. */
export const EXPLORE_HREFS = ["/violence", "/rights", "/pathway", "/services"];

/** Site navigation in the given language. Hrefs are locale-free; the `Link` helper prefixes them. */
export function getMainNav(locale: Locale): NavItem[] {
  return localize<NavItem[]>(mainNav, locale);
}

/** Header navigation: the `hrefs` links become one group, placed where the first of them was. */
export function groupNav(items: NavItem[], label: string, hrefs: string[] = EXPLORE_HREFS): NavEntry[] {
  const grouped = items.filter((item) => hrefs.includes(item.href));
  if (grouped.length === 0) return items;
  const entries: NavEntry[] = [];
  for (const item of items) {
    if (!hrefs.includes(item.href)) entries.push(item);
    else if (item === grouped[0]) entries.push({ label, items: grouped });
  }
  return entries;
}

export function getHomeEntryTiles(locale: Locale): EntryTile[] {
  return localize<EntryTile[]>(homeEntryTiles, locale);
}
