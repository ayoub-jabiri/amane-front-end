"use client";

import { ArrowRight, FileWarning, Flag, LifeBuoy, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { ErrorBanner, Loading, PageTitle, Panel } from "@/components/admin/ui";
import type { AdminStats } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";
import { cn } from "@/lib/utils";

function KpiCard({ label, value, hint, icon, href, tone }: { label: string; value: number; hint?: string; icon: ReactNode; href: string; tone?: "alert" }) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-2 rounded-2xl border bg-white p-4 shadow-soft transition-colors hover:border-navy/40 sm:p-5",
        tone === "alert" ? "border-amber-300" : "border-border",
      )}
    >
      <div className="flex items-center justify-between text-muted">
        <span className="text-sm font-bold">{label}</span>
        <span aria-hidden="true" className="text-navy">
          {icon}
        </span>
      </div>
      <p className="text-3xl font-bold text-navy" data-testid="kpi-value">
        {value.toLocaleString("fr-FR")}
      </p>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </Link>
  );
}

function Bars({ rows }: { rows: { key: string; label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-navy">{row.label}</span>
            <span className="font-bold text-navy">{row.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface" role="presentation">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Trend({ days }: { days: AdminStats["trend"] }) {
  const { formatDate } = useAdminI18n();
  const max = Math.max(1, ...days.map((day) => day.total));
  return (
    <ul className="flex h-40 items-end gap-2" aria-label="7 days">
      {days.map((day) => (
        <li key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-bold text-navy">{day.total}</span>
          <div className="w-full rounded-t-lg bg-primary" style={{ height: `${Math.max(4, (day.total / max) * 100)}%` }} />
          <span className="text-[0.7rem] text-muted">{formatDate(day.date + "T12:00:00", { day: "2-digit", month: "2-digit" })}</span>
        </li>
      ))}
    </ul>
  );
}

export function OverviewPage() {
  const { t } = useAdminI18n();
  const stats = useAdminQuery<AdminStats>("/stats");

  return (
    <>
      <PageTitle title={t.overview.title} subtitle={t.overview.subtitle} />
      {stats.error ? <ErrorBanner error={stats.error} onRetry={stats.reload} /> : null}
      {!stats.data && !stats.error ? <Loading /> : null}
      {stats.data ? <Overview stats={stats.data} /> : null}
    </>
  );
}

function Overview({ stats }: { stats: AdminStats }) {
  const { t } = useAdminI18n();
  const { incidents, cells, centers } = stats;
  const flaggedCommunity = stats.community.flaggedPosts + stats.community.flaggedComments;

  const categories = Object.entries(stats.byCategory)
    .map(([key, value]) => ({ key, value, label: t.enums.category[key as keyof typeof t.enums.category] ?? key }))
    .sort((a, b) => b.value - a.value);
  const periods = Object.entries(stats.byPeriod).map(([key, value]) => ({ key, value, label: t.enums.period[key as keyof typeof t.enums.period] ?? key }));

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="KPI" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t.overview.totalReports} value={incidents.total} hint={t.overview.breakdown(incidents.published, incidents.hidden)} icon={<FileWarning size={20} />} href="/admin/incidents" />
        <KpiCard label={t.overview.pending} value={incidents.pending} icon={<ShieldAlert size={20} />} href="/admin/incidents?status=pending" tone={incidents.pending > 0 ? "alert" : undefined} />
        <KpiCard label={t.overview.flagged} value={cells.flagged} hint={t.overview.hiddenCells(cells.hidden)} icon={<Flag size={20} />} href="/admin/flags" tone={cells.flagged > 0 ? "alert" : undefined} />
        <KpiCard label={t.overview.centers} value={centers.total} icon={<LifeBuoy size={20} />} href="/admin/centers" />
      </section>

      <Panel>
        <h2 className="mb-3 text-base font-bold text-navy">{t.overview.quickLinks}</h2>
        {incidents.pending === 0 && cells.flagged === 0 && flaggedCommunity === 0 ? (
          <p className="text-sm text-muted">{t.overview.nothingToDo}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {incidents.pending > 0 ? (
              <li>
                <Link href="/admin/incidents?status=pending" className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 hover:bg-amber-100">
                  {t.overview.reviewPending(incidents.pending)}
                  <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
                </Link>
              </li>
            ) : null}
            {cells.flagged > 0 ? (
              <li>
                <Link href="/admin/flags" className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 hover:bg-amber-100">
                  {t.overview.reviewFlags(cells.flagged)}
                  <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
                </Link>
              </li>
            ) : null}
            {flaggedCommunity > 0 ? (
              <li>
                <Link href="/admin/community" className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 hover:bg-amber-100">
                  {t.overview.reviewCommunity(flaggedCommunity)}
                  <ArrowRight size={16} aria-hidden="true" className="rtl:rotate-180" />
                </Link>
              </li>
            ) : null}
          </ul>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 text-base font-bold text-navy">{t.overview.byCategory}</h2>
          <Bars rows={categories} />
        </Panel>
        <Panel>
          <h2 className="mb-4 text-base font-bold text-navy">{t.overview.byPeriod}</h2>
          <Bars rows={periods} />
          <h2 className="mt-8 mb-4 text-base font-bold text-navy">{t.overview.trend}</h2>
          <Trend days={stats.trend} />
        </Panel>
      </div>
    </div>
  );
}
