import { Info } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";

interface RightsDisclaimerProps {
  title: string;
  body: string;
}

export function RightsDisclaimer({ title, body }: RightsDisclaimerProps) {
  return (
    <FadeIn>
      <div role="note" className="flex gap-4 rounded-card bg-peach p-5 sm:p-6">
        <Info aria-hidden="true" size={22} strokeWidth={2} className="mt-0.5 shrink-0 text-accent" />
        <div>
          <p className="font-bold text-navy">{title}</p>
          <p className="mt-1.5 text-sm leading-7">{body}</p>
        </div>
      </div>
    </FadeIn>
  );
}
