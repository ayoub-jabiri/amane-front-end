"use client";

import { EyeOff, MapPin, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { mapUrl } from "@/lib/admin/map";
import { AdminButton, ErrorBanner, Field, fieldClasses, Loading, Modal, Notice, PageTitle, Panel, StatusBadge, useErrorMessage } from "@/components/admin/ui";
import { AdminApiError, adminFetch } from "@/lib/admin/api";
import type { AdminFlaggedCell } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";
import { cn } from "@/lib/utils";

type Tab = "review" | "hidden" | "all";
type Action = { cell: AdminFlaggedCell; kind: "hide" | "restore" };

const matches: Record<Tab, (cell: AdminFlaggedCell) => boolean> = {
  review: (cell) => !cell.hidden && cell.activeFlaggers > 0,
  hidden: (cell) => cell.hidden,
  all: () => true,
};

export function FlagsPage() {
  const { t, formatDateTime } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const flags = useAdminQuery<AdminFlaggedCell[]>("/flags");
  const [tab, setTab] = useState<Tab>("review");
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const all = flags.data ?? [];
  const rows = all.filter(matches[tab]);

  function open(next: Action) {
    setAction(next);
    setReason("");
    setFailure(null);
  }

  async function confirm() {
    if (!action) return;
    setBusy(true);
    setFailure(null);
    try {
      await adminFetch(`/cells/${action.cell.cellId}/${action.kind}`, { method: "POST", body: { reason: reason.trim() || null } });
      setNotice(action.kind === "hide" ? t.flags.hidden : t.flags.restored);
      setAction(null);
      flags.reload();
    } catch (error) {
      setFailure(errorMessage(error instanceof AdminApiError ? error : new AdminApiError("network", 0)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle title={t.flags.title} subtitle={t.flags.subtitle} />
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}

      <div role="tablist" aria-label={t.flags.title} className="mb-4 inline-flex rounded-full border border-border bg-white p-1">
        {(["review", "hidden", "all"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-bold transition-colors", tab === key ? "bg-navy text-white" : "text-navy hover:bg-surface")}
          >
            {t.flags.tabs[key]} ({all.filter(matches[key]).length})
          </button>
        ))}
      </div>

      {flags.error ? <ErrorBanner error={flags.error} onRetry={flags.reload} /> : null}
      {!flags.data && !flags.error ? <Loading /> : null}

      {flags.data ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                {[`${t.flags.columns.cell} / ${t.flags.columns.position}`, `${t.flags.columns.flags} / ${t.flags.columns.incidents}`, `${t.flags.columns.status} / ${t.flags.columns.reason}`, t.flags.columns.actions].map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 text-start font-bold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={flags.loading ? "opacity-60" : undefined}>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-muted">
                    {t.flags.empty}
                  </td>
                </tr>
              ) : null}
              {rows.map((cell) => (
                <tr key={cell.cellId} className="border-b border-border align-top last:border-0">
                  <td className="px-3 py-3">
                    <p className="font-mono text-xs font-bold" dir="ltr">
                      {cell.cellId}
                    </p>
                    <a
                      href={mapUrl(cell.centerLat, cell.centerLng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs text-navy underline-offset-2 hover:underline"
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span dir="ltr">
                        {cell.centerLat.toFixed(5)}, {cell.centerLng.toFixed(5)}
                      </span>
                      <span className="sr-only">{t.common.openMap}</span>
                    </a>
                  </td>
                  <td className="px-3 py-3">
                    <p>{t.flags.activeFlags(cell.activeFlaggers, cell.totalFlaggers)}</p>
                    <p className="mt-1 text-xs text-muted">
                      {t.flags.columns.incidents}: <span className="font-bold text-navy">{cell.incidentCount}</span>
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge tone={cell.status}>{t.enums.status[cell.status]}</StatusBadge>
                    {cell.decidedAt ? <p className="mt-1 text-[0.7rem] text-muted">{formatDateTime(cell.decidedAt)}</p> : null}
                    {cell.reason ? <p className="mt-1 max-w-48 text-xs break-words text-muted">{cell.reason}</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      {!cell.hidden ? (
                        <AdminButton size="sm" variant="danger" title={t.flags.hideTitle} onClick={() => open({ cell, kind: "hide" })}>
                          <EyeOff size={14} aria-hidden="true" />
                          {t.flags.hide}
                        </AdminButton>
                      ) : null}
                      {cell.hidden || cell.activeFlaggers > 0 ? (
                        <AdminButton size="sm" variant="success" title={t.flags.restoreTitle} onClick={() => open({ cell, kind: "restore" })}>
                          <RotateCcw size={14} aria-hidden="true" />
                          {t.flags.restore}
                        </AdminButton>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}

      {action ? (
        <Modal
          title={action.kind === "hide" ? t.flags.hideTitle : t.flags.restoreTitle}
          onClose={() => setAction(null)}
          footer={
            <>
              <AdminButton onClick={() => setAction(null)}>{t.common.cancel}</AdminButton>
              <AdminButton variant={action.kind === "hide" ? "danger" : "success"} disabled={busy} onClick={confirm}>
                {action.kind === "hide" ? t.flags.confirmHide : t.flags.confirmRestore}
              </AdminButton>
            </>
          }
        >
          <p className="mb-3 font-mono text-sm text-navy" dir="ltr">
            {action.cell.cellId}
          </p>
          {failure ? (
            <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {failure}
            </p>
          ) : null}
          <Field label={t.flags.reasonLabel} help={t.flags.reasonHelp}>
            {(id) => <textarea id={id} rows={3} maxLength={255} className={cn(fieldClasses, "py-2")} value={reason} onChange={(event) => setReason(event.target.value)} />}
          </Field>
        </Modal>
      ) : null}
    </>
  );
}
