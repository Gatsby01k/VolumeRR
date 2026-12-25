import { test, expect, type Page } from "@playwright/test";

const screens = (page: Page, count: number) =>
  page.evaluate(
    (n) => window.scrollTo({ top: n * innerHeight, behavior: "instant" }),
    count,
  );
const visibleActors = (page: Page) =>
  page.locator(".manta").evaluateAll(
    (actors) =>
      actors.filter((actor) => {
        const box = actor.getBoundingClientRect();
        return (
          actor.checkVisibility({ visibilityProperty: true }) &&
          box.width > 0 &&
          box.top < innerHeight &&
          box.bottom > 0
        );
      }).length,
  );

test("Manta holds the cover, and scrolling opens the markets underneath", async ({
  page,
}) => {
  await page.goto("/");
  const lift = page.locator(".lift");
  const manta = lift.locator('[data-part="manta"]');
  await expect(lift).toHaveAttribute("data-gl", "ready");
  await expect(manta).toHaveAttribute("data-manta-active", "true");
  // It swims in from beyond the edge.
  await expect.poll(() => visibleActors(page)).toBe(1);

  await screens(page, 1.3);
  await expect(lift.locator('[data-part="sheet"]')).toBeHidden();
  await expect(manta).toHaveAttribute("data-manta-active", "false");
  const active = lift.locator('.lift-markets a[data-active="true"]');
  await expect(active).toContainText("Ghana");
  await screens(page, 1.75);
  await expect(active).toContainText("Peru");
  await screens(page, 2.2);
  await expect(active).toContainText("Tanzania");

  await screens(page, 0);
  await expect(lift.locator('[data-part="sheet"]')).toBeVisible();
  await expect(manta).toHaveAttribute("data-manta-active", "true");
});

test("Keyboard focus on a market brings its part of the page", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".lift")).toHaveAttribute("data-gl", "ready");
  const peru = page.locator('.lift-markets a[href="/markets/peru"]');
  // Tab from the last link on the cover until the list is reached.
  await page.locator(".lift-actions .link-line").focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("Tab");
  await expect(peru).toBeFocused();
  await expect(peru).toHaveAttribute("data-active", "true");
  await expect(peru).toBeInViewport();
});

test("The corner can be pulled by hand and returns", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".lift")).toHaveAttribute("data-gl", "ready");
  await page.waitForTimeout(2200);
  const handle = page.locator('[data-part="handle"]');
  const from = (await handle.boundingBox())!;
  const x = from.x + from.width / 2,
    y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 260, y - 60, { steps: 12 });
  await page.waitForTimeout(500);
  const pulled = (await handle.boundingBox())!;
  expect(pulled.x).toBeLessThan(from.x - 150);
  await page.mouse.up();
  await expect
    .poll(async () => Math.abs((await handle.boundingBox())!.x - from.x))
    .toBeLessThan(40);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("A payment with an unknown outcome refuses to be sent again", async ({
  page,
}) => {
  await page.goto("/");
  const payment = page.locator(".payment");
  await payment.scrollIntoViewIfNeeded();
  await payment.getByRole("button", { name: "Unknown", exact: true }).click();
  await expect(payment).toHaveAttribute("data-step", "2");
  await expect(payment.locator('[data-row="resend"] dd')).toHaveText("Blocked");
  await payment.getByRole("button", { name: "Resend payment" }).click();
  await expect(payment.getByRole("status")).toHaveText(
    "Not sent. The first outcome is still unknown.",
  );
});

test("A real brief selection produces a gesture and a single visible companion", async ({
  page,
}) => {
  await page.goto("/markets/ghana");
  await page
    .getByRole("button", { name: "Add Ghana to your brief", exact: true })
    .click();
  await expect(page.locator(".brief-rail")).toContainText("1 market");
  const companion = page.locator(".brief-rail .manta");
  // The gesture lasts a third of a second, so count it instead of catching it.
  await expect(companion).toHaveAttribute("data-manta-sequence", "1");
  await expect(companion).toHaveAttribute("data-manta-state", "ready");
  await expect.poll(() => visibleActors(page)).toBe(1);
  await page.getByRole("button", { name: "Remove Ghana from brief" }).click();
  await expect(page.locator(".brief-rail")).toHaveCount(0);
});

test("Reduced motion is still and complete; hiding removes every instance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  // Nothing is pinned: the opening is as tall as what it shows.
  const pinned = await page
    .locator(".lift-stage")
    .evaluate((stage) => getComputedStyle(stage).position);
  expect(pinned).not.toBe("sticky");
  for (const name of ["Ghana", "Peru", "Tanzania"])
    await expect(
      page.locator(".lift-markets").getByText(name, { exact: true }),
    ).toBeVisible();
  await page.getByRole("button", { name: "Hide Manta", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-manta", "off");
  for (const actor of await page.locator(".manta").all())
    await expect(actor).toBeHidden();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-manta", "off");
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
  await expect(page.locator(".lift")).toHaveAttribute("data-gl", "none");
  await expect(page.locator(".lift-flat svg").first()).toBeVisible();
  await page
    .getByRole("link", { name: "Explore markets", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Start with the local detail.",
  );
});

test.describe("Without JavaScript", () => {
  test.use({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  test("Every page opens, reads and leads to a working form", async ({
    page,
  }) => {
    for (const path of ["/", "/markets", "/markets/ghana", "/developers"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // The menu button cannot work, so the sections are listed instead.
      await expect(page.locator(".mobile-menu")).toBeHidden();
      for (const name of ["Payments", "Markets", "Developers", "Contact"])
        await expect(
          page.locator(".noscript-nav").getByText(name, { exact: true }),
        ).toBeVisible();
    }
    await page.goto("/contact/basic");
    await expect(page.locator("form")).toBeVisible();
  });
});

test("Pages turn over and the address, title and heading follow", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page
    .getByRole("link", { name: "Explore markets", exact: true })
    .click();
  await expect(page).toHaveURL(/\/markets$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Start with the local detail.",
  );
  await expect(page).toHaveTitle("Market focus | VolumeRail");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page.locator(".lift")).toBeVisible();
  await page.goForward();
  await expect(page.locator(".country-row")).toHaveCount(3);
  expect(errors).toEqual([]);
});
