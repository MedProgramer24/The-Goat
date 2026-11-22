import { expect, test, type Page } from "@playwright/test";
import {
  CORRIDOR,
  ROOMS,
  doorBySlug,
  doorProgress,
  railZ,
} from "../../src/components/world/layout";
import en from "../../src/messages/en.json" with { type: "json" };

/**
 * The continuous 3D world: one persistent canvas, URL-driven places, camera
 * flights, Back/Forward, direct links, sound and the automatic readable layout.
 * Uses the ?perf=1 hook (window.__goatWorld) to read the world state and camera pose.
 */
type Snap = {
  location: { kind: string; info?: boolean; club?: string; match?: string | null };
  progress: number;
  station: string | null;
  nearDoor: string | null;
  travelling: boolean;
  flying: boolean;
  announce: string;
  yaw: number;
  exhibit: string | null;
  camera: { pos: number[]; look: number[] };
};
const snap = (page: Page) =>
  page.evaluate(() => (window as unknown as { __goatWorld: () => Snap }).__goatWorld());

async function open(page: Page, path: string) {
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}perf=1`);
  await expect(page.locator(".world-root")).toHaveAttribute("data-mode", "world");
  const enter = page.getByRole("button", { name: en.World.loader.enter });
  if (path.startsWith("/en") && !/clubs|matches|about/.test(path)) await enter.click();
  // First tunnel visit: the arrival portal opens and the camera flies through (a few seconds).
  await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
}
const near = (a: number[], b: number[], tol = 0.15) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < tol;

/** Waits until no flight is running and the camera has come to rest. */
async function settled(page: Page) {
  await expect
    .poll(
      async () => {
        const a = await snap(page);
        await page.waitForTimeout(300);
        const b = await snap(page);
        return !b.travelling && !b.flying && near(a.camera.pos, b.camera.pos, 0.002);
      },
      { timeout: 20_000 },
    )
    .toBe(true);
}

test.describe("the 3D world", () => {
  // Headless runs use software WebGL (~200 ms per frame on this laptop): allow time to settle.
  test.describe.configure({ timeout: 60_000 });
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === "chromium-no-js", "the 3D world needs JavaScript");
  });

  test("one persistent, aria-hidden canvas; a loader with the disclaimer; no 2D switch", async ({
    page,
  }) => {
    await page.goto("/en?perf=1");
    const loader = page.getByRole("dialog");
    await expect(loader).toContainText(en.Footer.disclaimer);
    await page.getByRole("button", { name: en.World.loader.enter }).click();
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(page.locator(".world-canvas")).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByRole("button", { name: /2D/ })).toHaveCount(0);

    // The same canvas element survives moving between places.
    await page.evaluate(
      () => ((document.querySelector("canvas") as unknown as { mark: number }).mark = 7),
    );
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor).toBe("sporting-cp");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/en\/clubs\/sporting-cp/);
    await settled(page);
    expect(
      await page.evaluate(
        () => (document.querySelector("canvas") as unknown as { mark: number }).mark,
      ),
    ).toBe(7);
  });

  test("arrival portal: real progress, opening on Enter, landing on the tunnel's first pose", async ({
    page,
  }) => {
    // Headless Chromium renders WebGL in software, where the portal is skipped by design:
    // force it here (expect slow frames; the sequence runs on wall-clock time).
    test.setTimeout(120_000);
    await page.goto("/en?perf=1&portal=on");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(en.Footer.disclaimer);
    const ring = page.getByRole("progressbar", { name: en.World.loader.progressLabel });
    await expect(ring).toBeVisible();
    // The button appears only when every loading stage has completed (100%).
    const enter = page.getByRole("button", { name: en.World.loader.enter });
    await expect(enter).toBeVisible({ timeout: 60_000 });
    await expect(ring).toHaveAttribute("aria-valuenow", "100", { timeout: 20_000 });
    const before = await snap(page);
    expect((before as unknown as { portal: string }).portal).toBe("arrival");
    // In the chamber, in front of the tunnel's entrance plane.
    expect(before.camera.pos[2]).toBeGreaterThan(CORRIDOR.zStart + 2);

    await enter.click();
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 60_000 });
    await settled(page);
    const after = await snap(page);
    expect((after as unknown as { portal: string }).portal).toBe("done");
    expect(near(after.camera.pos, [0, CORRIDOR.eye, railZ(0)], 0.02)).toBe(true);
    expect(after.progress).toBe(0);
    // The world's controls are back once the portal is done.
    await expect(page.getByRole("button", { name: en.World.hud.menu })).toBeVisible();
  });

  test("arrival portal does not return on later visits in the session", async ({ page }) => {
    await open(page, "/en");
    await page.reload();
    await expect(page.getByRole("button", { name: en.World.loader.enter })).toHaveCount(0);
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
    expect((await snap(page)) as unknown as { portal: string }).toMatchObject({ portal: "off" });
  });

  test("keyboard journey: door → room → stations → back to the same door", async ({ page }) => {
    await open(page, "/en");
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor).toBe("sporting-cp");
    await expect(page.locator('[data-anchor="door:sporting-cp"]')).toHaveAttribute(
      "data-near",
      "1",
    );

    await page.keyboard.press("Enter");
    await page.waitForURL(/\/en\/clubs\/sporting-cp\?perf=1$|\/en\/clubs\/sporting-cp$/);
    await settled(page);
    const s1 = await snap(page);
    expect(s1.location).toEqual({ kind: "room", club: "sporting-cp", match: null });
    expect(near(s1.camera.pos, ROOMS["sporting-cp"].idle.pos)).toBe(true);
    await expect(page.locator(".world-root")).toHaveAttribute("data-loc", "room");

    // A station hotspot is a real link: Tab to it and press Enter.
    await page.getByRole("link", { name: en.World.room.stations.seasons }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "seasons");
    await expect(page.locator('[data-station-panel="seasons"]:visible')).toBeVisible();
    await expect(page.locator('[data-station-panel="seasons"]:visible')).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "stats");

    await page.keyboard.press("Escape"); // closes the panel
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "");
    await page.keyboard.press("Escape"); // leaves the room
    await page.waitForURL(/\/en(\?perf=1)?$/);
    await settled(page);
    const s2 = await snap(page);
    expect(s2.location.kind).toBe("tunnel");
    expect(s2.progress).toBeCloseTo(doorProgress(doorBySlug("sporting-cp")!), 3);
    expect(s2.camera.pos[2]).toBeCloseTo(railZ(s2.progress), 1);
  });

  test("Back and Forward restore the tunnel position and the room", async ({ page }) => {
    await open(page, "/en");
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 500);
    await expect.poll(async () => (await snap(page)).progress).toBeGreaterThan(0.1);
    await page.waitForTimeout(900); // the pose is saved continuously
    const before = (await snap(page)).progress;

    await page.getByRole("button", { name: en.World.hud.menu }).click();
    await page
      .getByRole("navigation", { name: en.World.hud.menuHeading })
      .getByRole("link", { name: /Manchester United/ })
      .click();
    await page.waitForURL(/\/en\/clubs\/manchester-united$/);
    await settled(page);
    expect((await snap(page)).location.club).toBe("manchester-united");

    await page.goBack();
    await page.waitForURL(/\/en\?perf=1$/);
    await settled(page);
    await expect.poll(async () => (await snap(page)).progress).toBeCloseTo(before, 3);
    const back = await snap(page);
    expect(back.camera.pos[2]).toBeCloseTo(railZ(before), 1);

    await page.goForward();
    await page.waitForURL(/\/en\/clubs\/manchester-united$/);
    await settled(page);
    expect((await snap(page)).location).toEqual({
      kind: "room",
      club: "manchester-united",
      match: null,
    });
  });

  test("match: ticket → match display; Back closes it, Forward reopens it", async ({ page }) => {
    await open(page, "/en/clubs/sporting-cp");
    await page.getByRole("link", { name: en.World.room.stations.matches }).focus();
    await page.keyboard.press("Enter");
    const panel = page.locator('[data-station-panel="matches"]:visible');
    await expect(panel).toBeVisible();
    await panel.locator(".ticket").first().click();
    await page.waitForURL(/\/en\/matches\/2002-10-07-sporting-cp-moreirense$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "match");
    await expect(page.locator('[data-station-panel="match"]:visible')).toContainText(
      "Sporting CP 3–0 Moreirense",
    );

    await page.goBack();
    await page.waitForURL(/\/en\/clubs\/sporting-cp\?perf=1$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "matches");
    await page.goForward();
    await page.waitForURL(/\/en\/matches\/2002-10-07-sporting-cp-moreirense$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "match");
  });

  test("goal video: plays on the match TV only after Play; leaving the match silences it", async ({
    page,
  }) => {
    await page.goto("/en/matches/2002-10-07-sporting-cp-moreirense?perf=1");
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
    await settled(page);
    // The TV shows once the camera has arrived at the match display (slow software WebGL).
    const tv = page.locator(".goal-player-tv:not([data-hidden])");
    await expect(tv).toHaveCount(1, { timeout: 20_000 });
    // Nothing is loaded from YouTube before the visitor asks for it.
    await expect(page.locator("iframe")).toHaveCount(0);
    await tv.getByRole("button", { name: /Play: First goal/ }).click();
    await expect(tv.locator("iframe")).toHaveAttribute(
      "src",
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/7Qmiz-nboRo\?/,
    );
    await tv.getByRole("button", { name: "Both goals" }).click();
    await expect(tv.locator("iframe")).toHaveAttribute("src", /\/embed\/bn4Am4HZcMg\?/);
    // Leaving the match silences the video on the visitor's click, before the router hides
    // the page (which it keeps mounted for Back). Checked once, as soon as the address changed.
    await page
      .locator('[data-station-panel="match"]:visible')
      .getByRole("link", { name: en.World.room.matchClose })
      .click();
    await page.waitForURL(/\/en\/clubs\/sporting-cp/);
    const srcs = await page
      .locator("iframe")
      .evaluateAll((f) => f.map((x) => (x as HTMLIFrameElement).src));
    expect(srcs.filter((x) => x.includes("youtube"))).toEqual([]);
  });

  test("era switch: the highlight follows the chosen era, also after Back and Forward", async ({
    page,
  }) => {
    const current = () =>
      page.locator("[data-era-link]").evaluateAll((as) =>
        as
          .filter((a) => (a as HTMLElement).checkVisibility())
          .map((a) => `${a.getAttribute("data-era-link")}:${a.getAttribute("aria-current") ?? "-"}`)
          .join(" "),
      );
    const choose = async (n: 2 | 5) => {
      await page.locator(`[data-era-link="${n}"]`).filter({ visible: true }).click();
      await expect.poll(current).toBe(n === 5 ? "2:- 5:true" : "2:true 5:-");
    };
    await open(page, "/en/clubs/manchester-united");
    await page.getByRole("link", { name: en.World.room.stations.chapter }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "chapter");
    await choose(5);
    await choose(2);
    // Leave for the tunnel, then Back: the router hides the room page and shows it again,
    // and the switch still follows.
    await page.keyboard.press("Escape"); // closes the chapter board
    await page.keyboard.press("Escape"); // leaves the room
    await page.waitForURL(/\/en(\?|$)/);
    await settled(page);
    await page.goBack();
    await page.waitForURL(/\/en\/clubs\/manchester-united/);
    await settled(page);
    await page.getByRole("link", { name: en.World.room.stations.chapter }).focus();
    await page.keyboard.press("Enter");
    await choose(5);
    await choose(2);
  });

  test("a direct link opens straight into the place, with no Enter step", async ({ page }) => {
    await page.goto("/en/matches/2002-10-07-sporting-cp-moreirense?perf=1");
    await expect(page.locator(".world-loader")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: en.World.loader.enter })).toHaveCount(0);
    await settled(page);
    const s = await snap(page);
    expect(s.location).toEqual({
      kind: "room",
      club: "sporting-cp",
      match: "2002-10-07-sporting-cp-moreirense",
    });
    expect(s.station).toBe("match");
    const pose = ROOMS["sporting-cp"].stations.find((x) => x.id === "match")!.pose;
    await expect.poll(async () => near((await snap(page)).camera.pos, pose.pos)).toBe(true);
  });

  test("the last club door, Al Nassr, opens its room", async ({ page }) => {
    await open(page, "/en");
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor, { timeout: 8000 }).toBe("al-nassr");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/en\/clubs\/al-nassr$/, { timeout: 15000 });
  });

  test("the final door, Portugal, opens the Captain's Room", async ({ page }) => {
    await open(page, "/en");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor, { timeout: 8000 }).toBe("portugal");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/en\/clubs\/portugal$/, { timeout: 15000 });
  });

  test("rooms are built ahead in pieces: at most two held; entering early waits, then walks in", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const rooms = () =>
      page.evaluate(
        () =>
          (
            window as unknown as { __goatRooms?: () => { held: string[]; ready: string[] } }
          ).__goatRooms?.() ?? { held: [], ready: [] },
      );
    await open(page, "/en");
    // Walk to the far end and back again, then jump straight to the last door and enter it
    // at once: its room is usually still being built, so the walk-in waits for it.
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("ArrowRight");
      expect((await rooms()).held.length).toBeLessThanOrEqual(2);
    }
    await expect.poll(async () => (await snap(page)).nearDoor, { timeout: 8000 }).toBe("portugal");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/en\/clubs\/portugal$/, { timeout: 15000 });
    await expect.poll(async () => (await rooms()).ready, { timeout: 45000 }).toContain("portugal");
    await settled(page);
    const s = await snap(page);
    expect(s.location).toMatchObject({ kind: "room", club: "portugal" });
    expect(s.travelling).toBe(false);
    await expect(page.locator("[data-preparing]")).toHaveCount(0);
    expect((await rooms()).held.length).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test("the menu reaches every chapter; Esc closes it and returns focus", async ({ page }) => {
    await open(page, "/en");
    const button = page.getByRole("button", { name: en.World.hud.menu });
    await button.click();
    const menu = page.getByRole("navigation", { name: en.World.hud.menuHeading });
    await expect(menu).toBeVisible();
    for (const name of [
      "Sporting CP",
      "Manchester United",
      "Real Madrid",
      "Juventus",
      "Al Nassr",
      "Portugal",
    ]) {
      await expect(menu).toContainText(name);
    }
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("sound never plays before it is switched on", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __audioContexts: number; AudioContext: typeof AudioContext };
      w.__audioContexts = 0;
      const Real = w.AudioContext;
      w.AudioContext = class extends Real {
        constructor(...args: ConstructorParameters<typeof AudioContext>) {
          super(...args);
          w.__audioContexts++;
        }
      };
    });
    await open(page, "/en");
    await page.mouse.wheel(0, 600);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(800);
    const count = () =>
      page.evaluate(() => (window as unknown as { __audioContexts: number }).__audioContexts);
    expect(await count()).toBe(0);
    const sound = page.getByRole("button", { name: en.World.hud.sound });
    await expect(sound).toHaveAttribute("aria-pressed", "false");
    await sound.click();
    await expect(sound).toHaveAttribute("aria-pressed", "true");
    expect(await count()).toBe(1);
  });

  test("reduced motion: no intro and no flights", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await open(page, "/en");
    await expect(page.getByRole("button", { name: en.World.hud.skipIntro })).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor).toBe("sporting-cp");
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/en\/clubs\/sporting-cp/);
    await expect
      .poll(async () => near((await snap(page)).camera.pos, ROOMS["sporting-cp"].idle.pos), {
        timeout: 5000, // instant jump; software WebGL needs a few ~200 ms frames to show it
      })
      .toBe(true);
    await ctx.close();
  });

  test("a lost graphics context becomes the readable layout", async ({ page }) => {
    await open(page, "/en/clubs/sporting-cp");
    await page.evaluate(() => {
      const c = document.querySelector("canvas")!;
      (c.getContext("webgl2") as WebGL2RenderingContext)
        .getExtension("WEBGL_lose_context")!
        .loseContext();
    });
    await expect(page.locator(".world-root")).toHaveAttribute("data-mode", "flow", {
      timeout: 6000,
    });
    await expect(page.getByText(en.World.flow.lost)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator('[data-station-panel="seasons"]:visible')).toBeVisible();
  });

  test("?3d=off shows the readable layout with every panel and no canvas", async ({ page }) => {
    await page.goto("/en/clubs/sporting-cp?3d=off");
    await expect(page.locator(".world-root")).toHaveAttribute("data-mode", "flow");
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator(".world-loader")).toHaveCount(0);
    await expect(page.getByText(en.World.flow.note)).toBeVisible();
    await expect(page.locator(".station-panel")).toHaveCount(5);
  });

  test("the camera eye height is the corridor's", async ({ page }) => {
    await open(page, "/en");
    expect((await snap(page)).camera.pos[1]).toBeCloseTo(CORRIDOR.eye, 1);
  });

  test("gallery: a mouse click opens an exhibit with no URL or history change; Esc restores the pose", async ({
    page,
  }) => {
    await open(page, "/en");
    await page.mouse.move(640, 360); // pointer at the centre: no head movement
    await settled(page);
    const before = await snap(page);
    const url = page.url();
    const length = await page.evaluate(() => history.length);

    // A click on the exhibit (as from the frame): no keyboard focus, so no camera walk first.
    // Captions are hidden in the 3D view (owner request), so the click is dispatched directly.
    await page.evaluate(() =>
      document.querySelector<HTMLElement>('[data-exhibit-link="ch1-1"]')!.click(),
    );
    await expect.poll(async () => (await snap(page)).exhibit).toBe("ch1-1");
    const panel = page.locator('[data-exhibit-panel="ch1-1"]:visible');
    await expect(panel).toBeVisible();
    await expect(panel).toBeFocused();
    await expect(panel).toContainText(en.World.gallery.panel.photographLicensed);
    await settled(page);
    const reading = await snap(page);
    // The camera stays on the rail and turns to face the frame (right-hand wall).
    expect(reading.camera.pos[0]).toBeCloseTo(0, 2);
    expect(reading.camera.look[0]).toBeGreaterThan(1.5);
    expect(page.url()).toBe(url);
    expect(await page.evaluate(() => history.length)).toBe(length);

    await page.keyboard.press("Escape");
    await expect.poll(async () => (await snap(page)).exhibit).toBe(null);
    // Head movement follows the mouse; put the pointer back where it was before comparing.
    await page.mouse.move(640, 360);
    await settled(page);
    const after = await snap(page);
    expect(after.progress).toBeCloseTo(before.progress, 4);
    expect(after.yaw).toBeCloseTo(before.yaw, 4);
    expect(near(after.camera.pos, before.camera.pos, 0.05)).toBe(true);
    expect(near(after.camera.look, before.camera.look, 0.1)).toBe(true);
    expect(page.url()).toBe(url);
    expect(await page.evaluate(() => history.length)).toBe(length);
    await expect(page.locator('[data-exhibit-link="ch1-1"]')).toBeFocused();
  });

  test("gallery: keyboard focus brings a caption into view; walking closes the panel", async ({
    page,
  }) => {
    await open(page, "/en");
    const link = page.locator('[data-exhibit-link="ch2-5"]');
    await link.focus();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await snap(page)).exhibit).toBe("ch2-5");
    await expect(page.locator('[data-exhibit-panel="ch2-5"]:visible')).toBeFocused();
    await page.mouse.move(640, 300);
    await page.mouse.wheel(0, 400);
    await expect.poll(async () => (await snap(page)).exhibit).toBe(null);
    await expect(page.locator('[data-exhibit-panel="ch2-5"]:visible')).toHaveCount(0);
  });

  test("gallery: entering a room closes an open exhibit; Back returns with nothing open", async ({
    page,
  }) => {
    await open(page, "/en");
    await page.locator('[data-exhibit-link="ch1-6"]').focus();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await snap(page)).exhibit).toBe("ch1-6");
    await page.getByRole("button", { name: en.World.hud.menu }).click();
    await page
      .getByRole("navigation", { name: en.World.hud.menuHeading })
      .getByRole("link", { name: /Sporting CP/ })
      .click();
    await page.waitForURL(/\/en\/clubs\/sporting-cp$/);
    await expect.poll(async () => (await snap(page)).exhibit).toBe(null);
    await page.goBack();
    await page.waitForURL(/\/en\?perf=1$/);
    await settled(page);
    expect((await snap(page)).exhibit).toBe(null);
  });

  test("gallery: in the readable layout a caption focuses its panel without changing the URL", async ({
    page,
  }) => {
    await page.goto("/en?3d=off");
    const url = page.url();
    await page.locator('[data-exhibit-link="ch3-3"]').click();
    await expect(page.locator('[data-exhibit-panel="ch3-3"]')).toBeFocused();
    expect(page.url()).toBe(url);
  });
});
