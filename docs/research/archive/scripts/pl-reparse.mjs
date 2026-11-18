import fs from "node:fs";
const dir = process.argv[2];
const cs = JSON.parse(fs.readFileSync(`${dir}/raw/compseasons.json`)).content;
const rows = [];
const tally = {};
for (const f of fs.readdirSync(`${dir}/raw`).filter((x) => x.startsWith("fixtures-"))) {
  const id = f.match(/\d+/)[0];
  const label = cs.find((s) => String(s.id) === id || s.id === Number(id)).label.replace("/", "–");
  for (const fx of JSON.parse(fs.readFileSync(`${dir}/raw/${f}`)).content) {
    const d = JSON.parse(fs.readFileSync(`${dir}/raw/fixture-${fx.id}.json`));
    const ev = (d.events ?? []).filter((e) => e.personId === 2522 && ["G", "P", "O"].includes(e.type));
    const types = new Set((d.events ?? []).map((e) => e.type));
    if (!ev.length) continue;
    const [h, a] = d.teams;
    const goals = ev.map((e) => ({ minute: e.clock?.label?.replace(/'00$/, "").replace(/'(\d+)$/, ""), type: e.type }));
    tally[label] ??= { matches: 0, goals: 0, own: 0 };
    tally[label].matches++;
    tally[label].goals += goals.filter((g) => g.type !== "O").length;
    tally[label].own += goals.filter((g) => g.type === "O").length;
    rows.push({ season: label, date: new Date(d.kickoff.millis + (d.kickoff.gmtOffset ?? 0) * 3600000).toISOString().slice(0, 10), home: h.team.name, away: a.team.name, score: `${h.score}–${a.score}`, goals, plFixture: fx.id, source: `https://www.premierleague.com/match/${fx.id}` });
  }
}
rows.sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(`${dir}/pl-scoring-matches.json`, JSON.stringify(rows, null, 1));
console.table(tally);
