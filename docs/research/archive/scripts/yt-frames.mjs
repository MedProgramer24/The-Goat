// Stage C verification: full-size frames from the EMBEDDED player at chosen times (the same
// player visitors use; nothing is downloaded). Waits past any pre-roll until the video itself
// reaches the time, then screenshots the player, a few seconds apart.
// usage: node yt-frames.mjs <jobs.json: {id: [seconds,...]}> <outDir> [origin]
import fs from "node:fs";
import { chromium } from "@playwright/test";

const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const outDir = process.argv[3];
const origin = process.argv[4] ?? "http://127.0.0.1:3000/robots.txt";
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 900, height: 520 } });
await page.goto(origin);

for (const [id, times] of Object.entries(jobs)) {
  for (const t of times) {
    await page.setContent(
      `<iframe width="854" height="480" src="https://www.youtube-nocookie.com/embed/${id}?rel=0&start=${t}&playsinline=1" allow="autoplay; encrypted-media"></iframe>`,
      { waitUntil: "load" },
    );
    await page.waitForTimeout(3000);
    const f = page.frames().find((x) => /\/embed\//.test(x.url()));
    await page.mouse.click(427, 240);
    let cur = 0;
    for (let i = 0; i < 25; i++) {
      await page.waitForTimeout(800);
      cur = await f.evaluate(() => document.querySelector("video")?.currentTime ?? 0).catch(() => 0);
      if (cur >= t + 0.5) break;
      if (i === 5 && cur === 0) await page.mouse.click(427, 240);
    }
    // Hide the player chrome so the picture is clear, then grab 3 frames ~1.5 s apart.
    await f.addStyleTag({ content: ".ytp-chrome-top,.ytp-chrome-bottom,.ytp-gradient-top,.ytp-gradient-bottom,.ytp-pause-overlay{display:none!important}" }).catch(() => {});
    for (let k = 0; k < 3; k++) {
      const now = await f.evaluate(() => document.querySelector("video")?.currentTime ?? 0).catch(() => 0);
      await page.locator("iframe").screenshot({ path: `${outDir}/fr-${id}-${t}-${k}-at${now.toFixed(1)}.png` });
      await page.waitForTimeout(1500);
    }
    console.log(id, t, "reached", cur.toFixed(1));
  }
}
await browser.close();
