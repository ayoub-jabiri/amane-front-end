This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Backend integration

With `NEXT_PUBLIC_USE_API=true` the chat, the harassment map (cells, reports, flags) and the support services use the Himaya Laravel API. The browser never calls Laravel: it calls same-origin route handlers in `src/app/api/backend`, which log in to the backend as a small pool of technical accounts (see `src/lib/server/backend.ts`) and translate between the two vocabularies (`src/lib/server/mappers.ts`). Because the calls are server-to-server, the backend's CORS settings do not need this site's origin.

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_USE_API=true`, `BACKEND_URL` (the hosted API, `https://<your-backend-host>/api/v1`, or a local Laravel such as `http://localhost:8000/api/v1`) and a random `BACKEND_ACCOUNT_SECRET`.
3. `npm run dev`, then check `GET /api/backend/health`.

`NEXT_PUBLIC_USE_API=true` switches chat, the harassment map (cells, reports, flags) and the support centers on the services page to the backend; with `false` they use static demo data. Rights, violence types, the pathway and stats are always static: the backend has no endpoints for them.

A browser call goes `src/lib/api/<feature>/index.ts` → `apiRequest` (`src/lib/api/client.ts`: timeout, abort, envelope, Zod validation, `ApiError`) → the proxy route in `src/app/api/backend` → `src/lib/server` → the backend. Each feature's `index.ts` holds the public functions and the real calls (paths inline) and picks them or the demo `mock.ts` once with `USE_API`; both satisfy the interface in `logic.ts`, which also holds the pure helpers. A new endpoint touches its schema (`src/lib/schemas`), the feature's `logic.ts` interface, `index.ts`, `mock.ts` and the proxy route. The services data is server-only and cached (`src/lib/api/services`).

### Environment variables

| Variable | Where | Example | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_USE_API` | public, build time | `true` | Changing it needs a rebuild. |
| `NEXT_PUBLIC_API_URL` | public, build time | *(empty)* | Keep empty so the browser uses `/api/backend`. Never the backend URL. |
| `NEXT_PUBLIC_SITE_URL` | public, build time | `https://<your-site-host>` | Absolute metadata URLs. |
| `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` | public, build time | *(empty)* | Map style overrides. |
| `BACKEND_URL` | **server-only secret**, runtime | `https://<your-backend-host>/api/v1` | Read on each request; no rebuild needed. |
| `BACKEND_ACCOUNT_SECRET` | **server-only secret**, runtime | *(random hex)* | Keep stable: changing it creates new backend accounts. |
| `BACKEND_ACCOUNT_POOL` | server-only, runtime | `5` | See below. |

`BACKEND_URL` and `BACKEND_ACCOUNT_SECRET` must be server-side/secret variables on the hosting platform, never `NEXT_PUBLIC_*`. The backend URL is the `BACKEND_URL` variable: the `API_URL` constant in `src/lib/constants.ts` is the browser's proxy path, unrelated. (A server-only `API_URL` variable is still read as a deprecated fallback, with a warning; rename it.) The value is normalized at runtime: `https://host`, `https://host/api/v1/` and `https://host//api/v1/` all become `https://host/api/v1`. Only `https` is accepted, except `http://localhost` outside production.

### Connection behaviour

- Every backend call has a 20 s timeout (504, shown as "unavailable"); an unreachable host gives 503. Idempotent `GET`s (map zones, centers) are retried once after 1 s on network errors and 502/503/504, which covers hosts that scale to zero and wake up slowly. `POST`s (chat, reports) are never retried.
- Error responses to the browser carry a short message only: never the backend URL, upstream details or stack traces.
- With the API on and the backend down, the chat shows its error with a retry, the map shows its error state, and the services page keeps the static listings.
- `GET /api/backend/health` returns `{ "status": "ok" | "unavailable" }` from the backend's root `/up` check (5 s timeout). Use it for deployment checks; no page calls it.

### Technical accounts and rate limits

The backend allows 10 `login`/`register`/`chat` requests per minute per IP, and all of this server's logins come from the same egress IP. So:

- Tokens are cached in memory per server process, one per pool slot. Existing accounts only call `login`; an unknown account is registered once per slot per process (`register` returns the token).
- A 429 on login/register pauses all logins for its `Retry-After` (capped at 60 s) and reaches the visitor as a 503 with `Retry-After`; nothing failed is cached.
- `BACKEND_ACCOUNT_POOL` (default 5): more slots spread visitors over more per-user backend limits (e.g. reports per hour), but a cold start needs one login per slot (two on the very first run). Keep it at or below 5 unless the backend raises its limit.
- Run the front end as a **long-lived Node server** (`npm run build && npm run start` in a container or VM) so the token cache stays warm. On short-lived serverless instances every cold instance logs in again; if you must deploy that way, keep the pool small (2-3) and rely on the 429 pause above.
- Changing `BACKEND_ACCOUNT_SECRET` later creates a new set of accounts on the backend (the old ones stay unused).

### Visitor IP

Only `/chat` forwards the visitor's IP (`X-Forwarded-For`, first entry, as set by the hosting proxy) so the backend's 10/min chat limit applies per visitor; logins never carry it, and the IP is otherwise only hashed to pick a pool slot. This needs `TRUSTED_PROXIES` configured on the backend host to trust this server, and the front end's hosting proxy should overwrite (not append to) any `X-Forwarded-For` sent by clients.

## Languages

Every page lives under a locale prefix: `/ar` (Arabic, default, RTL), `/ary` (Moroccan Darija in Arabic script, RTL), `/zgh` (Standard Moroccan Amazigh in Tifinagh, LTR), `/fr` and `/en`. `ary` and `zgh` are the ISO 639-3 codes the browsers and `Accept-Language` use for these languages; other Amazigh tags (`tzm`, `ber`, `shi`, `kab`, `rif`) are served by `zgh`.

- Locales, direction, `Intl` tags and the switcher order: `src/lib/i18n.ts` (`localeConfig`).
- UI copy: `src/messages/{ar,ary,zgh,fr,en}.ts`. `ar.ts` is the source of truth; the others are typed `Messages`, so a missing key fails `npm run typecheck`.
- Static content: `src/data/*`, every text is a `{ ar, ary, zgh, en, fr }` record resolved by `localize()`. If a value is ever missing at runtime it falls back `ary → ar`, `zgh → fr → ar`, `en`/`fr → ar` (the tests still fail on incomplete records). Names and addresses coming from the backend are shown as they are.
- Fonts: Noto Sans Arabic (`ar`, `ary`), Noto Sans (`en`, `fr`, and digits/punctuation everywhere), Noto Sans Tifinagh (`zgh`, regular weight only). See `src/app/[locale]/layout.tsx` and `src/app/globals.css`.
- Dates: Darija uses the Moroccan Arabic format (`Intl` has no Darija data); Amazigh uses `zgh-MA` where the runtime has it, otherwise the French format.

To add a key, add it to `ar.ts` and then to every other dictionary (TypeScript lists the ones missing it). To add a language, add it to `Locale` (`src/types`), `localeConfig` and `localeFallbacks`, create its dictionary and loader (`src/lib/i18n-server.ts`), add its value to every record in `src/data` and `src/lib/server/mappers.ts`, and run `npm run test` (`src/lib/i18n.test.ts` checks keys, scripts and record completeness).

Darija and Amazigh translations need native-speaker review before release: see [TRANSLATION_REVIEW.md](TRANSLATION_REVIEW.md).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

-   [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
-   [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
