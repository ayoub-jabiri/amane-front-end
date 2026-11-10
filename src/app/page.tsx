import { ChatPreview } from "@/components/features/home/ChatPreview";
import { FeatureTiles } from "@/components/features/home/FeatureTiles";
import { HomeHero } from "@/components/features/home/HomeHero";
import { StatsRow } from "@/components/features/home/StatsRow";
import { StepsShowcase } from "@/components/features/home/StepsShowcase";
import { homeEntryTiles } from "@/data/navigation";
import { getStats } from "@/lib/api/stats";
import { getMessages } from "@/lib/i18n";

export default async function HomePage() {
  const t = getMessages();
  const stats = await getStats();

  return (
    <>
      <HomeHero t={t.home} />
      <StatsRow stats={stats} label={t.home.statsLabel} note={t.home.statsNote} />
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
