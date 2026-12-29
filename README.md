# VolumeRail

Implementation of the VolumeRail Website Blueprint v1 and the supplied Brand Assets v1. English UI with one guide in Spanish, original Unbounded / Manrope fonts, the approved wordmark and Manta assets.

The design, its rules, where each part lives and what has been verified: `docs/DESIGN.md`.

## Run

Node.js 24 or newer is required for the built-in SQLite database.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. For a production build, run `npm run build` and `npm start`.

## Included

- 40 implemented routes and an additional accessible, JavaScript-free enquiry form at `/contact/basic`.
- Ten reserved route contracts. `/markets/africa` and `/markets/latam` lead to `/markets`, which shows all three countries; the other eight (Asia, India, Kenya, API reference, status, customer stories and one of them, pricing) return 404 until approved content exists.
- Markets follow the foundation: Ghana (first corridor in diligence), Peru (expansion candidate) and Tanzania (research candidate). See `docs/FOUNDATION-ALIGNMENT.md`.
- A home page on one 3D rail: the visitor answers a payment on a phone, and that payment travels down the page to its receipt.
- An eligibility check that can say no (`lib/domain/fit.ts`), country pages on which every figure names its document (`content/market-facts.json`), a calculator for comparing two quotes, a lost reply to try out, a statement explained line by line, and a list of papers to tick off and print. All of them are labelled simulations or work on the visitor's own figures, without a request to a server.
- Country and product context that follows the visitor into the enquiry, and a brief to print.
- Merchant, partner, technical and support enquiry branches; review, field errors, rate limits, unavailable and uncertain states, and safe retries.
- Server-side JSON Schema and registry validation, same-origin checks, 16 KB body limit, honeypot, persistent rate limits and private receipt cookies.
- Atomic SQLite enquiry + outbox transactions, stable idempotency keys, duplicate / conflict handling, and a separately retryable signed delivery worker.
- Reduced motion, Manta visibility and storage preferences; responsive native navigation.
- Plain WebGL2 without a library: the rail on the home page, and Manta alone where an inner page has a place for her. Complete versions for reduced motion, no WebGL, no JavaScript and high contrast. All other pictures are rendered once and served as AVIF or WebP.
- Content, routes, contracts, design tokens, fonts, asset provenance and the original written specifications are versioned alongside the code.

## Public enquiries and release configuration

The supplied archives contain no approved legal entity, privacy notice, delivery destination, production API contract, or verified availability. The default implementation is an unindexed preview, and public submission is disabled. No external system is contacted by the preview.

Copy `.env.example` to `.env.local` and supply approved values before enabling `ENQUIRIES_ENABLED=true`. This guard requires the entity, address, privacy contact/version, enquiry owner, HTTPS delivery destination, delivery secret, and rate-limit secret. Supply the actual approved legal copy in `components/pages.tsx` / the content registry, and publish only reviewed route records. Set `NEXT_PUBLIC_SITE_URL` to the real HTTPS origin; without it, link cards, canonical links and the sitemap use the production domain of the Vercel project, or the address in `lib/site-url.ts`. `NEXT_PUBLIC_RELEASE_MODE=published` permits indexing only for route records explicitly marked `published`; what that opens, and what stays closed, is in `docs/DESIGN.md` under "Search". Services that draw link cards may read the pages in every mode (`app/robots.ts`); they do not index them.

The accepted response means the enquiry and outbox have been committed to the database. Delivery is separate. Run `npm run outbox` in a supervised scheduler. The receiver verifies `X-VolumeRail-Signature` (`HMAC-SHA256(timestamp + "." + body)`) and deduplicates using the stable `Idempotency-Key`. Retries use exponential backoff and a claim lease. Notification failure never removes the enquiry or receipt.

Deploy the Node application to a server with a persistent disk for `ENQUIRY_DB_PATH`, backups, TLS and a reverse proxy that overwrites `x-real-ip`. Do not place SQLite on an ephemeral function filesystem. Horizontal scaling requires a shared transactional database adapter. Configure the actual retention / deletion schedule according to the approved privacy notice. This repository does not invent one.

## Verification

```sh
npm run typecheck
npm run validate
npm test
npm run build
node --import tsx scripts/smoke.ts
node --import tsx scripts/measure-assets.ts
```

Unit / integration tests use synthetic data and temporary databases. They cover the supplied enquiry fixtures, registry checks, browser-storage allowlisting, transaction rollback, duplicate and conflict behavior, protected receipt access, rate limiting and the native HTML form transport. The smoke script requires a running local server and writes `docs/http-verification.json`.

The browser suite is `npm run test:e2e`. It needs the Playwright Chromium browser, or it can use an installed Chrome against a running build:

```sh
E2E_CHANNEL=chrome E2E_URL=http://127.0.0.1:3000 npm run test:e2e
```

It covers the payment down the home page, the lost reply, the eligibility check, the enquiry form, every tool of the inner pages, the page change, reduced motion, and the site without WebGL and without JavaScript. Every page is checked with axe and for sideways scrolling from 320 to 1920 px. `flows` and `world` draw in 3D: run them with one worker on a small computer. The latest results, the JavaScript budget gap and what has not been verified are in `docs/DESIGN.md`. The inputs still required for release are in `docs/IMPLEMENTATION.md`.

After adding or changing a picture in `public/stills`, run `node scripts/light-pictures.mjs`; `npm run validate` fails when a lighter copy is missing. After changing the first screen or Manta, run `node scripts/own-pictures.mjs <address>` on a finished build first: it takes the pictures that stand in for the drawing, and the one that goes with a link.

## Assets

Both original archives omit a 3D model, rig and animation clips of Manta. She is a surface written for this site after the approved image (`components/world/manta-body.ts`), drawn live on the home page and on the inner pages. Only one instance is visible at a time. `docs/DESIGN.md` lists the current behaviour; `docs/MANTA-MOTION.md` is the record of the first version.

The rail, the countries and the scenes at the top of the inner pages are rendered with Blender from `design/rail/stills.py`.

The first load gets Latin cuts of the two fonts, made by `scripts/subset-fonts.mjs`; the complete files load for other characters. Font licenses are in `public/fonts`; brand provenance is in `public/brand/PROVENANCE.md`.

Raw handoff archives and temporary renderings stay in the ignored `.handoff` folder. No private form submissions, environment files or runtime databases are committed.
