"use client";

import { Check, Copy, Download, FileCheck2, Fingerprint } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes, formatUtc, receiptText } from "@/components/features/evidence/format";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextLink } from "@/components/ui/TextLink";
import type { EvidenceReceipt } from "@/lib/schemas/evidence";
import type { Messages } from "@/lib/i18n";

const COPIED_MS = 2000;

interface EvidenceReceiptCardProps {
  receipt: EvidenceReceipt;
  t: Messages["evidence"]["receipt"];
  onAnother: () => void;
}

function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard blocked (insecure context, permissions): copy through a temporary field instead.
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-navy/30 bg-white px-4 text-sm font-bold text-navy transition-colors hover:bg-navy hover:text-white"
    >
      {copied ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}

/** The tamper-proof receipt: reference code, SHA-256 fingerprint, UTC time, and how to present it to the authorities. */
export function EvidenceReceiptCard({ receipt, t, onAnother }: EvidenceReceiptCardProps) {
  const locale = useLocale();

  function download() {
    const blob = new Blob([receiptText(receipt, t, locale)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${receipt.reference_code}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-labelledby="evidence-receipt-title" className="flex flex-col gap-6">
      <Card tone="peach" className="flex flex-col gap-5 sm:p-8">
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
            <FileCheck2 size={24} />
          </span>
          <div>
            <h2 id="evidence-receipt-title" tabIndex={-1} className="text-xl font-bold text-navy focus:outline-none">
              {t.title}
            </h2>
            <p className="mt-1 text-sm leading-7">{t.lead}</p>
          </div>
        </div>

        <dl className="flex flex-col gap-4">
          <div className="rounded-2xl bg-white p-4">
            <dt className="text-xs font-bold text-muted">{t.reference}</dt>
            <dd className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span dir="ltr" className="font-mono text-2xl font-bold tracking-wider text-navy" data-testid="reference-code">
                {receipt.reference_code}
              </span>
              <CopyButton value={receipt.reference_code} label={t.copy} copiedLabel={t.copied} />
            </dd>
          </div>

          <div className="rounded-2xl bg-white p-4">
            <dt className="flex items-center gap-1.5 text-xs font-bold text-muted">
              <Fingerprint aria-hidden="true" size={14} />
              {t.fingerprint}
            </dt>
            <dd className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span dir="ltr" className="font-mono text-sm break-all text-navy" data-testid="file-hash">
                {receipt.file_hash}
              </span>
              <CopyButton value={receipt.file_hash} label={t.copy} copiedLabel={t.copied} />
            </dd>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-4">
              <dt className="text-xs font-bold text-muted">{t.recordedAt}</dt>
              <dd className="mt-1 text-sm font-bold text-navy">
                <time dateTime={receipt.recorded_at}>{formatUtc(receipt.recorded_at, locale)}</time>
                <span dir="ltr" className="mt-0.5 block font-mono text-xs font-normal text-muted">
                  {receipt.recorded_at}
                </span>
              </dd>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <dt className="text-xs font-bold text-muted">{t.file}</dt>
              <dd dir="ltr" className="mt-1 text-sm font-bold text-navy">
                {receipt.file_type} · {formatBytes(receipt.file_size)}
              </dd>
            </div>
          </div>
        </dl>

        <div className="flex flex-wrap gap-3">
          <Button onClick={download} leftIcon={<Download aria-hidden="true" size={16} />}>
            {t.download}
          </Button>
          <Button variant="outline" onClick={onAnother}>
            {t.another}
          </Button>
        </div>
      </Card>

      <Card tone="surface" className="sm:p-8">
        <h2 className="text-lg font-bold text-navy">{t.adviceTitle}</h2>
        <ol className="mt-4 flex list-decimal flex-col gap-3 ps-5 text-sm leading-7 marker:font-bold marker:text-primary">
          {t.advice.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
        <TextLink href="/pathway" className="mt-4">
          {t.pathway}
        </TextLink>
      </Card>
    </section>
  );
}
