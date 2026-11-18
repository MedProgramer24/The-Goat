// Stage C — does each candidate exist, allow embedding, and actually PLAY when embedded on
// another site? usage: node yt-play-check.mjs <picks.json> <out.json> [origin page]
// Nothing is downloaded: the test plays the official YouTube embed in a browser and reads the
// player's own state.
import { chromium } from "@playwright/test";
import fs from "node:fs";

const picks = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const out = process.argv[3];
const origin = process.argv[4] ?? "http://127.0.0.1:3000/robots.txt";
const UA = "GOAT-fan-archive-research/0.1 (non-commercial)";
const ids = [...new Set(Object.values(picks).flat(2).map((p) => p[0]))];
const prev = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
await page.goto(origin);

async function oembed(id) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, {
      headers: { "user-agent": UA },
      signal: AbortSignal.timeout(20000),
    });
    if (r.ok) return { ok: true, ...(await r.json()) };
    return { ok: false, status: r.status };
  } catch (e) {
    return { ok: false, status: "error" };
  }
}

async function play(id) {
  await page.setContent(
    `<iframe width="640" height="360" src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`,
    { waitUntil: "load" },
  );
  await page.waitForTimeout(3500);
  const f = page.frames().find((x) => /\/embed\//.test(x.url()));
  if (!f) return { embed: "unknown", detail: "no frame" };
  const err = await f.locator(".ytp-error, .ytp-error-content-wrap").first().innerText({ timeout: 1000 }).catch(() => "");
  if (err.trim()) return { embed: "blocked", detail: err.replace(/\s+/g, " ").slice(0, 120) };
  // Press Play like a visitor: click the middle of the player (its markup changes too often
  // for a selector).
  await page.mouse.click(320, 180);
  let t = 0;
  for (let i = 0; i < 14; i++) {
    await page.waitForTimeout(1000);
    t = await f.evaluate(() => document.querySelector("video")?.currentTime ?? 0).catch(() => 0);
    if (t > 1.5) break;
    // The first click can land before the player is ready: press Play once more.
    if (i === 4 && t === 0) await page.mouse.click(320, 180);
  }
  if (t <= 1.5) {
    const text = (await f.locator("body").innerText({ timeout: 1000 }).catch(() => "")).replace(/\s+/g, " ");
    const m = text.match(
      /(video unavailable|this video is unavailable|not available|playback on other websites has been disabled|disabled by the video owner|sign in to confirm|private video|age-restricted)[^.]{0,80}/i,
    );
    if (m) return { embed: "blocked", detail: m[0].slice(0, 120) };
  }
  // Ads can play first; a moving playhead in the embed is what counts as "plays".
  return t > 1.5 ? { embed: "plays", detail: `playhead ${t.toFixed(1)}s` } : { embed: "unknown", detail: `playhead ${t.toFixed(1)}s` };
}

const res = { ...prev };
for (const id of ids) {
  if (res[id]?.embed === "plays") continue;
  const meta = await oembed(id);
  let r;
  if (!meta.ok) r = { embed: meta.status === 401 || meta.status === 403 ? "embedding-disabled" : "unavailable", detail: `oEmbed ${meta.status}` };
  else {
    r = await play(id);
    if (r.embed === "unknown") r = await play(id); // one retry
  }
  res[id] = { id, ...r, title: meta.title, channel: meta.author_name, channelUrl: meta.author_url, checked: new Date().toISOString().slice(0, 10) };
  console.log(id, r.embed, r.detail, "|", meta.title ?? "", "|", meta.author_name ?? "");
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
}
await browser.close();
