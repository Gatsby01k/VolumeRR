import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const player = (page: Page) => page.getByRole("dialog", { name: "The film" });
const start = (page: Page) =>
  page.locator(".film").getByRole("link", { name: "Watch the film" });
const time = (page: Page) =>
  page.locator(".cinema video").evaluate((film: HTMLVideoElement) => ({
    at: film.currentTime,
    paused: film.paused,
    muted: film.muted,
    file: film.currentSrc.split("/").pop(),
  }));
/** The Chromium that comes with Playwright cannot decode H.264: use a real one. */
async function needsFilm(page: Page) {
  const plays = await page.evaluate(() =>
    document
      .createElement("video")
      .canPlayType('video/mp4; codecs="avc1.640028"'),
  );
  test.skip(!plays, "This browser cannot play the film (E2E_CHANNEL=chrome)");
}
/** Every film file the page has asked for so far. */
function asked(page: Page) {
  const files: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/film/")) files.push(pathname.slice(6));
  });
  return files;
}

test("the film is fetched only when somebody opens it, plays, and gives the page back", async ({
  page,
}) => {
  await needsFilm(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const files = asked(page);
  await page.goto("/");
  // Not even the short clip, as long as nobody scrolls.
  await page.waitForTimeout(2000);
  expect(files).toEqual([]);
  await start(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  expect(files.filter((name) => name.startsWith("volumerail"))).toEqual([]);

  const before = await page.evaluate(() => scrollY);
  await start(page).click();
  await expect(player(page)).toBeVisible();
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.4);
  expect((await time(page)).muted).toBe(false);
  // The controls step aside, and the keys go on working:
  // K pauses, the arrow moves by five seconds, M takes the sound away.
  await expect(page.locator(".cinema")).toHaveAttribute("data-quiet", "true", {
    timeout: 9000,
  });
  await page.keyboard.press("k");
  await expect.poll(async () => (await time(page)).paused).toBe(true);
  const { at } = await time(page);
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => (await time(page)).at)
    .toBeGreaterThan(at + 4.5);
  await page.keyboard.press("m");
  await expect.poll(async () => (await time(page)).muted).toBe(true);
  await page.mouse.wheel(0, 900);
  await page.keyboard.press("PageDown");
  await page.keyboard.press("Escape");
  await expect(player(page)).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await expect(start(page)).toBeFocused();
  expect((await time(page)).paused).toBe(true);
});

test("a press on the picture opens the film as well, and the button gets the keyboard back", async ({
  page,
}) => {
  await needsFilm(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const picture = page.locator(".film-place");
  await picture.scrollIntoViewIfNeeded();
  const box = (await picture.boundingBox())!;
  const at = { x: box.x + box.width * 0.75, y: box.y + box.height * 0.3 };
  await page.mouse.click(at.x, at.y);
  await expect(player(page)).toBeVisible();
  // It grows out of the spot that was pressed.
  const from = await page.locator(".cinema").evaluate((sheet: HTMLElement) =>
    sheet.style
      .getPropertyValue("--from")
      .match(/\d+(?=px)/g)!
      .map(Number),
  );
  expect(Math.abs(from[3] - at.x)).toBeLessThan(2);
  expect(Math.abs(from[0] - at.y)).toBeLessThan(2);
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.2);
  await page.keyboard.press("Escape");
  await expect(player(page)).toBeHidden();
  await expect(start(page)).toBeFocused();
});

test("the end offers a way on, and the film starts again from there", async ({
  page,
}) => {
  await needsFilm(page);
  await page.goto("/");
  await start(page).click();
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.1);
  await page.keyboard.press("End");
  const again = player(page).getByRole("button", { name: "Watch again" });
  await expect(again).toBeVisible({ timeout: 15000 });
  await expect(
    player(page).getByRole("link", { name: /Discuss your flow/ }),
  ).toBeVisible();
  await again.click();
  await expect(again).toBeHidden();
  await expect.poll(async () => (await time(page)).at).toBeLessThan(5);
});

test("closed from the full screen, it gives the keyboard back as well", async ({
  page,
}) => {
  await needsFilm(page);
  await page.goto("/");
  await start(page).click();
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.1);
  const full = () => page.evaluate(() => !!document.fullscreenElement);
  await page.keyboard.press("f");
  await expect.poll(full).toBe(true);
  await player(page).getByRole("button", { name: "Close the film" }).click();
  await expect(player(page)).toBeHidden();
  expect(await full()).toBe(false);
  await expect(start(page)).toBeFocused();
});

for (const [name, width, height] of [
  ["on a computer", 1440, 900],
  ["on a phone", 390, 844],
  ["on a phone lying on its side", 844, 390],
  ["on the narrowest phone", 320, 640],
] as const)
  test(`the open player is readable and fits ${name}`, async ({ page }) => {
    await needsFilm(page);
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await start(page).click();
    await expect
      .poll(async () => (await time(page)).at, { timeout: 20000 })
      .toBeGreaterThan(0.1);
    await page.keyboard.press("k");
    if (width < 500)
      expect((await time(page)).file).toBe("volumerail-tall.mp4");
    await page.waitForTimeout(700);
    const outside = await player(page).evaluate((sheet) =>
      [...sheet.querySelectorAll("button, input")]
        .filter((key) => (key as HTMLElement).offsetParent)
        .map((key) => ({ key, box: key.getBoundingClientRect() }))
        .filter(
          ({ box }) =>
            box.left < 0 ||
            box.top < 0 ||
            box.right > innerWidth ||
            box.bottom > innerHeight ||
            box.width < 44 ||
            box.height < 44,
        )
        .map(({ key }) => key.getAttribute("aria-label")),
    );
    expect(outside).toEqual([]);
    // The described sounds stand six lines above the lower edge.
    const room = await player(page).evaluate(
      (sheet) =>
        innerHeight -
        Math.min(
          ...[...sheet.querySelectorAll(".cinema-keys > *")].map(
            (key) => key.getBoundingClientRect().top,
          ),
        ),
    );
    expect(room).toBeLessThan(5 * 1.4 * 1.05 * 16);
    const { violations } = await new AxeBuilder({ page })
      .include(".cinema")
      .analyze();
    expect(violations.map((rule) => rule.id)).toEqual([]);
  });

test("a phone that is turned goes on with the wide picture at the same moment", async ({
  page,
}) => {
  await needsFilm(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await start(page).click();
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.1);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await time(page)).at).toBeGreaterThan(10);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(async () => (await time(page)).file)
    .toBe("volumerail-720.mp4");
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(10.5);
  const { at, paused } = await time(page);
  expect(paused).toBe(false);
  expect(at).toBeLessThan(25);
});

test("a finger drags the film along its line, and the page behind stays", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await needsFilm(page);
  await page.goto("/");
  await start(page).scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await start(page).tap();
  await expect
    .poll(async () => (await time(page)).at, { timeout: 20000 })
    .toBeGreaterThan(0.1);
  const finger = await context.newCDPSession(page);
  const drag = async (from: [number, number], to: [number, number]) => {
    const point = (part: number) => [
      {
        x: from[0] + (to[0] - from[0]) * part,
        y: from[1] + (to[1] - from[1]) * part,
      },
    ];
    await finger.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: point(0),
    });
    for (let step = 1; step <= 8; step++)
      await finger.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: point(step / 8),
      });
    await finger.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  const line = (await page.locator(".cinema-keys input").boundingBox())!;
  const middle = line.y + line.height / 2;
  await drag([line.x + 26, middle], [line.x + line.width / 2, middle]);
  await expect.poll(async () => (await time(page)).at).toBeGreaterThan(20);
  await drag([195, 500], [195, 200]);
  await page.getByRole("button", { name: "Close the film" }).tap();
  await expect(player(page)).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await context.close();
});

test("without JavaScript the button is a link to the film itself", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(start(page)).toHaveAttribute("href", "/film/volumerail-720.mp4");
  await expect(page.locator(".film-screen img")).toBeVisible();
  await context.close();
});

test("Manta rises once on the screen, and not when motion is unwanted", async ({
  browser,
}) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const context = await browser.newContext({
      reducedMotion,
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await needsFilm(page);
    const files = asked(page);
    await page.goto("/");
    const section = page.locator(".film");
    // First one window away, where the clip is fetched, then in front of it.
    const come = (away: number) =>
      section.evaluate((film, windows) => {
        const { top } = film.getBoundingClientRect();
        scrollTo(0, scrollY + top - windows * innerHeight);
      }, away);
    await come(1.1);
    if (reducedMotion === "reduce") {
      await come(0);
      await page.waitForTimeout(1500);
      expect(files).toEqual([]);
      await expect(section).not.toHaveAttribute("data-clip");
    } else {
      await expect(section).toHaveAttribute("data-clip", "ready", {
        timeout: 15000,
      });
      await come(0);
      await expect(section).toHaveAttribute("data-clip", "run");
      expect(files).toEqual(["rise.mp4"]);
      await expect
        .poll(
          () =>
            section
              .locator("video")
              .evaluate((clip: HTMLVideoElement) => clip.ended),
          { timeout: 15000 },
        )
        .toBe(true);
      // It stays on its last picture; an empty last frame would be black.
      const light = await section
        .locator("video")
        .evaluate((clip: HTMLVideoElement) => {
          const pen = document.createElement("canvas").getContext("2d")!;
          pen.drawImage(clip, 0, 0, 16, 16);
          const { data } = pen.getImageData(0, 0, 16, 16);
          return data.reduce((all, value) => all + value, 0) / data.length;
        });
      expect(light).toBeGreaterThan(90);
    }
    await context.close();
  }
});
