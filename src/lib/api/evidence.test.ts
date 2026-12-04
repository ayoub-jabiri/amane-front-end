import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/lib/constants";
import { ApiError } from "@/lib/api/client";
import { evidenceErrorKind, uploadEvidence } from "@/lib/api/evidence";
import { checkEvidenceFile, EVIDENCE_MAX_BYTES, EVIDENCE_REFERENCE } from "@/lib/schemas/evidence";

describe("checkEvidenceFile", () => {
  const file = (name: string, type: string, size = 1000) => ({ name, type, size });

  it("accepts the six allowed formats", () => {
    for (const [name, type] of [["a.jpg", "image/jpeg"], ["a.jpeg", "image/jpeg"], ["a.png", "image/png"], ["a.webp", "image/webp"], ["a.mp4", "video/mp4"], ["a.mov", "video/quicktime"]]) {
      expect(checkEvidenceFile(file(name, type))).toBeNull();
    }
  });

  it("accepts a .mov that reports no MIME type, but not an unknown one", () => {
    expect(checkEvidenceFile(file("clip.MOV", ""))).toBeNull();
    expect(checkEvidenceFile(file("run.exe", ""))).toBe("type");
  });

  it("refuses other types, empty files and files over 50 MB", () => {
    expect(checkEvidenceFile(file("a.gif", "image/gif"))).toBe("type");
    expect(checkEvidenceFile(file("a.php", "application/x-php"))).toBe("type");
    expect(checkEvidenceFile(file("a.png", "image/png", 0))).toBe("empty");
    expect(checkEvidenceFile(file("a.mp4", "video/mp4", EVIDENCE_MAX_BYTES))).toBeNull();
    expect(checkEvidenceFile(file("a.mp4", "video/mp4", EVIDENCE_MAX_BYTES + 1))).toBe("tooLarge");
  });

  it("matches only well-formed reference codes", () => {
    expect(EVIDENCE_REFERENCE.test("EV-2026-K7M2QX")).toBe(true);
    expect(EVIDENCE_REFERENCE.test("EV-2026-K7M2Q0")).toBe(false);
    expect(EVIDENCE_REFERENCE.test("ev-2026-K7M2QX")).toBe(false);
    expect(EVIDENCE_REFERENCE.test("EV-2026-K7M2QX\n")).toBe(false);
  });
});

class FakeXhr {
  static last: FakeXhr;
  method = "";
  url = "";
  headers: Record<string, string> = {};
  body: FormData | null = null;
  timeout = 0;
  withCredentials = true;
  status = 0;
  responseText = "";
  responseHeaders: Record<string, string> = {};
  upload: { onprogress: ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: FormData) {
    this.body = body;
  }
  abort() {
    this.onabort?.();
  }
  getResponseHeader(name: string) {
    return this.responseHeaders[name] ?? null;
  }
  reply(status: number, body: unknown, headers: Record<string, string> = {}) {
    this.status = status;
    this.responseText = typeof body === "string" ? body : JSON.stringify(body);
    this.responseHeaders = headers;
    this.onload?.();
  }
}

const receipt = { reference_code: "EV-2026-K7M2QX", file_hash: "b".repeat(64), file_type: "video/mp4", file_size: 6, recorded_at: "2026-12-07T10:00:00Z" };
const picture = () => new File([new Uint8Array(6)], "clip.mp4", { type: "video/mp4" });

beforeEach(() => vi.stubGlobal("XMLHttpRequest", FakeXhr));
afterEach(() => vi.unstubAllGlobals());

describe("uploadEvidence", () => {
  it("posts multipart to the same-origin proxy, anonymously, reports progress and resolves the receipt", async () => {
    const progress = vi.fn();
    const promise = uploadEvidence({ file: picture(), category: "cyber", description: "  contexte  " }, { onProgress: progress });
    const xhr = FakeXhr.last;

    expect(xhr.method).toBe("POST");
    expect(xhr.url).toBe(`${API_URL}/evidences`);
    expect(xhr.withCredentials).toBe(false);
    expect(xhr.headers["Content-Type"]).toBeUndefined();
    expect(xhr.body?.get("category")).toBe("cyber");
    expect(xhr.body?.get("description")).toBe("contexte");
    expect((xhr.body?.get("file") as File).name).toBe("clip.mp4");

    xhr.upload.onprogress?.({ lengthComputable: true, loaded: 3, total: 6 });
    expect(progress).toHaveBeenLastCalledWith(0.5);
    xhr.reply(201, { success: true, message: "OK", data: receipt });
    await expect(promise).resolves.toEqual(receipt);
    expect(progress).toHaveBeenLastCalledWith(1);
  });

  it("omits empty optional fields", () => {
    void uploadEvidence({ file: picture(), description: "   " }).catch(() => {});
    expect([...FakeXhr.last.body!.keys()]).toEqual(["file"]);
  });

  it("maps failures to ApiError kinds the page can explain", async () => {
    const failing = async (status: number, body: unknown = { message: "x" }, headers?: Record<string, string>) => {
      const promise = uploadEvidence({ file: picture() });
      FakeXhr.last.reply(status, body, headers);
      return promise.catch((error: unknown) => error);
    };

    expect(evidenceErrorKind(await failing(413))).toBe("tooLarge");
    expect(evidenceErrorKind(await failing(422, { message: "The file field must not be greater than 51200 kilobytes." }))).toBe("tooLarge");
    expect(evidenceErrorKind(await failing(422, { message: "The file field must be a file of type: jpg, png." }))).toBe("type");
    expect(evidenceErrorKind(await failing(422, { message: "Something else" }))).toBe("invalid");
    const limited = await failing(429, { message: "Too many" }, { "Retry-After": "90" });
    expect(evidenceErrorKind(limited)).toBe("rateLimited");
    expect((limited as ApiError).retryAfter).toBe(90);
    expect(evidenceErrorKind(await failing(503))).toBe("unavailable");
    expect(evidenceErrorKind(await failing(200, "not json"))).toBe("unavailable");
  });

  it("reports network errors and timeouts", async () => {
    const first = uploadEvidence({ file: picture() });
    FakeXhr.last.onerror?.();
    expect(evidenceErrorKind(await first.catch((e: unknown) => e))).toBe("network");

    const second = uploadEvidence({ file: picture() });
    FakeXhr.last.ontimeout?.();
    expect(evidenceErrorKind(await second.catch((e: unknown) => e))).toBe("timeout");
  });

  it("aborts with an AbortError, not an ApiError", async () => {
    const controller = new AbortController();
    const promise = uploadEvidence({ file: picture() }, { signal: controller.signal });
    controller.abort();
    const error = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DOMException);
    expect((error as DOMException).name).toBe("AbortError");
    expect(error).not.toBeInstanceOf(ApiError);
  });
});
