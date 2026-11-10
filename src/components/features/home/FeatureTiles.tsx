import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { InfoCard } from "@/components/ui/InfoCard";
import { Section } from "@/components/ui/Section";
import type { EntryTile } from "@/data/navigation";

interface FeatureTilesProps {
  title: string;
  lead: string;
  tiles: EntryTile[];
  linkLabel: string;
}

export function FeatureTiles({ title, lead, tiles, linkLabel }: FeatureTilesProps) {
  return (
    <Section aria-labelledby="start-title" className="pt-14 sm:pt-20">
      <h2 id="start-title" className="heading-section">
        {title}
      </h2>
      <p className="mt-3 text-sm">{lead}</p>
      <Stagger as="ul" className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-5">
        {tiles.map((tile) => (
          <StaggerItem as="li" key={tile.id}>
            <InfoCard
              eyebrow={tile.eyebrow}
              title={tile.title}
              description={tile.description}
              href={tile.href}
              linkLabel={linkLabel}
            />
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}
