import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { routes } from "../../lib/content";

const open = routes.filter(
  (route) =>
    route.readiness !== "reserved" &&
    route.id !== "not_found" &&
    !route.path.includes("["),
);
for (const { path } of [...open, { path: "/contact/basic" }])
  test(`Accessible and free of sideways scrolling: ${path}`, async ({
    page,
  }) => {
    const wrong: string[] = [];
    page.on("pageerror", (error) => wrong.push(error.message));
    page.on("response", (answer) => {
      if (answer.status() >= 400 && !answer.url().includes("/api/"))
        wrong.push(`${answer.status()} ${answer.url()}`);
    });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 360, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        `at ${width}px`,
      ).toBeLessThanOrEqual(1);
      // A page clips what is too wide instead of scrolling, so a long word in
      // a heading has to be looked for.
      expect(
        await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main :is(h1, h2, h3)")]
            .filter((node) => node.offsetParent && !node.matches(".sr-only"))
            .filter((node) => {
              const range = document.createRange();
              range.selectNodeContents(node);
              return [...range.getClientRects()].some(
                (line) => line.right > innerWidth,
              );
            })
            .map((node) => node.textContent),
        ),
        `headings cut off at ${width}px`,
      ).toEqual([]);
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const audit = await new AxeBuilder({ page })
        .withTags([
          "wcag2a",
          "wcag2aa",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ])
        .analyze();
      expect(
        audit.violations.map(({ id, nodes }) => ({
          id,
          at: nodes.map((node) => node.target.join(" ")),
        })),
        `at ${width}px`,
      ).toEqual([]);
    }
    expect(wrong).toEqual([]);
  });
