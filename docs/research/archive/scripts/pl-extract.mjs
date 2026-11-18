// Stage A — Premier League official data: every Manchester United league match in which
// Cristiano Ronaldo (PL person 2522) scored, from the league's own fixture goal events.
import fs from "node:fs";
import crypto from "node:crypto";

const out = process.argv[2];
fs.mkdirSync(`${out}/raw`, { recursive: true });
const UA = "GOAT-fan-archive-research/0.1 (non-commercial; local research)";
const API = "https://footballapi.pulselive.com/football";
const CR7 = 2522;
const UNITED = 12;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const manifest = [];

async function get(path, save) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(API + path, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(45000) });
      if (r.ok) {
        const text = await r.text();
        if (save) {
          fs.writeFileSync(`${out}/raw/${save}`, text);
          manifest.push({ file: `raw/${save}`, url: API + path, sha256: crypto.createHash("sha256").update(text).digest("hex"), read: new Date().toISOString() });
        }
        await wait(250);
        return JSON.parse(text);
      }
    } catch {}
    await wait(2000 * (i + 1));
  }
  throw new Error("failed " + path);
}

const seasons = (await get("/competitions/1/compseasons?page=0&pageSize=100", "compseasons.json")).content;
const wanted = ["2003/04", "2004/05", "2005/06", "2006/07", "2007/08", "2008/09", "2021/22", "2022/23"];
const rows = [];
const perSeason = {};
for (const label of wanted) {
  const cs = seasons.find((s) => s.label === label);
  const stats = await get(`/stats/player/${CR7}?comps=1&compSeasons=${cs.id}`, `stats-${cs.id}.json`);
  const goalsStat = stats.stats?.find((s) => s.name === "goals")?.value ?? 0;
  const fx = await get(`/fixtures?comps=1&compSeasons=${cs.id}&teams=${UNITED}&page=0&pageSize=60&statuses=C&sort=asc`, `fixtures-${cs.id}.json`);
  let found = 0;
  for (const f of fx.content) {
    const d = await get(`/fixtures/${f.id}`, `fixture-${f.id}.json`);
    const goals = (d.goals ?? []).filter((g) => g.personId === CR7);
    if (!goals.length) continue;
    found += goals.filter((g) => g.type !== "O").length;
    const [h, a] = d.teams;
    rows.push({
      season: label.replace("/", "–"),
      date: new Date(d.kickoff.millis).toISOString().slice(0, 10),
      home: h.team.name,
      away: a.team.name,
      score: `${h.score}–${a.score}`,
      goals: goals.map((g) => ({ minute: g.clock?.label, type: g.type, phase: g.phase })),
      plFixture: f.id,
      source: `https://www.premierleague.com/match/${f.id}`,
    });
  }
  perSeason[label] = { officialSeasonGoals: goalsStat, goalsFromFixtures: found, fixtures: fx.content.length };
  console.log(label, perSeason[label]);
}
rows.sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(`${out}/pl-scoring-matches.json`, JSON.stringify(rows, null, 1));
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 1));
console.log("matches", rows.length, "goals", rows.reduce((n, r) => n + r.goals.length, 0));
