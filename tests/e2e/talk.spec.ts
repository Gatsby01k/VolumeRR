import { test, expect, type Page } from "@playwright/test";

const drawn = (page: Page) =>
  expect(page.locator(".world")).toHaveAttribute("data-world", /live|flat/, {
    timeout: 20000,
  });
const general = "Hello. We would like to talk about payments.";
const ghana = "Hello. We want to take payments in Ghana.";
const payouts = "Hello. We want to send payouts in Peru.";
const line = (page: Page) =>
  page.getByRole("textbox", { name: "Your line", exact: true });
const main = (page: Page) => page.locator(".phone-keys .phone-go");
/** The message in a link, whatever app it opens. */
const inside = (href: string | null) => {
  const query = new URL(href!).searchParams;
  return query.get("text") ?? query.get("body");
};
/** The link to a channel of Telegram has no words in it. */
const drops = (href: string | null) => !!href?.endsWith("?direct");
/** The links have the words from the start, before they are written out. */
const carry = async (page: Page, words: string) => {
  for (const link of await page.locator(".phone-keys a").all()) {
    const href = await link.getAttribute("href");
    if (!drops(href)) expect(inside(href)?.replace(/\r/g, "")).toBe(words);
  }
};
/** The site may have no address of ours yet: content/channels.json. */
const hasAddress = async (page: Page) =>
  (await page.locator(".talk-phone").getAttribute("data-view")) === "line";
/** Goes on when the line has written itself, as it does on wide screens. */
const needsAddress = async (page: Page, words = general) => {
  await drawn(page);
  test.skip(!(await hasAddress(page)), "There is no address yet");
  await carry(page, words);
  await expect(line(page)).toHaveValue(words, { timeout: 15000 });
};

// Nothing here ever reaches another service, and no mail program is opened.
test.beforeEach(async ({ context }) => {
  await context.route(/^https:\/\/(wa\.me|t\.me)\//, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>The other app</title>",
    }),
  );
  await context.addInitScript(() =>
    addEventListener("click", (event) => {
      const link = (event.target as Element).closest?.('a[href^="mailto:"]');
      if (link) event.preventDefault();
    }),
  );
});

test("The first line is written, and one press takes it to the visitor’s own app", async ({
  page,
  context,
}) => {
  await page.goto("/markets/ghana");
  await page.getByRole("link", { name: "Talk about Ghana" }).first().click();
  await expect(page).toHaveURL(/\/contact\?in=ghana$/);
  await needsAddress(page, ghana);

  const own = "Good morning! 100 % local?\nWe are two people.";
  await line(page).fill(own);
  await carry(page, own);
  const href = (await main(page).getAttribute("href"))!;
  const app = href.startsWith("https:")
    ? context.waitForEvent("page")
    : Promise.resolve(null);
  await line(page).press("Enter");
  const title = page.locator(".phone-title");
  await expect(title).toHaveText(/^Over to /);
  await expect(title).toBeFocused();
  const opened = await app;
  if (opened) expect(opened.url()).toBe(href);
  await page.bringToFront();
  await page.getByRole("button", { name: "Back to the line" }).click();
  await expect(line(page)).toBeFocused();
  await expect(line(page)).toHaveValue(own);
});

test("However early a button is pressed, its own line is there", async ({
  page,
  context,
}) => {
  const slow = await context.newCDPSession(page);
  await slow.send("Emulation.setCPUThrottlingRate", { rate: 5 });
  for (const wait of [0, 30, 120, 400]) {
    await page.goto("/markets/ghana", { waitUntil: "commit" });
    const button = page.locator('main a[href="/contact?in=ghana"]').first();
    await button.waitFor({ state: "attached" });
    await page.waitForTimeout(wait);
    await button.evaluate((link: HTMLElement) => link.click());
    await expect(page).toHaveURL(/\/contact\?in=ghana$/);
    await test.step(`pressed after ${wait} ms`, () =>
      needsAddress(page, ghana));
  }
});

test("The picture for a phone carries the same line", async ({ page }) => {
  await page.goto("/contact?about=payouts&in=peru");
  await needsAddress(page, payouts);
  const read = () =>
    page.evaluate(async () => {
      type Reader = {
        detect(from: ImageBitmapSource): Promise<{ rawValue: string }[]>;
      };
      const kind = (window as { BarcodeDetector?: new (o: object) => Reader })
        .BarcodeDetector;
      if (!kind) return "no reader";
      const code = document.querySelector<SVGElement>(".talk-code")!;
      const copy = code.cloneNode(true) as SVGElement;
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", "420");
      copy.setAttribute("height", "420");
      copy.setAttribute("style", "color: #111; background: #ddd");
      const picture = new Image();
      picture.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`;
      await picture.decode();
      const sheet = document.createElement("canvas");
      sheet.width = sheet.height = 420;
      sheet.getContext("2d")!.drawImage(picture, 0, 0);
      const found = await new kind({ formats: ["qr_code"] }).detect(sheet);
      return found[0]?.rawValue ?? "nothing";
    });
  test.skip((await read()) === "no reader", "This browser reads no codes");
  const href = await main(page).getAttribute("href");
  expect(await read()).toBe(href);
  const hint = page.locator(".talk-hint");
  await line(page).fill("Hi. Payouts on Sundays?");
  if (drops(href)) {
    // It opens the conversation, and does not claim to bring the words.
    await expect(hint).toHaveText(/Point it here\.$/);
    expect(await read()).toBe(href);
    return;
  }
  await expect(hint).toHaveText(/The line comes along\.$/);
  await expect
    .poll(async () => inside(await read()))
    .toBe("Hi. Payouts on Sundays?");
});

test("What is written stays in the page until it is taken along", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) =>
    asked.push(`${request.url()} ${request.postData() ?? ""}`),
  );
  await page.goto("/contact");
  await needsAddress(page);
  await line(page).fill("confidential-words");
  await line(page).blur();
  await page.waitForTimeout(1200);
  const kept = await page.evaluate(() =>
    JSON.stringify([
      { ...localStorage },
      { ...sessionStorage },
      document.cookie,
    ]),
  );
  for (const text of [...asked, kept, page.url()])
    expect(text).not.toContain("confidential-words");
});

test("On a phone the message is there from the first moment, and stays", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const gone: string[] = ((window as { gone?: string[] }).gone = []);
    const look = () => {
      for (const name of [".say", ".talk-phone .phone-go"]) {
        const part = document.querySelector(name);
        const seen = { opacityProperty: true, visibilityProperty: true };
        if (part && !part.checkVisibility(seen)) gone.push(name);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto("/contact?in=ghana");
  await needsAddress(page, ghana);
  await page.waitForTimeout(1500);
  expect(
    await page.evaluate(() => (window as { gone?: string[] }).gone),
  ).toEqual([]);
});

test("With movement reduced the line stands there at once", async ({
  page,
}) => {
  const seen = "Hello. We want to know what our payments would cost.";
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Every value the field ever shows is noted, from the first frame on.
  await page.addInitScript(() => {
    const noted: string[] = ((window as { noted?: string[] }).noted = []);
    const note = () => {
      const field = document.querySelector("textarea");
      if (field && noted.at(-1) !== field.value) noted.push(field.value);
      requestAnimationFrame(note);
    };
    note();
  });
  await page.goto("/contact?about=cost");
  await needsAddress(page, seen);
  await page.waitForTimeout(1500);
  const noted = await page.evaluate(
    () => (window as { noted?: string[] }).noted,
  );
  // The page is made once, with the general line; then comes the asked one.
  expect(noted!.filter((value) => value !== general)).toEqual([seen]);
});

test("On its way back up the keyboard finds the whole field in view", async ({
  page,
}) => {
  // Without the drawing the browser alone decides how far the page moves.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact");
  await needsAddress(page);
  await page.locator(".site-footer a").first().focus();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Shift+Tab");
    if (await line(page).evaluate((field) => field.matches(":focus"))) break;
  }
  await expect(line(page)).toBeFocused();
  const field = await line(page).boundingBox();
  const header = await page.locator(".site-header").boundingBox();
  expect(field!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
});

test("The address can be taken along by itself", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  await needsAddress(page);
  const first = page.locator(".talk-direct li").first();
  await first.getByRole("button", { name: /^Copy/ }).click();
  await expect(first.getByRole("status")).toHaveText("Copied");
  const address = await first.locator("a").innerText();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    address,
  );
});

test("What Telegram drops on the way to a channel is on the clipboard", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact?about=payouts&in=peru");
  await needsAddress(page, payouts);
  const channel = page.locator('.phone-keys a[href$="?direct"]');
  test.skip(!(await channel.count()), "No channel of Telegram in the list");
  // It is said before the press: the app covers this page at once.
  const said = page.locator(".phone-small");
  await expect(said).toHaveText(/^We copy your line\./, { useInnerText: true });
  const held = () => page.evaluate(() => navigator.clipboard.readText());
  const [app] = await Promise.all([
    context.waitForEvent("page"),
    channel.click(),
  ]);
  expect(app.url()).toMatch(/^https:\/\/t\.me\/\w+\?direct$/);
  await page.bringToFront();
  await expect(page.locator(".phone-note")).toHaveText(/^Your line is copied/);
  expect(await held()).toBe(payouts);

  // The same with words of one's own, and again after coming back.
  await page.getByRole("button", { name: "Back to the line" }).click();
  await line(page).fill("Two words");
  await Promise.all([context.waitForEvent("page"), channel.click()]);
  await page.bringToFront();
  expect(await held()).toBe("Two words");
});

test("Until there is an address the page promises none", async ({ page }) => {
  await page.goto("/contact");
  await drawn(page);
  const open = await hasAddress(page);
  const robots = await (await page.request.get("/robots.txt")).text();
  const published = !/^Disallow: \/$/m.test(robots);
  // Search engines are not sent to a contact page without an address either.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    open && published ? /^index/ : /^noindex/,
  );
  if (open) return;
  await expect(page.locator(".phone-title")).toHaveText("Opening soon.");
  await expect(page.locator(".talk-direct")).toHaveCount(0);
  await page.getByRole("link", { name: "Try a payment" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("Old links to the questionnaire arrive at the first line", async ({
  page,
}) => {
  for (const path of [
    "/contact/basic",
    "/contact/confirmation",
    "/brief/sheet?markets=ghana",
  ]) {
    await page.goto(path);
    expect(new URL(page.url()).pathname, path).toBe("/contact");
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "One line is enough.",
  );
});

test.describe("Without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("The line can be read and taken along", async ({ page }) => {
    await page.goto("/contact");
    test.skip(!(await hasAddress(page)), "There is no address yet");
    await expect(line(page)).toHaveValue(general);
    await carry(page, general);
    // What only a script could do is not offered, and not promised either.
    await expect(page.getByRole("button")).toHaveCount(0);
    if (await page.locator('.phone-keys a[href$="?direct"]').count())
      await expect(page.locator(".phone-small")).toHaveText(
        "Copy your line. Paste it in Telegram.",
        { useInnerText: true },
      );
  });
});
