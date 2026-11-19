// Parse "List of international goals scored by Cristiano Ronaldo" (raw wikitext, pinned).
// Output: goals.json (one row per goal) and years.json (apps/goals by year, competitive vs friendly).
import fs from "node:fs";
const dir = process.argv[2];
const w = fs.readFileSync(`${dir}/goals.wiki`, "utf8");
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const strip = (s) =>
  s
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{(?:fb|fbw|flagicon)\|([A-Z]{3})[^}]*\}\}/g, "$1")
    .replace(/\{\{(?:won|lost|drawn)\|([^}]*)\}\}/g, "$1")
    .replace(/\{\{double dagger[^}]*\}\}/gi, " (pen.)")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
const iso = (t) => {
  const m = t.toLowerCase().match(/(\d{1,2}) ([a-z]+) (\d{4})/);
  return m ? `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
// ---- Goals table: the one after "==Goals==" with the No./Cap header.
const sec = w.slice(w.indexOf("==Goals=="), w.indexOf("== Hat-tricks =="));
const table = sec.slice(sec.indexOf("{| class=\"wikitable sortable"));
const rows = table.split(/\n\|-/).slice(1);
const goals = [];
// Columns after the row header: cap, date, venue, opponent, score, result, competition, ref.
// Cells may carry rowspan="k": they fill that column for the next k-1 rows as well.
const COLS = 8;
let carry = Array.from({ length: COLS }, () => ({ left: 0, value: "" }));
for (const r of rows) {
  const n = r.match(/!\s*(?:scope="row"\s*\|)?\s*(\d+)\s*(?:\n|$)/);
  if (!n) continue;
  const body = r.slice(r.indexOf(n[0]) + n[0].length);
  // Split into cells: "\n|" starts a line of cells, "||" separates cells on a line.
  const raw = body
    .split(/\n\|/)
    .slice(body.startsWith("|") ? 0 : 1)
    .flatMap((line) => line.split("||"))
    .map((c) => c.replace(/^\|/, ""));
  const parsed = raw.map((c) => {
    // A cell is "attrs | content" when it has attributes (rowspan, align); a template in the
    // attributes ({{won|..}}) is the content's colour and also the content itself.
    let span = 1;
    const m = c.match(/^\s*((?:rowspan="?\d+"?|align="?\w+"?|style="[^"]*"|\s)+)(\{\{(?:won|lost|drawn)\|[^}]*\}\})?\s*\|?(.*)$/s);
    let content = c;
    if (m) {
      const rs = m[1].match(/rowspan="?(\d+)/);
      if (rs) span = Number(rs[1]);
      content = (m[2] ?? "") + " " + m[3];
    }
    return { span, text: c, value: strip(content) };
  });
  const cells = [];
  let p = 0;
  for (let col = 0; col < COLS; col++) {
    if (carry[col].left > 0) {
      cells.push(carry[col].value);
      carry[col].left--;
      continue;
    }
    const cell = parsed[p++];
    if (!cell) {
      cells.push("");
      continue;
    }
    cells.push(cell.value);
    if (cell.span > 1) carry[col] = { left: cell.span - 1, value: cell.value };
  }
  const [cap, date, venue, opponent, score, result, competition] = cells;
  const pen = /double dagger/i.test(parsed.map((x) => x.text).join(" "));
  goals.push({ no: Number(n[1]), cap: Number(cap), date: iso(date ?? ""), venue, opponent, score: score.replace(" (pen.)", ""), result, competition, penalty: pen || undefined });
}
// ---- Statistics: appearances and goals by year.
const st = w.slice(w.indexOf("|+ Appearances and goals by year"));
const tbl = st.slice(0, st.indexOf("\n|}"));
const years = [];
for (const r of tbl.split(/\n\|-/).slice(1)) {
  const cells = r
    .split("\n")
    .filter((l) => l.startsWith("|") || l.startsWith("!"))
    .map((l) => l.replace(/^[|!]/, ""))
    .map((c) => (/colspan="2"/.test(c) ? ["—", "—"] : [strip(c)]))
    .flat();
  if (!/^\d{4}$|^Total/i.test(cells[0] ?? "")) continue;
  const num = (x) => (x === "—" || x === "" || x == null ? 0 : Number(x.replace(/[^\d]/g, "")));
  years.push({ year: cells[0], compApps: num(cells[1]), compGoals: num(cells[2]), friApps: num(cells[3]), friGoals: num(cells[4]), apps: num(cells[5]), goals: num(cells[6]) });
}
fs.writeFileSync(`${dir}/goals.json`, JSON.stringify(goals, null, 1));
fs.writeFileSync(`${dir}/years.json`, JSON.stringify(years, null, 1));
const sum = (k) => years.filter((y) => /^\d{4}$/.test(y.year)).reduce((n, y) => n + y[k], 0);
console.log("goal rows:", goals.length, "| first:", JSON.stringify(goals[0]), "\nlast:", JSON.stringify(goals.at(-1)));
console.log("years:", years.length, "| sums apps", sum("apps"), "goals", sum("goals"), "comp", sum("compApps"), "/", sum("compGoals"), "friendly", sum("friApps"), "/", sum("friGoals"));
console.log("total row:", JSON.stringify(years.find((y) => /total/i.test(y.year))));
const comps = {};
for (const g of goals) comps[g.competition] = (comps[g.competition] ?? 0) + 1;
console.log(comps);
console.log("bad rows:", goals.filter((g) => !g.date || !g.cap || !g.opponent).map((g) => g.no).join(" ") || "none", "| penalties", goals.filter((g) => g.penalty).length, "| distinct match dates", new Set(goals.map((g) => g.date)).size);
