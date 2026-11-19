// Every Portugal match in UEFA's match data from his debut (20 Aug 2003): did Cristiano Ronaldo
// (UEFA player 63706) start, come on, sit on the bench, or not feature? From the official
// lineups and substitution events. Raw responses are kept with hashes.
import fs from "node:fs";
import crypto from "node:crypto";
const dir = process.argv[2];
const U = JSON.parse(fs.readFileSync(`${dir}/uefa/uefa-portugal.json`, "utf8"));
const UA = "GOAT-fan-archive-research/0.1 (non-commercial; local research)";
fs.mkdirSync(`${dir}/uefa/lineups`, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60000) });
      if (r.ok) return await r.text();
      if (r.status === 404) return "null";
    } catch {}
    await wait(2000 * (i + 1));
  }
  return "null";
}
const CR = "63706";
const rows = [];
const manifest = [];
for (const m of U) {
  if (m.status !== "FINISHED" || m.date < "2003-08-20") continue;
  const f = `${dir}/uefa/lineups/${m.uefaId}.json`;
  let text = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
  if (!text) {
    const lu = await get(`https://match.uefa.com/v5/matches/${m.uefaId}/lineups`);
    const ev = await get(`https://match.uefa.com/v5/matches/${m.uefaId}/events?filter=LINEUP&offset=0&limit=200`);
    text = JSON.stringify({ lineups: JSON.parse(lu), subs: JSON.parse(ev) });
    fs.writeFileSync(f, text);
  }
  manifest.push({ match: m.uefaId, sha256: crypto.createHash("sha256").update(text).digest("hex") });
  const { lineups, subs } = JSON.parse(text);
  const side = lineups?.homeTeam?.team?.internationalName === "Portugal" ? lineups.homeTeam : lineups?.awayTeam;
  let role = "no-lineup";
  let minuteOn = null, minuteOff = null;
  if (side?.field?.length) {
    const inXI = side.field.some((p) => p.player?.id === CR);
    const onBench = (side.bench ?? []).some((p) => p.player?.id === CR);
    const subList = Array.isArray(subs) ? subs.filter((e) => e.type === "SUBSTITUTION") : [];
    const on = subList.find((e) => e.secondaryActor?.person?.id === CR);
    const off = subList.find((e) => e.primaryActor?.person?.id === CR);
    if (inXI) role = "started";
    else if (on) role = "substitute";
    else if (onBench) role = "unused";
    else role = "not-in-squad";
    minuteOn = on?.time?.minute ?? null;
    minuteOff = off?.time?.minute ?? null;
  }
  rows.push({ ...m, role, minuteOn, minuteOff });
}
fs.writeFileSync(`${dir}/uefa-appearances.json`, JSON.stringify(rows, null, 1));
fs.writeFileSync(`${dir}/uefa/lineups-manifest.json`, JSON.stringify(manifest, null, 1));
const t = {};
for (const r of rows) t[r.role] = (t[r.role] ?? 0) + 1;
console.log("matches", rows.length, t);
const byYear = {};
for (const r of rows) if (r.role === "started" || r.role === "substitute") byYear[r.date.slice(0, 4)] = (byYear[r.date.slice(0, 4)] ?? 0) + 1;
console.log(JSON.stringify(byYear));
console.log("no lineup:", rows.filter((r) => r.role === "no-lineup").map((r) => `${r.date} ${r.home}-${r.away} ${r.comp}`).join(" | "));
