"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import type { AdminApiError } from "@/lib/admin/api";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-navy-deep hover:bg-primary-hover",
  secondary: "border border-border bg-white text-navy hover:bg-surface",
  danger: "bg-red-600 text-white hover:bg-red-700",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
  ghost: "text-navy hover:bg-surface",
};

export function AdminButton({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: Variant; size?: "sm" | "md" }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:pointer-events-none disabled:opacity-50",
        size === "sm" ? "min-h-8 px-3 text-xs" : "min-h-10 px-5 text-sm",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

const badgeTones: Record<string, string> = {
  published: "bg-emerald-100 text-emerald-800",
  visible: "bg-emerald-100 text-emerald-800",
  restored: "bg-sky-100 text-sky-800",
  pending: "bg-amber-100 text-amber-800",
  verified: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  hidden: "bg-red-100 text-red-800",
  neutral: "bg-surface text-navy",
};

export function StatusBadge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap", badgeTones[tone] ?? badgeTones.neutral)}>
      {children}
    </span>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("rounded-2xl border border-border bg-white p-4 shadow-soft sm:p-5", className)} {...props} />;
}

/** Message for an admin API failure, in the current language. */
export function useErrorMessage() {
  const { t } = useAdminI18n();
  return (error: AdminApiError): string => {
    const messages = t.common.errors;
    if (error.status === 401) return messages.unauthorized;
    if (error.status === 403) return messages.forbidden;
    if (error.status === 422) return Object.values(error.errors ?? {})[0]?.[0] ?? messages.invalid;
    if (error.status === 429) return messages.rate;
    if (error.status === 0) return messages.network;
    return messages.unavailable;
  };
}

export function ErrorBanner({ error, onRetry }: { error: AdminApiError; onRetry?: () => void }) {
  const { t } = useAdminI18n();
  const message = useErrorMessage()(error);
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <span>{message}</span>
      {onRetry ? (
        <AdminButton size="sm" variant="secondary" onClick={onRetry}>
          {t.common.retry}
        </AdminButton>
      ) : null}
    </div>
  );
}

export function Notice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const { t } = useAdminI18n();
  return (
    <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label={t.common.close} className="rounded-full p-1 hover:bg-emerald-100">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Loading() {
  const { t } = useAdminI18n();
  return (
    <p role="status" className="py-10 text-center text-sm text-muted">
      {t.common.loading}
    </p>
  );
}

export function Pagination({
  meta,
  onPage,
  disabled,
}: {
  meta: { current_page: number; last_page: number; total: number };
  onPage: (page: number) => void;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-sm text-muted">{t.common.page(meta.current_page, meta.last_page, meta.total)}</p>
      <div className="flex gap-2">
        <AdminButton size="sm" disabled={disabled || meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>
          {t.common.previous}
        </AdminButton>
        <AdminButton size="sm" disabled={disabled || meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>
          {t.common.next}
        </AdminButton>
      </div>
    </nav>
  );
}

export const fieldClasses =
  "min-h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-navy placeholder:text-muted " +
  "focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15 disabled:opacity-60";

export function Field({ label, error, help, children, className }: { label: string; error?: string; help?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-navy">
        {label}
      </label>
      {children(id)}
      {help && !error ? <p className="mt-1 text-xs text-muted">{help}</p> : null}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const { t } = useAdminI18n();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-deep/50 p-0 sm:items-center sm:p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn("flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-soft focus:outline-none sm:rounded-3xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold text-navy">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={t.common.close} className="rounded-full p-1.5 text-navy hover:bg-surface">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">{footer}</div> : null}
      </div>
    </div>
  );
}
