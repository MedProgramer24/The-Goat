import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import en from "../../src/messages/en.json" with { type: "json" };

/**
 * The world's HTML panels. Every address renders its own real content on the
 * server; these checks hold in the 3D world, the readable layout and without JS.
 */
const PAGES = [
  "/en",
  "/en/about",
  "/en/clubs/sporting-cp",
  "/en/clubs/manchester-united",
  "/en/matches/placeholder-sporting-cp-1",
];

test.describe("world panels (placeholder content)", () => {
  test("the tunnel lists all five doors in career order", async ({ page }) => {
    await page.goto("/en?3d=off");
    const doors = page.getByRole("navigation", { name: en.World.tunnel.doorsLabel }).locator("li");
    await expect(doors).toHaveCount(5);
    await expect(doors.locator(".door-hotspot-name")).toHaveText([
      "Sporting CP",
      "Manchester United",
      "Real Madrid",
      "Juventus",
      "Al Nassr",
    ]);
    // Built rooms are links; the others say so instead of linking anywhere.
    const links = doors.getByRole("link");
    await expect(links).toHaveCount(2);
    expect(await links.nth(0).getAttribute("href")).toBe("/en/clubs/sporting-cp");
    expect(await links.nth(1).getAttribute("href")).toBe("/en/clubs/manchester-united");
    await expect(doors.filter({ hasText: en.World.tunnel.inPreparation })).toHaveCount(3);
  });

  test("the tunnel gallery: 29 exhibits, each an approved photograph with its credit", async ({
    page,
  }) => {
    await page.goto("/en?3d=off");
    const gallery = page.getByRole("region", { name: en.World.gallery.heading });
    await expect(gallery.locator("[data-exhibit-link]")).toHaveCount(29);
    await expect(gallery.locator("[data-exhibit-panel]")).toHaveCount(29);

    // Every photograph is a local, approved file with alt text, credit, licence and source links.
    const photos = gallery.locator("[data-exhibit-panel] img");
    await expect(photos).toHaveCount(29);
    for (const img of await photos.all()) {
      expect(await img.getAttribute("src")).toMatch(/^\/gallery\/ch\d-\d\.jpg$/);
      expect((await img.getAttribute("alt"))?.length).toBeGreaterThan(10);
      const panel = img.locator("xpath=ancestor::section[@data-exhibit-panel]");
      await expect(panel.locator('a[rel~="license"]')).toHaveAttribute(
        "href",
        // Creative Commons licences, or Wikimedia Commons' attribution-only licence.
        /^https:\/\/(creativecommons\.org\/licenses\/|commons\.wikimedia\.org\/wiki\/Template:Attribution$)/,
      );
      await expect(
        panel.getByRole("link", { name: en.World.gallery.panel.sourceLink }),
      ).toHaveAttribute("href", /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      await expect(panel.locator("figcaption")).toContainText("via Wikimedia Commons");
    }

    // No frame is left as a placeholder.
    await expect(gallery.locator("[data-exhibit-panel]:not(:has(img))")).toHaveCount(0);
    await expect(gallery).not.toContainText(en.World.gallery.placeholderTitle);
    await expect(gallery.locator("picture, video")).toHaveCount(0);
  });

  test("a door leads into its room", async ({ page }) => {
    await page.goto("/en?3d=off");
    await page
      .getByRole("navigation", { name: en.World.tunnel.doorsLabel })
      .getByRole("link", { name: /Sporting CP/ })
      .click();
    await expect(page).toHaveURL(/\/en\/clubs\/sporting-cp(\?|$)/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sporting CP dressing room");
  });

  test("the Sporting room has six stations with panels", async ({ page }) => {
    await page.goto("/en/clubs/sporting-cp?3d=off");
    const stations = page
      .getByRole("list", { name: en.World.room.stationsLabel })
      .getByRole("link");
    await expect(stations).toHaveText(Object.values(en.World.room.stations));
    for (const id of ["chapter", "seasons", "stats", "matches", "match"]) {
      await expect(page.locator(`[data-station-panel="${id}"]`)).toBeVisible();
    }
  });

  test("the United room has an era switch for both chapters", async ({ page }) => {
    await page.goto("/en/clubs/manchester-united?3d=off");
    const eras = page.getByRole("navigation", { name: en.World.room.eraSwitch }).getByRole("link");
    await expect(eras).toHaveCount(2);
    await expect(page.locator("#era-2")).toBeVisible();
    await expect(page.locator("#era-5")).toBeVisible();
  });

  test("a ticket on the match wall opens the match display", async ({ page }) => {
    await page.goto("/en/clubs/sporting-cp?3d=off");
    await page.locator("[data-station-panel=matches] .ticket").first().click();
    await expect(page).toHaveURL(/\/en\/matches\/placeholder-sporting-cp-1$/);
    const panel = page.locator("[data-station-panel=match]");
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Placeholder match 1");
    await expect(panel.getByRole("heading", { name: en.StyleLab.programme.title })).toBeVisible();
  });

  test("unknown places and rooms not yet built return 404", async ({ request }) => {
    for (const path of [
      "/en/clubs/not-a-club",
      "/en/clubs/real-madrid",
      "/en/matches/not-a-match",
      "/en/matches/placeholder-juventus-1",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  for (const path of PAGES) {
    test(`${path}: no invented years, disclaimer present`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      // No year has been verified yet, so none may appear anywhere in the page's content,
      // visible or hidden, including alt text. Script data is excluded: it carries the photo
      // source links (Commons file names contain dates), which are never displayed.
      const text = await page.locator("body").evaluate((b) => {
        const c = b.cloneNode(true) as HTMLElement;
        c.querySelectorAll("script, style, template").forEach((n) => n.remove());
        const alts = [...c.querySelectorAll("img")].map((i) => i.alt).join(" ");
        return `${c.textContent ?? ""} ${alts}`;
      });
      expect(text).not.toMatch(/\b(19|20)\d{2}\b/);
      await expect(page.getByRole("contentinfo")).toContainText(en.Footer.disclaimer);
    });

    test(`${path}: no serious or critical axe violations`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === "chromium-no-js", "axe needs JavaScript");
      // The tunnel page carries 29 photo panels; axe needs longer on software WebGL.
      test.setTimeout(60_000);
      await page.goto(path);
      if (path === "/en") await page.getByRole("button", { name: en.World.loader.enter }).click();
      await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
    });
  }
});
