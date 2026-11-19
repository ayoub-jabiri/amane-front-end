import { Phone } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn, telHref } from "@/lib/utils";
import type { SupportService } from "@/types";

interface ChatHelplinesProps {
  /** National services reachable by phone, taken from the services directory. */
  helplines: SupportService[];
  callLabel: string;
  className?: string;
}

export function ChatHelplines({ helplines, callLabel, className }: ChatHelplinesProps) {
  if (!helplines.length) return null;
  return (
    <ul className={cn("space-y-2", className)}>
      {helplines.map((service) =>
        service.action.kind === "call" ? (
          <li key={service.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="text-sm font-bold text-navy">{service.name}</span>
            <Button
              href={telHref(service.action.phone)}
              size="sm"
              leftIcon={<Phone aria-hidden="true" size={16} strokeWidth={2} />}
              aria-label={`${callLabel} ${service.name}: ${service.action.phone}`}
            >
              <span dir="ltr">{service.action.phone}</span>
            </Button>
          </li>
        ) : null,
      )}
    </ul>
  );
}
