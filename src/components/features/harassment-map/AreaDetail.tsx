"use client";

import { X } from "lucide-react";
import { motion } from "motion/react";
import {
  BandDot,
  formatBand,
} from "@/components/features/harassment-map/bands";
import { easeOutSoft } from "@/components/motion/variants";
import type { Messages } from "@/lib/i18n";
import type { AggregatedHarassmentArea, HarassmentCategory } from "@/types";

interface AreaDetailProps {
  area: AggregatedHarassmentArea | null;
  categories: HarassmentCategory[];
  totalCategories: number;
  onClose: () => void;
  t: Messages["harassmentMap"];
}

/** Aggregate-only summary for one region. Never shows counts, dates or individual reports. */
export function AreaDetail({
  area,
  categories,
  totalCategories,
  onClose,
  t,
}: AreaDetailProps) {
  const categoryLabel = new Map(
    categories.map((category) => [category.id, category.label]),
  );

  return (
    <div aria-live="polite" className="rounded-card bg-peach p-5 sm:p-6">
      {area ? (
        <motion.div
          key={area.regionId}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: easeOutSoft }}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-bold text-navy">{area.name}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.detail.close}
              className="-me-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full text-navy hover:bg-white/60"
            >
              <X aria-hidden="true" size={18} strokeWidth={2} />
            </button>
          </div>
          <p className="mt-3 text-sm">{t.detail.sharedReports}</p>
          <p className="mt-1 flex items-center gap-3">
            <BandDot band={area.band} />
            <span dir="ltr" className="text-2xl font-bold text-navy">
              {formatBand(area.band)}
            </span>
          </p>
          {area.categories.length ? (
            <>
              <p className="mt-5 text-sm font-bold text-navy">
                {t.detail.byCategory}
              </p>
              <ul className="mt-2 space-y-2">
                {area.categories.map((category) => (
                  <li
                    key={category.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 text-sm"
                  >
                    <span className="text-navy">
                      {categoryLabel.get(category.id)}
                    </span>
                    <span dir="ltr" className="font-bold text-navy">
                      {formatBand(category.band)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {area.categories.length < totalCategories ? (
            <p className="mt-3 text-xs leading-6">
              {t.detail.hiddenCategories}
            </p>
          ) : null}
        </motion.div>
      ) : (
        <motion.div
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <p className="font-bold text-navy">{t.detail.emptyTitle}</p>
          <p className="mt-2 text-sm leading-7">{t.detail.emptyBody}</p>
        </motion.div>
      )}
    </div>
  );
}
