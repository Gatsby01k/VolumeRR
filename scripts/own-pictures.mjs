// Photographs what the site draws itself, on a finished build:
//   node scripts/own-pictures.mjs http://127.0.0.1:3000
//   node scripts/light-pictures.mjs
//
// 1. The first screen of the home page for browsers that cannot draw it: the
//    rail, the payment and Manta alone, on transparent ground, for four shapes
//    of window. Run it after the first screen changed.
// 2. The same screen as the picture that goes with a link.
// 3. The contact page for the same browsers: the rail and Manta, after the
//    message has gone. It needs an address in content/channels.json.
// 4. Manta as she stands on an inner page until she is drawn there. Run it
//    after her body or her face changed.
// Names after the address make only these: `… http://127.0.0.1:3000 talk-flat`
import { chromium } from "@playwright/test";
import sharp from "sharp";

const [url = "http://127.0.0.1:3000", ...only] = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);
const folder = new URL("../public/stills/", import.meta.url).pathname;
// Name, window and pixels per point. Files and shapes belong to `hero.tsx`.
// On narrow screens the first screen is taller than the window and keeps its
// layout whatever the window's height, so the window is made as tall as it is.
// Seen from its middle, Manta stands higher there: the last number puts her
// back beside the headline.
const shapes = [
  ["hero-flat", 1440, 900, 4 / 3, 0],
  ["hero-flat-low", 1440, 750, 4 / 3, 0],
  ["hero-flat-m", 768, 1024, 1.5, 25],
  ["hero-flat-s", 390, 844, 2, 12],
];

const browser = await chromium.launch({
  channel: process.env.E2E_CHANNEL ?? "chrome",
  args:
    process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : [],
});
/** The canvases alone, on transparent ground. */
const alone = `*, *::before, *::after { background: none !important }
  body * { visibility: hidden !important }
  .world > canvas { visibility: visible !important }`;
/**
 * The phone is there without the drawing too, so it is left out of it. The
 * strip changes the height of the page, and the drawing measures it again.
 */
const withoutPhone = (page) =>
  page.evaluate(() => {
    for (const stand of document.querySelectorAll("[data-stand]"))
      stand.removeAttribute("data-stand");
    const strip = document.createElement("div");
    strip.style.height = "3px";
    document.querySelector(".world").append(strip);
  });
const keep = async (name, shot) => {
  const made = await sharp(shot)
    .webp({ quality: 84, alphaQuality: 90, effort: 6 })
    .toFile(`${folder}${name}.webp`);
  console.log(name, `${made.width} × ${made.height}`, `${made.size >> 10} KB`);
};
for (const [name, width, height, density, lower] of shapes) {
  if (!wanted(name)) continue;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: density,
    // Everything stands still where it belongs, the rail in its full length.
    reducedMotion: "reduce",
  });
  await page.goto(url);
  await page.waitForSelector('[data-world="live"]', { timeout: 60000 });
  await page.waitForTimeout(800);
  const tall = await page
    .locator(".hero")
    .evaluate((hero) => Math.round(hero.getBoundingClientRect().height));
  await page.setViewportSize({ width, height: Math.max(tall, height) });
  await page.addStyleTag({
    content: `${alone} .hero-perch { margin-top: ${lower}px }`,
  });
  await withoutPhone(page);
  await page.waitForTimeout(1200);
  await keep(name, await page.screenshot({ omitBackground: true }));
  await page.close();
}

// The contact page. How far each picture reaches is said in `talk.css`.
for (const [name, width, height, density] of [
  ["talk-flat", 1440, 900, 4 / 3],
  ["talk-flat-s", 390, 844, 2],
]) {
  if (!wanted(name)) continue;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: density,
    reducedMotion: "reduce",
  });
  // The parcel leaves as soon as the message does, and the message goes
  // nowhere: nobody but the site itself is asked for anything.
  const { host } = new URL(url);
  await context.route(
    (to) => to.host !== host,
    (route) => route.abort(),
  );
  const page = await context.newPage();
  await page.goto(new URL("/contact", url).href);
  await page.waitForSelector('[data-world="live"]', { timeout: 60000 });
  await page.evaluate(() => document.querySelector(".phone-go").click());
  await page.waitForTimeout(1500);
  await page.addStyleTag({
    content: `${alone} .talk-flat { display: block !important }`,
  });
  // Manta goes back to her place beside the line.
  await page.evaluate(() => document.querySelector("[data-when]").remove());
  await withoutPhone(page);
  await page.waitForTimeout(2500);
  const clip = await page.locator(".talk-flat").boundingBox();
  await keep(name, await page.screenshot({ omitBackground: true, clip }));
  await context.close();
}

// The picture for links: 1200 × 630, with less around the headline.
if (wanted("link-card")) await linkCard();
if (wanted("manta-live")) await mantaAlone();
await browser.close();

async function linkCard() {
  const card = await browser.newPage({
    viewport: { width: 1200, height: 760 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  await card.goto(url);
  await card.waitForSelector('[data-world="live"]', { timeout: 60000 });
  await card.addStyleTag({
    content: `.site-header :is(nav, button, .button), .hero-foot > * { visibility: hidden !important }
    .site-header .wordmark { transform: scale(1.45); transform-origin: 0 50% }
    .hero-stand { top: 262px !important }
    .hero-perch { left: 59.4% !important; top: 184px !important; height: 204px !important }`,
  });
  await card.evaluate(() => {
    const strip = document.createElement("div");
    strip.style.height = "3px";
    document.querySelector(".world").append(strip);
  });
  await card.waitForTimeout(1500);
  const view = await card.screenshot({
    clip: { x: 0, y: 0, width: 1200, height: 630 },
  });
  const link = await sharp(view)
    .resize({ width: 1200 })
    .png({ palette: true, quality: 95, effort: 10, dither: 1 })
    .toFile(new URL("../app/opengraph-image.png", import.meta.url).pathname);
  console.log(
    "link card",
    `${link.width} × ${link.height}`,
    `${link.size >> 10} KB`,
  );
  await card.close();
}

// The canvas is square, the picture is the strip across its middle.
async function mantaAlone() {
  const stage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  await stage.goto(new URL("/trust", url).href);
  await stage.locator(".live-manta").scrollIntoViewIfNeeded();
  const her = '.live-manta[data-manta-source="live"]';
  await stage.waitForSelector(her, { state: "attached", timeout: 60000 });
  await stage.addStyleTag({
    content: `html, body, body * { background: none !important; animation: none !important }
    body *, *::before, *::after { visibility: hidden !important }
    ${her} { position: fixed !important; inset: 40px auto auto 40px !important; width: 680px !important }
    ${her} canvas { visibility: visible !important }`,
  });
  await stage.waitForTimeout(900);
  const stands = await stage.screenshot({
    clip: { x: 40, y: 40, width: 680, height: 400 },
    omitBackground: true,
  });
  const file = new URL("../public/brand/manta-live.webp", import.meta.url);
  const made = await sharp(stands)
    .resize({ width: 680 })
    .webp({ quality: 88, alphaQuality: 90, effort: 6 })
    .toFile(file.pathname);
  console.log(
    "Manta",
    `${made.width} × ${made.height}`,
    `${made.size >> 10} KB`,
  );
}
