/* eslint-disable */
// @ts-nocheck — research tooling for Stage A; run with: npx tsx docs/research/archive/scripts/build-archive.mts <archive dir>
// Stage A (temporary, not part of the app): builds the reviewed per-club scoring-match lists
// from the reconciled extraction, plus the existing Sporting CP record. Output goes to
// docs/research/archive/ for review only; nothing here is read by the app.
import fs from "node:fs";
import { careers, matchPages, sources } from "../../../../src/content/career";

const A = process.argv[2];
const OUT = "docs/research/archive"; // run from the project root
fs.mkdirSync(`${OUT}/data`, { recursive: true });
const M: any[] = JSON.parse(fs.readFileSync(`${A}/archive-merged.json`, "utf8"));
const manifest = fs
  .readFileSync(`${A}/wiki/manifest.tsv`, "utf8")
  .trim()
  .split("\n")
  .map((l) => l.split("\t"))
  .map(([file, , , sha256, rev, title]) => ({ file, sha256, revid: rev.split(" ")[0], revTime: rev.split(" ")[1], title }));

const norm = (m: string) => String(m ?? "").replace(/^0+(?=\d)/, "");
const CLUB = { "manchester-united": "Manchester United", "real-madrid": "Real Madrid", juventus: "Juventus", "al-nassr": "Al Nassr" } as const;
const featured = new Set(matchPages.map((p) => `${p.club}|${p.moment.date.value}`));

type Goal = { minute: string; penalty: boolean; minuteStatus: "cross-checked" | "single" | "ongoing"; officialMinute?: string };
type Match = {
  club: string;
  season: string;
  date: string;
  competition: string;
  round: string;
  home: string;
  away: string;
  score: string;
  aet?: boolean;
  penalties?: string;
  goals: Goal[];
  status: "cross-checked" | "single" | "ongoing";
  sources: string[];
  featured: boolean;
  note?: string;
};

const out: Match[] = [];
for (const r of M) {
  // His own goal (Granada 1–0 Real Madrid, 2 Feb 2013) is not a goal for his team.
  if (!r.goals.length) continue;
  const page = manifest.find((p) => p.file === r.page)!;
  const wikiUrl = `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(page.title.replace(/ /g, "_"))}&oldid=${page.revid}`;
  // Tables give the club's score first; boxes give home–away.
  let score = r.score.replace(/-/g, "–");
  if (r.format === "table" && /^A/.test(r.venue ?? "")) score = score.split("–").reverse().join("–");
  const offMin: string[] = (r.check.officialMinutes ?? []).map(norm);
  const wikiMin: string[] = r.goals.map((g: any) => norm(g.minute));
  const pool = [...offMin];
  const goals: Goal[] = r.goals.map((g: any, i: number) => {
    const m = norm(g.minute);
    if (r.check.kind !== "agree") return { minute: m, penalty: g.note === "pen.", minuteStatus: "single" };
    const at = pool.indexOf(m);
    if (at >= 0) {
      pool.splice(at, 1);
      return { minute: m, penalty: g.note === "pen.", minuteStatus: "cross-checked" };
    }
    return { minute: m, penalty: g.note === "pen.", minuteStatus: "ongoing", officialMinute: undefined };
  });
  // Pair the unmatched official minutes with the unmatched Wikipedia minutes, in order.
  const leftovers = goals.filter((g) => g.minuteStatus === "ongoing");
  leftovers.forEach((g, i) => (g.officialMinute = pool[i]));
  void wikiMin;
  const srcs = [wikiUrl];
  if (r.check.officialSource) srcs.unshift(r.check.officialSource);
  out.push({
    club: r.club,
    season: r.season,
    date: r.date,
    competition: r.competition,
    round: r.round,
    home: r.home,
    away: r.away,
    score,
    aet: r.aet || undefined,
    penalties: r.penalties,
    goals,
    status: r.check.kind === "agree" ? "cross-checked" : "single",
    sources: srcs,
    featured: featured.has(`${r.club}|${r.date}`),
  });
}

// The disputed Real Madrid goal: credited to Pepe by Wikipedia, La Liga and UEFA; to Ronaldo by Marca.
out.push({
  club: "real-madrid",
  season: "2010–11",
  date: "2010-09-19",
  competition: "La Liga",
  round: "",
  home: "Real Sociedad",
  away: "Real Madrid",
  score: "1–2",
  goals: [],
  status: "ongoing",
  sources: [],
  featured: false,
  note: "Disputed attribution (see the career record's note): Marca credits Ronaldo; La Liga, UEFA and Wikipedia credit Pepe. Not counted in the 450.",
});

out.sort((a, b) => a.club.localeCompare(b.club) || a.date.localeCompare(b.date));
const fmtGoal = (g: Goal) => `${g.minute}'${g.penalty ? " (pen.)" : ""}${g.minuteStatus === "ongoing" ? ` [official: ${g.officialMinute}']` : ""}`;

const summary: string[] = [];
for (const [slug, name] of Object.entries(CLUB)) {
  const list = out.filter((m) => m.club === slug);
  fs.writeFileSync(`${OUT}/data/${slug}.json`, JSON.stringify(list, null, 1) + "\n");
  const seasons = [...new Set(list.map((m) => m.season))];
  const md: string[] = [
    `# ${name} — every match in which Ronaldo scored (Stage A data, for review)`,
    "",
    `Generated ${new Date().toISOString().slice(0, 10)} from the sources listed in \`docs/research/05-complete-archive-audit.md\`. Not used by the app yet.`,
    `Legend: **✓✓** cross-checked (official data and Wikipedia agree on his goals in that match) · **✓** single source (Wikipedia season page) · **?** research ongoing · ★ featured on the match wall today · a minute marked [official: …] is a disagreement between the two sources.`,
    "",
  ];
  for (const s of seasons) {
    const ms = list.filter((m) => m.season === s);
    const g = ms.reduce((n, m) => n + m.goals.length, 0);
    md.push(`## ${s} — ${ms.filter((m) => m.goals.length).length} matches, ${g} goals`, "", "| Date | Competition | Match | Score | His goals | Status |", "|---|---|---|---|---|---|");
    for (const m of ms) {
      const st = m.status === "cross-checked" ? "✓✓" : m.status === "single" ? "✓" : "?";
      const minuteFlag = m.goals.some((x) => x.minuteStatus === "ongoing") ? " · minutes ?" : "";
      md.push(
        `| ${m.date}${m.featured ? " ★" : ""} | ${m.competition}${m.round ? ` (${m.round})` : ""} | ${m.home} – ${m.away} | ${m.score}${m.aet ? " a.e.t." : ""}${m.penalties ? `, pens ${m.penalties}` : ""} | ${m.goals.length ? m.goals.map(fmtGoal).join(", ") : m.note ?? ""} | ${st}${minuteFlag} |`,
      );
    }
    md.push("");
  }
  fs.writeFileSync(`${OUT}/${slug}.md`, md.join("\n"));
  const counted = list.filter((m) => m.goals.length);
  summary.push(
    `${name.padEnd(18)} matches ${String(counted.length).padStart(3)}  goals ${String(counted.reduce((n, m) => n + m.goals.length, 0)).padStart(3)}  cross-checked ${counted.filter((m) => m.status === "cross-checked").length}  single ${counted.filter((m) => m.status === "single").length}  minute disagreements ${counted.reduce((n, m) => n + m.goals.filter((g) => g.minuteStatus === "ongoing").length, 0)}  featured ${counted.filter((m) => m.featured).length}`,
  );
}
console.log(summary.join("\n"));

// Tables for the audit document: season × competition, and every minute disagreement.
const audit: string[] = [];
for (const [slug, name] of Object.entries(CLUB)) {
  const list = out.filter((m) => m.club === slug && m.goals.length);
  const comps = [...new Set(list.map((m) => m.competition))];
  audit.push(`### ${name}`, "", `| Season | ${comps.join(" | ")} | Matches | Goals |`, `|---|${comps.map(() => "---").join("|")}|---|---|`);
  for (const s of [...new Set(list.map((m) => m.season))]) {
    const ms = list.filter((m) => m.season === s);
    const cell = (c: string) => {
      const x = ms.filter((m) => m.competition === c);
      return x.length ? `${x.reduce((n, m) => n + m.goals.length, 0)} (${x.length})` : "—";
    };
    audit.push(`| ${s} | ${comps.map(cell).join(" | ")} | ${ms.length} | ${ms.reduce((n, m) => n + m.goals.length, 0)} |`);
  }
  const tot = (c: string) => list.filter((m) => m.competition === c).reduce((n, m) => n + m.goals.length, 0);
  audit.push(`| **Total** | ${comps.map((c) => `**${tot(c)}**`).join(" | ")} | **${list.length}** | **${list.reduce((n, m) => n + m.goals.length, 0)}** |`, "");
}
audit.push("### Minute disagreements (official data v Wikipedia)", "", "| Club | Date | Match | Wikipedia | Official |", "|---|---|---|---|---|");
for (const m of out)
  for (const g of m.goals.filter((g) => g.minuteStatus === "ongoing"))
    audit.push(`| ${CLUB[m.club as keyof typeof CLUB]} | ${m.date} | ${m.home} ${m.score} ${m.away} | ${g.minute}' | ${g.officialMinute}' (${m.competition === "Premier League" ? "Premier League" : "UEFA"}) |`);
fs.writeFileSync(`${A}/audit-tables.md`, audit.join("\n") + "\n");
console.log("manifest", JSON.stringify(manifest.map((p) => [p.file, p.revid, p.revTime, p.sha256.slice(0, 12)])));
void careers;
void sources;
