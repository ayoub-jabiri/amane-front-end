import { describe, expect, expectTypeOf, it, vi } from "vitest";
import type { z } from "zod";
import { cellsQuerySchema, harassmentCellSchema, reportBodySchema } from "@/lib/schemas/harassment";
import { BackendError } from "@/lib/server/backend";
import { route } from "@/lib/server/handler";
import type { HarassmentCell, HarassmentFilters, MapBounds } from "@/types";

const segment = { params: Promise.resolve({}) };
const post = (body: unknown) =>
  new Request("http://local/x", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

describe("route", () => {
  const handler = route({ source: "json", schema: reportBodySchema, status: 201, run: () => ({ status: "pending" }) });
  const valid = { lat: 34.02, lng: -6.84, category: "verbal", period: "night", consent: true };

  it("wraps the result in the envelope with the given status", async () => {
    const res = await handler(post(valid), segment);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ success: true, message: "OK", data: { status: "pending" } });
  });

  it("answers 422 with the first problem, in priority order", async () => {
    const message = async (body: unknown) => (await (await handler(post(body), segment)).json()).message;
    expect(await message("not json")).toBe("Consent is required");
    expect(await message({ ...valid, consent: false, lat: "x" })).toBe("Consent is required");
    expect(await message({ ...valid, lat: 48.85, lng: 2.35, category: "x" })).toBe("The position must be inside Morocco");
    expect(await message({ ...valid, category: "x", period: "x" })).toBe("Unknown category");
    expect(await message({ ...valid, period: "x" })).toBe("Unknown period");
  });

  it("keeps 429/503/504 with Retry-After and hides anything else", async () => {
    const throwing = (error: unknown) => route({ source: "none", run: () => Promise.reject(error) });

    const limited = await throwing(new BackendError("Too Many Attempts.", 429, "7"))(post({}), segment);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("7");

    const timeout = await throwing(new BackendError("The backend did not answer in time", 504))(post({}), segment);
    expect(timeout.status).toBe(504);

    const leak = await throwing(new Error("fetch https://backend.invalid/api/v1 failed"))(post({}), segment);
    expect(leak.status).toBe(502);
    expect(await leak.text()).not.toContain("backend.invalid");
  });

  it("passes a Response through untouched", async () => {
    const res = await route({ source: "none", run: () => new Response("raw", { status: 418 }) })(post({}), segment);
    expect(res.status).toBe(418);
    expect(await res.text()).toBe("raw");
  });
});

describe("cellsQuerySchema", () => {
  it("is lenient with bounds and locale but strict with filters", () => {
    expect(cellsQuerySchema.parse({ south: "1", west: "2", north: "3", east: "" })).toEqual({
      bounds: null,
      filters: { category: "all", period: "all" },
      locale: "ar",
    });
    expect(cellsQuerySchema.parse({ south: "1", west: "2", north: "3", east: "4", locale: "fr" }).bounds).toEqual({
      south: 1,
      west: 2,
      north: 3,
      east: 4,
    });
    expect(cellsQuerySchema.safeParse({ category: "nope" }).error?.issues[0].message).toBe("Unknown category");
    expect(cellsQuerySchema.safeParse({ period: "nope" }).error?.issues[0].message).toBe("Unknown period");
  });

  it("matches the shared types", () => {
    type Query = z.infer<typeof cellsQuerySchema>;
    expectTypeOf<Query["bounds"]>().toEqualTypeOf<MapBounds | null>();
    expectTypeOf<Query["filters"]>().toEqualTypeOf<HarassmentFilters>();
    expectTypeOf<z.infer<typeof harassmentCellSchema>>().toMatchTypeOf<HarassmentCell>();
  });
});

vi.mock("@/lib/server/cells", () => ({ loadCells: vi.fn(async () => []) }));

describe("cells route", () => {
  it("lets shared caches keep successful answers only", async () => {
    const { GET } = await import("@/app/api/backend/harassment/cells/route");
    const res = await GET(new Request("http://local/api/backend/harassment/cells"), segment);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, s-maxage=30, stale-while-revalidate=60");

    const invalid = await GET(new Request("http://local/api/backend/harassment/cells?category=x"), segment);
    expect(invalid.status).toBe(422);
    expect(invalid.headers.get("Cache-Control")).toBeNull();
  });
});