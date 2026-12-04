"use client";

import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton, ErrorBanner, Field, fieldClasses, Loading, Modal, Notice, PageTitle, Pagination, Panel, StatusBadge, useErrorMessage } from "@/components/admin/ui";
import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { centerInputFromForm, EMPTY_CENTER_FORM, formFromCenter, type CenterForm } from "@/lib/admin/centerForm";
import type { AdminCenter, CentersMeta } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 350;

export function CentersPage() {
  const { t } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [province, setProvince] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminCenter | "new" | null>(null);
  const [toDelete, setToDelete] = useState<AdminCenter | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const list = useAdminQuery<AdminCenter[], CentersMeta>("/centers", { q: query, type, province, page, per_page: 25 });
  const categories = list.meta?.categories ?? {};
  const rows = list.data ?? [];

  async function remove(center: AdminCenter) {
    setBusy(true);
    setFailure(null);
    try {
      await adminFetch(`/centers/${center.id}`, { method: "DELETE" });
      setNotice(t.centers.deleted);
      setToDelete(null);
      list.reload();
    } catch (error) {
      setFailure(errorMessage(error instanceof AdminApiError ? error : new AdminApiError("network", 0)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle
        title={t.centers.title}
        subtitle={t.centers.subtitle}
        actions={
          <AdminButton variant="primary" onClick={() => setEditing("new")}>
            <Plus size={16} aria-hidden="true" />
            {t.centers.add}
          </AdminButton>
        }
      />
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}
      {failure ? (
        <p role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {failure}
        </p>
      ) : null}

      <Panel className="mb-4">
        <form className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]" onSubmit={(event) => event.preventDefault()} role="search">
          <Field label={t.centers.search}>
            {(id) => <input id={id} type="search" className={fieldClasses} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.centers.search} />}
          </Field>
          <Field label={t.centers.type}>
            {(id) => (
              <select
                id={id}
                className={fieldClasses}
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t.common.all}</option>
                {Object.entries(categories).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label={t.centers.province}>
            {(id) => (
              <select
                id={id}
                className={fieldClasses}
                value={province}
                onChange={(event) => {
                  setProvince(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t.common.all}</option>
                {(list.meta?.provinces ?? []).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </form>
      </Panel>

      {list.error ? <ErrorBanner error={list.error} onRetry={list.reload} /> : null}
      {!list.data && !list.error ? <Loading /> : null}

      {list.data ? (
        <Panel className="overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[40rem] text-start text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                {[t.centers.columns.name, t.centers.columns.place, `${t.centers.columns.phones} / ${t.centers.columns.contact}`, t.centers.columns.actions].map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 text-start font-bold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={list.loading ? "opacity-60" : undefined}>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-muted">
                    {t.common.empty}
                  </td>
                </tr>
              ) : null}
              {rows.map((center) => (
                <tr key={center.id} className="border-b border-border align-top last:border-0">
                  <td className="px-3 py-3">
                    <p className="font-bold text-navy">{center.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{center.type_label}</p>
                    {center.source === "admin" ? <StatusBadge tone="neutral">{t.centers.adminEdited}</StatusBadge> : null}
                  </td>
                  <td className="px-3 py-3">{[center.province, center.city].filter(Boolean).join(" / ") || t.common.none}</td>
                  <td className="px-3 py-3" dir="ltr">
                    {center.phones.length ? center.phones.map((phone) => <p key={phone}>{phone}</p>) : <p>{t.common.none}</p>}
                    {center.email ? <p className="mt-1 text-xs break-all text-muted">{center.email}</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <AdminButton size="sm" onClick={() => setEditing(center)}>
                        <Pencil size={14} aria-hidden="true" />
                        {t.common.edit}
                      </AdminButton>
                      <AdminButton size="sm" variant="danger" onClick={() => setToDelete(center)}>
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

      {editing ? (
        <CenterFormModal
          center={editing === "new" ? null : editing}
          categories={categories}
          provinces={list.meta?.provinces ?? []}
          onClose={() => setEditing(null)}
          onSaved={(created) => {
            setEditing(null);
            setNotice(created ? t.centers.created : t.centers.updated);
            list.reload();
          }}
        />
      ) : null}

      {toDelete ? (
        <Modal
          title={t.centers.deleteTitle}
          onClose={() => setToDelete(null)}
          footer={
            <>
              <AdminButton onClick={() => setToDelete(null)}>{t.common.cancel}</AdminButton>
              <AdminButton variant="danger" disabled={busy} onClick={() => remove(toDelete)}>
                {t.common.delete}
              </AdminButton>
            </>
          }
        >
          <p className="text-sm text-navy">{t.centers.deleteBody(toDelete.name)}</p>
        </Modal>
      ) : null}
    </>
  );
}

function CenterFormModal({
  center,
  categories,
  provinces,
  onClose,
  onSaved,
}: {
  center: AdminCenter | null;
  categories: Record<string, string>;
  provinces: string[];
  onClose: () => void;
  onSaved: (created: boolean) => void;
}) {
  const { t } = useAdminI18n();
  const errorMessage = useErrorMessage();
  const [form, setForm] = useState<CenterForm>(center ? formFromCenter(center) : EMPTY_CENTER_FORM);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const f = t.centers.fields;
  const set = (patch: Partial<CenterForm>) => setForm((current) => ({ ...current, ...patch }));
  const error = (name: string) => fieldErrors[name]?.[0];
  const phoneError = Object.entries(fieldErrors).find(([key]) => key.startsWith("phones"))?.[1][0];

  async function submit() {
    setBusy(true);
    setFailure(null);
    setFieldErrors({});
    try {
      const body = centerInputFromForm(form);
      if (center) await adminFetch(`/centers/${center.id}`, { method: "PUT", body });
      else await adminFetch("/centers", { method: "POST", body });
      onSaved(!center);
    } catch (caught) {
      const apiError = caught instanceof AdminApiError ? caught : new AdminApiError("network", 0);
      setFieldErrors(apiError.errors ?? {});
      setFailure(errorMessage(apiError));
      setBusy(false);
    }
  }

  const canSave = form.name.trim() !== "" && form.type !== "" && !busy;

  return (
    <Modal
      wide
      title={center ? t.centers.formTitleEdit : t.centers.formTitleNew}
      onClose={onClose}
      footer={
        <>
          <AdminButton onClick={onClose}>{t.common.cancel}</AdminButton>
          <AdminButton variant="primary" disabled={!canSave} onClick={submit}>
            {t.common.save}
          </AdminButton>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSave) void submit();
        }}
      >
        {failure ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2">
            {failure}
          </p>
        ) : null}
        <Field label={f.name} error={error("name")} className="sm:col-span-2">
          {(id) => <input id={id} required maxLength={255} className={fieldClasses} value={form.name} onChange={(event) => set({ name: event.target.value })} />}
        </Field>
        <Field label={f.type} error={error("type")} className="sm:col-span-2">
          {(id) => (
            <select id={id} required className={fieldClasses} value={form.type} onChange={(event) => set({ type: event.target.value })}>
              <option value="">{t.centers.selectType}</option>
              {Object.entries(categories).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={f.province} error={error("province")}>
          {(id) => (
            <>
              <input id={id} list={id + "-provinces"} maxLength={100} className={fieldClasses} value={form.province} onChange={(event) => set({ province: event.target.value })} />
              <datalist id={id + "-provinces"}>
                {provinces.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label={f.city} error={error("city")}>
          {(id) => <input id={id} maxLength={100} className={fieldClasses} value={form.city} onChange={(event) => set({ city: event.target.value })} />}
        </Field>
        <Field label={f.address} error={error("address")} className="sm:col-span-2">
          {(id) => <input id={id} maxLength={500} className={fieldClasses} value={form.address} onChange={(event) => set({ address: event.target.value })} />}
        </Field>

        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-xs font-bold text-navy">{f.phones}</legend>
          <div className="flex flex-col gap-2">
            {form.phones.map((phone, index) => (
              <div key={index} className="flex gap-2">
                <input
                  aria-label={`${f.phones} ${index + 1}`}
                  dir="ltr"
                  inputMode="tel"
                  maxLength={30}
                  placeholder={f.phonePlaceholder}
                  className={fieldClasses}
                  value={phone}
                  onChange={(event) => set({ phones: form.phones.map((current, i) => (i === index ? event.target.value : current)) })}
                />
                <button
                  type="button"
                  aria-label={f.removePhone}
                  title={f.removePhone}
                  disabled={form.phones.length === 1 && phone === ""}
                  onClick={() => set({ phones: form.phones.length === 1 ? [""] : form.phones.filter((_, i) => i !== index) })}
                  className="rounded-full p-2 text-navy hover:bg-surface disabled:opacity-40"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          {phoneError ? (
            <p role="alert" className="mt-1 text-xs text-red-700">
              {phoneError}
            </p>
          ) : null}
          <AdminButton size="sm" className="mt-2" disabled={form.phones.length >= 10} onClick={() => set({ phones: [...form.phones, ""] })}>
            <Plus size={14} aria-hidden="true" />
            {f.addPhone}
          </AdminButton>
        </fieldset>

        <Field label={f.email} error={error("email")}>
          {(id) => <input id={id} type="email" dir="ltr" maxLength={255} className={fieldClasses} value={form.email} onChange={(event) => set({ email: event.target.value })} />}
        </Field>
        <Field label={f.website} error={error("website")}>
          {(id) => <input id={id} dir="ltr" maxLength={255} className={fieldClasses} value={form.website} onChange={(event) => set({ website: event.target.value })} />}
        </Field>
        <Field label={f.services} error={error("services_offered") ?? error("services_offered.0")} className="sm:col-span-2">
          {(id) => <textarea id={id} rows={3} className={cn(fieldClasses, "py-2")} value={form.services} onChange={(event) => set({ services: event.target.value })} />}
        </Field>
        <Field label={f.notes} error={error("notes")} className="sm:col-span-2">
          {(id) => <textarea id={id} rows={2} maxLength={2000} className={cn(fieldClasses, "py-2")} value={form.notes} onChange={(event) => set({ notes: event.target.value })} />}
        </Field>
        <Field label={f.latitude} error={error("latitude")} help={f.coordinatesHelp}>
          {(id) => <input id={id} dir="ltr" inputMode="decimal" className={fieldClasses} value={form.latitude} onChange={(event) => set({ latitude: event.target.value })} />}
        </Field>
        <Field label={f.longitude} error={error("longitude")}>
          {(id) => <input id={id} dir="ltr" inputMode="decimal" className={fieldClasses} value={form.longitude} onChange={(event) => set({ longitude: event.target.value })} />}
        </Field>
        <button type="submit" className="sr-only" tabIndex={-1} disabled={!canSave}>
          {t.common.save}
        </button>
      </form>
    </Modal>
  );
}
