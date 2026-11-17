import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import en from "../../src/messages/en.json" with { type: "json" };

test.describe("the tunnel address (/en)", () => {
  test("serves English with correct language and direction", async ({ page }) => {
    await page.goto("/en");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("lang", "en");
    await expect(html).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.World.tunnel.title);
  });

  test("shows the fan-project disclaimer", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("contentinfo")).toContainText(en.Footer.disclaimer);
  });

  test("is not indexable during private development", async ({ page, request }) => {
    await page.goto("/en");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toMatch(/Disallow: \//);
  });

  test("has a skip link to the main content", async ({ page }) => {
    await page.goto("/en");
    const skip = page.getByRole("link", { name: en.Layout.skipToContent });
    await expect(skip).toHaveAttribute("href", "#main");
    await expect(page.locator("main#main")).toHaveCount(1);
  });

  test("has no serious or critical axe violations", async ({ page }, testInfo) => {
    // axe runs as an injected script, which cannot execute with JavaScript disabled.
    test.skip(testInfo.project.name === "chromium-no-js", "axe needs JavaScript");
    // The tunnel page carries the gallery panels and every club record; axe needs longer.
    test.setTimeout(60_000);
    await page.goto("/en");
    await page.getByRole("button", { name: en.World.loader.enter }).click();
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });
});
