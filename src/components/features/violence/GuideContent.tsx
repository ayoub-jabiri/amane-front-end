import { Check } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";
import type { ViolenceType } from "@/types";

interface GuideContentProps {
  guide: ViolenceType;
  t: Messages["guide"];
}

export function GuideContent({ guide, t }: GuideContentProps) {
  return (
    <div className="space-y-12 sm:space-y-14">
      <FadeIn>
        <section id="definition" aria-labelledby="definition-title" className="scroll-mt-28">
          <h2 id="definition-title" className="heading-card">
            {t.whatIs} {guide.title}
            {t.questionMark}
          </h2>
          <p className="mt-4 text-[0.9375rem] leading-8 sm:text-base sm:leading-9">{guide.definition}</p>
        </section>
      </FadeIn>

      <section id="signs" aria-labelledby="signs-title" className="scroll-mt-28">
        <h2 id="signs-title" className="heading-card">
          {t.signsTitle}
        </h2>
        <p className="mt-3 text-[0.9375rem]">{guide.warningSignsIntro}</p>
        <Stagger as="ol" className="mt-6 grid gap-3 sm:grid-cols-2">
          {guide.warningSigns.map((sign, index) => (
            <StaggerItem as="li" key={sign} className="flex items-start gap-3 rounded-2xl bg-peach p-4 sm:p-5">
              <span aria-hidden="true" className="text-sm font-bold text-accent">
                {pad2(index + 1)}
              </span>
              <span className="text-[0.9375rem] leading-7 text-navy">{sign}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <FadeIn>
        <section
          id="example"
          aria-labelledby="example-title"
          className="scroll-mt-28 rounded-card bg-surface p-6 sm:p-8"
        >
          <h2 id="example-title" className="heading-card">
            {t.exampleTitle}
          </h2>
          <p className="mt-4 text-[0.9375rem] leading-8">{guide.example}</p>
        </section>
      </FadeIn>

      <FadeIn>
        <section id="next" aria-labelledby="next-title" className="scroll-mt-28">
          <h2 id="next-title" className="heading-card">
            {t.whatToDoTitle}
          </h2>
          <p className="mt-3 text-[0.9375rem]">{guide.whatToDoIntro}</p>
          <ul className="mt-5 space-y-3">
            {guide.whatToDo.map((item) => (
              <li key={item} className="flex items-start gap-3 text-[0.9375rem] leading-7">
                <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
                  <Check aria-hidden="true" size={13} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Button href="/pathway" className="mt-8">
            {t.cta}
          </Button>
        </section>
      </FadeIn>
    </div>
  );
}
