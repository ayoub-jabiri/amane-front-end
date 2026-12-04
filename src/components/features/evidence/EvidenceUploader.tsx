"use client";

import { Camera, FileVideo, ImageIcon, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { EvidenceReceiptCard } from "@/components/features/evidence/EvidenceReceiptCard";
import { formatBytes } from "@/components/features/evidence/format";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { evidenceErrorKind, uploadEvidence } from "@/lib/api/evidence";
import {
  checkEvidenceFile,
  EVIDENCE_ACCEPT,
  EVIDENCE_DESCRIPTION_MAX,
  evidenceCategories,
  type EvidenceCategory,
  type EvidenceReceipt,
} from "@/lib/schemas/evidence";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Selected {
  file: File;
  url: string;
  kind: "image" | "video";
}

const fieldClass =
  "w-full rounded-2xl border border-border bg-white px-4 text-[0.9375rem] text-navy transition-[border-color,box-shadow] " +
  "hover:border-navy/40 focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none";

/**
 * The evidence declaration form: drag and drop or camera/gallery picker, an instant preview, optional category and note,
 * upload progress, then the tamper-proof receipt. Nothing is kept in the browser after the receipt is closed.
 */
export function EvidenceUploader({ t }: { t: Messages["evidence"] }) {
  const u = t.upload;
  const [selected, setSelected] = useState<Selected | null>(null);
  const [category, setCategory] = useState<EvidenceCategory | "">("");
  const [description, setDescription] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<EvidenceReceipt | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController>(undefined);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Preview URLs hold the file in memory: release them when replaced and on leaving.
  const previewUrl = selected?.url;
  useEffect(() => () => (previewUrl ? URL.revokeObjectURL(previewUrl) : undefined), [previewUrl]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (receipt) receiptRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [receipt]);

  function choose(file: File | undefined) {
    if (!file) return;
    const problem = checkEvidenceFile(file);
    if (problem) {
      setError(u.errors[problem]);
      return;
    }
    setError(null);
    setSelected({ file, url: URL.createObjectURL(file), kind: file.type.startsWith("video/") || /\.(mp4|mov)$/i.test(file.name) ? "video" : "image" });
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!uploading) choose(event.dataTransfer.files[0]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected || uploading) return;
    setUploading(true);
    setProgress(0);
    setError(null);
    controller.current = new AbortController();
    try {
      const result = await uploadEvidence(
        { file: selected.file, category: category || undefined, description: description.trim() || undefined },
        { onProgress: setProgress, signal: controller.current.signal },
      );
      setReceipt(result);
      setSelected(null);
      setDescription("");
      setCategory("");
    } catch (caught) {
      if (controller.current.signal.aborted) return;
      setError(u.errors[evidenceErrorKind(caught)]);
    } finally {
      setUploading(false);
    }
  }

  function another() {
    setReceipt(null);
    setProgress(0);
    setError(null);
  }

  if (receipt) {
    return (
      <div ref={receiptRef}>
        <EvidenceReceiptCard receipt={receipt} t={t.receipt} onAnother={another} />
      </div>
    );
  }

  const percent = Math.round(progress * 100);

  return (
    <form onSubmit={submit} noValidate aria-label={u.title} className="flex flex-col gap-6">
      <Card tone="surface" className="sm:p-8">
        <h2 className="text-xl font-bold text-navy">{u.title}</h2>

        <input ref={picker} type="file" accept={EVIDENCE_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" data-testid="file-input" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
        <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />

        {selected ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="overflow-hidden rounded-2xl bg-navy-deep">
              {selected.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local object URL: nothing to optimise
                <img src={selected.url} alt={u.previewImage} className="mx-auto max-h-96 w-auto max-w-full object-contain" />
              ) : (
                <video src={selected.url} controls preload="metadata" playsInline aria-label={u.previewVideo} className="mx-auto max-h-96 w-full" />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 ps-4 text-sm">
              <p dir="ltr" className="flex min-w-0 items-center gap-2 font-bold text-navy">
                {selected.kind === "image" ? <ImageIcon aria-hidden="true" size={18} className="shrink-0" /> : <FileVideo aria-hidden="true" size={18} className="shrink-0" />}
                <span className="truncate" data-testid="file-name">
                  {selected.file.name}
                </span>
                <span className="shrink-0 font-normal text-muted">· {formatBytes(selected.file.size)}</span>
              </p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => picker.current?.click()}>
                  {u.replace}
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={uploading} onClick={() => setSelected(null)} leftIcon={<Trash2 aria-hidden="true" size={15} />}>
                  {u.remove}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={drop}
            data-testid="dropzone"
            className={cn(
              "mt-5 flex flex-col items-center gap-3 rounded-card border-2 border-dashed bg-white px-5 py-10 text-center transition-colors",
              dragging ? "border-primary bg-peach" : "border-navy/30",
            )}
          >
            <UploadCloud aria-hidden="true" size={36} strokeWidth={1.5} className="text-navy" />
            <p className="text-lg font-bold text-navy">{u.dropTitle}</p>
            <p className="text-sm text-muted">{u.dropHint}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button type="button" onClick={() => picker.current?.click()}>
                {u.choose}
              </Button>
              <Button type="button" variant="outline" leftIcon={<Camera aria-hidden="true" size={16} />} onClick={() => camera.current?.click()}>
                {u.camera}
              </Button>
            </div>
          </div>
        )}

        {selected ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="evidence-category" className="mb-2 block text-sm font-bold text-navy">
                {u.category}
              </label>
              <select
                id="evidence-category"
                value={category}
                disabled={uploading}
                onChange={(event) => setCategory(event.target.value as EvidenceCategory | "")}
                className={cn(fieldClass, "min-h-12")}
              >
                <option value="">{u.categoryNone}</option>
                {evidenceCategories.map((value) => (
                  <option key={value} value={value}>
                    {u.categories[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="evidence-description" className="mb-2 block text-sm font-bold text-navy">
                {u.description}
              </label>
              <textarea
                id="evidence-description"
                rows={3}
                value={description}
                disabled={uploading}
                maxLength={EVIDENCE_DESCRIPTION_MAX}
                onChange={(event) => setDescription(event.target.value)}
                dir="auto"
                aria-describedby="evidence-description-help"
                className={cn(fieldClass, "py-3 leading-7")}
              />
              <p id="evidence-description-help" className="mt-1.5 flex justify-between gap-3 text-xs text-muted">
                <span>{u.descriptionHelp}</span>
                <span dir="ltr" className="shrink-0">
                  {u.counter.replace("{count}", String(description.length)).replace("{max}", String(EVIDENCE_DESCRIPTION_MAX))}
                </span>
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-5 rounded-2xl border border-navy/20 bg-white p-3 text-sm font-bold text-navy">
            {error}
          </p>
        ) : null}

        {uploading ? (
          <div className="mt-5">
            <div role="progressbar" aria-label={u.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-3 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-primary transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
            </div>
          </div>
        ) : null}

        {selected ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-start gap-2 text-xs leading-6 text-muted sm:max-w-md">
              <ShieldCheck aria-hidden="true" size={16} className="mt-1 shrink-0 text-navy" />
              {t.points[0]}
            </p>
            <Button type="submit" size="lg" disabled={uploading}>
              {uploading ? u.submitting.replace("{percent}", String(percent)) : u.submit}
            </Button>
          </div>
        ) : null}
      </Card>
    </form>
  );
}
