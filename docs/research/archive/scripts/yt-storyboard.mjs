// Stage C verification aid: fetch a video's public storyboard (the timeline preview frames
// YouTube shows when scrubbing) and tile it into one contact sheet with a timestamp under each
// frame, so the goal moment can be located and checked by eye.
// usage: node yt-storyboard.mjs <videoId> <outDir>
import fs from "node:fs";
import { chromium } from "@playwright/test";

const [id, outDir] = process.argv.slice(2);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const html = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: { "user-agent": UA, "accept-language": "en" } })).text();
const spec = html.match(/"playerStoryboardSpecRenderer":\{"spec":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, "&");
const len = Number(html.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? 0);
if (!spec) {
  console.log(JSON.stringify({ id, error: "no storyboard" }));
  process.exit(0);
}
const parts = spec.split("|");
const base = parts[0];
// Pick the highest level (largest frames).
const levels = parts.slice(1).map((p, i) => {
  const [w, h, count, cols, rows, interval, name, sigh] = p.split("#");
  return { L: i, w: +w, h: +h, count: +count, cols: +cols, rows: +rows, interval: +interval, name, sigh };
});
const lv = levels[levels.length - 1];
const perSheet = lv.cols * lv.rows;
const sheets = Math.ceil(lv.count / perSheet);
const urls = [];
for (let n = 0; n < sheets; n++) {
  const name = lv.name.replace("$M", String(n));
  urls.push(base.replace("$L", String(lv.L)).replace("$N", name) + `&sigh=${lv.sigh}`);
}
// Frame times: interval is in ms when > 0; otherwise frames are spread evenly over the length.
const step = lv.interval > 0 ? lv.interval / 1000 : len / lv.count;
const frames = [];
for (let i = 0; i < lv.count; i++) frames.push({ sheet: Math.floor(i / perSheet), idx: i % perSheet, t: Math.round(i * step) });

const browser = await chromium.launch();
const page = await browser.newPage();
const fmt = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const cols = 6;
const html2 = `<body style="margin:0;background:#111;font:12px monospace;color:#ff0">
<div style="display:grid;grid-template-columns:repeat(${cols},${lv.w}px);gap:2px">
${frames
  .map(
    (f) => `<div><div style="width:${lv.w}px;height:${lv.h}px;background:url('${urls[f.sheet]}') -${(f.idx % lv.cols) * lv.w}px -${Math.floor(f.idx / lv.cols) * lv.h}px"></div>${fmt(f.t)}</div>`,
  )
  .join("")}
</div></body>`;
await page.setViewportSize({ width: cols * (lv.w + 2), height: 800 });
await page.setContent(html2, { waitUntil: "networkidle" });
fs.mkdirSync(outDir, { recursive: true });
await page.screenshot({ path: `${outDir}/sb-${id}.png`, fullPage: true });
await browser.close();
console.log(JSON.stringify({ id, length: len, frames: lv.count, every: `${step.toFixed(1)}s`, frame: `${lv.w}x${lv.h}`, file: `${outDir}/sb-${id}.png` }));
