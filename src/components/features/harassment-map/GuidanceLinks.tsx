import { Link } from "@/components/i18n/navigation";
import { ArrowIcon } from "@/components/ui/TextLink";
import { cn } from "@/lib/utils";
import type { GuidanceLink } from "@/types";

interface GuidanceLinksProps {
  links: GuidanceLink[];
  title?: string;
  titleId?: string;
  className?: string;
}

/** Calm next steps shown beside the map and after a report: understand, rights, pathway, services. */
export function GuidanceLinks({
  links,
  title,
  titleId,
  className,
}: GuidanceLinksProps) {
  return (
    <div className={className}>
      {title ? (
        <h2 id={titleId} className="text-lg font-bold text-navy">
          {title}
        </h2>
      ) : null}
      <ul
        className={cn(
          "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
          title && "mt-4",
        )}
      >
        {links.map((link) => (
          <li key={link.id}>
            <Link
              href={link.href}
              className="group/card flex h-full flex-col rounded-card border border-border bg-white p-5 transition-[box-shadow,transform] duration-300 ease-out-soft hover:-translate-y-0.5 hover:shadow-soft motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="flex items-center justify-between gap-2 font-bold text-navy">
                {link.title}
                <ArrowIcon />
              </span>
              <span className="mt-2 text-sm leading-6">{link.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
