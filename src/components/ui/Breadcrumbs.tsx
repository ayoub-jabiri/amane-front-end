import { Fragment } from "react";
import { Link } from "@/components/i18n/navigation";

interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav aria-label={label} className="mb-5 text-sm">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((item, index) => (
          <Fragment key={item.label}>
            {index > 0 ? <li aria-hidden="true">/</li> : null}
            <li>
              {item.href ? (
                <Link href={item.href} className="hover:text-navy hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-navy">
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
