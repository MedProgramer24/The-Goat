/* eslint-disable */
// @ts-nocheck — research tooling for Stage A; run with: npx tsx docs/research/archive/scripts/reconcile.mts <archive dir>
// Stage A reconciliation (temporary, not part of the app): merges the Wikipedia season-page
// extraction with UEFA and Premier League official data, and checks every club/competition
// total against the career record in src/content/career.ts.
import fs from "node:fs";
import { careers, matchPages } from "../../../../src/content/career";

const A = process.argv[2];
const W: any[] = JSON.parse(fs.readFileSync(`${A}/wiki-scoring-matches.json`, "utf8"));
const U: any[] = JSON.parse(fs.readFileSync(`${A}/uefa/uefa-scoring-matches.json`, "utf8"));
const P: any[] = JSON.parse(fs.readFileSync(`${A}/pl/pl-scoring-matches.json`, "utf8"));

const minuteKey = (m: string | null | undefined) => (m ?? "").replace(/\s/g, "").replace(/'$/, "");
const official = (r: any) =>
  r.competition === "Premier League" ? P.find((p) => p.date === r.date) : /^UEFA/.test(r.competition) ? U.find((u) => u.date === r.date && u.club === r.club) : undefined;

const merged = W.map((r) => {
  const o = official(r);
  const wikiMin = r.goals.map((g: any) => minuteKey(g.minute)).sort();
  let check: any = { kind: "single" };
  if (o) {
    const oGoals = o.goals.filter((g: any) => g.type !== "O" && g.type !== "OWN_GOAL");
    const oMin = oGoals.map((g: any) => minuteKey(String(g.minute) + (g.injury ? "+" + g.injury : ""))).sort();
    check = {
      kind: oGoals.length === r.goals.length ? "agree" : "count-differs",
      officialGoals: oGoals.length,
      officialMinutes: oMin,
      minutesDiffer: JSON.stringify(oMin) !== JSON.stringify(wikiMin) || undefined,
      officialSource: o.source,
    };
  } else if (r.competition === "Premier League" || /^UEFA/.test(r.competition)) check = { kind: "missing-in-official" };
  return { ...r, check };
});
// Official matches that the season pages miss.
const orphans = [
  ...P.filter((p) => !W.some((w) => w.club === "manchester-united" && w.date === p.date)).map((p) => ({ src: "Premier League", ...p })),
  ...U.filter((u) => !W.some((w) => w.club === u.club && w.date === u.date)).map((u) => ({ src: "UEFA", ...u })),
];

// Record totals per club and competition.
const norm = (c: string) =>
  c
    .replace(/UEFA Cup|Europa League/i, "UEFA Europa League")
    .replace(/^Champions League/i, "UEFA Champions League")
    .replace(/EFL Cup|Football League Cup|Carling Cup/i, "League Cup")
    .replace(/King Cup|King's Cup|King Cup of Champions/i, "King's Cup");
const report: string[] = [];
for (const c of careers) {
  if (c.slug === "sporting-cp") continue;
  const rows = c.combined?.rows ?? c.eras.flatMap((e) => e.rows);
  const got: Record<string, number> = {};
  for (const r of merged.filter((m) => m.club === c.slug)) got[r.competition] = (got[r.competition] ?? 0) + r.goals.length;
  const total = Object.values(got).reduce((a, b) => a + b, 0);
  report.push(`\n## ${c.slug}: archive ${total} goals in ${merged.filter((m) => m.club === c.slug).length} matches; record ${c.combined?.goals.value ?? c.eras.map((e) => e.goals.value).join("+")}`);
  for (const r of rows) report.push(`  record ${r.competition.padEnd(34)} ${String(r.goals.value).padStart(4)}   archive ${got[norm(r.competition)] ?? got[r.competition] ?? "—"}`);
  for (const [k, v] of Object.entries(got)) if (!rows.some((r) => norm(r.competition) === k || r.competition === k)) report.push(`  (archive only) ${k.padEnd(28)} ${v}`);
}
const tally = (k: string) => merged.filter((m) => m.check.kind === k).length;
report.push(`\nMatch checks: agree ${tally("agree")}, count differs ${tally("count-differs")}, missing in official ${tally("missing-in-official")}, single ${tally("single")}; minute disagreements ${merged.filter((m) => m.check.minutesDiffer).length}`);
for (const m of merged.filter((m) => m.check.kind !== "agree" && m.check.kind !== "single")) report.push(`  ${m.check.kind}: ${m.date} ${m.home} ${m.score} ${m.away} wiki ${m.goals.length} official ${m.check.officialGoals ?? "—"}`);
for (const o of orphans) report.push(`  official only (${o.src}): ${o.date} ${o.home} ${o.score} ${o.away}`);
report.push(`\nFeatured match pages present in the archive:`);
for (const p of matchPages) {
  const d = p.moment.date.value;
  report.push(`  ${p.club} ${d} ${merged.some((m) => m.club === p.club && m.date === d) || p.club === "sporting-cp" ? "yes" : "NOT FOUND"}`);
}
fs.writeFileSync(`${A}/archive-merged.json`, JSON.stringify(merged, null, 1));
console.log(report.join("\n"));
