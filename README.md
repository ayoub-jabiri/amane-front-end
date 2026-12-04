This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Backend integration

With `NEXT_PUBLIC_USE_API=true` the chat and the harassment map (cells, reports, flags) use the Himaya Laravel API. The browser never calls Laravel: it calls same-origin route handlers in `src/app/api/backend`, which call the backend's anonymous public endpoints (see `src/lib/server/backend.ts`; no accounts, no tokens) and map the answers (`src/lib/server/mappers.ts`). Because the calls are server-to-server, the backend's CORS settings do not need this site's origin.

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_USE_API=true`, `BACKEND_URL` (the hosted API, `https://<your-backend-host>/api/v1`, or a local Laravel such as `http://localhost:8000/api/v1`) and, if the backend expects one, `BACKEND_PROXY_KEY`.
3. `npm run dev`, then check `GET /api/backend/health`.

`NEXT_PUBLIC_USE_API=true` switches chat and the harassment map (cells, reports, flags) to the backend; with `false` they use static demo data. The services page shows the static listings only for now: the backend's `/centers/nearest` still requires a login (see the TODO in `src/lib/api/services/remote.ts`). Rights, violence types, the pathway and stats are always static: the backend has no endpoints for them.

A browser call goes `src/lib/api/<feature>/index.ts` → `apiRequest` (`src/lib/api/client.ts`: timeout, abort, envelope, Zod validation, `ApiError`) → the proxy route in `src/app/api/backend` → `src/lib/server` → the backend. Each feature's `index.ts` holds the public functions and the real calls (paths inline) and picks them or the demo `mock.ts` once with `USE_API`; both satisfy the interface in `logic.ts`, which also holds the pure helpers. A new endpoint touches its schema (`src/lib/schemas`), the feature's `logic.ts` interface, `index.ts`, `mock.ts` and the proxy route. The services data is server-only and cached (`src/lib/api/services`).

### Environment variables

| Variable | Where | Example | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_USE_API` | public, build time | `true` | Changing it needs a rebuild. |
| `NEXT_PUBLIC_API_URL` | public, build time | *(empty)* | Keep empty so the browser uses `/api/backend`. Never the backend URL. |
| `NEXT_PUBLIC_SITE_URL` | public, build time | `https://<your-site-host>` | Absolute metadata URLs. |
| `NEXT_PUBLIC_MAP_STYLE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` | public, build time | *(empty)* | Map style overrides. |
| `BACKEND_URL` | **server-only secret**, runtime | `https://<your-backend-host>/api/v1` | Read on each request; no rebuild needed. |
| `BACKEND_PROXY_KEY` | **server-only secret**, runtime | *(random hex)* | Optional. Sent as `X-Amane-Proxy-Key`; must equal the backend's value. |

`BACKEND_URL` and `BACKEND_PROXY_KEY` must be server-side/secret variables on the hosting platform, never `NEXT_PUBLIC_*`. The backend URL is the `BACKEND_URL` variable: the `API_URL` constant in `src/lib/constants.ts` is the browser's proxy path, unrelated. (A server-only `API_URL` variable is still read as a deprecated fallback, with a warning; rename it.) The value is normalized at runtime: `https://host`, `https://host/api/v1/` and `https://host//api/v1/` all become `https://host/api/v1`. Only `https` is accepted, except `http://localhost` outside production.

### Connection behaviour

- Every backend call has a 20 s timeout (504, shown as "unavailable"); an unreachable host gives 503. Idempotent `GET`s (map cells) are retried once after 1 s on network errors and 502/503/504, which covers hosts that scale to zero and wake up slowly. `POST`s (chat, reports, flags) are never retried.
- The backend's 422 (invalid), 429 (rate limited) and 503 (unavailable) reach the browser with their `Retry-After`, and the map shows a matching message. Only successful cell answers are cacheable (`s-maxage=30`, like the backend).
- Error responses to the browser carry a short message only: never the backend URL, upstream details or stack traces.
- With the API on and the backend down, the chat shows its error with a retry, the map shows its error state, and the services page keeps the static listings.
- `GET /api/backend/health` returns `{ "status": "ok" | "unavailable" }` from the backend's root `/up` check (5 s timeout). Use it for deployment checks; no page calls it.

### Rate limits and visitor IP

The public endpoints are rate limited per visitor IP by the backend (cells 60/min, reports 5/hour and 15/day, flags 10/hour). Every call therefore forwards the visitor's IP in `X-Forwarded-For`: only the first hop set by the hosting proxy, and only if it is a well-formed IP (`clientIp` in `src/lib/server/backend.ts`); a client-supplied chain is never passed on. Nothing else about the visitor is sent, and reports carry only `lat`, `lng`, `category`, `period` and `consent`.

For the backend to use that header it must trust this server: either through its `TRUSTED_PROXIES` setting, or by checking the shared `X-Amane-Proxy-Key` header (`BACKEND_PROXY_KEY`). Otherwise every visitor shares this server's IP and its limits. The front end's hosting proxy should overwrite (not append to) any `X-Forwarded-For` sent by clients.

### Voice messages

The chat's microphone button records up to 60 s (`VOICE_MAX_SECONDS`; recordings under 1 s are refused) with the browser's `MediaRecorder`, then posts it as `multipart/form-data` (`audio`, optional `language` `ar`|`fr`|`en`) to `POST /api/backend/chat/transcribe`. The returned text is put in the message box for the user to check and edit: it is never sent automatically. The button is hidden when the browser cannot record.

- Limits: 2 MB (`VOICE_MAX_BYTES`); `audio/webm`, `audio/ogg`, `audio/mp4`, `audio/mpeg`, `audio/wav`. The browser and the proxy route both check them (413/415/422) before anything reaches the backend.
- Privacy: the audio is kept in memory only for the upload, never stored or logged, and the microphone is released as soon as recording stops, is cancelled or the page is left. Transcripts are not logged either.
- With `NEXT_PUBLIC_USE_API=false` a local sample transcript is returned.
- **Backend:** the proxy forwards to the backend's `POST /chat/transcribe` (anonymous, rate-limited per IP like `/chat`, same fields and limits, answering `{ "data": { "text": "..." } }` with an empty text when no speech is heard, and 413/415/422/429/503 errors). An older backend deployment without that route answers 404, which is shown as "voice input is temporarily unavailable".

## Community space

Anonymous peer-support space at `/[locale]/community` (feed) and `/[locale]/community/[id]` (story, messages and replies); no account, nothing stored in the browser. It always needs the backend (`BACKEND_URL`, community API `/api/v1/public/community/*`): in static demo mode (`NEXT_PUBLIC_USE_API` off) it shows its "unavailable" state.

- **Proxy:** `/api/backend/community/*` (`posts`, `posts/[id]`, `posts/[id]/comments`, `posts/[id]/reactions`, `flag`) forwards the visitor IP (`X-Forwarded-For`) and `X-Amane-Proxy-Key`, so reactions, flags and rate limits are scoped per visitor. Answers are `private, no-store` because they contain the visitor's own reactions. Same `BACKEND_PROXY_KEY` as the rest of the site; without it every visitor shares one reaction identity and one rate limit.
- **Privacy:** the browser sends only the text and the optional nickname; the backend keeps an HMAC of the IP and never returns it. Phone numbers and e-mail addresses are refused by the backend (`contact-details`) and the form explains why.
- **Safety:** the banner reminds visitors not to share real names, numbers or addresses, links the emergency numbers 19 / 177 and shows the quick-exit button; Escape ×3 leaves the site on every community page.
- **Moderation:** from the admin dashboard (`/admin/community`).

## Digital evidence declaration

Anonymous proof recorder at `/[locale]/evidence`: a woman uploads a **photo or video** (JPEG, PNG, WebP, MP4, MOV, 50 MB maximum), optionally with a category and a short neutral note, and gets a **tamper-proof receipt**: reference code (`EV-2026-XXXXXX`), SHA-256 digital fingerprint (copy buttons, `.txt` download), UTC time and advice on presenting it to the Police, Gendarmerie or Parquet. No account, nothing stored in the browser. It needs the backend (`POST /api/v1/public/evidences`); in static demo mode (`NEXT_PUBLIC_USE_API` off) the upload shows its "unavailable" state.

- **Proxy:** `/api/backend/evidences` re-checks the multipart upload (size, type, fields), re-sends only `file`, `category` and `description` as `FormData` with the visitor IP (`X-Forwarded-For`) and `X-Amane-Proxy-Key`, and forces no `Content-Type` (the multipart boundary is written by `fetch`). Answers are `no-store`. The browser uses `XMLHttpRequest` for the upload progress bar. A 50 MB video needs the host's request limit to allow it: the backend needs PHP `upload_max_filesize` / `post_max_size` ≥ 51M / 55M and nginx `client_max_body_size` ≥ 55m (already set in the backend's Docker image), and the hosting platform in front of this app must accept bodies of that size.
- **Privacy:** files are private on the backend (never on the map, the community or any public URL); only the receipt comes back. The page links the emergency numbers 19 / 177 and shows the quick-exit button (Escape ×3).
- **Reports:** `/map/report` has an optional "reference code" field in its last step that links an earlier upload to the report; it stays invisible on the public map.
- **Moderation:** admins preview the file in the dashboard (`/admin/evidences`) through `/api/admin/evidences/[id]/stream`, which needs the admin cookie and streams from the backend with the admin token; they can verify the stored file's SHA-256, mark it verified or rejected, or delete it.

## Admin dashboard

Moderation portal for the team, at `/admin` (no locale prefix, `noindex`, **not linked from the public header or footer**). It needs the same `BACKEND_URL` / `BACKEND_PROXY_KEY` as the public site and a backend with the admin API (`/api/v1/admin/*`, see the backend's `API_DOCS.md`).

- **Account:** the backend's seeded admin (`php artisan db:seed --class=AdminSeeder`; phone `ADMIN_PHONE`, password `ADMIN_PASSWORD`, defaults `+212600009999` / `Admin@Himaya2026!` for local use only: change the password in every real environment).
- **Session:** `POST /api/admin/login` signs in on the backend and stores the Sanctum token in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production); the browser never sees the token. `POST /api/admin/logout` revokes it and clears the cookie.
- **Proxy:** `/api/admin/[...path]` forwards `GET/POST/PUT/PATCH/DELETE` to `/api/v1/admin/<path>` with `Authorization: Bearer <token>`, `X-Amane-Proxy-Key` and the visitor IP. Only `me`, `stats`, `incidents`, `flags`, `cells`, `centers`, `community` and `evidences` are reachable (the evidence file itself is served by the dedicated `/api/admin/evidences/[id]/stream` route, never by the JSON catch-all), and cross-origin writes are refused.
- **Protection:** `src/proxy.ts` redirects visitors without the session cookie to `/admin/login`; the backend validates the token on every call (a 401 clears the cookie).
- **Pages:** `/admin` (overview), `/admin/incidents` (reports moderation), `/admin/flags` (flagged map cells: hide / restore with a reason), `/admin/centers` (support directory CRUD). The UI is in French and Arabic (RTL), chosen with the switch in the sidebar and kept in `localStorage`.
- **Local testing:** `next start` refuses an `http://` `BACKEND_URL`; use `next dev` or an https backend. In `next dev`, open the site as `http://localhost:3000` (not `127.0.0.1`, which Next blocks for dev resources).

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
