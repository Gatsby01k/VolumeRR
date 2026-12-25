# Design

Current as of 25 December 2026. Earlier compositions and their measurements are kept as history in `IMPLEMENTATION.md` and `MANTA-MOTION.md`; the version before this one, "Lift the cover", is in the git history at `b82e4cf`.

## Idea

**The rail.** One lime rail runs through the whole site. A payment travels on it, Manta swims ahead of it. On the home page the visitor answers a payment on a phone, and that very payment then goes down the page: into the merchant's system, past a lost reply, through the three markets, and to a receipt at the end that says what became of it.

Everything else follows from four rules:

1. **Show the mechanism, not a mood.** Every large object does something a payment service does: gates that check, a box nobody can see into, two records that are compared, a spool at the bank. No glowing globes, no floating cards, no stock pictures.
2. **Answer the buyer's first questions.** Will you take my business? Who holds my money? What does it cost? What happens when a payment gets stuck? Each has its own page or tool, and the answer may be no.
3. **A figure names its document.** Facts about a market come from `content/market-facts.json`, with publisher, page and date, and every page lists them at its end.
4. **Nothing is claimed that is not true yet.** No route is live, and pages say so where it matters. Demonstrations are labelled as simulations with invented amounts, and none asks for a real PIN.

## System

| Part     | Rule                                                                                                                                                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces | `.dark`, `.paper`, `.lime`. A section sits on one of them; colours come from `styles/tokens.css`.                                                                                                                                 |
| Type     | Unbounded for words that are looked at, Manrope for words that are read.                                                                                                                                                          |
| Material | Satin slabs with soft edges, a groove for everything that slides, polished metal for what is carried.                                                                                                                             |
| Buttons  | A short piece of rail: the parcel slides to the other end on hover and focus.                                                                                                                                                     |
| Grid     | `--gutter`, `--edge` and a 2560 px `--wrap`. Checked from 320 px.                                                                                                                                                                 |
| Manta    | One visible at a time, never over text or controls, hidden from assistive technology, can be turned off in the footer.                                                                                                            |
| Red      | Small and rare: the end of a rail, an unknown outcome, an error, a place on a map.                                                                                                                                                |
| The rail | Never under or over small text, at any width. It crosses in the gaps between blocks and passes a heading on its free side. Only the headline of the home page hangs in front of it, and shades it so that the letters stay clear. |

`app/globals.css` sets the order of the styles; `styles/contrast.css` stays last. `styles/manta.css` is loaded by the layout.

## Where things are

| What                                         | Files                                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| The live rail, the phone and Manta           | `components/world/*`, started by `components/home/stage.tsx`                           |
| Which way the rail runs                      | `components/home/route.ts`: points on named elements (`data-rail`), one list per width |
| The payment that travels down the page       | `lib/simulation.ts`, `components/home/visit.tsx`                                       |
| Sections of the home page                    | `components/home/*`                                                                    |
| First screens, bands, endings of inner pages | `components/scene.tsx`, `styles/parts.css`                                             |
| Tools on inner pages                         | `components/parts/*` with their rules in `lib/*.ts`                                    |
| Page compositions                            | `components/views/*`                                                                   |
| "Can we work together?"                      | `lib/domain/fit.ts`                                                                    |
| Market facts and their documents             | `content/market-facts.json`, `lib/market-facts.ts`                                     |
| Rendered pictures                            | `public/stills/*`, made by `design/rail/stills.py`, shown by `components/still.tsx`    |
| Page change                                  | `components/page-turn.tsx`, `styles/turn.css`                                          |
| Manta outside the home page                  | `lib/manta/*`, `components/manta-sprite.tsx`                                           |

The live drawing is plain WebGL2 without a library and is loaded only on the home page. It lies on two canvases, one under the text and one above it, so the rail passes behind some words and in front of others.

The pictures on the inner pages show the same rail, rendered with Blender's Cycles. Its section, materials and lamps repeat `rail-gl.ts` and `studio.ts`. Country outlines in `design/rail/countries.json` are simplified Natural Earth data (public domain); the terraces on them are illustrative.

## Motion

| Scene / event                      | Behaviour                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| Home, first screen                 | The rail unrolls, the phone comes up, Manta swims ahead. The phone can be answered at once. |
| Home, scroll                       | The payment and Manta keep level with the reader. Up works like down.                       |
| Phone answered                     | The system beside it, the statement and the receipt at the end change together.             |
| Brief changed                      | A fin gesture, 320 ms, toward the brief.                                                    |
| Country ticked in the form         | Manta looks toward it, 440 ms.                                                              |
| Form error, or a send left unknown | A short tilt, 180 ms, beside the written message.                                           |
| Receipt accepted by the server     | A settling gesture, 420 ms, once per receipt.                                               |
| Following a link                   | A stretch of rail runs up the screen, 820 ms. Back is instant.                              |

What remains without each layer:

- **Reduced motion:** the same rail, standing still; no page change.
- **No WebGL:** a picture of the first screen, drawn for four shapes of window (`hero-flat*`), and the complete page; the phone still answers.
- **No JavaScript:** the same picture, a plain menu and the working form at `/contact/basic`.
- **High contrast:** borders and system colours from `styles/contrast.css`.

## Checking the market facts again

Limits, taxes and licences change. `checkedOn` in `content/market-facts.json` is the day on which every document was opened, and the pages print it. To renew it, open each document in `sources`, correct the text, then change the date. `npm run validate` fails when a fact names no document, when a document is newer than the check, or when nothing uses it.

## Notes for the next change

- **Pictures and linked pages.** React fetches every eager `<img>` of a page that is only linked. Large pictures therefore sit inside a `<picture>`, which it leaves alone.
- **The rail follows the layout.** It is laid from the boxes of the elements named in `route.ts`. A missing element drops its point; `tests/world-path.test.ts` checks that every name exists.
- **Safari and page pictures.** Taking a picture for a page change empties a WebGL canvas, so `lib/gl-picture.ts` keeps the buffer there.
- **Page change.** It uses the browser's pictures of the screen, not of the page. With a named element as tall as the home page, Safari needed more than half a second for each frame.
- **Shaders.** Do not hash with `sin` of a large number: how exact it is depends on the GPU.
- **Fonts.** The first load gets Latin cuts. After changing a font, run `node scripts/subset-fonts.mjs`.
- **Two formats.** Every picture in `public/stills` exists as AVIF and as WebP for older browsers. After adding one, run `node scripts/light-pictures.mjs`; `npm run validate` fails when a copy is missing.
- **Wide pictures.** `lib/stills.ts` holds the empty part above the first object of each one. The page pulls the picture up by it, so every object starts at the same distance from the words, whatever the window. Measure it again after rendering: `tests/stills.test.ts` compares the numbers with the files and refuses a rail that leaves by the upper edge. In `stills.py`, `aim()` places the ends of a rail by their spot in the picture.
- **When the first screen changes,** photograph it again without WebGL and without JavaScript. The four stand-in pictures and `app/opengraph-image.png` were taken from it and do not follow by themselves.
- **Rendering.** `blender -b -P design/rail/stills.py -- <scene> <out.png> <width> <samples> wide`. One picture at 2400 px takes one to two minutes on an idle Apple silicon Mac.

## Verified on 25 December 2026

On a production build (`next start`) on an Apple silicon Mac.

| What                          | How                                                                                                                                                                                | Result                                                                                                                                                                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content                       | `npm run validate`                                                                                                                                                                 | 46 route contracts, 36 open pages, 3 markets, 37 documents behind the market facts                                                                                                                                                                             |
| Logic                         | `npm test`                                                                                                                                                                         | 80 of 80                                                                                                                                                                                                                                                       |
| Addresses and pictures        | `scripts/smoke.ts`                                                                                                                                                                 | 154 of 154                                                                                                                                                                                                                                                     |
| Behaviour                     | `flows.spec.ts`, `world.spec.ts` in Chrome: the payment down the page, the lost reply, the eligibility answers, the form, the page change, reduced motion, no WebGL, no JavaScript | 16 of 16 in three runs. In a fourth, while other programs kept the Mac busy, the first test failed once; its error text was not kept. It passed seven times after that, and with the processor slowed twelve times the payment still arrives, after 14 seconds |
| Accessibility rules           | `pages.spec.ts`, `states.spec.ts`: axe with WCAG 2.2 A and AA and its best practices on every page at 1440 and 390 px, and with menus and tools open                               | 48 of 48, no violations                                                                                                                                                                                                                                        |
| Sideways scrolling            | The same tests at 320, 390, 768, 1024, 1280 and 1920 px                                                                                                                            | None                                                                                                                                                                                                                                                           |
| Loading on a slow phone       | Chrome, 1.6 Mbit/s, 150 ms delay, processor slowed four times, seven pages                                                                                                         | Largest content after 1.0 to 1.3 s over two runs, 2.0 s on `/industries`; layout shift 0; blocking time up to 140 ms                                                                                                                                           |
| Loading on a desktop          | Chrome, 10 Mbit/s, three pages                                                                                                                                                     | Largest content after 0.3 to 0.5 s                                                                                                                                                                                                                             |
| Scrolling the home page       | Frame times over the whole page                                                                                                                                                    | 390 px with the processor slowed four times: 60 frames a second, none missed. 1440 px at double density: 60 frames a second, 18 of 405 took two frames                                                                                                         |
| Rail and words                | The rail projected onto the text of 21 window sizes from 320 to 2560 px                                                                                                            | Clear of all text it should avoid; at 320 × 640 it touches the end of one short note by 3 px                                                                                                                                                                   |
| Safari's engine               | WebKit on macOS: home page and page change at 1366 × 760 and 390 × 760, six inner pages at 1366 × 650 or 390 px                                                                    | Same picture as Chrome, no errors                                                                                                                                                                                                                              |
| First screens by eye          | 21 inner pages at 1366 × 650, 1440 × 900 and 390 × 844, six of them at 1920 × 1080 and 1024 × 768                                                                                  | Nothing touches a text or a button; the first button is in view everywhere                                                                                                                                                                                     |
| High contrast                 | Chrome with forced colours, 14 places                                                                                                                                              | All controls and blocks have an outline                                                                                                                                                                                                                        |
| Weight before anything is run | `scripts/measure-assets.ts`                                                                                                                                                        | 163.7 KB of JavaScript and 26.5 KB of CSS, compressed. The blueprint's target for JavaScript is 130 KB: the difference is React and Next.js, which every page needs                                                                                            |

## Not verified

- A real iPhone or Android phone, and Firefox. Sizes and touch were emulated.
- VoiceOver, NVDA and TalkBack. Automated rules find only a part of what a listener would.
- Loading speed as visitors see it. The figures above are from one computer.
- Two of the publishers named in `content/market-facts.json`, the library of Ghana's parliament and Peru's official gazette, stopped answering this computer during the check. The texts had been read by then, but their links should be opened once from another network.
