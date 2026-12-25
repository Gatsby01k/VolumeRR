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
    for (const width of [320, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        `at ${width}px`,
      ).toBeLessThanOrEqual(1);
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
