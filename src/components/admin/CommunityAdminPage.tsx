"use client";

import { Check, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton, ErrorBanner, Field, fieldClasses, Loading, Modal, Notice, PageTitle, Pagination, Panel, StatusBadge, useErrorMessage } from "@/components/admin/ui";
import { AdminApiError, adminFetch } from "@/lib/admin/api";
import type { AdminCommunityComment, AdminCommunityPost, CommunityStatus } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";
import { cn } from "@/lib/utils";

type Tab = "posts" | "comments";
type Item = ({ kind: "post" } & AdminCommunityPost) | ({ kind: "comment" } & AdminCommunityComment);

const STATUSES: CommunityStatus[] = ["published", "pending", "hidden"];

/** Moderation of the anonymous community space: stories and comments, flagged first. */
export function CommunityAdminPage() {
  const { t, formatDateTime } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const [tab, setTab] = useState<Tab>("posts");
  const [status, setStatus] = useState("");
  const [flagged, setFlagged] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Item | null>(null);
  const c = t.community;

  const list = useAdminQuery<(AdminCommunityPost | AdminCommunityComment)[]>(`/community/${tab}`, {
    status,
    flagged: flagged ? 1 : undefined,
    q: tab === "posts" ? search.trim() : undefined,
    page,
    per_page: 20,
  });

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
      list.reload();
    } catch (error) {
      setFailure(errorMessage(error instanceof AdminApiError ? error : new AdminApiError("network", 0)));
    } finally {
      setBusy(false);
    }
  }

  const path = (item: Item) => `/community/${item.kind === "post" ? "posts" : "comments"}/${item.id}`;
  const setItemStatus = (item: Item, next: "published" | "hidden") =>
    act(() => adminFetch(`${path(item)}/status`, { method: "PATCH", body: { status: next } }), c.updated);

  const rows: Item[] = (list.data ?? []).map((row) => ({ ...row, kind: tab === "posts" ? "post" : "comment" }) as Item);

  return (
    <>
      <PageTitle title={c.title} subtitle={c.subtitle} />
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}
      {failure ? (
        <p role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {failure}
        </p>
      ) : null}

      <div role="tablist" aria-label={c.title} className="mb-4 inline-flex rounded-full border border-border bg-white p-1">
        {(["posts", "comments"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() =>
              reset(() => {
                setTab(key);
                setStatus("");
              })
            }
            className={cn("rounded-full px-4 py-1.5 text-sm font-bold transition-colors", tab === key ? "bg-navy text-white" : "text-navy hover:bg-surface")}
          >
            {c.tabs[key]}
          </button>
        ))}
      </div>

      <Panel className="mb-4">
        <form className="grid items-end gap-3 sm:grid-cols-3" onSubmit={(event) => event.preventDefault()}>
          <Field label={c.filters.status}>
            {(id) => (
              <select id={id} className={fieldClasses} value={status} onChange={(event) => reset(() => setStatus(event.target.value))}>
                <option value="">{t.common.all}</option>
                {(tab === "posts" ? STATUSES : STATUSES.filter((value) => value !== "pending")).map((value) => (
                  <option key={value} value={value}>
                    {t.enums.status[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {tab === "posts" ? (
            <Field label={c.filters.search}>
              {(id) => <input id={id} type="search" className={fieldClasses} value={search} onChange={(event) => reset(() => setSearch(event.target.value))} />}
            </Field>
          ) : (
            <div />
          )}
          <label className="flex min-h-10 items-center gap-2 text-sm font-bold text-navy">
            <input type="checkbox" checked={flagged} onChange={(event) => reset(() => setFlagged(event.target.checked))} className="size-4 accent-navy" />
            {c.filters.flagged}
          </label>
        </form>
      </Panel>

      {list.error ? <ErrorBanner error={list.error} onRetry={list.reload} /> : null}
      {!list.data && !list.error ? <Loading /> : null}

      {list.data ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                {[c.columns.content, `${c.columns.status} / ${c.columns.flags}`, c.columns.actions].map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 text-start font-bold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={list.loading ? "opacity-60" : undefined}>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-muted">
                    {c.empty}
                  </td>
                </tr>
              ) : null}
              {rows.map((item) => (
                <tr key={`${item.kind}-${item.id}`} className="border-b border-border align-top last:border-0">
                  <td className="max-w-md px-3 py-3">
                    <p className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      {item.kind === "post" ? <StatusBadge tone="neutral">{t.enums.communityCategory[item.category]}</StatusBadge> : null}
                      <span className="font-bold text-navy" dir="auto">
                        {item.authorAlias || c.anonymous}
                      </span>
                      <span>{formatDateTime(item.createdAt)}</span>
                      {item.kind === "post" && item.isDemo ? <StatusBadge tone="neutral">{c.demo}</StatusBadge> : null}
                    </p>
                    {item.kind === "post" && item.title ? (
                      <p className="font-bold text-navy" dir="auto">
                        {item.title}
                      </p>
                    ) : null}
                    {item.kind === "comment" ? (
                      <p className="mb-1 text-xs text-muted" dir="auto">
                        {item.parentId ? `${c.reply} · ` : ""}
                        {c.onPost} {item.postTitle}
                      </p>
                    ) : null}
                    <p className="line-clamp-4 break-words whitespace-pre-line" dir="auto">
                      {item.body}
                    </p>
                    {item.kind === "post" ? <p className="mt-1 text-xs text-muted">{c.activity(item.commentsCount, item.reactionsCount)}</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge tone={item.status}>{t.enums.status[item.status]}</StatusBadge>
                    <p className={cn("mt-1 text-xs", item.flagCount > 0 ? "font-bold text-amber-800" : "text-muted")}>{c.flagCount(item.flagCount)}</p>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      {item.status !== "published" ? (
                        <AdminButton size="sm" variant="success" disabled={busy} onClick={() => setItemStatus(item, "published")}>
                          <Check size={14} aria-hidden="true" />
                          {c.publish}
                        </AdminButton>
                      ) : null}
                      {item.status !== "hidden" ? (
                        <AdminButton size="sm" disabled={busy} onClick={() => setItemStatus(item, "hidden")}>
                          <EyeOff size={14} aria-hidden="true" />
                          {c.hide}
                        </AdminButton>
                      ) : null}
                      <AdminButton size="sm" variant="danger" disabled={busy} onClick={() => setToDelete(item)}>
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
          title={toDelete.kind === "post" ? c.deleteTitle : c.deleteComment}
          onClose={() => setToDelete(null)}
          footer={
            <>
              <AdminButton onClick={() => setToDelete(null)}>{t.common.cancel}</AdminButton>
              <AdminButton variant="danger" disabled={busy} onClick={() => act(() => adminFetch(path(toDelete), { method: "DELETE" }), c.deleted)}>
                {t.common.delete}
              </AdminButton>
            </>
          }
        >
          <p className="text-sm text-navy">{c.deleteBody}</p>
          <p className="mt-3 line-clamp-3 rounded-xl bg-surface p-3 text-xs break-words" dir="auto">
            {toDelete.body}
          </p>
        </Modal>
      ) : null}
    </>
  );
}
