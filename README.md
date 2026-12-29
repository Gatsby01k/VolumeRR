# VolumeRail

Implementation of the VolumeRail Website Blueprint v1 and the supplied Brand Assets v1. English UI with one guide in Spanish, original Unbounded / Manrope fonts, the approved wordmark and Manta assets.

The design, its rules, where each part lives and what has been verified: `docs/DESIGN.md`.

## Run

Node.js 24 or newer is required.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. For a production build, run `npm run build` and `npm start`.

## Included

- 39 implemented routes. All of them are static: the site has no server code.
- Ten reserved route contracts. `/markets/africa` and `/markets/latam` lead to `/markets`, which shows all three countries; the other eight (Asia, India, Kenya, API reference, status, customer stories and one of them, pricing) return 404 until approved content exists.
- Markets follow the foundation: Ghana (first corridor in diligence), Peru (expansion candidate) and Tanzania (research candidate). See `docs/FOUNDATION-ALIGNMENT.md`.
- A home page on one 3D rail: the visitor answers a payment on a phone, and that payment travels down the page to its receipt.
- An eligibility check that can say no (`lib/domain/fit.ts`), country pages on which every figure names its document (`content/market-facts.json`), a calculator for comparing two quotes, a lost reply to try out, a statement explained line by line, and a list of papers to tick off and print. All of them are labelled simulations or work on the visitor's own figures, without a request to a server.
- A contact page without a form. The first message is already written and follows from the page the visitor comes from; one press opens WhatsApp, Telegram or their email with it. A QR code takes the same words from a computer to a phone. The site stores none of it and never sees it.
- Reduced motion, Manta visibility and storage preferences; responsive native navigation.
- Plain WebGL2 without a library: the rail on the home page and the contact page, and Manta alone where another page has a place for her. Complete versions for reduced motion, no WebGL, no JavaScript and high contrast. All other pictures are rendered once and served as AVIF or WebP.
- Content, routes, contracts, design tokens, fonts, asset provenance and the original written specifications are versioned alongside the code.

## Contact and release configuration

**Where visitors write to us** is in `content/channels.json`, the best way first:

```json
[
  { "kind": "whatsapp", "address": "+233 20 000 0000" },
  { "kind": "telegram", "address": "@example" },
  { "kind": "email", "address": "hello@example.com" }
]
```

One is enough. `npm run validate` refuses what cannot be an address, but it does not notice a wrong digit, so send yourself a message after a change. While the list is empty, the contact page says "Opening soon." and stays out of search.

A name on Telegram belongs to a person or to a channel. Nobody can write _in_ a channel, only _to_ it: add `"direct": true` to its line, and switch on the direct messages in the channel's own settings. Telegram opens them empty, so the page copies the line on the way and says so. For a mailbox, the domain needs a service that receives its mail (`dig MX volumerail.com` has to answer).

**Settings.** Set `NEXT_PUBLIC_SITE_URL` to the real HTTPS origin; without it, link cards, canonical links and the sitemap use the production domain of the Vercel project, or the address in `lib/site-url.ts`. `NEXT_PUBLIC_RELEASE_MODE=published` permits indexing only for route records explicitly marked `published`; what that opens, and what stays closed, is in `docs/DESIGN.md` under "Search". Services that draw link cards may read the pages in every mode (`app/robots.ts`); they do not index them.

**Still missing** is an approved legal entity with its privacy notice and terms, a production API contract and verified availability. The pages say so where it matters, and nothing is invented in their place.

An enquiry form with its own database and delivery stood here until 29 December 2026. It is in the git history at `01cc8dc`.

## Verification

```sh
npm run typecheck
npm run validate
npm test
npm run build
node --import tsx scripts/smoke.ts
node --import tsx scripts/measure-assets.ts
```

The unit tests cover the rules behind every tool, the first message for every page and country, the links it is put into, the QR codes, the way of the rail, the pictures, and what search engines get. The smoke script requires a running local server and writes `docs/http-verification.json`.

The browser suite is `npm run test:e2e`. It needs the Playwright Chromium browser, or it can use an installed Chrome against a running build:

```sh
E2E_CHANNEL=chrome E2E_URL=http://127.0.0.1:3000 npm run test:e2e
```

It covers the payment down the home page, the lost reply, the eligibility check, the first message and its way into another app, every tool of the inner pages, the page change, reduced motion, and the site without WebGL and without JavaScript. Tests that need an address in `content/channels.json` are skipped while there is none. Every page is checked with axe and for sideways scrolling from 320 to 1920 px. `flows`, `world` and `talk` draw in 3D: run them with one worker on a small computer. The latest results, the JavaScript budget gap and what has not been verified are in `docs/DESIGN.md`. The inputs still required for release are in `docs/IMPLEMENTATION.md`.

After adding or changing a picture in `public/stills`, run `node scripts/light-pictures.mjs`; `npm run validate` fails when a lighter copy is missing. After changing the first screen, the contact page or Manta, run `node scripts/own-pictures.mjs <address>` on a finished build first: it takes the pictures that stand in for the drawing, and the one that goes with a link.

## Assets

Both original archives omit a 3D model, rig and animation clips of Manta. She is a surface written for this site after the approved image (`components/world/manta-body.ts`), drawn live on every page that has a place for her. Only one instance is visible at a time. `docs/DESIGN.md` lists the current behaviour; `docs/MANTA-MOTION.md` is the record of the first version.

The rail, the countries and the scenes at the top of the inner pages are rendered with Blender from `design/rail/stills.py`.

The first load gets Latin cuts of the two fonts, made by `scripts/subset-fonts.mjs`; the complete files load for other characters. Font licenses are in `public/fonts`; brand provenance is in `public/brand/PROVENANCE.md`.

Raw handoff archives and temporary renderings stay in the ignored `.handoff` folder. No environment files are committed.
