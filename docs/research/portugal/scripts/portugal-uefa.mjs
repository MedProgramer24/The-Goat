// Every senior Portugal match in UEFA's match data (European Championship + qualifiers,
// FIFA World Cup + UEFA-zone qualifiers, Nations League, friendlies), 2003–2026, with
// Cristiano Ronaldo's goals (UEFA player 63706) from the official goal events.
import fs from "node:fs";
import crypto from "node:crypto";
const out = process.argv[2];
fs.mkdirSync(`${out}/raw`, { recursive: true });
const UA = "GOAT-fan-archive-research/0.1 (non-commercial; local research)";
const COMPS = { 3: "European Championship", 17: "FIFA World Cup", 2014: "UEFA Nations League", 19: "Friendly" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(45000) });
      if (r.ok) return await r.text();
    } catch {}
    await wait(1500 * (i + 1));
  }
  return "[]";
}
const manifest = [];
const matches = new Map();
for (const [cid, cname] of Object.entries(COMPS))
  for (let y = 2003; y <= 2027; y++)
    for (let offset = 0; ; offset += 100) {
      const url = `https://match.uefa.com/v5/matches?competitionId=${cid}&seasonYear=${y}&limit=100&offset=${offset}&order=ASC`;
      const text = await get(url);
      const list = JSON.parse(text);
      const mine = list.filter((m) => m.homeTeam?.internationalName === "Portugal" || m.awayTeam?.internationalName === "Portugal");
      if (mine.length) {
        const file = `raw/c${cid}-y${y}-o${offset}.json`;
        fs.writeFileSync(`${out}/${file}`, text);
        manifest.push({ file, url, sha256: crypto.createHash("sha256").update(text).digest("hex"), read: new Date().toISOString() });
      }
      for (const m of mine) {
        if (m.homeTeam.teamType && m.homeTeam.teamType !== "NATIONAL") continue;
        const goals = (m.playerEvents?.scorers ?? []).filter((s) => s.player?.id === "63706");
        matches.set(m.id, {
          uefaId: m.id,
          comp: cname,
          round: m.round?.metaData?.name ?? "",
          date: m.kickOffTime?.date,
          home: m.homeTeam.internationalName,
          away: m.awayTeam.internationalName,
          score: `${m.score?.total?.home ?? "?"}–${m.score?.total?.away ?? "?"}`,
          status: m.status,
          goals: goals.map((g) => ({ minute: g.time?.minute, injury: g.time?.injuryMinute, type: g.goalType })),
          hasEvents: Boolean(m.playerEvents?.scorers),
        });
      }
      if (list.length < 100) break;
    }
const rows = [...matches.values()].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
fs.writeFileSync(`${out}/uefa-portugal.json`, JSON.stringify(rows, null, 1));
fs.writeFileSync(`${out}/uefa-manifest.json`, JSON.stringify(manifest, null, 1));
const byComp = {};
for (const r of rows) {
  byComp[r.comp] ??= { matches: 0, scored: 0, goals: 0, noEvents: 0 };
  byComp[r.comp].matches++;
  if (r.goals.length) byComp[r.comp].scored++;
  byComp[r.comp].goals += r.goals.filter((g) => g.type !== "OWN_GOAL").length;
  if (!r.hasEvents) byComp[r.comp].noEvents++;
}
console.table(byComp);
console.log("first", rows[0]?.date, "last", rows.at(-1)?.date);
