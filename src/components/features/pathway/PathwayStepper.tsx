import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { cn, pad2 } from "@/lib/utils";
import type { PathwayStep } from "@/types";

interface PathwayStepperProps {
  steps: PathwayStep[];
  label: string;
}

export function PathwayStepper({ steps, label }: PathwayStepperProps) {
  return (
    <Stagger as="ol" className="space-y-3" stagger={0.1}>
      {steps.map((step, index) => (
        <StaggerItem
          as="li"
          key={step.id}
          className={cn(
            "relative flex gap-4 rounded-card p-5 sm:gap-6 sm:p-7",
            index % 2 === 0 ? "bg-surface" : "bg-white",
          )}
        >
          <span
            aria-hidden="true"
            className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-navy-deep sm:size-11"
          >
            {pad2(step.order)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="heading-card">
              <span className="sr-only">
                {label} {step.order}:{" "}
              </span>
              {step.title}
            </h3>
            <p className="mt-2 text-[0.9375rem] leading-8">{step.description}</p>
            <p className="mt-4 inline-flex flex-wrap gap-x-1.5 rounded-2xl bg-white px-4 py-2 text-sm leading-6 shadow-[0_0_0_1px_var(--color-border)]">
              <span className="font-bold text-navy">{step.helpLabel}:</span>
              <span>{step.helpText}</span>
            </p>
          </div>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
