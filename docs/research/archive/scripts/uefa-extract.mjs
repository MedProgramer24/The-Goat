// Stage A — UEFA club competitions: every match in which Cristiano Ronaldo (UEFA player 63706) scored.
// Saves each raw listing with its SHA-256 and read time; writes a normalized list.
import fs from "node:fs";
import crypto from "node:crypto";

const out = process.argv[2];
fs.mkdirSync(`${out}/raw`, { recursive: true });
const UA = "GOAT-fan-archive-research/0.1 (non-commercial; local research)";
const CR7 = "63706";
const COMPS = { 1: "UEFA Champions League", 14: "UEFA Cup / Europa League", 9: "UEFA Super Cup" };
// seasonYear = the year the season ends.
const SEASONS = {
  "sporting-cp": [2003],
  "manchester-united": [2004, 2005, 2006, 2007, 2008, 2009, 2022, 2023],
  "real-madrid": [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018],
  juventus: [2019, 2020, 2021, 2022],
};
const name = (t) => t?.internationalName ?? "?";
const manifest = [];
const rows = [];

async function get(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(45000) });
      if (r.ok) return await r.text();
    } catch {}
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
  throw new Error("failed " + url);
}

for (const [club, years] of Object.entries(SEASONS)) {
  for (const y of years) {
    for (const [cid, cname] of Object.entries(COMPS)) {
      let offset = 0;
      for (;;) {
        const url = `https://match.uefa.com/v5/matches?competitionId=${cid}&seasonYear=${y}&phase=ALL&limit=100&offset=${offset}&order=ASC`;
        const text = await get(url);
        const file = `raw/c${cid}-y${y}-o${offset}.json`;
        if (!fs.existsSync(`${out}/${file}`)) {
          fs.writeFileSync(`${out}/${file}`, text);
          manifest.push({ file, url, sha256: crypto.createHash("sha256").update(text).digest("hex"), read: new Date().toISOString() });
        }
        const list = JSON.parse(text);
        for (const m of list) {
          const goals = (m.playerEvents?.scorers ?? []).filter((s) => s.player?.id === CR7);
          if (!goals.length) continue;
          if (rows.some((r) => r.uefaId === m.id)) continue;
          const home = name(m.homeTeam), away = name(m.awayTeam);
          const crTeam = goals[0].teamId === m.homeTeam.id ? home : away;
          rows.push({
            club,
            season: `${y - 1}–${String(y).slice(2)}`,
            competition: cname,
            round: m.round?.metaData?.name ?? m.round?.translations?.name?.EN ?? "",
            date: m.kickOffTime?.date,
            home,
            away,
            score: `${m.score?.total?.home ?? "?"}–${m.score?.total?.away ?? "?"}`,
            penaltyScore: m.score?.penalty ? `${m.score.penalty.home}–${m.score.penalty.away}` : undefined,
            forTeam: crTeam,
            goals: goals
              .map((g) => ({ minute: g.time?.minute, injury: g.time?.injuryMinute, type: g.goalType, phase: g.phase }))
              .sort((a, b) => a.minute - b.minute),
            uefaId: m.id,
            source: `https://www.uefa.com/match/${m.id}/`,
          });
        }
        if (list.length < 100) break;
        offset += 100;
      }
    }
  }
}
rows.sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(`${out}/uefa-scoring-matches.json`, JSON.stringify(rows, null, 1));
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 1));
const tally = {};
for (const r of rows) {
  const k = `${r.club} ${r.season}`;
  tally[k] ??= { matches: 0, goals: 0, own: 0 };
  tally[k].matches++;
  for (const g of r.goals) {
    if (g.type === "OWN_GOAL") tally[k].own++;
    else tally[k].goals++;
  }
}
console.table(tally);
const types = new Set(rows.flatMap((r) => r.goals.map((g) => g.type)));
console.log("goal types:", [...types].join(", "), "| matches:", rows.length, "| goals:", rows.reduce((n, r) => n + r.goals.length, 0));
