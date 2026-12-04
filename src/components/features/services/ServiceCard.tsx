import { BadgeCheck, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";
import { cn, telHref } from "@/lib/utils";
import type { SupportService } from "@/types";

interface ServiceCardProps {
  service: SupportService;
  /** Resolved location line (national label, custom label or city name). */
  location: string;
  t: Messages["services"];
  common: Messages["common"];
  compact?: boolean;
  className?: string;
}

export function ServiceCard({ service, location, t, common, compact, className }: ServiceCardProps) {
  const { action } = service;

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-card border border-border bg-white",
        compact ? "p-5" : "p-6 sm:p-7",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          tone="peach"
          icon={service.verified ? <BadgeCheck aria-hidden="true" size={14} strokeWidth={2} /> : undefined}
        >
          {t.sourceTypes[service.sourceType]}
        </Badge>
        <Badge tone="outline">{service.serviceLabel}</Badge>
      </div>

      <h3 className={cn("mt-4 font-bold text-navy", compact ? "text-base" : "text-lg sm:text-xl")}>{service.name}</h3>
      <p className="mt-1.5 flex items-center gap-1.5 text-sm">
        <MapPin aria-hidden="true" size={15} strokeWidth={2} />
        {location}
      </p>
      {service.address ? <p className="mt-1 text-sm">{service.address}</p> : null}
      {compact ? null : <p className="mt-3 flex-1 text-[0.9375rem] leading-7">{service.description}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {action.kind === "call" ? (
          (service.phones?.length ? service.phones : [action.phone]).map((phone, index) => (
            <Button
              key={phone}
              href={telHref(phone)}
              size="sm"
              variant={index === 0 ? undefined : "outline"}
              leftIcon={<Phone aria-hidden="true" size={16} strokeWidth={2} />}
              aria-label={`${t.call} ${service.name}: ${phone}`}
            >
              <span dir="ltr">{phone}</span>
            </Button>
          ))
        ) : action.url.startsWith("mailto:") ? null : (
          <Button
            href={action.url}
            external
            size="sm"
            variant="outline"
            rightIcon={<ExternalLink aria-hidden="true" size={15} strokeWidth={2} />}
            aria-label={`${action.label} ${common.opensNewTab}`}
          >
            {action.label}
          </Button>
        )}
      </div>
      {service.email ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm">
          <Mail aria-hidden="true" size={15} strokeWidth={2} />
          <a href={`mailto:${service.email}`} dir="ltr" className="break-all font-bold text-navy underline underline-offset-4">
            {service.email}
          </a>
        </p>
      ) : null}

      <p className="mt-4 border-t border-border pt-3 text-xs leading-6">
        {t.sourcePrefix} {service.source.label}
        {service.verified ? null : <span className="block text-accent">{common.pendingVerification}</span>}
      </p>
    </article>
  );
}
