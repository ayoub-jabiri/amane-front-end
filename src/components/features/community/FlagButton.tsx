"use client";

import { Check, Flag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { flagContent } from "@/lib/api/community";
import { ApiError } from "@/lib/api/client";
import { COMMUNITY_LIMITS } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";

interface FlagButtonProps {
  type: "post" | "comment";
  id: number;
  t: Messages["community"];
  closeLabel: string;
}

/** Discreet "Report" action on any story or comment; one tap opens a short, reassuring confirmation. */
export function FlagButton({ type, id, t, closeLabel }: FlagButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"received" | "already" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const result = await flagContent(type, id, reason.trim() || undefined);
      setDone(result.status === "received" ? "received" : "already");
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof ApiError && caught.kind === "rateLimited" ? t.states.rateLimited : t.states.error);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <span role="status" className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted">
        <Check aria-hidden="true" size={14} />
        {t.post.flagged}
        <span className="sr-only">{done === "received" ? t.flagDialog.done : t.flagDialog.already}</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-xs text-muted transition-colors hover:text-navy"
      >
        <Flag aria-hidden="true" size={14} />
        {t.post.flag}
      </button>
      {open ? (
        <Dialog title={t.flagDialog.title} closeLabel={closeLabel} onClose={() => setOpen(false)}>
          <p className="text-sm leading-7">{t.flagDialog.body}</p>
          <label htmlFor={`flag-reason-${type}-${id}`} className="mt-4 block text-sm font-bold text-navy">
            {t.flagDialog.reason}
          </label>
          <textarea
            id={`flag-reason-${type}-${id}`}
            rows={3}
            maxLength={COMMUNITY_LIMITS.reason}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            dir="auto"
            className="mt-2 w-full rounded-2xl border border-border bg-white p-3 text-sm text-navy focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none"
          />
          {error ? (
            <p role="alert" className="mt-3 text-sm text-navy">
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              {t.flagDialog.cancel}
            </Button>
            <Button size="sm" disabled={busy} onClick={submit}>
              {t.flagDialog.confirm}
            </Button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
