import { ShieldAlert } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";

interface CalloutProps {
  title: string;
  body: string;
}

export function SafetyCallout({ title, body }: CalloutProps) {
  return (
    <FadeIn>
      <div role="note" className="flex gap-4 rounded-card bg-navy p-5 text-white sm:p-6">
        <ShieldAlert aria-hidden="true" size={24} strokeWidth={2} className="mt-0.5 shrink-0 text-primary" />
        <div>
          <p className="font-bold">{title}</p>
          <p className="mt-1.5 text-sm leading-7 text-white/85">{body}</p>
        </div>
      </div>
    </FadeIn>
  );
}

export function PathwayClosing({ title, body }: CalloutProps) {
  return (
    <FadeIn className="rounded-card bg-peach p-6 text-center sm:p-10">
      <h2 className="heading-card mx-auto max-w-2xl text-balance">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-[0.9375rem] leading-8">{body}</p>
    </FadeIn>
  );
}
