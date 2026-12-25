# Design

Current as of 25 December 2026. The earlier composition and its measurements are kept as history in `IMPLEMENTATION.md` and `MANTA-MOTION.md`.

## Idea

**Lift the cover.** The site is a dark cover with a lime lining. Manta holds its corner. Scrolling lets it pull the cover off, and the markets are printed on the paper underneath. The same gesture changes pages and marks the primary button.

Everything else follows from three rules:

1. **Thickness is volume.** Lines are rails. Where value runs, a line gets thicker; where attention is, a letter gets heavier. Nothing glows or floats to show importance.
2. **Drawings are printed from data.** A country is its outline and relief in rails, lit by the sun as it stands over that city now. A payment is one lime line in a field of evidence. No stock pictures, no abstract decoration.
3. **Nothing is claimed that is not true yet.** No route is live, and every page says so where it matters. Records on the site are labelled as illustrations.

## System

| Part     | Rule                                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Surfaces | `.dark`, `.paper`, `.lime`. A section sits on one of them; colours come from `styles/tokens.css`.                      |
| Type     | Unbounded for words that are looked at, Manrope for words that are read. Weight carries hierarchy, so sizes stay few.  |
| Buttons  | Small covers with a cut corner; the corner folds on hover and focus. Links are rails.                                  |
| Grid     | `--gutter`, `--edge` and a 2560 px `--wrap`. Checked from 320 px.                                                      |
| Manta    | One visible at a time, never over text or controls, hidden from assistive technology, can be turned off in the footer. |
| Red      | Small and rare: a place on a map, an unknown outcome, an error, the spot Manta holds.                                  |

`app/globals.css` sets the order of the styles; `styles/contrast.css` stays last. `styles/manta.css` is loaded by the layout.

## Where things are

| What                                  | Files                                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| Opening scene                         | `components/home/lift.tsx`, `lift-scene.ts`, `lift-plan.ts`                        |
| Cover: geometry and drawing           | `components/gl/curl.ts`, `cover.ts`                                                |
| Countries in rails                    | `components/gl/engraving.ts`, `relief.ts`, `sun.ts`, `panels.ts`                   |
| Payment as a line                     | `components/gl/ridge.ts`, `components/home/payment*.ts*`, `components/state-*.ts*` |
| Running a scene only while it is seen | `components/gl/use-stage.ts`, `core.ts`                                            |
| Page change                           | `components/page-turn.tsx`, `styles/turn.css`                                      |
| Page compositions                     | `components/views/*`, `components/home/*`                                          |
| Manta                                 | `lib/manta/*`, `components/manta-sprite.tsx`                                       |

All drawing is plain WebGL2 without a library. Country outlines are simplified Natural Earth data (public domain); the relief inside them is illustrative.

## Motion

| Scene / event                      | Behaviour                                                                          |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| Home, first screen                 | Manta swims in and holds the corner. The corner can be pulled by hand and returns. |
| Home, scroll                       | The cover comes off over one screen; then Ghana, Peru and Tanzania take turns.     |
| Market focused or compared         | Manta looks toward it, 440 ms.                                                     |
| Brief changed                      | A fin gesture, 320 ms.                                                             |
| Form error, or a send left unknown | A short tilt, 180 ms, beside the written message.                                  |
| Receipt accepted by the server     | A settling gesture, 420 ms, once per receipt.                                      |
| Following a link                   | The old page is pulled off, 860 ms. Links and Back keep working; Back is instant.  |

What remains without each layer:

- **Reduced motion:** still drawings, no page change, no pinned scroll.
- **No WebGL:** flat portraits as SVG, the corner folded in CSS.
- **No JavaScript:** the same, plus a plain menu and the working form at `/contact/basic`.
- **High contrast:** borders and system colours from `styles/contrast.css`.

## Notes for the next change

- **Safari and canvas size.** A canvas with percentage height loses the padding of its container. Put it in a positioned wrapper, as in `.lift-print`.
- **Safari and page pictures.** Taking a picture for a page change empties a WebGL canvas, so `lib/gl-picture.ts` keeps the buffer there. Scenes of the page being left are released a moment later (`release` in `core.ts`).
- **Page change.** It uses the browser's pictures of the screen, not of the page. With a named element as tall as the home page, Safari needed more than half a second for each frame.
- **Shaders.** Do not hash with `sin` of a large number: how exact it is depends on the GPU.
- **Fonts.** The first load gets Latin cuts. After changing a font, run `node scripts/subset-fonts.mjs`.

## Verified on 25 December 2026

Local production build, macOS 15.7, Apple silicon.

| Check                                                  | Result                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Unit and API tests                                     | 51 of 51                                                                         |
| Browser tests in installed Chrome                      | 19 of 19                                                                         |
| HTTP routes, `http-verification.json`                  | 47 of 47                                                                         |
| 37 pages at 320, 375, 390, 768, 1024, 1440 and 1920 px | No sideways overflow, no console errors                                          |
| axe, WCAG 2.0–2.2 A and AA plus best practice          | 0 violations on 37 pages at 390 and 1440 px, and in 12 open states               |
| Loading, phone profile (4× CPU, 1.6 Mbps, 150 ms)      | LCP 0.9–1.1 s, CLS 0, blocking time up to 149 ms on four pages                   |
| Loading, desktop                                       | LCP about 0.25 s                                                                 |
| Scrolling the home page at 60 Hz                       | No late frames in Chrome at 2880×1800; at most one in Safari's engine            |
| CSS, gzip                                              | 19.1 KB of a 40 KB budget                                                        |
| Initial JavaScript, gzip                               | **165 KB. The 130 KB budget is not met**; the framework itself takes most of it. |

Safari was checked through the system WebKit engine (18.6) in a desktop window, including phone widths.

Not verified: a real iPhone or Android phone, Firefox, VoiceOver and NVDA, and speed as real visitors see it.
