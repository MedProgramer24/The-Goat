// Stage B input: turns the reviewed Stage A lists (docs/research/archive/data/*.json) into the
// app's archive data (src/content/archive/*.json). Run from the project root:
//   node docs/research/archive/scripts/export-app-data.mjs <scratchpad archive dir>
// The archive dir holds the Wikipedia manifest (wiki/manifest.tsv) and the UEFA extraction.
import fs from "node:fs";

const A = process.argv[2];
const IN = "docs/research/archive/data";
const OUT = "src/content/archive";
const READ = "2026-11-18";
fs.mkdirSync(OUT, { recursive: true });

const CLUBS = {
  "manchester-united": /manchester united|^man utd$/i,
  "real-madrid": /real madrid/i,
  juventus: /juventus/i,
  "al-nassr": /al[- ]?nassr/i,
};
const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const manifest = fs
  .readFileSync(`${A}/wiki/manifest.tsv`, "utf8")
  .trim()
  .split("\n")
  .map((l) => l.split("\t"))
  .map(([file, , , sha256, rev, title]) => ({ file, sha256, revid: rev.split(" ")[0], revDate: rev.split(" ")[1].slice(0, 10), title }));
const uefa = JSON.parse(fs.readFileSync(`${A}/uefa/uefa-scoring-matches.json`, "utf8"));
const UEFA_PATH = { "UEFA Champions League": "uefachampionsleague", "UEFA Cup / Europa League": "uefaeuropaleague", "UEFA Super Cup": "uefasupercup" };

const sources = new Map();
const addSource = (s) => (sources.has(s.id) ? s.id : (sources.set(s.id, { ...s, read: READ }), s.id));

for (const [club] of Object.entries(CLUBS)) {
  const rows = JSON.parse(fs.readFileSync(`${IN}/${club}.json`, "utf8"));
  const out = [];
  for (const r of rows) {
    const clubIsHome = CLUBS[club].test(r.home);
    const opponent = clubIsHome ? r.away : r.home;
    // Wikipedia season page (pinned revision).
    const wikiUrl = r.sources.find((u) => u.includes("wikipedia.org"));
    const page =
      manifest.find((p) => wikiUrl?.includes(`oldid=${p.revid}`)) ??
      manifest.find((p) => p.file === `${club}-${r.season}.wiki`);
    const wikiId = page
      ? addSource({
          id: `wiki-${club}-${r.season.replace("–", "-")}`,
          publisher: "Wikipedia",
          title: `${page.title} (match results, revision ${page.revid})`,
          url: `https://en.wikipedia.org/w/index.php?oldid=${page.revid}`,
          date: page.revDate,
          group: "unknown-secondary",
          sha256: page.sha256,
        })
      : null;
    // Official match data, where it was read.
    let officialId = null;
    const off = r.sources.find((u) => !u.includes("wikipedia.org"));
    if (off?.includes("premierleague.com")) {
      const id = off.match(/match\/(\d+)/)[1];
      officialId = addSource({
        id: `pl-match-${id}`,
        publisher: "Premier League",
        title: `${r.home} ${r.score} ${r.away} (${r.date}), match data`,
        url: `https://www.premierleague.com/match/${id}`,
        date: r.date,
        group: "org:premier-league",
        official: true,
        note: "Goal events read from the league's own data service",
      });
    } else if (off?.includes("uefa.com")) {
      const id = off.match(/match\/(\d+)/)[1];
      const u = uefa.find((x) => x.uefaId === id);
      officialId = addSource({
        id: `uefa-match-${id}`,
        publisher: "UEFA",
        title: `${u.home} ${u.score} ${u.away} (${r.date}), match centre`,
        url: `https://www.uefa.com/${UEFA_PATH[u.competition]}/match/${id}/`,
        date: r.date,
        group: "org:uefa",
        official: true,
        note: "Goal events read from UEFA's match data",
      });
    }
    out.push({
      slug: `${r.date}-${club}-${slugify(opponent)}`,
      season: r.season,
      date: r.date,
      competition: r.competition,
      round: r.round || undefined,
      home: r.home,
      away: r.away,
      score: r.score,
      aet: r.aet || undefined,
      penalties: r.penalties || undefined,
      goals: r.goals.map((g) => ({
        minute: g.minute,
        penalty: g.penalty || undefined,
        status: g.minuteStatus,
        officialMinute: g.officialMinute,
      })),
      status: r.status,
      wiki: wikiId,
      official: officialId ?? undefined,
      note: r.note,
    });
  }
  fs.writeFileSync(`${OUT}/${club}.json`, JSON.stringify(out) + "\n");
  console.log(club, out.length, "matches");
}
fs.writeFileSync(`${OUT}/sources.json`, JSON.stringify([...sources.values()]) + "\n");
console.log("sources", sources.size);
