import { test, expect, type Page } from "@playwright/test";

const world = (page: Page) => page.locator(".world");
const live = (page: Page) =>
  expect(world(page)).toHaveAttribute("data-world", /live|flat/, {
    timeout: 20000,
  });

test("The answer on the phone travels down the page", async ({ page }) => {
  await page.goto("/");
  await live(page);
  const phone = page.locator(".phone");
  await expect(phone).toContainText("Simulation");
  await expect(phone).toContainText("order_4821");
  await phone.getByRole("button", { name: "Approve with PIN" }).click();

  const system = page.getByRole("region", { name: "Your system" });
  // Settlement follows the confirmation some seconds later.
  await expect(system.locator(".lamp")).toHaveText("Paid and settled", {
    timeout: 20000,
  });
  await expect(system.locator(".events b")).toHaveText([
    "payment.received",
    "payment.with_processor",
    "payment.confirmed",
    "settlement.sent",
    "settlement.received",
  ]);
  await expect(page.locator(".arrival")).toContainText("Your payment made it.");
  // A payment is never typed twice: the receipt keeps the same reference.
  await expect(page.locator(".receipt")).toContainText("order_4821");
});

test("Silence stays unknown before anybody calls it unpaid", async ({
  page,
}) => {
  await page.goto("/");
  await live(page);
  const inside = page.locator(".inside");
  await inside.getByRole("button", { name: "Doesn’t answer" }).click();
  await expect(inside.locator(".lamp")).toHaveText("Unknown");
  await expect(inside.locator(".lamp")).toHaveText("Closed, not paid");
  // The same answer in another market is a new payment in its own currency.
  await inside.getByRole("button", { name: "Peru", exact: true }).click();
  await expect(inside.locator(".record header .num")).toHaveText("PEN");
  await expect(inside.locator(".lamp")).toHaveText("Closed, not paid");
  await inside.getByRole("button", { name: "Declines", exact: true }).click();
  await expect(inside.locator(".lamp")).toHaveText("Declined");
  await expect(page.locator(".arrival")).toContainText(
    "You declined. Nothing moved.",
  );
});

test("A payout without an answer is not sent twice", async ({ page }) => {
  await page.goto("/");
  await live(page);
  const [retry, rail] = [
    page.locator('.lane[data-strict="false"]'),
    page.locator('.lane[data-strict="true"]'),
  ];
  await page.getByRole("button", { name: "Send it again" }).click();
  await expect(retry.locator(".lane-verdict")).toContainText("Sent twice.");
  await expect(rail.locator(".lane-verdict")).toContainText("Refused.");
  await page
    .getByRole("button", { name: "Read the processor’s statement" })
    .click();
  await expect(retry.locator(".lane-verdict")).toContainText("Paid twice.");
  await expect(rail.locator(".lane-verdict")).toContainText("Paid once.");
  await expect(rail.locator("dd").first()).toHaveText(/400\.00/);
  await expect(retry.locator("dd").first()).toHaveText(/800\.00/);
});

test("The eligibility check says no, and carries a yes to the form", async ({
  page,
}) => {
  await page.goto("/");
  const fit = page.locator("#fit");
  const answer = (name: string) =>
    fit.getByRole("button", { name, exact: true }).click();
  await answer("Betting or gaming");
  await answer("Ghana");
  await answer("Only offshore");
  await expect(fit.getByRole("heading", { level: 3 })).toHaveText(
    "Not on an offshore licence alone.",
  );
  await expect(fit.getByRole("link")).toHaveCount(0);
  await answer("Yes, a local one");
  await expect(fit.getByRole("heading", { level: 3 })).toHaveText(
    "Yes. Let’s talk.",
  );
  await fit.getByRole("link", { name: "Discuss your flow" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.locator(".contact-side .brief-summary")).toContainText(
    "Ghana",
  );
});

const closed = (page: Page) =>
  page.locator(".contact-main header").getByText("Nothing is sent yet");
/** Leaves out a country first, then goes through the choices. */
async function choose(page: Page) {
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.click();
  await expect(page.locator(".error-summary")).toBeFocused();
  for (const name of ["Ghana", "Peru"])
    await page.locator("#marketIds .pick", { hasText: name }).click();
  await next.click();
  await page.locator(".pick", { hasText: "Payouts" }).click();
  await next.click();
}

test("The open form keeps private details out of the browser’s memory", async ({
  page,
}) => {
  await page.goto("/contact");
  test.skip(await closed(page).isVisible(), "The form is closed");
  await choose(page);
  await page.getByLabel("Company or project", { exact: true }).fill("Test Ltd");
  await page
    .getByLabel("Email for our answer", { exact: true })
    .fill("a@example.com");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const review = page.locator(".review-details");
  for (const text of ["Ghana", "Peru", "Payouts", "Test Ltd", "a@example.com"])
    await expect(review).toContainText(text);
  const kept = await page.evaluate(() =>
    JSON.stringify({ ...sessionStorage, ...localStorage }),
  );
  expect(kept).toContain("ghana");
  expect(kept).not.toContain("a@example.com");
  expect(kept).not.toContain("Test Ltd");
});

test("The closed form asks for nothing personal and ends in a brief to keep", async ({
  page,
  context,
}) => {
  // Nobody can have sent a message while the form was closed.
  await page.goto("/contact?purpose=support");
  test.skip(!(await closed(page).isVisible()), "The form is open");
  await expect(
    page.getByRole("button", { name: "A message I sent before" }),
  ).toHaveCount(0);
  await choose(page);
  await expect(
    page.getByRole("heading", { name: "Your brief is ready." }),
  ).toBeFocused();
  const review = page.locator(".review-details");
  for (const text of ["Taking or sending payments", "Ghana, Peru", "Payouts"])
    await expect(review).toContainText(text);
  await expect(review).not.toContainText(/company|email/i);
  await expect(page.locator(".contact-main")).toContainText(
    "Nothing has been sent.",
  );
  await expect(
    page.getByRole("button", { name: "Send", exact: true }),
  ).toHaveCount(0);
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: /^Open the sheet/ }).click();
  const sheet = (await opened).locator(".scope-sheet");
  for (const text of ["What we need.", "Ghana", "Peru", "Payouts"])
    await expect(sheet).toContainText(text);
});

test("The choices follow to other pages until they are cleared", async ({
  page,
}) => {
  await page.goto("/contact");
  await choose(page);
  await page.goto("/payments/payouts");
  const slip = page.getByRole("complementary", { name: "Your payment brief" });
  await expect(slip).toContainText("2 markets / 1 product");
  await slip.getByRole("button", { name: "Remove Peru from brief" }).click();
  await expect(slip).toContainText("1 market / 1 product");
  await slip.getByRole("button", { name: "Clear brief" }).click();
  await expect(slip).toHaveCount(0);
});

test("Two quotes are compared on the visitor’s own figures", async ({
  page,
}) => {
  await page.goto("/resources/what-a-payment-costs");
  const total = (quote: string) =>
    page.getByRole("group", { name: quote }).locator(".quotes-total .num");
  // 3.5% of 2,000 payments of 45.00, against 1.9% + 0.40 + 1.50 + 15.00.
  await expect(total("Quote A")).toHaveText("3,150.00");
  await expect(total("Quote B")).toHaveText("3,080.00");
  await page.getByLabel("Average payment", { exact: true }).fill("10");
  await expect(total("Quote A")).toHaveText("700.00");
  await expect(page.locator(".quotes-verdict")).toContainText(
    "Quote A costs 1,050.00 less a month.",
  );
});

test("Every tool of the inner pages answers a click", async ({ page }) => {
  await page.goto("/developers/payment-lifecycle");
  const life = page.locator(".life");
  await expect(life.getByRole("heading", { level: 3 })).toHaveText("Unknown");
  await life.getByRole("button", { name: "Paid", exact: true }).click();
  await expect(life.getByRole("heading", { level: 3 })).toHaveText("Paid");

  await page.goto("/resources/before-the-first-payment");
  const count = page.locator(".checklist-count .num");
  await expect(count).toHaveText("0");
  await page.locator(".checkline").first().click();
  await expect(count).toHaveText("1");

  await page.goto("/developers");
  const talk = page.getByRole("group", { name: "What happens" });
  const story = page.locator(".exchange-line");
  const before = await story.innerText();
  await talk.getByRole("button").last().click();
  await expect(story).not.toHaveText(before);

  await page.goto("/payments");
  const desk = page.getByRole("region", { name: "This morning" });
  const all = await desk.locator("ul > li").count();
  await desk.getByRole("button", { name: "Unknown", exact: true }).click();
  expect(await desk.locator("ul > li").count()).toBeLessThan(all);

  await page.goto("/payments/when-it-goes-wrong");
  const trouble = page
    .locator(".cases-sheet")
    .getByRole("heading", { level: 3 });
  await expect(trouble).toHaveText("The reply never came");
  await page.getByRole("button", { name: "The processor is down" }).click();
  await expect(trouble).toHaveText("The processor is down");
});

test("The logo of a light page is there before the page is", async ({
  page,
}) => {
  await page.goto("/");
  const light = page.locator(".site-header .wordmark .on-light");
  await expect(light).toBeHidden();
  await expect
    .poll(() => light.evaluate((logo: HTMLImageElement) => logo.naturalWidth))
    .toBeGreaterThan(0);
});

test("Mobile drawer is modal and returns keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("Only the listed markets are published", async ({ page }) => {
  for (const path of ["/markets/india", "/markets/kenya", "/markets/asia"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This page left the rail.",
    );
  }
  for (const path of ["/markets/africa", "/markets/latam"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/markets$/);
  }
  // The study of the first Manta is a tool: once the site is open it is gone.
  const robots = await (await page.request.get("/robots.txt")).text();
  const study = await page.request.get("/preview/manta");
  expect(study.status()).toBe(/^Disallow: \/$/m.test(robots) ? 200 : 404);
});

test("The guide for Peru is in Spanish, and the page says so", async ({
  page,
  request,
}) => {
  const guide = "/resources/medios-de-pago-apuestas-peru";
  // In the file itself, before any script runs.
  for (const [path, lang] of [
    [guide, "es-PE"],
    ["/resources/betting-payments-ghana", "en"],
  ])
    expect(await (await request.get(path)).text()).toMatch(
      new RegExp(`<html[^>]* lang="${lang}"`),
    );

  // And after a link, when only the inside of the page is changed.
  const html = page.locator("html");
  await page.goto("/markets/peru");
  await expect(html).toHaveAttribute("lang", "en");
  await page.getByRole("link", { name: "in Spanish" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pagos para apuestas en el Perú.",
  );
  await expect(html).toHaveAttribute("lang", "es-PE");
  // The menu and the footer stay in English and have to say that.
  for (const part of [".skip-link", ".site-header", ".site-footer"])
    await expect(page.locator(part)).toHaveAttribute("lang", "en");
  // None of the fixed words around a guide is left in English.
  const main = page.locator("main");
  await expect(main).toContainText("Actualizado el 29 de diciembre de 2026");
  expect(await main.innerText()).not.toMatch(
    /Updated on|Read next|Check us|Straight answers|no date on|about itself|legal or tax/i,
  );
  expect(
    await main.evaluate((node) =>
      [...node.querySelectorAll("[aria-label]")]
        .map((part) => part.getAttribute("aria-label")!)
        .filter((name) => !/^Fuente \d+$/.test(name)),
    ),
  ).toEqual(["Ruta de navegación", "En esta página"]);
  // The next guide is an English one again, and the page follows.
  await expect(page.locator(".next-read strong")).toHaveAttribute("lang", "en");
  await page.locator(".next-read").click();
  await expect(html).toHaveAttribute("lang", "en");
});

test("Unaccepted confirmation never reports success", async ({ page }) => {
  await page.goto("/contact/confirmation");
  await expect(
    page.getByRole("heading", { name: "There is no message to show." }),
  ).toBeVisible();
});
