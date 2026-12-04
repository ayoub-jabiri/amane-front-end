import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { defaultLocale, isLocale } from "@/lib/i18n";
import { clientIp } from "@/lib/server/backend";
import { fail, invalid, ok } from "@/lib/server/respond";
import type { Locale } from "@/types";

/** Request details a handler may need, computed only when read. */
export interface RouteContext {
  request: Request;
  /** The visitor's IP (single, validated), forwarded so the backend can rate-limit per visitor. */
  readonly ip: string | undefined;
  /** `?locale=`, or the default locale. */
  readonly locale: Locale;
  /** The dynamic route segments (`/posts/[id]`), also available when the input comes from the JSON body. */
  readonly params: Promise<Record<string, string>>;
}

type Source = "json" | "query" | "params" | "none";

interface RouteOptions<S extends z.ZodType, R> {
  /** Where the input comes from: the JSON body, the query string, the dynamic route params, or nowhere. */
  source: Source;
  schema?: S;
  /** Success status (default 200). */
  status?: number;
  /** May return a `Response` to bypass the `{ success, message, data }` envelope. */
  run: (input: z.infer<S>, context: RouteContext) => Promise<R> | R;
}

type Segment = { params: Promise<unknown> };
type Handler = (request: Request, segment: Segment) => Promise<Response>;

async function readInput(source: Source, request: Request, segment?: Segment) {
  switch (source) {
    case "json":
      return request.json().catch(() => null);
    case "query": {
      const params = new URL(request.url).searchParams;
      return Object.fromEntries([...new Set(params.keys())].map((key) => [key, params.get(key)]));
    }
    case "params":
      return segment ? await segment.params : {};
    case "none":
      return undefined;
  }
}

function context(request: Request, segment?: Segment): RouteContext {
  return {
    request,
    params: (segment?.params ?? Promise.resolve({})) as Promise<Record<string, string>>,
    get ip() {
      return clientIp(request.headers);
    },
    get locale() {
      const locale = new URL(request.url).searchParams.get("locale");
      return isLocale(locale) ? locale : defaultLocale;
    },
  };
}

/**
 * Builds a proxy route handler: reads and validates the input (422 with the first issue's
 * message), runs it, and wraps the result as `{ success, message, data }`. Any thrown error goes
 * through `fail`, which keeps 422/429/503/504 (with `Retry-After`) and hides everything else.
 */
export function route<S extends z.ZodType, R>({ source, schema, status = 200, run }: RouteOptions<S, R>): Handler {
  return async (request, segment) => {
    try {
      const raw = await readInput(source, request, segment);
      let input = raw as z.infer<S>;
      if (schema) {
        const parsed = schema.safeParse(raw);
        if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Invalid request");
        input = parsed.data;
      }
      const result = await run(input, context(request, segment));
      return result instanceof Response ? result : ok(result, status);
    } catch (error) {
      // Next.js signals (e.g. bailing out of prerendering at build time) are not failures.
      unstable_rethrow(error);
      return fail(error);
    }
  };
}
