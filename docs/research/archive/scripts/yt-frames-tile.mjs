import fs from "node:fs";
import { chromium } from "@playwright/test";
const dir = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => f.startsWith("fr-")).sort((a, b) => {
  const p = (x) => x.match(/^fr-(.+)-(\d+)-(\d)-at/);
  const [, ia, ta, ka] = p(a), [, ib, tb, kb] = p(b);
  return ia.localeCompare(ib) || +ta - +tb || +ka - +kb;
});
const ids = [...new Set(files.map((f) => f.match(/^fr-(.+)-\d+-\d-at/)[1]))];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1500, height: 800 } });
for (const id of ids) {
  const mine = files.filter((f) => f.startsWith(`fr-${id}-`));
  const html = `<body style="margin:0;background:#111;color:#ff0;font:16px monospace"><div style="display:grid;grid-template-columns:repeat(3,490px);gap:4px">${mine
    .map((f) => `<div><img src="file:///${dir}/${f}" style="width:490px"><div>${f.match(/at([\d.]+)/)[1]}s</div></div>`)
    .join("")}</div></body>`;
  fs.writeFileSync(`${dir}/tile.html`, html);
  await page.goto(`file:///${dir}/tile.html`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/tile-${id}.png`, fullPage: true });
  console.log(id, mine.length);
}
await browser.close();
