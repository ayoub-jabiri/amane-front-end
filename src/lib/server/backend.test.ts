import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackendConfigError, normalizeBackendUrl } from "@/lib/server/backend";

const HOST = "backend.example.test";
const fetchMock = vi.fn<typeof fetch>();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

const pathOf = (call: Parameters<typeof fetch>) => new URL(String(call[0])).pathname;
const paths = () => fetchMock.mock.calls.map(pathOf);

/** Fresh module state for every test. */
async function load() {
  vi.resetModules();
  return {
    ...(await import("@/lib/server/backend")),
    ...(await import("@/lib/server/respond")),
  };
}

async function rejection(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected a failure");
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BACKEND_URL", `https://${HOST}//api/v1/`);
  vi.stubEnv("BACKEND_PROXY_KEY", "");
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("normalizeBackendUrl", () => {
  it("collapses duplicate slashes, strips trailing ones and appends /api/v1", () => {
    for (const raw of [
      `https://${HOST}//api/v1/`,
      `https://${HOST}/api/v1/`,
      `https://${HOST}/api/v1`,
      `https://${HOST}`,
      `  https://${HOST}/  `,
    ]) {
      expect(normalizeBackendUrl(raw, "production")).toBe(`https://${HOST}/api/v1`);
    }
    expect(normalizeBackendUrl(`https://${HOST}/himaya//`, "production")).toBe(`https://${HOST}/himaya/api/v1`);
  });

  it("rejects invalid URLs and plain http outside local development", () => {
    expect(() => normalizeBackendUrl("not a url", "production")).toThrow(BackendConfigError);
    expect(() => normalizeBackendUrl(`http://${HOST}/api/v1`, "development")).toThrow(BackendConfigError);
    expect(() => normalizeBackendUrl("http://localhost:8000/api/v1", "production")).toThrow(BackendConfigError);
    expect(() => normalizeBackendUrl(`https://user:pass@${HOST}/api/v1`, "production")).toThrow(BackendConfigError);
    expect(normalizeBackendUrl("http://localhost:8000", "development")).toBe("http://localhost:8000/api/v1");
    expect(normalizeBackendUrl("http://127.0.0.1:8000/api/v1/", "test")).toBe("http://127.0.0.1:8000/api/v1");
  });

  it("reads BACKEND_URL first and a server-only API_URL only as a deprecated fallback", async () => {
    const { backendUrl, backendOrigin } = await load();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(backendUrl({ BACKEND_URL: `https://${HOST}`, API_URL: "https://other.example.test" })).toBe(
      `https://${HOST}/api/v1`,
    );
    expect(warn).not.toHaveBeenCalled();
    const legacy = { API_URL: `https://${HOST}//api/v1/` };
    expect(backendUrl(legacy)).toBe(`https://${HOST}/api/v1`);
    backendUrl(legacy);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(backendOrigin(legacy)).toBe(`https://${HOST}`);
    expect(() => backendUrl({})).toThrow("BACKEND_URL is not set");
  });
});

describe("backend transport", () => {
  it("times out a silent backend with a 504 that does not reveal the URL", async () => {
    vi.useFakeTimers();
    const { backendPublicPost, fail, BACKEND_TIMEOUT_MS } = await load();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error(`aborted ${HOST}`)))),
    );
    const pending = rejection(backendPublicPost("/chat", { message: "hi" }));
    await vi.advanceTimersByTimeAsync(BACKEND_TIMEOUT_MS);
    const error = await pending;
    expect(error).toMatchObject({ status: 504 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = fail(error);
    expect(response.status).toBe(504);
    expect(await response.text()).not.toContain(HOST);
  });

  it("retries an idempotent GET once on 503 or a network error, but never a POST", async () => {
    vi.useFakeTimers();
    const { backendRequest, backendPublicPost } = await load();
    fetchMock
      .mockResolvedValueOnce(json(503, { message: "waking up" }))
      .mockResolvedValueOnce(json(200, { data: [] }));
    const cells = backendRequest("/public/harassment/cells");
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(cells).resolves.toEqual({ data: [] });
    expect(paths()).toEqual(["/api/v1/public/harassment/cells", "/api/v1/public/harassment/cells"]);

    fetchMock.mockReset();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(json(200, { data: [] }));
    const again = backendRequest("/public/harassment/cells");
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(again).resolves.toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(json(503, { message: "Assistant unavailable" }, { "Retry-After": "20" }));
    await expect(backendPublicPost("/chat", { message: "hi" })).rejects.toMatchObject({ status: 503, retryAfter: "20" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new TypeError(`connect ECONNREFUSED ${HOST}`));
    await expect(
      backendRequest("/public/harassment/reports", { method: "POST", body: {} }),
    ).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never sends the backend URL or upstream details to the browser", async () => {
    const { backendPublicPost, fail } = await load();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError(`getaddrinfo ENOTFOUND ${HOST}`));
    const unreachable = fail(await rejection(backendPublicPost("/chat", { message: "hi" })));
    expect(unreachable.status).toBe(503);
    expect(await unreachable.text()).not.toMatch(new RegExp(`${HOST}|ENOTFOUND|api/v1`));

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(json(500, { message: `SQLSTATE at ${HOST}` }));
    const broken = fail(await rejection(backendPublicPost("/chat", { message: "hi" })));
    expect(broken.status).toBe(502);
    expect(await broken.text()).not.toContain(HOST);
  });
});

describe("anonymous public transport", () => {
  const headersOf = (i = 0) => new Headers(fetchMock.mock.calls[i][1]?.headers);

  it("forwards only a single valid visitor IP and never sends credentials", async () => {
    const { backendRequest, clientIp } = await load();
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(clientIp(new Headers({ "x-forwarded-for": "evil" }))).toBeUndefined();

    fetchMock.mockImplementation(async () => json(200, { data: [] }));
    await backendRequest("/public/harassment/cells", { ip: "203.0.113.9", query: new URLSearchParams({ south: "33.5000" }) });
    await backendRequest("/public/harassment/cells");
    expect(headersOf(0).get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(new URL(String(fetchMock.mock.calls[0][0])).searchParams.get("south")).toBe("33.5000");
    expect(headersOf(1).has("X-Forwarded-For")).toBe(false);
    expect(headersOf(0).has("Authorization")).toBe(false);
    expect(headersOf(1).has("X-Amane-Proxy-Key")).toBe(false);
  });

  it("sends the shared proxy key only when it is configured", async () => {
    vi.stubEnv("BACKEND_PROXY_KEY", "shared-key");
    const { backendRequest } = await load();
    fetchMock.mockImplementation(async () => json(201, { data: { status: "pending" } }));
    await backendRequest("/public/harassment/reports", { method: "POST", body: { consent: true } });
    expect(headersOf().get("X-Amane-Proxy-Key")).toBe("shared-key");
  });

  it("passes 429 and 503 on with their Retry-After", async () => {
    const { backendRequest, fail } = await load();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json(429, { message: "Too Many Attempts." }, { "Retry-After": "120" }));
    const limited = fail(await rejection(backendRequest("/public/harassment/reports", { method: "POST", body: {} })));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("120");

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(json(503, { message: "down" }, { "Retry-After": "30" }));
    const down = fail(await rejection(backendRequest("/public/harassment/cells/x/flag", { method: "POST", body: {} })));
    expect(down.status).toBe(503);
    expect(down.headers.get("Retry-After")).toBe("30");
  });
});
describe("backendHealthy", () => {
  it("checks /up at the backend root, outside /api/v1", async () => {
    const { backendHealthy } = await load();
    fetchMock.mockResolvedValueOnce(new Response("", { status: 200 }));
    await expect(backendHealthy()).resolves.toBe(true);
    expect(String(fetchMock.mock.calls[0][0])).toBe(`https://${HOST}/up`);

    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(backendHealthy()).resolves.toBe(false);
    vi.stubEnv("BACKEND_URL", "");
    await expect(backendHealthy()).resolves.toBe(false);
  });
});
