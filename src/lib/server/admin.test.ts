import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as loginPOST } from "@/app/api/admin/login/route";
import { POST as logoutPOST } from "@/app/api/admin/logout/route";
import { DELETE, GET, PATCH, POST } from "@/app/api/admin/[...path]/route";
import { adminBackendPath, isSameOrigin, readCookie, sessionCookie, sessionMaxAge } from "@/lib/server/admin";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const sentUrl = (i = 0) => new URL(String(fetchMock.mock.calls[i][0]));
const sentInit = (i = 0) => fetchMock.mock.calls[i][1]!;
const sentHeaders = (i = 0) => new Headers(sentInit(i).headers);

const ORIGIN = "http://admin.test";
const COOKIE = "amane_admin_session=" + encodeURIComponent("7|secret-token");
const withPath = (...path: string[]) => ({ params: Promise.resolve({ path }) });

function request(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  const { headers, ...rest } = init;
  return new Request(ORIGIN + path, { ...rest, headers: { host: "admin.test", origin: ORIGIN, "x-forwarded-for": "203.0.113.9", ...headers } });
}

const admin = { id: 1, name: "Admin Amane", phone: "+212600009999", is_admin: true };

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

describe("POST /api/admin/login", () => {
  const login = (body: unknown = { phone: "+212600009999", password: "Admin@Himaya2026!" }, headers: Record<string, string> = {}) =>
    loginPOST(request("/api/admin/login", { method: "POST", body: JSON.stringify(body), headers }));

  it("keeps the token in an HttpOnly SameSite=Lax cookie and never returns it to the browser", async () => {
    const expires = new Date(Date.now() + 3600_000).toISOString();
    fetchMock.mockResolvedValue(json(200, { success: true, message: "OK", data: { token: "7|secret-token", expires_at: expires, user: admin } }));

    const res = await login();
    expect(res.status).toBe(200);
    expect(JSON.stringify(await res.json())).not.toContain("secret-token");

    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("amane_admin_session=" + encodeURIComponent("7|secret-token"));
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(Number(/Max-Age=(\d+)/.exec(cookie)![1])).toBeLessThanOrEqual(3600);

    expect(sentUrl().href).toBe("https://backend.test/api/v1/admin/login");
    expect(sentHeaders().get("X-Amane-Proxy-Key")).toBe("proxy-secret");
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(sentHeaders().get("Authorization")).toBeNull();
  });

  it("is Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    fetchMock.mockResolvedValue(json(200, { data: { token: "7|t", user: admin } }));
    expect((await login()).headers.get("set-cookie")).toContain("Secure");
  });

  it("passes on 403 for non-admin accounts and 422 for wrong credentials, without a cookie", async () => {
    fetchMock.mockResolvedValueOnce(json(403, { success: false, message: "Forbidden. Admin access required." }));
    const forbidden = await login();
    expect(forbidden.status).toBe(403);
    expect(forbidden.headers.get("set-cookie")).toBeNull();

    fetchMock.mockResolvedValueOnce(json(422, { message: "The provided credentials are incorrect.", errors: { phone: ["The provided credentials are incorrect."] } }));
    const wrong = await login();
    expect(wrong.status).toBe(422);
    expect(wrong.headers.get("set-cookie")).toBeNull();
  });

  it("keeps Retry-After on a throttled login", async () => {
    fetchMock.mockResolvedValue(json(429, { message: "Too Many Attempts." }, { "Retry-After": "42" }));
    const res = await login();
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
  });

  it("validates the body and refuses cross-origin posts without calling the backend", async () => {
    expect((await login({ phone: "", password: "x" })).status).toBe(422);
    expect((await login({ phone: "1" })).status).toBe(422);
    expect((await login(undefined, { origin: "https://evil.test" })).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("hides backend failures", async () => {
    fetchMock.mockResolvedValue(json(500, { message: "SQLSTATE[08006] connection refused" }));
    const res = await login();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("SQLSTATE");

    fetchMock.mockRejectedValue(new Error("ECONNREFUSED backend.test"));
    const down = await login();
    expect(down.status).toBe(503);
    expect(await down.text()).not.toContain("backend.test");
  });

  it("rejects a login answer that is not an admin profile with a token", async () => {
    fetchMock.mockResolvedValue(json(200, { data: { token: "t", user: { ...admin, is_admin: false } } }));
    const res = await login();
    expect(res.status).toBe(502);
    expect(res.headers.get("set-cookie")).toBeNull();
  });
});

describe("POST /api/admin/logout", () => {
  it("revokes the token on the backend and always clears the cookie", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true }));
    const res = await logoutPOST(request("/api/admin/logout", { method: "POST", headers: { cookie: COOKIE } }));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/amane_admin_session=;.*Max-Age=0/);
    expect(sentUrl().pathname).toBe("/api/v1/admin/logout");
    expect(sentHeaders().get("Authorization")).toBe("Bearer 7|secret-token");
  });

  it("clears the cookie even when the backend is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    const res = await logoutPOST(request("/api/admin/logout", { method: "POST", headers: { cookie: COOKIE } }));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("/api/admin/[...path] proxy", () => {
  it("answers 401 without calling the backend when there is no session cookie", async () => {
    const res = await GET(request("/api/admin/stats"), withPath("stats"));
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("attaches the Bearer token, the proxy key and the visitor IP, and forwards the query string", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, message: "OK", data: [], meta: { total: 0 }, secret: "dropped" }));
    const res = await GET(request("/api/admin/incidents?status=pending&page=2", { headers: { cookie: COOKIE } }), withPath("incidents"));

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ success: true, message: "OK", data: [], meta: { total: 0 } });

    const url = sentUrl();
    expect(url.pathname).toBe("/api/v1/admin/incidents");
    expect(url.search).toBe("?status=pending&page=2");
    expect(sentInit().method).toBe("GET");
    expect(sentHeaders().get("Authorization")).toBe("Bearer 7|secret-token");
    expect(sentHeaders().get("X-Amane-Proxy-Key")).toBe("proxy-secret");
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
  });

  it("forwards JSON bodies and methods for moderation actions", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: { id: 5 } }));
    const patch = await PATCH(
      request("/api/admin/incidents/5/status", { method: "PATCH", body: JSON.stringify({ status: "hidden" }), headers: { cookie: COOKIE } }),
      withPath("incidents", "5", "status"),
    );
    expect(patch.status).toBe(200);
    expect(sentUrl().pathname).toBe("/api/v1/admin/incidents/5/status");
    expect(sentInit().method).toBe("PATCH");
    expect(sentInit().body).toBe(JSON.stringify({ status: "hidden" }));
    expect(sentHeaders().get("Content-Type")).toBe("application/json");

    await DELETE(request("/api/admin/centers/3", { method: "DELETE", headers: { cookie: COOKIE } }), withPath("centers", "3"));
    expect(sentInit(1).method).toBe("DELETE");
    expect(sentInit(1).body).toBeUndefined();
  });

  it("clears the cookie when the backend says the token is no longer valid", async () => {
    fetchMock.mockResolvedValue(json(401, { message: "Unauthenticated." }));
    const res = await GET(request("/api/admin/me", { headers: { cookie: COOKIE } }), withPath("me"));
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("passes validation errors and 403 through, and turns server errors into a generic 502", async () => {
    fetchMock.mockResolvedValueOnce(json(422, { success: false, message: "The name field is required.", errors: { name: ["The name field is required."] } }));
    const invalid = await POST(request("/api/admin/centers", { method: "POST", body: "{}", headers: { cookie: COOKIE } }), withPath("centers"));
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).errors).toEqual({ name: ["The name field is required."] });

    fetchMock.mockResolvedValueOnce(json(403, { success: false, message: "Forbidden. Admin access required." }));
    expect((await GET(request("/api/admin/stats", { headers: { cookie: COOKIE } }), withPath("stats"))).status).toBe(403);

    fetchMock.mockResolvedValueOnce(json(500, { message: "SQLSTATE secret", exception: "Illuminate\\Database\\QueryException" }));
    const broken = await GET(request("/api/admin/stats", { headers: { cookie: COOKIE } }), withPath("stats"));
    expect(broken.status).toBe(502);
    expect(await broken.text()).not.toContain("SQLSTATE");
  });

  it("only proxies the documented admin areas", async () => {
    for (const path of [["login"], ["logout"], ["..", "me"], ["stats", "x", "y", "z", "w"], ["incidents%2F..%2Flogin"], ["users"]]) {
      const res = await GET(request("/api/admin/x", { headers: { cookie: COOKIE } }), withPath(...path));
      expect(res.status).toBe(404);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses cross-origin writes and invalid JSON", async () => {
    const cross = await POST(request("/api/admin/centers", { method: "POST", body: "{}", headers: { cookie: COOKIE, origin: "https://evil.test" } }), withPath("centers"));
    expect(cross.status).toBe(403);

    const bad = await POST(request("/api/admin/centers", { method: "POST", body: "{nope", headers: { cookie: COOKIE } }), withPath("centers"));
    expect(bad.status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 504 when the backend times out", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted")))));
    const pending = GET(request("/api/admin/stats", { headers: { cookie: COOKIE } }), withPath("stats"));
    await vi.advanceTimersByTimeAsync(21_000);
    expect((await pending).status).toBe(504);
    vi.useRealTimers();
  });
});

describe("admin helpers", () => {
  it("validates proxied paths", () => {
    expect(adminBackendPath(["incidents", "12", "status"])).toBe("/admin/incidents/12/status");
    expect(adminBackendPath(["cells", "ezs42e7", "hide"])).toBe("/admin/cells/ezs42e7/hide");
    expect(adminBackendPath(["community", "posts", "7", "status"])).toBe("/admin/community/posts/7/status");
    expect(adminBackendPath([])).toBeNull();
    expect(adminBackendPath(["login"])).toBeNull();
    expect(adminBackendPath(["centers", "."])).toBeNull();
  });

  it("reads and writes the session cookie", () => {
    expect(readCookie(new Headers({ cookie: "a=1; " + COOKIE }), "amane_admin_session")).toBe("7|secret-token");
    expect(readCookie(new Headers({ cookie: "amane_admin_session=%E0%A4%A" }), "amane_admin_session")).toBeUndefined();
    expect(sessionCookie("t", 10)).toContain("Max-Age=60"); // never shorter than a minute
  });

  it("caps the cookie lifetime to the token's", () => {
    const now = Date.parse("2026-12-05T00:00:00Z");
    expect(sessionMaxAge("2026-12-05T01:00:00Z", now)).toBe(3600);
    expect(sessionMaxAge("2027-01-01T00:00:00Z", now)).toBe(8 * 3600);
    expect(sessionMaxAge(undefined, now)).toBe(8 * 3600);
  });

  it("accepts same-origin writes only", () => {
    expect(isSameOrigin(new Request(ORIGIN + "/x", { method: "GET" }))).toBe(true);
    expect(isSameOrigin(new Request(ORIGIN + "/x", { method: "POST", headers: { host: "admin.test", origin: ORIGIN } }))).toBe(true);
    expect(isSameOrigin(new Request(ORIGIN + "/x", { method: "POST", headers: { host: "admin.test", origin: "https://evil.test" } }))).toBe(false);
    expect(isSameOrigin(new Request(ORIGIN + "/x", { method: "POST", headers: { host: "admin.test" } }))).toBe(false);
    expect(isSameOrigin(new Request(ORIGIN + "/x", { method: "POST", headers: { host: "admin.test", "sec-fetch-site": "same-origin" } }))).toBe(true);
  });
});
