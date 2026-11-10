import { Scale } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Badge } from "@/components/ui/Badge";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import { InfoCard } from "@/components/ui/InfoCard";
import { TextLink } from "@/components/ui/TextLink";
import type { Messages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";
import type { RightTopic } from "@/types";

interface RightsGridProps {
  topics: RightTopic[];
  common: Messages["common"];
}

export function RightsGrid({ topics, common }: RightsGridProps) {
  return (
    <Stagger as="ul" className="grid gap-4 md:grid-cols-2 lg:gap-5">
      {topics.map((topic) => (
        <StaggerItem as="li" key={topic.id}>
          <InfoCard
            eyebrow={`${pad2(topic.order)} / ${topic.category}`}
            title={topic.title}
            description={topic.summary}
            href={`/rights/${topic.slug}`}
            linkLabel={common.discoverMore}
            footer={
              <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                {topic.source.url ? (
                  <ExternalTextLink href={topic.source.url} newTabHint={common.opensNewTab}>
                    {common.readOfficialText}
                  </ExternalTextLink>
                ) : (
                  <TextLink href={`/rights/${topic.slug}`}>{common.discoverMore}</TextLink>
                )}
              </div>
            }
          >
            <Badge tone="white" className="mt-4 self-start" icon={<Scale aria-hidden="true" size={14} strokeWidth={2} />}>
              {topic.source.reference}
            </Badge>
          </InfoCard>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
