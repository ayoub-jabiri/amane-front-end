import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackendConfigError, normalizeBackendUrl } from "@/lib/server/backend";

const HOST = "backend.example.test";
const fetchMock = vi.fn<typeof fetch>();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

const tokenReply = (token: string) => json(200, { success: true, data: { token } });
const pathOf = (call: Parameters<typeof fetch>) => new URL(String(call[0])).pathname;
const paths = () => fetchMock.mock.calls.map(pathOf);

/** Fresh module state (token cache, login pause) for every test. */
async function load() {
  vi.resetModules();
  const g = globalThis as { __amaneTokens?: unknown; __amaneAuth?: unknown };
  delete g.__amaneTokens;
  delete g.__amaneAuth;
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
  vi.stubEnv("BACKEND_ACCOUNT_SECRET", "test-secret");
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
      .mockResolvedValueOnce(tokenReply("t"))
      .mockResolvedValueOnce(json(503, { message: "waking up" }))
      .mockResolvedValueOnce(json(200, { data: [] }));
    const centers = backendRequest("/centers/nearest", 0);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(centers).resolves.toEqual({ data: [] });
    expect(paths()).toEqual(["/api/v1/login", "/api/v1/centers/nearest", "/api/v1/centers/nearest"]);

    fetchMock.mockReset();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(json(200, { data: [] }));
    const again = backendRequest("/map/zones", 0);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(again).resolves.toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(json(503, { message: "Assistant unavailable" }, { "Retry-After": "20" }));
    await expect(backendPublicPost("/chat", { message: "hi" })).rejects.toMatchObject({ status: 503, retryAfter: "20" });
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new TypeError(`connect ECONNREFUSED ${HOST}`));
    await expect(backendRequest("/incidents", 0, { method: "POST", body: {} })).rejects.toMatchObject({ status: 503 });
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

describe("technical accounts", () => {
  it("logs in existing accounts without registering, and never forwards the visitor IP", async () => {
    const { backendRequest } = await load();
    fetchMock.mockResolvedValueOnce(tokenReply("t1")).mockImplementation(async () => json(200, { data: [] }));
    await backendRequest("/map/zones", 1);
    await backendRequest("/map/zones", 1);
    expect(paths()).toEqual(["/api/v1/login", "/api/v1/map/zones", "/api/v1/map/zones"]);
    const loginHeaders = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(loginHeaders.has("X-Forwarded-For")).toBe(false);
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization")).toBe("Bearer t1");
  });

  it("registers an unknown account once per slot and uses the token it returns", async () => {
    const { backendRequest } = await load();
    fetchMock
      .mockResolvedValueOnce(json(422, { message: "Invalid credentials" }))
      .mockResolvedValueOnce(tokenReply("fresh"))
      .mockResolvedValueOnce(json(200, { data: [] }));
    await backendRequest("/map/zones", 2);
    expect(paths()).toEqual(["/api/v1/login", "/api/v1/register", "/api/v1/map/zones"]);
    expect(new Headers(fetchMock.mock.calls[2][1]?.headers).get("Authorization")).toBe("Bearer fresh");

    // The token is revoked and the login is now refused (e.g. the secret changed): no second register.
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(json(401, {})).mockResolvedValueOnce(json(422, { message: "Invalid credentials" }));
    await expect(backendRequest("/map/zones", 2)).rejects.toMatchObject({ status: 502 });
    expect(paths()).toEqual(["/api/v1/map/zones", "/api/v1/login"]);
  });

  it("turns a 429 on login into a 503 with a capped Retry-After, pauses logins and does not cache it", async () => {
    vi.useFakeTimers();
    const { backendRequest, fail } = await load();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(json(429, { message: "Too Many Attempts." }, { "Retry-After": "600" }));
    const error = await rejection(backendRequest("/map/zones", 3));
    expect(error).toMatchObject({ status: 503, retryAfter: "60" });
    const response = fail(error);
    expect(response.status).toBe(503);
    expect(response.headers.get("Retry-After")).toBe("60");

    await expect(backendRequest("/map/zones", 4)).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(60_000);
    fetchMock.mockResolvedValueOnce(tokenReply("t3")).mockResolvedValueOnce(json(200, { data: [] }));
    await expect(backendRequest("/map/zones", 3)).resolves.toEqual({ data: [] });
    expect(paths().slice(1)).toEqual(["/api/v1/login", "/api/v1/map/zones"]);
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
