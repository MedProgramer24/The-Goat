import AxeBuilder from "@axe-core/playwright";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import en from "../../src/messages/en.json" with { type: "json" };

const manifest = JSON.parse(readFileSync("public/fonts/MANIFEST.json", "utf8")) as {
  families: { files: { path: string; sha256: string }[] }[];
};

test.describe("style lab (M3, placeholder content)", () => {
  test("renders at /en/style-lab with its heading and noindex", async ({ page }) => {
    const res = await page.goto("/en/style-lab");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.StyleLab.heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("timeline works without JavaScript: ordinary links to existing targets", async ({
    page,
  }) => {
    await page.goto("/en/style-lab");
    const nav = page.getByRole("navigation", { name: en.StyleLab.timeline.navLabel });
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(6);
    for (const link of await links.all()) {
      const href = await link.getAttribute("href");
      expect(href).toMatch(/^#sl-chapter-\d$/);
      await expect(page.locator(href!)).toHaveCount(1);
    }
    await expect(nav.locator('[aria-current="step"]')).toHaveCount(1);
    await links.nth(2).click();
    expect(new URL(page.url()).hash).toBe("#sl-chapter-3");
  });

  test("decorative floor strip is hidden from assistive technology", async ({ page }) => {
    await page.goto("/en/style-lab");
    await expect(page.locator(".sl-floor")).toHaveAttribute("aria-hidden", "true");
  });

  test("evidence states pair an icon with a visible text label", async ({ page }) => {
    await page.goto("/en/style-lab");
    const ev = en.StyleLab.evidence;
    for (const label of [ev.verified, ev.corroborated, ev.single, ev.disputed, ev.notRecorded]) {
      await expect(page.locator(".sl-badge", { hasText: label }).first()).toBeVisible();
    }
  });

  test("Arabic specimen is marked lang=ar dir=rtl", async ({ page }) => {
    await page.goto("/en/style-lab");
    const ar = page.locator('[lang="ar"][dir="rtl"]');
    await expect(ar).toContainText(en.StyleLab.type.arabicDisplay);
  });

  test("Arabic display and text use the Arabic font stacks", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "chromium-no-js", "computed style needs JavaScript");
    await page.goto("/en/style-lab");
    const display = await page
      .locator(".sl-ar-display")
      .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(display).toMatch(/^"?Noto Kufi Arabic"?/);
    const text = await page
      .locator('[lang="ar"][dir="rtl"] p:not(.sl-ar-display):not(.sl-ar-digits)')
      .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(text).toMatch(/^"?IBM Plex Sans Arabic"?/);
  });

  test("self-hosted fonts are served byte-identical to the manifest", async ({ request }) => {
    for (const file of manifest.families.flatMap((f) => f.files)) {
      const res = await request.get(`/fonts/${file.path}`);
      expect(res.status(), file.path).toBe(200);
      const hash = createHash("sha256")
        .update(await res.body())
        .digest("hex");
      expect(hash, file.path).toBe(file.sha256);
    }
  });

  test("is not listed in the sitemap", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).not.toContain("style-lab");
  });

  test("has no serious or critical axe violations", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "chromium-no-js", "axe needs JavaScript");
    await page.goto("/en/style-lab");
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });
});
