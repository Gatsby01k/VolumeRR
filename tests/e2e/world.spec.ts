import { test, expect, type Page } from "@playwright/test";

const drawn = async (page: Page) =>
  expect(page.locator(".world")).toHaveAttribute("data-world", "live", {
    timeout: 20000,
  });
/** How many different colours a canvas shows in a coarse look at it. */
const colours = (page: Page, canvas: string) =>
  page.locator(canvas).evaluate(
    (element) =>
      new Promise<number>((resolve) =>
        requestAnimationFrame(() => {
          const sheet = document.createElement("canvas");
          sheet.width = sheet.height = 48;
          const pen = sheet.getContext("2d")!;
          pen.drawImage(element as HTMLCanvasElement, 0, 0, 48, 48);
          const { data } = pen.getImageData(0, 0, 48, 48);
          const seen = new Set<number>();
          for (let i = 0; i < data.length; i += 4)
            if (data[i + 3])
              seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
          resolve(seen.size);
        }),
      ),
  );

test("One rail runs down the home page and Manta rides it", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await drawn(page);
  await expect.poll(() => colours(page, ".world-back")).toBeGreaterThan(60);
  // In front of the text the drawing begins once the rail has left the phone.
  await expect
    .poll(() => colours(page, ".world-front"), { timeout: 20000 })
    .toBeGreaterThan(20);
  // Once it has risen, the screen of the phone lies on the drawn phone, inside
  // the window.
  await expect
    .poll(async () => {
      const box = (await page.locator(".phone").boundingBox())!;
      return box.x > 0 && box.x + box.width < 1440 && box.y + 90 < 1000;
    })
    .toBe(true);

  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: "instant" }),
      y,
    );
    await page.waitForTimeout(80);
  }
  await expect(page.locator(".world")).toHaveAttribute("data-world", "live");
  expect(errors).toEqual([]);
});

test("Manta can be sent away and stays away", async ({ page }) => {
  await page.goto("/");
  await drawn(page);
  // In front of the text the drawing begins once the rail has left the phone.
  await expect
    .poll(() => colours(page, ".world-front"), { timeout: 20000 })
    .toBeGreaterThan(20);
  await page.getByRole("button", { name: "Hide Manta", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-manta", "off");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-manta", "off");
  await page.goto("/trust");
  await expect(page.locator(".manta")).toHaveCount(0);
});

test("Manta lives on the other pages too, one at a time", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const alive = (slot: string) =>
    expect(page.locator(`.manta[data-manta-slot="${slot}"]`)).toHaveAttribute(
      "data-manta-source",
      "live",
      { timeout: 20000 },
    );
  // An inner page ends with her.
  await page.goto("/payments/payouts");
  await page.locator(".ending h2").scrollIntoViewIfNeeded();
  await alive("ending");
  await expect
    .poll(() => colours(page, ".ending-manta canvas"))
    .toBeGreaterThan(20);
  await expect(page.locator('.manta[data-manta-active="true"]')).toHaveCount(1);
  // Where the rail is drawn, she rides it and stands nowhere else.
  for (const path of ["/", "/contact"]) {
    await page.goto(path);
    await drawn(page);
    await expect.poll(() => colours(page, ".world-back")).toBeGreaterThan(60);
    await expect(page.locator(".manta")).toHaveCount(0);
  }
  // She looks for a page that is not there.
  await page.goto("/this-page-does-not-exist");
  await alive("lost");
  expect(errors).toEqual([]);
});

test("Reduced motion shows the same page without movement", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await drawn(page);
  // The request is there at once: nobody waits for a step that does not move.
  await expect(page.locator(".phone-keys")).toHaveCSS("opacity", "1", {
    timeout: 250,
  });
  await expect(
    page.locator(".phone").getByRole("button", { name: "Approve with PIN" }),
  ).toBeVisible();
  await page.waitForTimeout(900);
  // Nothing moves by itself, yet the rail is there: without it the page differs.
  const before = await page.screenshot();
  await page.waitForTimeout(700);
  expect(before.equals(await page.screenshot())).toBe(true);
  await page.addStyleTag({ content: ".world-back { visibility: hidden }" });
  expect(before.equals(await page.screenshot())).toBe(false);
});

test("Without WebGL the page still tells its story and leads on", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...rest: unknown[]
    ) {
      return type.startsWith("webgl")
        ? null
        : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.locator(".world")).toHaveAttribute("data-world", "flat");
  await expect(page.locator(".hero-flat")).toBeVisible();
  await page
    .locator(".phone")
    .getByRole("button", { name: "Decline", exact: true })
    .click();
  await expect(page.locator(".inside .lamp")).toHaveText("Declined");
  await page.locator(".place-list a").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Ghana/);
  await page.goto("/contact");
  await expect(page.locator(".world")).toHaveAttribute("data-world", "flat");
  await expect(page.locator(".talk-flat")).toBeVisible();
  await expect(page.locator(".talk-phone")).toBeVisible();
  // Manta stays where she would be, as a picture.
  await page.goto("/trust");
  const manta = page.locator(".ending-manta");
  await manta.scrollIntoViewIfNeeded();
  await expect(manta).toHaveAttribute("data-manta-source", "lost");
  await expect(manta.locator("img")).toBeVisible();
});

test.describe("Without JavaScript", () => {
  test.use({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  test("Every page opens, reads and leads to the first line", async ({
    page,
  }) => {
    const plain = page.locator(".noscript-nav");
    for (const path of ["/", "/markets", "/markets/ghana", "/developers"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // The menu button cannot work, so the sections are listed instead.
      await expect(page.locator(".mobile-menu")).toBeHidden();
      for (const name of ["Payments", "Markets", "Developers", "Contact"])
        await plain
          .getByText(name, { exact: true })
          .click({ trial: true, timeout: 5000 });
    }
    await plain.getByText("Contact").click({ timeout: 5000 });
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page.locator(".talk-flat")).toBeVisible();
    await expect(page.locator(".phone-go")).toBeVisible();
  });
  test("All seven troubles stand open where nothing can be chosen", async ({
    page,
  }) => {
    await page.goto("/payments/when-it-goes-wrong");
    await expect(page.locator(".cases-list")).toBeHidden();
    const sheets = page.locator(".cases-sheet > div");
    await expect(sheets).toHaveCount(7);
    for (const sheet of await sheets.all()) await expect(sheet).toBeVisible();
  });
});

test("Pages change and the address, title and heading follow", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await drawn(page);
  const menu = page.getByRole("navigation", { name: "Main navigation" });
  await menu.getByRole("link", { name: "Markets", exact: true }).click();
  await expect(page).toHaveURL(/\/markets$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Three markets\.\s*Ghana first\./,
  );
  await expect(page).toHaveTitle(
    "Payments in Ghana, Peru and Tanzania | VolumeRail",
  );
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await drawn(page);
  await page.goForward();
  await expect(page).toHaveTitle(
    "Payments in Ghana, Peru and Tanzania | VolumeRail",
  );
  expect(errors).toEqual([]);
});

test("Back and a reload return to the same place at once, and a link within a page glides", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  /** Every position of the page, frame by frame, after something was done. */
  const positions = (act: "back" | "press") =>
    page.evaluate(
      (act) =>
        new Promise<number[]>((resolve) => {
          const seen: number[] = [];
          const note = () => {
            const at = Math.round(scrollY);
            if (seen.at(-1) !== at) seen.push(at);
            if (performance.now() < end) requestAnimationFrame(note);
            else resolve(seen);
          };
          const end = performance.now() + 2500;
          if (act === "back") history.back();
          else document.querySelector<HTMLElement>(".skip-link")!.click();
          note();
        }),
      act,
    );
  await page.goto("/");
  await drawn(page);
  await page.evaluate(() => scrollTo({ top: 4200, behavior: "instant" }));
  await page.waitForTimeout(500);
  await page.reload();
  await drawn(page);
  expect(await page.evaluate(() => Math.round(scrollY))).toBe(4200);

  const menu = page.getByRole("navigation", { name: "Main navigation" });
  await menu.getByRole("link", { name: "Markets", exact: true }).click();
  await expect(page).toHaveURL(/\/markets$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect((await positions("back")).filter((y) => y && y !== 4200)).toEqual([]);
  expect(await page.evaluate(() => Math.round(scrollY))).toBe(4200);

  expect((await positions("press")).length).toBeGreaterThan(8);
});
