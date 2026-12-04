"use client";

import { Check, EyeOff, MapPin, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton, ErrorBanner, fieldClasses, Field, Loading, Modal, Notice, PageTitle, Pagination, Panel, StatusBadge, useErrorMessage } from "@/components/admin/ui";
import { AdminApiError, adminFetch } from "@/lib/admin/api";
import type { AdminIncident, IncidentStatus } from "@/lib/admin/types";
import { mapUrl } from "@/lib/admin/map";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";

const STATUSES: IncidentStatus[] = ["published", "pending", "hidden"];
const CATEGORIES = ["verbal", "following", "blocking_path", "physical_contact", "exposure", "intimidation", "work_study", "other"] as const;
const SOURCES = ["app", "web", "demo"] as const;

interface Filters {
  status: string;
  category: string;
  source: string;
  cell_id: string;
  from: string;
  to: string;
}

const EMPTY: Filters = { status: "", category: "", source: "", cell_id: "", from: "", to: "" };

export function IncidentsPage() {
  const { t, formatDateTime } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const initialStatus = useSearchParams().get("status");
  const [filters, setFilters] = useState<Filters>({ ...EMPTY, status: STATUSES.includes(initialStatus as IncidentStatus) ? (initialStatus as string) : "" });
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<AdminIncident | null>(null);

  // The backend only accepts a complete geohash-7 cell id.
  const cellId = filters.cell_id.trim().toLowerCase();
  const list = useAdminQuery<AdminIncident[]>("/incidents", { ...filters, cell_id: /^[0-9b-hjkmnp-z]{7}$/.test(cellId) ? cellId : "", page, per_page: 20 });

  function change(patch: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  }

  async function act(id: number, run: () => Promise<unknown>, success: string) {
    setBusyId(id);
    setNotice(null);
    setFailure(null);
    try {
      await run();
      setNotice(success);
      setToDelete(null);
      list.reload();
    } catch (error) {
      setFailure(errorMessage(error instanceof AdminApiError ? error : new AdminApiError("network", 0)));
    } finally {
      setBusyId(null);
    }
  }

  const setStatus = (incident: AdminIncident, status: IncidentStatus) =>
    act(incident.id, () => adminFetch(`/incidents/${incident.id}/status`, { method: "PATCH", body: { status } }), t.incidents.updated);

  const rows = list.data ?? [];

  return (
    <>
      <PageTitle title={t.incidents.title} subtitle={t.incidents.subtitle} />
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}
      {failure ? (
        <p role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {failure}
        </p>
      ) : null}

      <Panel className="mb-4">
        <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-6" onSubmit={(event) => event.preventDefault()} aria-label={t.incidents.title}>
          <Field label={t.incidents.filters.status}>
            {(id) => (
              <select id={id} className={fieldClasses} value={filters.status} onChange={(event) => change({ status: event.target.value })}>
                <option value="">{t.common.all}</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t.enums.status[status]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t.incidents.filters.category}>
            {(id) => (
              <select id={id} className={fieldClasses} value={filters.category} onChange={(event) => change({ category: event.target.value })}>
                <option value="">{t.common.all}</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {t.enums.category[category]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t.incidents.filters.source}>
            {(id) => (
              <select id={id} className={fieldClasses} value={filters.source} onChange={(event) => change({ source: event.target.value })}>
                <option value="">{t.common.all}</option>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {t.enums.source[source]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t.incidents.filters.cell}>
            {(id) => <input id={id} dir="ltr" maxLength={7} className={fieldClasses} value={filters.cell_id} onChange={(event) => change({ cell_id: event.target.value })} placeholder="ezs42e7" />}
          </Field>
          <Field label={t.incidents.filters.from}>
            {(id) => <input id={id} type="date" dir="ltr" className={fieldClasses} value={filters.from} max={filters.to || undefined} onChange={(event) => change({ from: event.target.value })} />}
          </Field>
          <Field label={t.incidents.filters.to}>
            {(id) => <input id={id} type="date" dir="ltr" className={fieldClasses} value={filters.to} min={filters.from || undefined} onChange={(event) => change({ to: event.target.value })} />}
          </Field>
        </form>
        <div className="mt-3 flex justify-end">
          <AdminButton size="sm" variant="ghost" onClick={() => change(EMPTY)}>
            {t.incidents.filters.reset}
          </AdminButton>
        </div>
      </Panel>

      {list.error ? <ErrorBanner error={list.error} onRetry={list.reload} /> : null}
      {!list.data && !list.error ? <Loading /> : null}

      {list.data ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                {[
                  `${t.incidents.columns.id} / ${t.incidents.columns.status}`,
                  `${t.incidents.columns.category} / ${t.incidents.columns.threat}`,
                  `${t.incidents.columns.occurred} / ${t.incidents.columns.source}`,
                  t.incidents.columns.cell,
                  t.incidents.columns.actions,
                ].map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 text-start font-bold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={list.loading ? "opacity-60" : undefined}>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted">
                    {t.common.empty}
                  </td>
                </tr>
              ) : null}
              {rows.map((incident) => (
                <tr key={incident.id} className="border-b border-border align-top last:border-0">
                  <td className="px-3 py-3">
                    <p className="mb-1 font-mono text-xs text-muted">#{incident.id}</p>
                    <StatusBadge tone={incident.status}>{t.enums.status[incident.status]}</StatusBadge>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-navy">{t.enums.category[incident.category] ?? incident.category}</p>
                    <p className="mt-1 text-xs text-muted">{incident.threatLevel}/5</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="whitespace-nowrap">{formatDateTime(incident.occurredAt)}</p>
                    <p className="mt-1 text-xs text-muted">{t.enums.source[incident.source as keyof typeof t.enums.source] ?? incident.source}</p>
                  </td>
                  <td className="px-3 py-3">
                    <a
                      href={mapUrl(incident.cell.centerLat, incident.cell.centerLng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={t.common.openMap}
                      className="inline-flex items-center gap-1 font-mono text-xs text-navy underline-offset-2 hover:underline"
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span dir="ltr">{incident.cell.id}</span>
                      <span className="sr-only">{t.common.openMap}</span>
                    </a>
                    <p dir="ltr" className="text-[0.7rem] text-muted">
                      {incident.cell.centerLat.toFixed(4)}, {incident.cell.centerLng.toFixed(4)}
                    </p>
                    {incident.cell.hidden ? <StatusBadge tone="hidden">{t.incidents.cellHidden}</StatusBadge> : null}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      {incident.status !== "published" ? (
                        <AdminButton size="sm" variant="success" disabled={busyId === incident.id} onClick={() => setStatus(incident, "published")}>
                          <Check size={14} aria-hidden="true" />
                          {t.incidents.approve}
                        </AdminButton>
                      ) : null}
                      {incident.status !== "hidden" ? (
                        <AdminButton size="sm" disabled={busyId === incident.id} onClick={() => setStatus(incident, "hidden")}>
                          <EyeOff size={14} aria-hidden="true" />
                          {t.incidents.hide}
                        </AdminButton>
                      ) : null}
                      <AdminButton size="sm" variant="danger" disabled={busyId === incident.id} onClick={() => setToDelete(incident)}>
                        <Trash2 size={14} aria-hidden="true" />
                        {t.common.delete}
                      </AdminButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}

      {list.meta ? <Pagination meta={list.meta} onPage={setPage} disabled={list.loading} /> : null}

      {toDelete ? (
        <Modal
          title={t.incidents.deleteTitle}
          onClose={() => setToDelete(null)}
          footer={
            <>
              <AdminButton onClick={() => setToDelete(null)}>{t.common.cancel}</AdminButton>
              <AdminButton variant="danger" disabled={busyId === toDelete.id} onClick={() => act(toDelete.id, () => adminFetch(`/incidents/${toDelete.id}`, { method: "DELETE" }), t.incidents.deleted)}>
                {t.common.delete}
              </AdminButton>
            </>
          }
        >
          <p className="text-sm text-navy">{t.incidents.deleteBody}</p>
          <p className="mt-2 font-mono text-xs text-muted">#{toDelete.id}</p>
        </Modal>
      ) : null}
    </>
  );
}
