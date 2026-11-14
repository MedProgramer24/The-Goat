import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import en from "../../src/messages/en.json" with { type: "json" };

const CLUBS = ["sporting-cp", "manchester-united", "real-madrid", "juventus", "al-nassr"];
const PAGES = [
  "/en",
  "/en/about",
  ...CLUBS.map((c) => `/en/clubs/${c}`),
  "/en/matches/placeholder-sporting-cp-1",
];

test.describe("site pages (placeholder content)", () => {
  test("home shows five doors and a six-chapter timeline of ordinary links", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".door-card")).toHaveCount(5);
    const nav = page.getByRole("navigation", { name: en.Home.timelineLabel });
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(6);
    const hrefs = await Promise.all((await links.all()).map((l) => l.getAttribute("href")));
    expect(hrefs).toEqual([
      "/en/clubs/sporting-cp",
      "/en/clubs/manchester-united#era-2",
      "/en/clubs/real-madrid",
      "/en/clubs/juventus",
      "/en/clubs/manchester-united#era-5",
      "/en/clubs/al-nassr",
    ]);
  });

  test("a door leads to its club page (works without JavaScript)", async ({ page }) => {
    await page.goto("/en");
    await page
      .getByRole("link", { name: /Real Madrid/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/en\/clubs\/real-madrid$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Real Madrid");
  });

  test("the returning club has two era sections reachable by anchor links", async ({ page }) => {
    await page.goto("/en/clubs/manchester-united");
    const eras = page.getByRole("navigation", { name: en.Club.eraNav }).getByRole("link");
    await expect(eras).toHaveCount(2);
    await expect(page.locator("#era-2")).toHaveCount(1);
    await expect(page.locator("#era-5")).toHaveCount(1);
  });

  test("club page links to its placeholder match pages", async ({ page }) => {
    await page.goto("/en/clubs/juventus");
    await page.locator(".match-list a").first().click();
    await expect(page).toHaveURL(/\/en\/matches\/placeholder-juventus-1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.Match.heading);
  });

  test("unknown club and match slugs return 404", async ({ request }) => {
    expect((await request.get("/en/clubs/not-a-club")).status()).toBe(404);
    expect((await request.get("/en/matches/not-a-match")).status()).toBe(404);
  });

  for (const path of PAGES) {
    test(`${path}: no invented years, disclaimer present`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      const text = await page.locator("body").innerText();
      // No year has been verified yet, so none may appear as content.
      expect(text).not.toMatch(/\b(19|20)\d{2}\b/);
      await expect(page.getByRole("contentinfo")).toContainText(en.Footer.disclaimer);
    });

    test(`${path}: no serious or critical axe violations`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === "chromium-no-js", "axe needs JavaScript");
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  }
});
