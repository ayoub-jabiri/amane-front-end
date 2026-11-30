"use client";

import { Flag, Loader2, MapPinPlus, X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import {
  BandDot,
  formatBand,
} from "@/components/features/harassment-map/bands";
import { easeOutSoft } from "@/components/motion/variants";
import { Button } from "@/components/ui/Button";
import { flagCell } from "@/lib/api/harassment";
import { ApiError } from "@/lib/api/errors";
import type { Messages } from "@/lib/i18n";
import type {
  HarassmentCategory,
  HarassmentCell,
  HarassmentPeriod,
} from "@/types";

interface AreaDetailProps {
  cell: HarassmentCell | null;
  cityName?: string;
  categories: HarassmentCategory[];
  periods: HarassmentPeriod[];
  onClose: () => void;
  onReportHere: (cell: HarassmentCell) => void;
  t: Messages["harassmentMap"];
}

type FlagStatus = "idle" | "sending" | "received" | "already-flagged" | "error" | "rateLimited" | "unavailable";

function FlagCellButton({
  cellId,
  t,
}: {
  cellId: string;
  t: Messages["harassmentMap"]["detail"];
}) {
  const [status, setStatus] = useState<FlagStatus>("idle");

  async function flag() {
    setStatus("sending");
    try {
      setStatus((await flagCell(cellId)).status);
    } catch (error) {
      const kind = error instanceof ApiError ? error.kind : undefined;
      setStatus(kind === "rateLimited" || kind === "unavailable" ? kind : "error");
    }
  }

  const message =
    status === "received"
      ? t.flagged
      : status === "already-flagged"
        ? t.alreadyFlagged
        : status === "rateLimited"
          ? t.flagRateLimited
          : status === "unavailable"
            ? t.flagUnavailable
            : status === "error"
              ? t.flagError
              : null;

  return (
    <div>
      {status === "received" || status === "already-flagged" ? null : (
        <button
          type="button"
          onClick={() => void flag()}
          disabled={status === "sending"}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-navy underline underline-offset-4 disabled:opacity-60"
        >
          {status === "sending" ? (
            <Loader2 aria-hidden="true" size={16} className="animate-spin" />
          ) : (
            <Flag aria-hidden="true" size={16} />
          )}
          {status === "sending" ? t.flagging : t.flag}
        </button>
      )}
      <p role="status" className="text-xs leading-6 text-navy">
        {message}
      </p>
    </div>
  );
}

/** Aggregate-only summary for one approximate area. Never shows counts, dates or individual reports. */
export function AreaDetail({
  cell,
  cityName,
  categories,
  periods,
  onClose,
  onReportHere,
  t,
}: AreaDetailProps) {
  const categoryLabel = new Map(
    categories.map((category) => [category.id, category.label]),
  );
  const periodLabel = new Map(
    periods.map((period) => [period.id, period.label]),
  );

  return (
    <div aria-live="polite" className="rounded-card bg-peach p-5 sm:p-6">
      {cell ? (
        <motion.div
          key={cell.cellId}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: easeOutSoft }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-navy">
                {cell.label ?? t.detail.unnamed}
              </h2>
              <p className="text-xs leading-6">
                {cityName ? `${cityName} · ` : null}
                {t.detail.approximate}
              </p>
            </div>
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
            <BandDot band={cell.band} />
            <span dir="ltr" className="text-2xl font-bold text-navy">
              {formatBand(cell.band)}
            </span>
          </p>
          {cell.topCategories.length ? (
            <>
              <p className="mt-5 text-sm font-bold text-navy">
                {t.detail.byCategory}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {cell.topCategories.map((id) => (
                  <li
                    key={id}
                    className="rounded-full bg-white px-3 py-1.5 text-sm text-navy"
                  >
                    {categoryLabel.get(id)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {cell.periods.length ? (
            <>
              <p className="mt-4 text-sm font-bold text-navy">
                {t.detail.byPeriod}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {cell.periods.map((id) => (
                  <li
                    key={id}
                    className="rounded-full bg-white px-3 py-1.5 text-sm text-navy"
                  >
                    {periodLabel.get(id)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <div className="mt-6 flex flex-col items-start gap-2">
            <Button
              variant="secondary"
              onClick={() => onReportHere(cell)}
              leftIcon={
                <MapPinPlus aria-hidden="true" size={16} strokeWidth={2} />
              }
            >
              {t.detail.reportHere}
            </Button>
            <FlagCellButton
              key={cell.cellId}
              cellId={cell.cellId}
              t={t.detail}
            />
          </div>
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
