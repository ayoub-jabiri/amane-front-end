import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as cellsGET } from "@/app/api/backend/harassment/cells/route";
import { POST as flagPOST } from "@/app/api/backend/harassment/cells/[cellId]/flag/route";
import { POST as reportPOST } from "@/app/api/backend/harassment/reports/route";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const sentUrl = (i = 0) => new URL(String(fetchMock.mock.calls[i][0]));
const sentHeaders = (i = 0) => new Headers(fetchMock.mock.calls[i][1]?.headers);
const noParams = { params: Promise.resolve({}) };
const VISITOR = { "x-forwarded-for": "203.0.113.9, 10.0.0.1" };

const cell = { cellId: "evdzsg6", centerLat: 33.5928, centerLng: -7.6192, band: "3-5", topCategories: ["verbal"], periods: ["night"] };

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BACKEND_URL", "https://backend.test/api/v1");
  vi.stubEnv("BACKEND_PROXY_KEY", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("cells route", () => {
  const get = (query: string) => cellsGET(new Request(`http://local/x?${query}`, { headers: VISITOR }), noParams);

  it("asks for the national overview without a box and forwards the visitor IP", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, data: [cell, { cellId: "bad" }] }));
    const res = await get("category=verbal&locale=fr");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=30");
    const { data } = await res.json();
    expect(data).toEqual([expect.objectContaining({ cellId: "evdzsg6", cityId: "casablanca" })]);

    const url = sentUrl();
    expect(url.pathname).toBe("/api/v1/public/harassment/cells");
    expect([...url.searchParams.keys()]).toEqual(["category"]);
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
  });

  it("sends a small view as a box, and answers outside Morocco without calling the backend", async () => {
    fetchMock.mockResolvedValue(json(200, { data: [cell] }));
    await get("south=33.55&west=-7.65&north=33.62&east=-7.58");
    const params = sentUrl().searchParams;
    for (const key of ["south", "west", "north", "east"]) expect(params.has(key)).toBe(true);
    expect(Number(params.get("north")) - Number(params.get("south"))).toBeLessThanOrEqual(0.5);

    fetchMock.mockClear();
    const paris = await get("south=48.8&west=2.3&north=48.9&east=2.4");
    expect((await paris.json()).data).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats a backend 422 for a box as no cells, and passes 429/503 on uncached", async () => {
    fetchMock.mockResolvedValueOnce(json(422, { message: "Outside Morocco" }));
    const empty = await get("south=33.55&west=-7.65&north=33.62&east=-7.58");
    expect((await empty.json()).data).toEqual([]);

    fetchMock.mockResolvedValueOnce(json(429, { message: "Too Many Attempts." }, { "Retry-After": "40" }));
    const limited = await get("");
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("40");
    expect(limited.headers.get("Cache-Control") ?? "").not.toContain("public");

    fetchMock.mockImplementation(async () => json(503, { message: "down" }, { "Retry-After": "30" }));
    const down = await get("");
    expect(down.status).toBe(503);
    expect(down.headers.get("Retry-After")).toBe("30");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

describe("reports route", () => {
  const report = { lat: 34.02, lng: -6.84, category: "verbal", period: "night", consent: true };
  const post = (body: unknown) =>
    reportPOST(new Request("http://local/x", { method: "POST", headers: VISITOR, body: JSON.stringify(body) }), noParams);

  it("sends exactly the public fields and always answers pending", async () => {
    fetchMock.mockResolvedValue(json(201, { data: { status: "pending" } }));
    const res = await post({ ...report, note: "my name is…", phone: "+212600000000" });
    expect(res.status).toBe(201);
    expect((await res.json()).data).toEqual({ status: "pending" });
    expect(sentUrl().pathname).toBe("/api/v1/public/harassment/reports");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual(report);
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
  });

  it("forwards an optional evidence receipt code, and rejects a malformed one before calling the backend", async () => {
    fetchMock.mockResolvedValue(json(201, { data: { status: "pending" } }));
    const res = await post({ ...report, evidence_reference: "EV-2026-K7M2QX" });
    expect((await res.json()).data).toEqual({ status: "pending" });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ ...report, evidence_reference: "EV-2026-K7M2QX" });

    fetchMock.mockClear();
    expect((await post({ ...report, evidence_reference: "not-a-code" })).status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes 422, 429 and 503 on, and never retries", async () => {
    for (const [status, retryAfter] of [[422, undefined], [429, "3600"], [503, "30"]] as const) {
      fetchMock.mockReset();
      fetchMock.mockResolvedValue(json(status, { message: "no" }, retryAfter ? { "Retry-After": retryAfter } : {}));
      const res = await post(report);
      expect(res.status).toBe(status);
      expect(res.headers.get("Retry-After")).toBe(retryAfter ?? null);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });
});

describe("flag route", () => {
  const flag = (cellId: string) =>
    flagPOST(new Request("http://local/x", { method: "POST", headers: VISITOR }), { params: Promise.resolve({ cellId }) });

  it("returns the backend's status for the cell", async () => {
    fetchMock.mockResolvedValue(json(200, { data: { status: "already-flagged" } }));
    const res = await flag("evdzsg6");
    expect((await res.json()).data).toEqual({ status: "already-flagged" });
    expect(sentUrl().pathname).toBe("/api/v1/public/harassment/cells/evdzsg6/flag");
  });

  it("passes 429 on and rejects malformed ids before calling the backend", async () => {
    fetchMock.mockResolvedValue(json(429, { message: "Too Many Attempts." }, { "Retry-After": "600" }));
    const limited = await flag("evdzsg6");
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("600");

    fetchMock.mockClear();
    expect((await flag("../x")).status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
