// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as streamGET } from "@/app/api/admin/evidences/[id]/stream/route";
import { DELETE as adminDELETE } from "@/app/api/admin/[...path]/route";
import { POST } from "@/app/api/backend/evidences/route";
import { adminBackendPath } from "@/lib/server/admin";
import { EVIDENCE_MAX_BYTES } from "@/lib/schemas/evidence";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const noParams = { params: Promise.resolve({}) };
const VISITOR = { "x-forwarded-for": "203.0.113.9, 10.0.0.1" };

const receipt = {
  reference_code: "EV-2026-K7M2QX",
  file_hash: "a".repeat(64),
  file_type: "image/png",
  file_size: 2048,
  recorded_at: "2026-12-07T10:00:00Z",
};

function uploadForm({ name = "IMG_0001.png", type = "image/png", size = 2048, extra = {} }: { name?: string; type?: string; size?: number; extra?: Record<string, string> } = {}) {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(size)], { type }), name);
  for (const [key, value] of Object.entries(extra)) form.append(key, value);
  return form;
}

const post = (body: BodyInit, headers: Record<string, string> = VISITOR) =>
  POST(new Request("http://local/api/backend/evidences", { method: "POST", body, headers }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BACKEND_URL", "https://backend.test/api/v1");
  vi.stubEnv("BACKEND_PROXY_KEY", "proxy-secret");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/backend/evidences", () => {
  it("forwards the file as multipart with the visitor and proxy key, and returns the no-store receipt", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, message: "OK", data: receipt }));

    const res = await post(uploadForm({ extra: { category: "cyber", description: "  Message reçu hier  ", ignored: "x" } }));
    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).data).toEqual(receipt);

    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe("/api/v1/public/evidences");
    const headers = new Headers(init?.headers);
    expect(headers.get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(headers.get("X-Amane-Proxy-Key")).toBe("proxy-secret");
    expect(headers.get("Authorization")).toBeNull();
    // No forced content type: fetch writes the multipart boundary itself.
    expect(headers.get("Content-Type")).toBeNull();

    const sent = init?.body as FormData;
    expect(sent).toBeInstanceOf(FormData);
    expect([...sent.keys()].sort()).toEqual(["category", "description", "file"]);
    expect((sent.get("file") as File).name).toBe("IMG_0001.png");
    expect((sent.get("file") as File).size).toBe(2048);
    expect(sent.get("description")).toBe("Message reçu hier");
  });

  it("rejects a non-multipart body, a missing file, a wrong type and an unknown category before calling the backend", async () => {
    expect((await post(JSON.stringify({ file: "x" }), { ...VISITOR, "content-type": "application/json" })).status).toBe(422);
    expect((await post(new FormData())).status).toBe(422);
    expect((await post(uploadForm({ name: "run.exe", type: "application/x-msdownload" }))).status).toBe(422);
    expect((await post(uploadForm({ size: 0 }))).status).toBe(422);
    expect((await post(uploadForm({ extra: { category: "nope" } }))).status).toBe(422);
    expect((await post(uploadForm({ extra: { description: "x".repeat(501) } }))).status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a file over 50 MB with 413, and maps a backend 413 the same way", async () => {
    expect((await post(uploadForm({ size: EVIDENCE_MAX_BYTES + 1 }))).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(json(413, { message: "Too large" }));
    expect((await post(uploadForm())).status).toBe(413);
  });

  it("relays the backend's rate limit and hides other failures behind 502", async () => {
    fetchMock.mockResolvedValueOnce(json(429, { message: "Too many" }, { "Retry-After": "120" }));
    const limited = await post(uploadForm());
    expect(limited.status).toBe(429);

    fetchMock.mockResolvedValueOnce(json(500, { message: "SQLSTATE[...] secret" }));
    const failed = await post(uploadForm());
    expect(failed.status).toBe(502);
    expect(await failed.text()).not.toContain("SQLSTATE");
  });

  it("refuses a receipt that is not in the documented shape", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, data: { ...receipt, file_hash: "nope" } }));
    expect((await post(uploadForm())).status).toBe(502);
  });
});

describe("admin evidence stream", () => {
  const COOKIE = "amane_admin_session=" + encodeURIComponent("7|secret-token");
  const stream = (id: string, headers: Record<string, string> = {}) =>
    streamGET(new Request(`http://local/api/admin/evidences/${id}/stream`, { headers: { cookie: COOKIE, "x-forwarded-for": "203.0.113.9", ...headers } }), {
      params: Promise.resolve({ id }),
    });

  it("needs the admin session: no cookie means 401 and the backend is never called", async () => {
    const res = await streamGET(new Request("http://local/x"), { params: Promise.resolve({ id: "12" }) });
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an id that is not a number", async () => {
    expect((await stream("12/../../me")).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("streams with the bearer token and Range, and serves it hardened", async () => {
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), { status: 206, headers: { "Content-Type": "video/mp4", "Content-Range": "bytes 0-2/10", "Content-Length": "3", "Set-Cookie": "leak=1" } }),
    );

    const res = await stream("12", { range: "bytes=0-2" });
    expect(res.status).toBe(206);
    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe("/api/v1/admin/evidences/12/stream");
    const sent = new Headers(init?.headers);
    expect(sent.get("Authorization")).toBe("Bearer 7|secret-token");
    expect(sent.get("Range")).toBe("bytes=0-2");
    expect(sent.get("X-Amane-Proxy-Key")).toBe("proxy-secret");

    expect(res.headers.get("Content-Type")).toBe("video/mp4");
    expect(res.headers.get("Content-Range")).toBe("bytes 0-2/10");
    expect(res.headers.get("Content-Disposition")).toBe("inline");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Security-Policy")).toContain("sandbox");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("Set-Cookie")).toBeNull();
    expect([...new Uint8Array(await res.arrayBuffer())]).toEqual([1, 2, 3]);
  });

  it("never lets an unexpected content type run in the admin origin", async () => {
    fetchMock.mockResolvedValue(new Response("<script>alert(1)</script>", { status: 200, headers: { "Content-Type": "text/html" } }));
    const res = await stream("12");
    expect(res.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(res.headers.get("Content-Disposition")).toBe("attachment");
  });

  it("relays 404 and clears the session on 401, and hides other statuses", async () => {
    fetchMock.mockResolvedValueOnce(json(404, { message: "The file is missing." }));
    expect((await stream("12")).status).toBe(404);

    fetchMock.mockResolvedValueOnce(json(401, { message: "Unauthenticated." }));
    const expired = await stream("12");
    expect(expired.status).toBe(401);
    expect(expired.headers.get("Set-Cookie")).toContain("Max-Age=0");

    fetchMock.mockResolvedValueOnce(json(500, { message: "boom" }));
    expect((await stream("12")).status).toBe(502);
  });
});

describe("admin proxy path rules for evidence", () => {
  it("allows the evidence resources, but never the binary stream through the JSON proxy", () => {
    expect(adminBackendPath(["evidences"])).toBe("/admin/evidences");
    expect(adminBackendPath(["evidences", "12", "verify"])).toBe("/admin/evidences/12/verify");
    expect(adminBackendPath(["evidences", "12", "stream"])).toBeNull();
  });

  it("lets DELETE /api/admin/evidences/{id} reach the catch-all route", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, message: "Evidence deleted.", data: null }));
    const res = await adminDELETE(
      new Request("http://admin.test/api/admin/evidences/12", { method: "DELETE", headers: { host: "admin.test", origin: "http://admin.test", cookie: "amane_admin_session=" + encodeURIComponent("7|secret-token") } }),
      { params: Promise.resolve({ path: ["evidences", "12"] }) },
    );
    expect(res.status).toBe(200);
    expect(new URL(String(fetchMock.mock.calls[0][0])).pathname).toBe("/api/v1/admin/evidences/12");
    expect(fetchMock.mock.calls[0][1]?.method).toBe("DELETE");
  });
});
