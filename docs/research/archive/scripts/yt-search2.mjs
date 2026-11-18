import fs from "node:fs";
const goals = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).filter((g) => !g.video);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function search(q) {
  const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`, { headers: { "user-agent": UA, "accept-language": "en" } });
  const m = (await r.text()).match(/var ytInitialData = (\{.*?\});<\/script>/);
  const out = [];
  if (m) JSON.stringify(JSON.parse(m[1]), (k, v) => { if (v?.videoRenderer) { const x = v.videoRenderer; out.push({ id: x.videoId, title: x.title?.runs?.map((r) => r.text).join("") ?? "", channel: x.ownerText?.runs?.[0]?.text ?? "", length: x.lengthText?.simpleText ?? "" }); } return v; });
  await wait(1200);
  return out.slice(0, 8);
}
const done = new Set();
for (const g of goals) {
  if (done.has(g.slug)) continue;
  done.add(g.slug);
  const [home, rest] = g.match.split(/ \d+–\d+ /);
  const away = rest;
  const opp = /Real Madrid/.test(home) ? away : home;
  const [y, mo, d] = g.date.split("-");
  const seen = new Map();
  for (const q of [`gol Cristiano Ronaldo ${opp} ${y}`, `${home} ${away} ${g.match.match(/\d+–\d+/)[0].replace("–", "-")} ${y} resumen`, `${home} vs ${away} ${y} highlights`])
    for (const c of await search(q)) if (!seen.has(c.id)) seen.set(c.id, c);
  console.log(`\n## ${g.date} ${g.match} goals ${goals.filter((x) => x.slug === g.slug).map((x) => x.minute).join(",")}`);
  const keyRe = new RegExp(opp.normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(" ")[0].slice(0, 5), "i");
  for (const c of seen.values()) if (keyRe.test(c.title.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) console.log(`  ${c.id} | ${c.title.slice(0, 90)} | ${c.channel} | ${c.length}`);
}
