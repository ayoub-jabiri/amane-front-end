import { homeEntryTiles, mainNav, type EntryTile } from "@/data/navigation";
import { localize } from "@/lib/i18n";
import type { Locale, NavItem } from "@/types";

/** Site navigation in the given language. Hrefs are locale-free; the `Link` helper prefixes them. */
export function getMainNav(locale: Locale): NavItem[] {
  return localize<NavItem[]>(mainNav, locale);
}

export function getHomeEntryTiles(locale: Locale): EntryTile[] {
  return localize<EntryTile[]>(homeEntryTiles, locale);
}
