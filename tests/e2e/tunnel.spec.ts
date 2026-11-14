import { expect, test, type Page } from "@playwright/test";

/** M2 vertical slice: the 3D tunnel stage on the home page. JS-only (skipped without JS). */
test.describe("3D tunnel slice", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === "chromium-no-js", "3D needs JavaScript");
  });

  const progress = (page: Page) =>
    page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(".tunnel-stage")!;
      return -el.getBoundingClientRect().top / (el.offsetHeight - innerHeight);
    });

  test("activates 3D with an aria-hidden canvas and HTML door controls", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "3d");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(1);
    await expect(page.locator(".tunnel-canvas")).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator(".tunnel-chip")).toHaveCount(2);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("GOAT");
  });

  test("Sporting journey: approach → proximity → enter → club page → same door", async ({
    page,
  }) => {
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".tunnel-callout-name")).toHaveText("Sporting CP");
    const atDoor = await progress(page);

    await page.locator(".tunnel-callout").getByRole("button", { name: "Enter" }).click();
    await page.waitForURL(/\/en\/clubs\/sporting-cp$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sporting CP");

    await page.getByRole("link", { name: "Back to the tunnel" }).click();
    await page.waitForURL(/\/en\?door=sporting-cp$/);
    await expect.poll(async () => Math.abs((await progress(page)) - atDoor)).toBeLessThan(0.02);
    await page.waitForTimeout(1200); // nothing may move it afterwards
    expect(Math.abs((await progress(page)) - atDoor)).toBeLessThan(0.02);
  });

  test("'Walk the tunnel' starts the walk in 3D (first door)", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(1);
    await page.getByRole("link", { name: "Walk the tunnel" }).click();
    await expect(page.locator(".tunnel-callout-name")).toHaveText("Sporting CP");
  });

  test("2D mode: returning from a club shows that club's door card", async ({ page }) => {
    await page.goto("/en?3d=off&door=manchester-united");
    await expect(page.locator("#door-manchester-united")).toBeInViewport();
  });

  test("Manchester United shows two chapters and both era links", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const callout = page.locator(".tunnel-callout");
    await expect(callout.locator(".tunnel-callout-name")).toHaveText("Manchester United");
    await expect(callout).toContainText("Chapters 2 · 5");
    const eras = callout.getByRole("link");
    await expect(eras).toHaveCount(2);
    expect(await eras.nth(0).getAttribute("href")).toBe("/en/clubs/manchester-united#era-2");
    expect(await eras.nth(1).getAttribute("href")).toBe("/en/clubs/manchester-united#era-5");
  });

  test("Escape cancels an opening before the point of no return", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(1);
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".tunnel-callout-name")).toHaveText("Sporting CP");
    await page.locator(".tunnel-callout").getByRole("button", { name: "Enter" }).click();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1600);
    expect(new URL(page.url()).pathname).toBe("/en");
  });

  test("?3d=off falls back to the HTML home with every door available", async ({ page }) => {
    await page.goto("/en?3d=off");
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "2d");
    await expect(page.locator(".tunnel-stage canvas")).toHaveCount(0);
    await expect(page.locator(".door-card")).toHaveCount(5);
  });

  test("the 2D toggle persists across reloads and can be reversed", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("button", { name: "2D mode" }).click();
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "2d");
    await page.reload();
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "2d");
    await page.getByRole("button", { name: "3D tunnel" }).click();
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "3d");
  });

  test("reduced motion: no intro, 3D still available", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/en");
    await expect(page.locator(".tunnel-stage")).toHaveAttribute("data-mode", "3d");
    await expect(page.getByRole("button", { name: "Skip intro" })).toHaveCount(0);
    await ctx.close();
  });
});
