"use client";

import { Check, Eye, ShieldCheck, ShieldX, Trash2, X } from "lucide-react";
import { useState } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton, ErrorBanner, Field, fieldClasses, Loading, Modal, Notice, PageTitle, Pagination, Panel, StatusBadge, useErrorMessage } from "@/components/admin/ui";
import { formatBytes } from "@/components/features/evidence/format";
import { AdminApiError, adminFetch } from "@/lib/admin/api";
import type { AdminEvidence, EvidenceIntegrity, EvidenceStatus } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";

const STATUSES: EvidenceStatus[] = ["pending", "verified", "rejected"];

const isVideo = (evidence: AdminEvidence) => evidence.file_type.startsWith("video/");

/** Same-origin stream: the admin cookie is attached by the browser and the proxy adds the bearer token. Never a public URL. */
const streamUrl = (evidence: AdminEvidence) => `/api/admin/evidences/${evidence.id}/stream`;

type Integrity = { state: "idle" } | { state: "running" } | { state: "done"; result: EvidenceIntegrity } | { state: "error" };

/** Review of anonymously declared photos and videos: private preview, integrity check, verify / reject / delete. */
export function EvidencesAdminPage() {
  const { t, formatDateTime } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const e = t.evidences;
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [viewing, setViewing] = useState<AdminEvidence | null>(null);
  const [toDelete, setToDelete] = useState<AdminEvidence | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [check, setCheck] = useState<Integrity>({ state: "idle" });

  const list = useAdminQuery<AdminEvidence[]>("/evidences", { status, file_type: type, q: search.trim(), page, per_page: 20 });

  function reset(patch: () => void) {
    patch();
    setPage(1);
  }

  async function act(run: () => Promise<unknown>, success: string) {
    setBusy(true);
    setNotice(null);
    setFailure(null);
    try {
      await run();
      setNotice(success);
      setToDelete(null);
      setViewing(null);
      list.reload();
    } catch (error) {
      setFailure(errorMessage(error instanceof AdminApiError ? error : new AdminApiError("network", 0)));
    } finally {
      setBusy(false);
    }
  }

  const setItemStatus = (item: AdminEvidence, next: "verified" | "rejected") =>
    act(() => adminFetch(`/evidences/${item.id}/status`, { method: "PATCH", body: { status: next } }), e.updated);

  function open(item: AdminEvidence) {
    setPreviewFailed(false);
    setCheck({ state: "idle" });
    setViewing(item);
  }

  async function verifyIntegrity(item: AdminEvidence) {
    setCheck({ state: "running" });
    try {
      const { data } = await adminFetch<EvidenceIntegrity>(`/evidences/${item.id}/verify`);
      setCheck({ state: "done", result: data });
    } catch {
      setCheck({ state: "error" });
    }
  }

  function actions(item: AdminEvidence) {
    return (
      <>
        {item.status !== "verified" ? (
          <AdminButton size="sm" variant="success" disabled={busy} onClick={() => setItemStatus(item, "verified")}>
            <Check size={14} aria-hidden="true" />
            {e.verify}
          </AdminButton>
        ) : null}
        {item.status !== "rejected" ? (
          <AdminButton size="sm" disabled={busy} onClick={() => setItemStatus(item, "rejected")}>
            <X size={14} aria-hidden="true" />
            {e.reject}
          </AdminButton>
        ) : null}
        <AdminButton size="sm" variant="danger" disabled={busy} onClick={() => setToDelete(item)}>
          <Trash2 size={14} aria-hidden="true" />
          {t.common.delete}
        </AdminButton>
      </>
    );
  }

  const rows = list.data ?? [];

  return (
    <>
      <PageTitle title={e.title} subtitle={e.subtitle} />
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}
      {failure ? (
        <p role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {failure}
        </p>
      ) : null}

      <Panel className="mb-4">
        <form className="grid items-end gap-3 sm:grid-cols-3" onSubmit={(event) => event.preventDefault()}>
          <Field label={e.filters.status}>
            {(id) => (
              <select id={id} className={fieldClasses} value={status} onChange={(event) => reset(() => setStatus(event.target.value))}>
                <option value="">{t.common.all}</option>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {e.statuses[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={e.filters.type}>
            {(id) => (
              <select id={id} className={fieldClasses} value={type} onChange={(event) => reset(() => setType(event.target.value))}>
                <option value="">{t.common.all}</option>
                <option value="image">{e.types.image}</option>
                <option value="video">{e.types.video}</option>
              </select>
            )}
          </Field>
          <Field label={e.filters.search}>
            {(id) => <input id={id} type="search" dir="ltr" maxLength={40} placeholder="EV-2026-" className={fieldClasses} value={search} onChange={(event) => reset(() => setSearch(event.target.value))} />}
          </Field>
        </form>
      </Panel>

      {list.error ? <ErrorBanner error={list.error} onRetry={list.reload} /> : null}
      {!list.data && !list.error ? <Loading /> : null}

      {list.data ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[44rem] text-start text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                {[e.columns.reference, e.columns.file, e.columns.status, e.columns.received, e.columns.actions].map((label) => (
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
                    {e.empty}
                  </td>
                </tr>
              ) : null}
              {rows.map((item) => (
                <tr key={item.id} className="border-b border-border align-top last:border-0">
                  <td className="px-3 py-3">
                    <p dir="ltr" className="font-mono text-xs font-bold text-navy">
                      {item.reference_code}
                    </p>
                    <p className="mt-1 text-xs text-muted">{e.sources[item.source]}</p>
                    {item.incident_id ? <p className="mt-1 text-xs text-muted">{e.linked(item.incident_id)}</p> : null}
                  </td>
                  <td className="max-w-xs px-3 py-3">
                    <p className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <StatusBadge tone="neutral">{isVideo(item) ? e.types.video : e.types.image}</StatusBadge>
                      <span dir="ltr">{formatBytes(item.file_size)}</span>
                      {item.category ? <span>{item.category}</span> : null}
                    </p>
                    <p className="line-clamp-3 break-words" dir="auto">
                      {item.description || <span className="text-muted">{e.noNote}</span>}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge tone={item.status}>{e.statuses[item.status]}</StatusBadge>
                  </td>
                  <td className="px-3 py-3 text-xs whitespace-nowrap text-muted">{item.created_at ? formatDateTime(item.created_at) : "—"}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <AdminButton size="sm" variant="primary" onClick={() => open(item)}>
                        <Eye size={14} aria-hidden="true" />
                        {e.preview}
                      </AdminButton>
                      {actions(item)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}

      {list.meta ? <Pagination meta={list.meta} onPage={setPage} disabled={list.loading} /> : null}

      {viewing ? (
        <Modal
          title={viewing.reference_code}
          onClose={() => setViewing(null)}
          footer={
            <>
              <AdminButton onClick={() => setViewing(null)}>{e.close}</AdminButton>
              {actions(viewing)}
            </>
          }
        >
          <div className="overflow-hidden rounded-xl bg-navy-deep">
            {previewFailed ? (
              <p role="alert" className="p-6 text-center text-sm text-white">
                {e.previewError}
              </p>
            ) : isVideo(viewing) ? (
              <video key={viewing.id} src={streamUrl(viewing)} controls preload="metadata" playsInline onError={() => setPreviewFailed(true)} className="mx-auto max-h-[60vh] w-full" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- an authenticated same-origin stream: nothing to optimise
              <img key={viewing.id} src={streamUrl(viewing)} alt={viewing.reference_code} onError={() => setPreviewFailed(true)} className="mx-auto max-h-[60vh] w-auto max-w-full object-contain" />
            )}
          </div>

          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-xs font-bold text-muted">{e.fingerprint}</dt>
              <dd dir="ltr" className="mt-1 font-mono text-xs break-all text-navy select-all">
                {viewing.file_hash}
              </dd>
            </div>
            {viewing.description ? (
              <p className="break-words whitespace-pre-line" dir="auto">
                {viewing.description}
              </p>
            ) : null}
          </dl>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AdminButton size="sm" disabled={check.state === "running"} onClick={() => verifyIntegrity(viewing)}>
              <ShieldCheck size={14} aria-hidden="true" />
              {check.state === "running" ? e.checking : e.checkHash}
            </AdminButton>
            {check.state === "done" ? (
              <p
                role="status"
                className={`flex items-start gap-2 text-sm font-bold ${check.result.file_present && check.result.matches ? "text-emerald-800" : "text-red-800"}`}
              >
                {check.result.file_present && check.result.matches ? <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" /> : <ShieldX size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
                {!check.result.file_present ? e.hashMissing : check.result.matches ? e.hashOk : e.hashBad}
              </p>
            ) : null}
            {check.state === "error" ? (
              <p role="alert" className="text-sm font-bold text-red-800">
                {e.hashMissing}
              </p>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {toDelete ? (
        <Modal
          title={e.deleteTitle}
          onClose={() => setToDelete(null)}
          footer={
            <>
              <AdminButton onClick={() => setToDelete(null)}>{t.common.cancel}</AdminButton>
              <AdminButton variant="danger" disabled={busy} onClick={() => act(() => adminFetch(`/evidences/${toDelete.id}`, { method: "DELETE" }), e.deleted)}>
                {t.common.delete}
              </AdminButton>
            </>
          }
        >
          <p className="text-sm text-navy">{e.deleteBody}</p>
          <p dir="ltr" className="mt-3 rounded-xl bg-surface p-3 font-mono text-xs">
            {toDelete.reference_code}
          </p>
        </Modal>
      ) : null}
    </>
  );
}
