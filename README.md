This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Backend integration

With `NEXT_PUBLIC_USE_API=true` the chat, the harassment map (cells, reports, flags) and the support services use the Himaya Laravel API. The browser never calls Laravel: it calls same-origin route handlers in `src/app/api/backend`, which log in to the backend as a small pool of technical accounts (see `src/lib/server/backend.ts`) and translate between the two vocabularies (`src/lib/server/mappers.ts`).

1. Start the backend (`php artisan serve`, on a migrated and seeded database) with `TRUSTED_PROXIES` set to this server's IP.
2. Copy `.env.example` to `.env.local`, set `NEXT_PUBLIC_USE_API=true`, `BACKEND_URL` and a random `BACKEND_ACCOUNT_SECRET`.
3. `npm run dev`.

Rights, topics, pathway and stats have no backend endpoints yet and stay static (`NEXT_PUBLIC_USE_CONTENT_API`).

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
