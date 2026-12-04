import { API_URL } from "@/lib/constants";
import { evidenceReceiptSchema, type EvidenceCategory, type EvidenceReceipt } from "@/lib/schemas/evidence";
import { envelope } from "@/lib/schemas/common";
import { ApiError, kindForStatus, parseRetryAfter } from "./client";

/*
 * Client data layer of the digital evidence declaration, through the same-origin proxy (src/app/api/backend/evidences).
 * Anonymous: no account, token or cookie. Uses XMLHttpRequest instead of fetch because only XHR reports upload
 * progress, which matters for a video of several tens of megabytes on a mobile connection.
 */

/** A whole upload may take a while on a slow mobile connection. */
export const EVIDENCE_UPLOAD_TIMEOUT_MS = 5 * 60_000;

export interface EvidenceUpload {
  file: File;
  category?: EvidenceCategory;
  description?: string;
}

export interface UploadOptions {
  /** Called with 0..1 while the file is being sent. */
  onProgress?: (fraction: number) => void;
  /** Aborting rejects with an `AbortError` (not an `ApiError`). */
  signal?: AbortSignal;
}

export type EvidenceErrorKind = "tooLarge" | "type" | "rateLimited" | "unavailable" | "invalid" | "network" | "timeout";

/** What to tell the visitor about a failed upload. */
export function evidenceErrorKind(error: unknown): EvidenceErrorKind {
  if (!(error instanceof ApiError)) return "network";
  if (error.status === 413) return "tooLarge";
  if (error.kind === "rateLimited") return "rateLimited";
  if (error.kind === "invalid") {
    if (/greater than|too large|kilobytes|exceed/i.test(error.message)) return "tooLarge";
    if (/type|mimes|accepted/i.test(error.message)) return "type";
    return "invalid";
  }
  if (error.kind === "timeout") return "timeout";
  if (error.kind === "network") return "network";
  return "unavailable";
}

export function uploadEvidence({ file, category, description }: EvidenceUpload, { onProgress, signal }: UploadOptions = {}): Promise<EvidenceReceipt> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));

    const body = new FormData();
    body.append("file", file, file.name);
    if (category) body.append("category", category);
    if (description?.trim()) body.append("description", description.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/evidences`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.withCredentials = false;
    xhr.timeout = EVIDENCE_UPLOAD_TIMEOUT_MS;

    const abort = () => xhr.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const done = () => signal?.removeEventListener("abort", abort);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress?.(Math.min(1, event.loaded / event.total));
    };
    xhr.onabort = () => {
      done();
      reject(new DOMException("Aborted", "AbortError"));
    };
    xhr.ontimeout = () => {
      done();
      reject(new ApiError("The upload timed out", 0, undefined, "timeout"));
    };
    xhr.onerror = () => {
      done();
      reject(new ApiError("The network request failed", 0, undefined, "network"));
    };
    xhr.onload = () => {
      done();
      let json: unknown;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = undefined;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        const message = (json as { message?: unknown } | undefined)?.message;
        return reject(
          new ApiError(
            typeof message === "string" && message ? message : "The upload failed",
            xhr.status,
            parseRetryAfter(xhr.getResponseHeader("Retry-After")),
            xhr.status === 413 ? "invalid" : kindForStatus(xhr.status),
          ),
        );
      }
      const reply = envelope(evidenceReceiptSchema).safeParse(json);
      if (!reply.success || !reply.data.success) {
        return reject(new ApiError("Invalid response from /evidences", 502, undefined, "invalid-response"));
      }
      onProgress?.(1);
      resolve(reply.data.data);
    };

    xhr.send(body);
  });
}
