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
  "/en/matches/2002-10-07-sporting-cp-moreirense",
];

test.describe("world panels (placeholder content)", () => {
  test("the tunnel lists all six chapter doors in career order, then the Hall of Trophies", async ({
    page,
  }) => {
    await page.goto("/en?3d=off");
    // The doors themselves (their records contain lists of their own).
    const doors = page
      .getByRole("navigation", { name: en.World.tunnel.doorsLabel })
      .locator(":scope > ol > li");
    await expect(doors).toHaveCount(7);
    await expect(doors.locator(".door-hotspot-name")).toHaveText([
      "Sporting CP",
      "Manchester United",
      "Real Madrid",
      "Juventus",
      "Al Nassr",
      "Portugal",
      en.Home.hallDoor,
    ]);
    // Built rooms are links; the others say so instead of linking anywhere (their record
    // sections hold source links, which are not door links).
    const links = doors.locator(":scope > a.door-hotspot-body");
    await expect(links).toHaveCount(7);
    expect(await links.nth(5).getAttribute("href")).toBe("/en/clubs/portugal");
    expect(await links.nth(6).getAttribute("href")).toBe("/en/hall");
    await expect(doors.locator(":scope > div.door-hotspot-body")).toHaveCount(0);
    expect(await links.nth(0).getAttribute("href")).toBe("/en/clubs/sporting-cp");
    expect(await links.nth(1).getAttribute("href")).toBe("/en/clubs/manchester-united");
    expect(await links.nth(2).getAttribute("href")).toBe("/en/clubs/real-madrid");
    expect(await links.nth(3).getAttribute("href")).toBe("/en/clubs/juventus");
    expect(await links.nth(4).getAttribute("href")).toBe("/en/clubs/al-nassr");
    await expect(doors.filter({ hasText: en.World.tunnel.inPreparation })).toHaveCount(0);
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

  test("the Hall of Trophies: the statue, six vitrines and the awards, each with its panel", async ({
    page,
  }) => {
    await page.goto("/en/hall?3d=off");
    await expect(page.locator("h1")).toHaveText(en.World.hall.heading);
    const s = en.World.room.stations;
    await expect(
      page.getByRole("list", { name: en.World.room.stationsLabel }).getByRole("link"),
    ).toHaveText([
      s.statue,
      s["trophies-sporting-cp"],
      s["trophies-manchester-united"],
      s["trophies-real-madrid"],
      s["trophies-juventus"],
      s["trophies-al-nassr"],
      s["trophies-portugal"],
      s.awards,
      s.exit,
    ]);
    await expect(page.locator(".world-lead").first()).toContainText("35 team titles");
    const real = page.locator('[data-station-panel="trophies-real-madrid"]');
    await expect(real).toContainText("15 titles");
    await expect(real).toContainText("2013–14, 2015–16, 2016–17, 2017–18");
    await expect(page.locator('[data-station-panel="awards"]')).toContainText(
      "2008, 2013, 2014, 2016, 2017",
    );
  });

  test("the Sporting room has six stations with panels", async ({ page }) => {
    await page.goto("/en/clubs/sporting-cp?3d=off");
    const stations = page
      .getByRole("list", { name: en.World.room.stationsLabel })
      .getByRole("link");
    // The six common stations (Portugal's honours vitrine and the Hall of Trophies' own are elsewhere).
    const s = en.World.room.stations;
    await expect(stations).toHaveText([s.chapter, s.seasons, s.stats, s.matches, s.match, s.exit]);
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
    await expect(page).toHaveURL(/\/en\/matches\/2002-10-07-sporting-cp-moreirense$/);
    const panel = page.getByRole("region", { name: "Sporting CP 3–0 Moreirense" });
    await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Sporting CP 3–0 Moreirense");
    await expect(panel).toContainText("Two goals");
  });

  test("a scoring match lists its goal videos with credits; the player loads only on Play", async ({
    page,
  }, testInfo) => {
    await page.goto("/en/matches/2002-10-26-boavista-sporting-cp?3d=off");
    const section = page.getByRole("region", { name: en.World.goals.heading });
    await expect(section).toContainText("uploaded by Cronologia CR7");
    await expect(section.getByRole("link", { name: en.World.goals.watch })).toHaveAttribute(
      "href",
      "https://www.youtube.com/watch?v=UkVP1gO9VQw",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    if (testInfo.project.name === "chromium-no-js") return; // the link above is the no-JS path
    await section.getByRole("button", { name: /Play: Winning goal/ }).click();
    await expect(section.locator("iframe")).toHaveAttribute(
      "src",
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/UkVP1gO9VQw\?/,
    );
  });

  test("the match wall panel holds the complete archive; every match opens on the match display", async ({
    page,
  }, testInfo) => {
    await page.goto("/en/clubs/real-madrid?3d=off");
    const archive = page.locator("[data-station-panel=matches] [data-archive]");
    // The featured tickets stay, and the archive follows them.
    await expect(page.locator("[data-station-panel=matches] .ticket")).toHaveCount(8);
    await expect(archive.getByRole("heading", { name: en.World.archive.heading })).toBeVisible();
    await expect(archive.locator("details[data-season]")).toHaveCount(9);
    await expect(archive.locator("a.archive-row")).toHaveCount(275); // 274 + the disputed 2010 goal
    await expect(archive.locator("a.archive-row[data-featured]")).toHaveCount(8);
    // Wikipedia-only matches say so; official cross-checks name the organiser.
    const row = archive.locator('a[href="/en/matches/2014-09-20-real-madrid-deportivo-la-coruna"]');
    await expect(row).toContainText("Single source · Wikipedia");
    await expect(
      archive.locator('a[href="/en/matches/2014-03-18-real-madrid-schalke-04"]'),
    ).toContainText("Cross-checked · UEFA + Wikipedia");
    if (testInfo.project.name !== "chromium-no-js") {
      // The filter narrows the list in place.
      await archive.locator("details[data-season]").first().locator("summary").click();
      await archive.getByLabel(en.World.archive.filterCompetition).selectOption("Copa del Rey");
      await expect(archive.locator(".archive-shown")).toHaveText("16 matches shown");
      await archive.getByLabel(en.World.archive.filterCompetition).selectOption("");
      await archive.getByLabel(en.World.archive.filterSeason).selectOption("2014–15");
    } else {
      await archive.locator('details[data-season="2014–15"] summary').click();
    }
    await row.click();
    // Archive rows are not prefetched (hundreds per panel), so allow for a fetch on click.
    await expect(page).toHaveURL(/\/en\/matches\/2014-09-20-real-madrid-deportivo-la-coruna$/, {
      timeout: 15000,
    });
    const panel = page.getByRole("region", { name: "Deportivo La Coruña 2–8 Real Madrid" });
    await expect(panel).toContainText("Single source · Wikipedia (unknown lineage)");
    await expect(panel).toContainText("79'");
    // Since the quick pass (2026-11-24) the match has one highlights video.
    await expect(panel.locator(".goal-credits li")).toHaveCount(1);
    await expect(panel.locator(".goal-credits li")).toContainText("Match highlights");
  });

  test("a disputed goal minute shows both sources' values", async ({ page }) => {
    await page.goto("/en/matches/2007-09-29-manchester-united-birmingham-city?3d=off");
    const goal = page
      .locator("[data-station-panel=match] .fact-list > div")
      .filter({ has: page.locator("dt", { hasText: /^Goal$/ }) });
    await expect(goal).toContainText(en.World.evidence.ongoing);
    await expect(goal.locator(".fact-claim")).toHaveText([/52'/, /51'/]);
  });

  test("archive goal videos: match videos start at the verified goal; clips start at the beginning", async ({
    page,
  }, testInfo) => {
    // Xerez 0–3 Real Madrid, 2010: one match video for both goals, each from its own moment.
    await page.goto("/en/matches/2010-02-13-real-madrid-xerez?3d=off");
    const section = page.getByRole("region", { name: en.World.goals.heading });
    const credits = section.locator(".goal-credits li");
    await expect(credits).toHaveCount(2);
    await expect(credits.nth(0)).toContainText("Match video, from 7:45");
    await expect(credits.nth(1)).toContainText("Match video, from 8:42");
    await expect(credits.nth(1).getByRole("link", { name: en.World.goals.watch })).toHaveAttribute(
      "href",
      "https://www.youtube.com/watch?v=_Wkwk53fFD0&t=522s",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    if (testInfo.project.name !== "chromium-no-js") {
      await section.getByRole("button", { name: /Goal 2, 71'/ }).click();
      await expect(section.locator("iframe")).toHaveAttribute(
        "src",
        /\/embed\/_Wkwk53fFD0\?.*&start=522$/,
      );
    }

    // Lyon 2010: a goal clip, played from its start.
    await page.goto("/en/matches/2010-03-10-real-madrid-lyon?3d=off");
    const clip = page.getByRole("region", { name: en.World.goals.heading });
    await expect(clip.locator(".goal-credits li")).toContainText("Goal clip");
    if (testInfo.project.name !== "chromium-no-js") {
      await clip.getByRole("button", { name: /Play: Goal 1, 6'/ }).click();
      await expect(clip.locator("iframe")).toHaveAttribute(
        "src",
        /\/embed\/HU2pMjo6oJQ\?[^&]*&rel=0&playsinline=1$/,
      );
    }

    // Mallorca 1–4 Real Madrid: a video for one of his three goals; the others stay listed.
    await page.goto("/en/matches/2010-05-05-real-madrid-mallorca?3d=off");
    await expect(page.locator("[data-station-panel=match]")).toContainText(en.World.goals.partial);
    await expect(page.locator(".goal-credits li")).toHaveCount(1);

    // A match whose goal uploads are all blocked from embedding: since the quick pass it has one
    // match highlights video instead (labelled as such), and no goal-by-goal entries.
    await page.goto("/en/matches/2010-01-24-real-madrid-malaga?3d=off");
    await expect(page.locator(".goal-credits li")).toHaveCount(1);
    await expect(page.locator(".goal-credits li")).toContainText("Match highlights");

    // Featured matches keep their videos exactly as before (no kind labels).
    await page.goto("/en/matches/2018-04-03-juventus-real-madrid?3d=off");
    await expect(page.locator(".goal-credits li")).not.toHaveCount(0);
    await expect(page.locator(".goal-player-kind")).toHaveCount(0);
  });

  test("Juventus: eight featured matches, the full archive, verified goal videos", async ({
    page,
  }) => {
    await page.goto("/en/clubs/juventus?3d=off");
    const wall = page.locator("[data-station-panel=matches]");
    await expect(wall.locator(".ticket")).toHaveCount(8);
    await expect(wall.locator("a.archive-row")).toHaveCount(75);
    await expect(wall.locator("a.archive-row[data-featured]")).toHaveCount(8);
    // The hat-trick against Atlético: three goals, each from its own moment in one video.
    await page.goto("/en/matches/2019-03-12-juventus-atletico-madrid?3d=off");
    const credits = page.locator(".goal-credits li");
    await expect(credits).toHaveCount(3);
    await expect(credits.nth(0)).toContainText("Match video, from 1:48");
    await expect(credits.nth(2)).toContainText("Match video, from 5:18");
    await expect(page.locator("[data-station-panel=match]")).toContainText("Hat-trick");
  });

  test("Al Nassr: eight featured matches, the full archive, verified goal videos", async ({
    page,
  }) => {
    await page.goto("/en/clubs/al-nassr?3d=off");
    const wall = page.locator("[data-station-panel=matches]");
    await expect(wall.locator(".ticket")).toHaveCount(8);
    await expect(wall.locator("a.archive-row[data-featured]")).toHaveCount(8);
    // The 2023 final: both goals, each from its own moment in the club's video.
    await page.goto("/en/matches/2023-08-12-al-nassr-al-hilal?3d=off");
    const credits = page.locator(".goal-credits li");
    await expect(credits).toHaveCount(2);
    await expect(credits.nth(0)).toContainText("Match video, from 1:12");
    await expect(credits.nth(1)).toContainText("Match video, from 2:38");
  });

  test("Portugal: honours, 12 featured matches, all 96 scoring matches, friendlies labelled", async ({
    page,
  }) => {
    await page.goto("/en/clubs/portugal?3d=off");
    const honours = page.locator("[data-station-panel=honours]");
    await expect(honours.locator(".moment")).toHaveCount(3);
    await expect(honours).toContainText("UEFA EURO 2016");
    await expect(honours).toContainText("UEFA Nations League 2025");
    const wall = page.locator("[data-station-panel=matches]");
    await expect(wall.locator(".ticket")).toHaveCount(12);
    await expect(wall.locator("a.archive-row")).toHaveCount(96);
    await expect(wall.locator("a.archive-row[data-featured]")).toHaveCount(12);
    await expect(page.locator("[data-station-panel=stats]")).toContainText("Friendlies");
    // Goal 146: its verified video, credited to the uploader.
    await page.goto("/en/matches/2026-07-02-portugal-croatia?3d=off");
    await expect(page.locator(".goal-credits li")).toHaveCount(1);
    await expect(page.locator(".goal-credits li")).toContainText("The Football Edit");
    await expect(page.locator("[data-station-panel=match]")).toContainText(
      "Goal 146, his last for Portugal",
    );
    // A hat-trick: one video, each goal from its own moment in it.
    await page.goto("/en/matches/2013-09-06-portugal-northern-ireland?3d=off");
    const credits = page.locator(".goal-credits li");
    await expect(credits).toHaveCount(3);
    await expect(credits.nth(2)).toContainText("Match video, from 1:48");
    // An archive match with a minute UEFA's two sources disagree on: both values shown.
    await page.goto("/en/matches/2017-08-31-portugal-faroe-islands?3d=off");
    await expect(page.locator("[data-station-panel=match]")).toContainText("64' or 65'");
  });

  test("unknown places and rooms not yet built return 404", async ({ request }) => {
    for (const path of [
      "/en/clubs/not-a-club",
      "/en/matches/not-a-match",
      "/en/matches/placeholder-sporting-cp-1",
      // Matches without a goal of his are chapter moments, not match pages.
      "/en/matches/2002-08-14-sporting-cp-inter",
      "/en/matches/2014-ucl-final",
    ]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });

  for (const path of PAGES) {
    test(`${path}: every figure carries its evidence status and sources; disclaimer present`, async ({
      page,
    }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      // Owner rule (2026-11-16): figures come only from the sourced career record, each
      // with a status badge; nothing is left "pending verification" where data exists.
      await expect(page.locator("main")).not.toContainText("Years pending verification");
      const facts = page.locator("main [data-fact]");
      if (path !== "/en/about") expect(await facts.count()).toBeGreaterThan(0);
      // Read in one call (the tunnel page has dozens of figures and hundreds of source links).
      const report = await page.locator("main").evaluate((main) => ({
        facts: [...main.querySelectorAll("[data-fact]")].map((f) => ({
          status: f.getAttribute("data-status"),
          badges: f.querySelectorAll(":scope > .sl-badge").length,
        })),
        refs: [...main.querySelectorAll(".fact-refs a")].map((a) => {
          const id = a.getAttribute("href")!.slice(1);
          return { id, targets: main.ownerDocument.querySelectorAll(`[id="${id}"]`).length };
        }),
      }));
      for (const f of report.facts) {
        expect(f.badges).toBe(1);
        expect(["cross-checked", "single", "ongoing"]).toContain(f.status);
      }
      // Every source reference points at exactly one entry of a source list on the page.
      for (const r of report.refs) expect(r.targets, r.id).toBe(1);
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
