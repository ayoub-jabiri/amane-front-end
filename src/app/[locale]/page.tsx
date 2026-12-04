import { ChatPreview } from "@/components/features/home/ChatPreview";
import { CommunityHomeCta } from "@/components/features/community/CommunityHomeCta";
import { FeatureTiles } from "@/components/features/home/FeatureTiles";
import { HomeHero } from "@/components/features/home/HomeHero";
import { HomeMapSection } from "@/components/features/home/HomeMapSection";
import { StatsRow } from "@/components/features/home/StatsRow";
import { StepsShowcase } from "@/components/features/home/StepsShowcase";
import { getHomeEntryTiles } from "@/lib/api/navigation";
import {
  getHarassmentGuidanceLinks,
  getHarassmentSummary,
} from "@/lib/api/harassment";
import { getStats } from "@/lib/api/stats";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";
import { getOverviewCityAreas } from "@/lib/server/cells";

export async function generateMetadata() {
  return getPageMetadata("/");
}

export default async function HomePage() {
  const locale = await getLocale();
  const [t, stats, areas, links, homeEntryTiles] = await Promise.all([
    getMessages(locale),
    getStats(locale),
    getOverviewCityAreas(locale),
    getHarassmentGuidanceLinks(locale),
    getHomeEntryTiles(locale),
  ]);
  const summary = await getHarassmentSummary(areas);

  return (
    <>
      <HomeHero t={t.home} />
      <HomeMapSection
        areas={areas}
        summary={summary}
        links={links}
        t={t.home.map}
        mapT={t.harassmentMap}
        mapLabels={t.mapView}
      />
      <StatsRow
        stats={stats}
        label={t.home.statsLabel}
        note={t.home.statsNote}
      />
      <StepsShowcase t={t.home.showcase} />
      <CommunityHomeCta t={t.community.homeCta} />
      <FeatureTiles
        title={t.home.start.title}
        lead={t.home.start.lead}
        tiles={homeEntryTiles}
        linkLabel={t.common.discoverMore}
      />
      <ChatPreview t={t.home.chatCta} whatsappT={t.whatsapp} opensNewTab={t.common.opensNewTab} />
    </>
  );
}
