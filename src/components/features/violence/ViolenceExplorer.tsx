"use client";

import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useMemo, useState } from "react";
import { easeOutSoft } from "@/components/motion/variants";
import { EmptyState } from "@/components/ui/EmptyState";
import { InfoCard } from "@/components/ui/InfoCard";
import { Input } from "@/components/ui/Input";
import { PillFilter } from "@/components/ui/PillFilter";
import type { Messages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";
import type { ViolenceType } from "@/types";

const ALL = "all";

interface ViolenceExplorerProps {
  types: ViolenceType[];
  t: Messages["violence"];
  linkLabel: string;
}

function matches(type: ViolenceType, query: string) {
  if (!query) return true;
  const haystack = [type.title, type.summary, type.category, type.definition, ...type.warningSigns].join(" ");
  return haystack.toLowerCase().includes(query.toLowerCase());
}

export function ViolenceExplorer({ types, t, linkLabel }: ViolenceExplorerProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const deferredQuery = useDeferredValue(query.trim());

  const options = useMemo(
    () => [
      { value: ALL, label: `${t.filterAll} · ${pad2(types.length)}` },
      ...types.map((type) => ({ value: type.slug, label: type.category })),
    ],
    [types, t.filterAll],
  );

  const visible = types.filter(
    (type) => (category === ALL || type.slug === category) && matches(type, deferredQuery),
  );

  function reset() {
    setQuery("");
    setCategory(ALL);
  }

  return (
    <div>
      <Input
        type="search"
        label={t.searchLabel}
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="max-w-3xl"
      />
      <PillFilter options={options} value={category} onChange={setCategory} label={t.filtersLabel} className="mt-5" />

      <div className="mt-10 flex flex-wrap items-baseline justify-between gap-2" aria-live="polite">
        <p className="font-bold text-navy">
          {pad2(visible.length)} {t.resultsSuffix}
        </p>
        <p className="text-sm">{t.resultsHint}</p>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={t.emptyTitle}
            description={t.emptyBody}
            action={
              <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-navy underline underline-offset-4">
                {t.filterAll}
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-5">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((type) => (
              <motion.li
                key={type.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3, ease: easeOutSoft }}
              >
                <InfoCard
                  eyebrow={`${pad2(type.order)} / ${type.category}`}
                  title={type.title}
                  description={type.summary}
                  href={`/violence/${type.slug}`}
                  linkLabel={linkLabel}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
