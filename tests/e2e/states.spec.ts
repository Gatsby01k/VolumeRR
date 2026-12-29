import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// What only appears after a click has to be as readable as the page itself.
const press = (name: string) => (page: Page) =>
  page.getByRole("button", { name, exact: true }).first().click();
const pick = (page: Page, name: string) =>
  page.locator(".pick", { hasText: name }).click();
const filled = async (page: Page) => {
  await pick(page, "Ghana");
  await press("Continue")(page);
  await pick(page, "Payouts");
  await press("Continue")(page);
  // Only an open form asks who we answer.
  await expect(page.locator("#company, .review-details")).toBeVisible();
  if (!(await page.locator("#company").isVisible())) return;
  await page.locator("#company").fill("Example Company");
  await page.locator("#email").fill("person@example.com");
  await press("Continue")(page);
};

const states: {
  name: string;
  path: string;
  width?: number;
  act: (page: Page) => Promise<unknown>;
}[] = [
  {
    name: "menu on a phone",
    path: "/markets",
    width: 390,
    act: press("Open navigation menu"),
  },
  {
    name: "menu with sub-pages",
    path: "/payments",
    act: press("Open Payments menu"),
  },
  {
    name: "motion settings",
    path: "/company",
    act: press("Motion preferences"),
  },
  {
    name: "cookie settings",
    path: "/trust",
    width: 390,
    act: press("Cookie preferences"),
  },
  { name: "mistakes in the form", path: "/contact", act: press("Continue") },
  {
    name: "second step on a phone",
    path: "/contact",
    width: 390,
    act: async (page) => {
      await pick(page, "Ghana");
      await press("Continue")(page);
    },
  },
  { name: "check before sending", path: "/contact", act: filled },
  {
    name: "the brief on the bottom edge",
    path: "/contact",
    act: async (page) => {
      await filled(page);
      await page.goto("/trust");
      await expect(page.locator(".brief-rail")).toBeVisible();
    },
  },
  {
    name: "a declined payment and a refused payout",
    path: "/",
    act: async (page) => {
      await page.locator(".phone").getByText("Decline").click();
      await press("Send it again")(page);
    },
  },
  {
    name: "a no from the eligibility check",
    path: "/industries/igaming",
    act: async (page) => {
      await press("Ghana")(page);
      await press("No")(page);
    },
  },
  {
    name: "open answers",
    path: "/payments/pay-ins",
    act: async (page) => {
      for (const row of await page.locator("details > summary").all())
        await row.click();
    },
  },
  {
    name: "a printed brief",
    path: "/brief/sheet?markets=ghana%2Cperu&flows=pay-ins",
    act: async () => {},
  },
];

for (const { name, path, width = 1440, act } of states)
  test(`Accessible when open: ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await act(page);
    await page.waitForTimeout(700);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(
      audit.violations.map(({ id, nodes }) => ({
        id,
        at: nodes.map((node) => node.target.join(" ")),
      })),
    ).toEqual([]);
  });

test("The keyboard on its way back up never stands on a covered link", async ({
  page,
}) => {
  // The sheets about methods slide over one another.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/payments/methods");
  const links = page.locator(".method a");
  const count = await links.count();
  expect(count).toBeGreaterThan(10);
  await links.last().focus();
  for (let i = 1; i < count; i++) {
    await page.keyboard.press("Shift+Tab");
    await expect(links.nth(count - 1 - i)).toBeFocused();
    expect(
      await page.evaluate(() => {
        const link = document.activeElement!;
        const box = link.getBoundingClientRect();
        const above = document.elementFromPoint(
          box.x + box.width / 2,
          box.y + box.height / 2,
        );
        return link.contains(above);
      }),
      `link ${count - i} of ${count}`,
    ).toBe(true);
  }
});
