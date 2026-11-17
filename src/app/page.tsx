import { ChatPreview } from "@/components/features/home/ChatPreview";
import { FeatureTiles } from "@/components/features/home/FeatureTiles";
import { HomeHero } from "@/components/features/home/HomeHero";
import { HomeMapSection } from "@/components/features/home/HomeMapSection";
import { StatsRow } from "@/components/features/home/StatsRow";
import { StepsShowcase } from "@/components/features/home/StepsShowcase";
import { homeEntryTiles } from "@/data/navigation";
import {
  getCityAreas,
  getHarassmentGuidanceLinks,
  getHarassmentSummary,
} from "@/lib/api/harassment";
import { getStats } from "@/lib/api/stats";
import { getMessages } from "@/lib/i18n";

export default async function HomePage() {
  const t = getMessages();
  const [stats, areas, summary, links] = await Promise.all([
    getStats(),
    getCityAreas(),
    getHarassmentSummary(),
    getHarassmentGuidanceLinks(),
  ]);

  return (
    <>
      <HomeHero t={t.home} />
      <HomeMapSection
        areas={areas}
        summary={summary}
        links={links}
        t={t.home.map}
        mapT={t.harassmentMap}
      />
      <StatsRow
        stats={stats}
        label={t.home.statsLabel}
        note={t.home.statsNote}
      />
      <StepsShowcase t={t.home.showcase} />
      <FeatureTiles
        title={t.home.start.title}
        lead={t.home.start.lead}
        tiles={homeEntryTiles}
        linkLabel={t.common.discoverMore}
      />
      <ChatPreview t={t.home.chatCta} />
    </>
  );
}
