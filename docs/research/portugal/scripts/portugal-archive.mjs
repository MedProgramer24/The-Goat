// Builds the Portugal scoring-match archive (src/content/archive/portugal.json) and its UEFA
// match sources (appended to src/content/archive/sources.json) from the reconciled research
// data, applying the owner's decisions of 19 Nov 2026 (docs/research/08-portugal-research.md):
//   - penalties follow UEFA (article and match data) where Wikipedia differs (#53, #114, #116);
//   - a minute on which UEFA's match data and UEFA's article differ is shown both ways;
//   - dates are local match dates (Wikipedia), not UEFA's UTC kick-off dates.
// usage: node portugal-archive.mjs <research dir with goals-reconciled.json, uefa-appearances.json, uefa/raw> <project dir>
import fs from "node:fs";
import path from "node:path";

const [dir, proj] = process.argv.slice(2);
const G = JSON.parse(fs.readFileSync(path.join(dir, "goals-reconciled.json"), "utf8"));
const A = JSON.parse(fs.readFileSync(path.join(dir, "uefa-appearances.json"), "utf8"));
const RAW = new Map();
for (const f of fs.readdirSync(path.join(dir, "uefa/raw")))
  for (const m of JSON.parse(fs.readFileSync(path.join(dir, "uefa/raw", f), "utf8"))) if (m.score || !RAW.has(m.id)) RAW.set(m.id, m);

const CODES = {
  GRE: "Greece", NED: "Netherlands", LVA: "Latvia", EST: "Estonia", RUS: "Russia", LUX: "Luxembourg", SVK: "Slovakia",
  KSA: "Saudi Arabia", IRN: "Iran", AZE: "Azerbaijan", KAZ: "Kazakhstan", BEL: "Belgium", ARM: "Armenia", POL: "Poland",
  CZE: "Czech Republic", FIN: "Finland", PRK: "North Korea", DEN: "Denmark", ISL: "Iceland", ARG: "Argentina", CYP: "Cyprus",
  BIH: "Bosnia and Herzegovina", PAN: "Panama", ECU: "Ecuador", CRO: "Croatia", NIR: "Northern Ireland", SWE: "Sweden",
  CMR: "Cameroon", GHA: "Ghana", HUN: "Hungary", WAL: "Wales", AND: "Andorra", FRO: "Faroe Islands", NZL: "New Zealand",
  EGY: "Egypt", ESP: "Spain", MAR: "Morocco", SUI: "Switzerland", SRB: "Serbia", LTU: "Lithuania", UKR: "Ukraine",
  ISR: "Israel", FRA: "France", GER: "Germany", IRL: "Republic of Ireland", QAT: "Qatar", LIE: "Liechtenstein",
  SCO: "Scotland", UZB: "Uzbekistan", FAR: "Faroe Islands", LAT: "Latvia",
};
const slugify = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Matches outside UEFA's match data (FIFA Confederations Cup 2017) or wrongly marked cancelled
// there (Luxembourg 2011): home/away and score from Wikipedia and the UEFA.com article.
const MANUAL = {
  "2011-08-10": { home: "Portugal", away: "Luxembourg", score: "5–0" },
  "2017-06-21": { home: "Russia", away: "Portugal", score: "0–1" },
  "2017-06-24": { home: "New Zealand", away: "Portugal", score: "0–4" },
};

const byDate = new Map();
for (const g of G) {
  const list = byDate.get(g.date) ?? [];
  list.push(g);
  byDate.set(g.date, list);
}
const rows = [];
const sources = [];
for (const [date, goals] of byDate) {
  const g0 = goals[0];
  // UEFA marks Luxembourg 2011 "CANCELED" with no score: that match uses the manual record.
  const found = g0.uefaMatchId ? RAW.get(g0.uefaMatchId) : null;
  const raw = found?.score ? found : null;
  const opp = CODES[g0.opponent];
  if (!opp) throw new Error(`unknown code ${g0.opponent}`);
  let home, away, score, aet, penalties, round;
  if (raw) {
    home = raw.homeTeam.internationalName;
    away = raw.awayTeam.internationalName;
    if (home === "Czechia") home = "Czech Republic";
    if (away === "Czechia") away = "Czech Republic";
    const t = raw.score.total, r = raw.score.regular, p = raw.score.penalty;
    score = `${t.home}–${t.away}`;
    aet = (r && (r.home !== t.home || r.away !== t.away)) || undefined;
    penalties = p ? `${p.home}–${p.away}` : undefined;
    // UEFA's round names, tidied: none for friendlies and qualifying groups (the competition says
    // it), one name for the play-offs and for group stages.
    const rn = raw.round?.metaData?.name ?? "";
    round =
      g0.competition === "Friendly" || /qualif|European Qualifiers|Internationals/i.test(rn) || !rn
        ? undefined
        : /play-off/i.test(rn)
          ? "Play-offs"
          : /^final tournament/i.test(rn)
            ? "Group stage"
            : rn;
  } else {
    ({ home, away, score } = MANUAL[date]);
  }
  // The UEFA match: one source per scoring match (goal events, lineups).
  let official;
  if (raw) {
    official = `uefa-match-${raw.id}`;
    sources.push({
      id: official,
      publisher: "UEFA",
      title: `${home} ${score} ${away} (${date}), match data`,
      url: `https://match.uefa.com/v5/matches/${raw.id}`,
      date,
      group: "org:uefa",
      official: true,
      note: "Goal events and lineups read from UEFA's match data (kick-off dates there are UTC)",
      read: "2026-11-19",
    });
  } else official = "uefa-goals-article";
  rows.push({
    slug: `${date}-portugal-${slugify(opp)}`,
    season: date.slice(0, 4),
    date,
    competition: g0.competition,
    ...(round ? { round } : {}),
    home,
    away,
    score,
    ...(aet ? { aet: true } : {}),
    ...(penalties ? { penalties } : {}),
    goals: goals.map((g) => {
      const pen = g.method === "penalty";
      const disputed = g.issues.some((x) => x.startsWith("minute"));
      const um = disputed ? g.issues.find((x) => x.startsWith("minute")).match(/UEFA-data (\S+)/)[1] : undefined;
      return { minute: g.minute, ...(pen ? { penalty: true } : {}), ...(g.method === "free-kick" ? { freeKick: true } : {}), status: disputed ? "ongoing" : "single", ...(disputed ? { officialMinute: um } : {}) };
    }),
    status: "cross-checked",
    wiki: "wiki-portugal-goals",
    official,
    minuteSource: "uefa-goals-article",
  });
}
rows.sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(path.join(proj, "src/content/archive/portugal.json"), JSON.stringify(rows, null, 1) + "\n");
const srcFile = path.join(proj, "src/content/archive/sources.json");
const existing = JSON.parse(fs.readFileSync(srcFile, "utf8")).filter((s) => !s.id.startsWith("uefa-match-") || !sources.some((n) => n.id === s.id));
fs.writeFileSync(srcFile, JSON.stringify([...existing, ...sources]) + "\n");

// Appearances by competition (UEFA lineups), for the statistics rows.
const cat = (m) => {
  if (m.comp === "Friendly") return "Friendlies";
  if (m.comp === "UEFA Nations League") return "UEFA Nations League";
  // Qualifying rounds and the UEFA play-offs; not the 2006 World Cup "Third place play-off".
  const q = /qualif|^UEFA Play-offs|^Play-offs$|^Play-off (Semi-)?finals/i.test(m.round);
  if (m.comp === "European Championship") return q ? "UEFA EURO qualifying" : "UEFA EURO final tournaments";
  return q ? "FIFA World Cup qualifying" : "FIFA World Cup final tournaments";
};
const apps = {};
for (const m of A.filter((m) => m.role === "started" || m.role === "substitute")) apps[cat(m)] = (apps[cat(m)] ?? 0) + 1;
const goalsBy = {};
for (const g of G) {
  const c = g.competition === "Friendly" ? "Friendlies" : /Confederations/.test(g.competition) ? "FIFA Confederations Cup" : /Nations League/.test(g.competition) ? "UEFA Nations League" : /Euro.*qualifying/.test(g.competition) ? "UEFA EURO qualifying" : /^UEFA Euro/.test(g.competition) ? "UEFA EURO final tournaments" : /World Cup qualification/.test(g.competition) ? "FIFA World Cup qualifying" : "FIFA World Cup final tournaments";
  goalsBy[c] = (goalsBy[c] ?? 0) + 1;
}
console.log("rows", rows.length, "goals", rows.reduce((n, r) => n + r.goals.length, 0), "sources", sources.length);
console.log("apps (UEFA lineups)", apps, "| goals", goalsBy);
console.log("rounds", [...new Set(rows.map((r) => r.round))].join(" | "));
console.log("aet/pens", rows.filter((r) => r.aet || r.penalties).map((r) => `${r.date} ${r.home} ${r.score} ${r.away} aet=${!!r.aet} pens=${r.penalties ?? ""}`).join("\n"));
