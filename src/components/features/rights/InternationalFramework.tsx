import { Globe } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import type { InternationalFrameworkCopy, InternationalInstrument } from "@/data/international-framework";
import type { Messages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";

interface InternationalFrameworkProps {
  instruments: InternationalInstrument[];
  copy: InternationalFrameworkCopy;
  common: Messages["common"];
}

export function InternationalFramework({ instruments, copy, common }: InternationalFrameworkProps) {
  return (
    <>
      <div className="max-w-3xl">
        <h2 id="international-framework-title" className="heading-card">
          {copy.title}
        </h2>
        <p className="mt-3 leading-8">{copy.lead}</p>
      </div>
      <Stagger as="ol" className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-5">
        {instruments.map((item, index) => (
          <StaggerItem as="li" key={item.id}>
            <Card as="article" className="flex h-full flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-navy sm:text-sm">{pad2(index + 1)}</p>
                <Badge tone="white" icon={<Globe aria-hidden="true" size={14} strokeWidth={2} />}>
                  {item.dateLabel ?? item.year}
                </Badge>
              </div>
              <h3 className="heading-card mt-3 sm:mt-4">{item.title}</h3>
              <p className="mt-3 flex-1 text-[0.9375rem] leading-8 sm:mt-4">{item.focus}</p>
              <p className="mt-4 text-xs">{item.source.label}</p>
              {item.source.url ? (
                <ExternalTextLink href={item.source.url} newTabHint={common.opensNewTab}>
                  {common.readOfficialText}
                </ExternalTextLink>
              ) : null}
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
      <p className="mt-6 max-w-3xl text-sm leading-7" role="note">
        {copy.note}
      </p>
    </>
  );
}
