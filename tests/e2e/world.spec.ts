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
  camera: { pos: number[]; look: number[] };
};
const snap = (page: Page) =>
  page.evaluate(() => (window as unknown as { __goatWorld: () => Snap }).__goatWorld());

async function open(page: Page, path: string) {
  await page.goto(`${path}${path.includes("?") ? "&" : "?"}perf=1`);
  await expect(page.locator(".world-root")).toHaveAttribute("data-mode", "world");
  const enter = page.getByRole("button", { name: en.World.loader.enter });
  if (path.startsWith("/en") && !/clubs|matches|about/.test(path)) await enter.click();
  await expect(page.locator(".world-loader")).toHaveCount(0);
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
      { timeout: 10_000 },
    )
    .toBe(true);
}

test.describe("the 3D world", () => {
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
    await page.waitForURL(/\/en\/matches\/placeholder-sporting-cp-1$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "match");
    await expect(page.locator('[data-station-panel="match"]:visible')).toContainText(
      en.StyleLab.programme.title,
    );

    await page.goBack();
    await page.waitForURL(/\/en\/clubs\/sporting-cp\?perf=1$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "matches");
    await page.goForward();
    await page.waitForURL(/\/en\/matches\/placeholder-sporting-cp-1$/);
    await expect(page.locator(".world-root")).toHaveAttribute("data-station", "match");
  });

  test("a direct link opens straight into the place, with no Enter step", async ({ page }) => {
    await page.goto("/en/matches/placeholder-sporting-cp-2?perf=1");
    await expect(page.locator(".world-loader")).toHaveCount(0);
    await expect(page.getByRole("button", { name: en.World.loader.enter })).toHaveCount(0);
    await settled(page);
    const s = await snap(page);
    expect(s.location).toEqual({
      kind: "room",
      club: "sporting-cp",
      match: "placeholder-sporting-cp-2",
    });
    expect(s.station).toBe("match");
    const pose = ROOMS["sporting-cp"].stations.find((x) => x.id === "match")!.pose;
    await expect.poll(async () => near((await snap(page)).camera.pos, pose.pos)).toBe(true);
  });

  test("doors without a built room stay closed and say so", async ({ page }) => {
    await open(page, "/en");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await snap(page)).nearDoor, { timeout: 8000 }).toBe("juventus");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    expect(new URL(page.url()).pathname).toBe("/en");
    expect((await snap(page)).announce).toContain(en.World.tunnel.inPreparation);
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
        timeout: 1500,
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
});
