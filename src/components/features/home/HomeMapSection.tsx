import { Lock, Send } from "lucide-react";
import { GuidanceLinks } from "@/components/features/harassment-map/GuidanceLinks";
import { HarassmentMarkers } from "@/components/features/harassment-map/HarassmentMarkers";
import { MapLegend } from "@/components/features/harassment-map/MapLegend";
import { FadeIn } from "@/components/motion/FadeIn";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { HighlightedTitle } from "@/components/ui/HighlightedTitle";
import { MoroccoMap } from "@/components/ui/MoroccoMap";
import { Section } from "@/components/ui/Section";
import type { Messages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";
import type {
  GuidanceLink,
  HarassmentCityArea,
  HarassmentSummary,
} from "@/types";

interface HomeMapSectionProps {
  areas: HarassmentCityArea[];
  summary: HarassmentSummary;
  links: GuidanceLink[];
  t: Messages["home"]["map"];
  mapT: Messages["harassmentMap"];
}

/** "What is happening across Morocco?" — city roll-up preview linking to the street-level map. */
export function HomeMapSection({
  areas,
  summary,
  links,
  t,
  mapT,
}: HomeMapSectionProps) {
  const stats = [
    { value: pad2(summary.citiesRepresented), label: t.regions },
    { value: pad2(summary.bands.length), label: t.bands },
    { value: pad2(summary.categoriesCovered), label: t.categories },
    { value: `${summary.minimumReports}+`, label: t.minimum },
  ];

  return (
    <Section aria-labelledby="home-map-title">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <FadeIn>
          <Badge>{t.eyebrow}</Badge>
          <HighlightedTitle
            as="h2"
            id="home-map-title"
            lines={t.titleLines}
            highlight={t.titleHighlight}
            className="mt-5"
          />
          <p className="text-lead mt-5 max-w-xl">{t.body}</p>

          <dl
            aria-label={t.summaryLabel}
            className="mt-7 grid grid-cols-2 gap-3"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-surface p-4">
                <dt className="text-xs leading-5">{stat.label}</dt>
                <dd className="mt-1 text-2xl font-bold text-navy">
                  <span dir="ltr">{stat.value}</span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button href="/map">{t.explore}</Button>
            <Button
              href="/map/report"
              variant="outline"
              leftIcon={<Send aria-hidden="true" size={16} strokeWidth={2} />}
            >
              {t.report}
            </Button>
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-6">
            <Lock
              aria-hidden="true"
              size={14}
              strokeWidth={2}
              className="mt-1 shrink-0"
            />
            {t.privacyNote}
          </p>
        </FadeIn>

        <FadeIn delay={0.1} className="space-y-4">
          <MoroccoMap title={mapT.mapTitle} note={mapT.demoNotice}>
            <HarassmentMarkers areas={areas} />
          </MoroccoMap>
          <MapLegend bands={summary.bands} t={mapT.legend} />
        </FadeIn>
      </div>

      <GuidanceLinks links={links} title={t.linksTitle} className="mt-12" />
    </Section>
  );
}
