import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiRequest, toApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import * as harassmentMock from "@/lib/api/harassment/mock";
import * as harassmentRemote from "@/lib/api/harassment/remote";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("apiRequest", () => {
  const schema = z.object({ status: z.literal("ok") });

  it("returns the validated data and only sends the locale when asked", async () => {
    fetchMock.mockImplementation(async () => json(200, { success: true, message: "OK", data: { status: "ok" } }));

    await expect(apiRequest("/a", { schema })).resolves.toEqual({ status: "ok" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/backend/a");
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("Accept-Language")).toBe(false);

    await apiRequest("/b?x=1", { schema, locale: "fr" });
    expect(fetchMock.mock.calls[1][0]).toBe("/api/backend/b?x=1&locale=fr");
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get("Accept-Language")).toBe("fr");
  });

  it("turns a body that doesn't match the schema, or isn't JSON, into an invalid-response error", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { success: true, message: "OK", data: { status: "nope" } }));
    await expect(apiRequest("/a", { schema })).rejects.toMatchObject({ kind: "invalid-response", status: 502 });

    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 200 }));
    await expect(apiRequest("/a", { schema })).rejects.toMatchObject({ kind: "invalid-response" });
  });

  it("maps error statuses to kinds, with Retry-After", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Slow down" }), { status: 429, headers: { "Retry-After": "9" } }),
    );
    await expect(apiRequest("/a", { schema })).rejects.toMatchObject({
      kind: "rateLimited",
      retryAfter: 9,
      message: "Slow down",
    });
  });
});

describe("toApiError", () => {
  it("normalizes anything thrown around a request", () => {
    const original = new ApiError("x", 503);
    expect(toApiError(original)).toBe(original);
    expect(original.kind).toBe("unavailable");
    expect(new ApiError("x", 504).kind).toBe("unavailable");
    expect(new ApiError("x", 400).kind).toBe("invalid");
    expect(new ApiError("x", 500).kind).toBe("unknown");
    expect(toApiError(new DOMException("Aborted", "AbortError")).kind).toBe("timeout");
    expect(toApiError(new DOMException("Timed out", "TimeoutError")).kind).toBe("timeout");
    expect(toApiError(new TypeError("Failed to fetch")).kind).toBe("network");
    expect(toApiError("boom").kind).toBe("unknown");
  });
});

describe("endpoints", () => {
  it("encodes path segments and builds the cells query", () => {
    expect(endpoints.harassmentCellFlag("a/b?c")).toBe("/harassment/cells/a%2Fb%3Fc/flag");
    expect(endpoints.harassmentCells(null, { category: "all", period: "all" })).toBe("/harassment/cells");
    expect(
      endpoints.harassmentCells({ south: 33.5, west: -7.7, north: 33.6, east: -7.5 }, { category: "verbal", period: "night" }),
    ).toBe("/harassment/cells?south=33.5000&west=-7.7000&north=33.6000&east=-7.5000&category=verbal&period=night");
  });
});

describe("harassment implementations", () => {
  it("mock and remote share the data functions", () => {
    for (const name of ["getCells", "submitReport", "flagCell"] as const) {
      expect(typeof harassmentMock[name]).toBe("function");
      expect(typeof harassmentRemote[name]).toBe("function");
    }
  });
});
