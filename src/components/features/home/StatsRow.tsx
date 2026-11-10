import { CountUp } from "@/components/motion/CountUp";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Container } from "@/components/ui/Container";
import type { Stat } from "@/types";

interface StatsRowProps {
  stats: Stat[];
  label: string;
  note: string;
}

export function StatsRow({ stats, label, note }: StatsRowProps) {
  return (
    <section aria-label={label} className="py-12 sm:py-16">
      <Container>
        <Stagger as="ul" className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <StaggerItem as="li" key={stat.id} className="relative">
              <p className="text-4xl font-bold text-navy sm:text-[2.75rem]">
                <CountUp value={stat.value} />
                {stat.suffix}
              </p>
              <p className="mt-2 text-sm">{stat.label}</p>
              {index < stats.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute -end-3 top-0 hidden size-1.5 rounded-full bg-primary lg:block"
                />
              ) : null}
            </StaggerItem>
          ))}
        </Stagger>
        <p className="mt-10 text-xs sm:mt-14">{note}</p>
      </Container>
    </section>
  );
}
