// Stage A — Wikipedia club season pages: every competitive match in which Cristiano Ronaldo scored.
// Reads the raw wikitext saved by the download step (dir/*.wiki); writes wiki-scoring-matches.json.
import fs from "node:fs";

const dir = process.argv[2];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const COMPETITIONS = [
  [/friendl|pre-?season|tour\b|testimonial|exhibition|peace cup|audi cup|international champions cup|trofeo|amsterdam tournament|vodafone cup|club friendly/i, null],
  [/supercoppa/i, "Supercoppa Italiana"],
  [/supercopa/i, "Supercopa de España"],
  [/premier league/i, "Premier League"],
  [/fa cup/i, "FA Cup"],
  [/league cup|efl cup|carling cup|carabao cup/i, "League Cup"],
  [/community shield/i, "FA Community Shield"],
  [/club world cup/i, "FIFA Club World Cup"],
  [/super ?cup/i, "SUPER"],
  [/europa league|uefa cup/i, "UEFA Europa League"],
  [/afc champions league/i, "AFC Champions League"],
  [/champions league/i, "UEFA Champions League"],
  [/la liga/i, "La Liga"],
  [/copa del rey/i, "Copa del Rey"],
  [/supercopa/i, "Supercopa de España"],
  [/serie a/i, "Serie A"],
  [/coppa italia/i, "Coppa Italia"],
  [/supercoppa/i, "Supercoppa Italiana"],
  [/arab club champions|king salman/i, "Arab Club Champions Cup"],
  [/king'?s? cup/i, "King's Cup"],
  [/pro league|professional league|saudi league/i, "Saudi Pro League"],
];

function competitionOf(path, club) {
  for (let i = path.length - 1; i >= 0; i--) {
    for (const [re, name] of COMPETITIONS) {
      if (!re.test(path[i])) continue;
      if (name === null) return null;
      if (name === "UEFA Champions League" && club === "al-nassr") return "AFC Champions League";
      if (name !== "SUPER") return name;
      if (/uefa/i.test(path[i])) return "UEFA Super Cup";
      return { "real-madrid": "Supercopa de España", juventus: "Supercoppa Italiana", "al-nassr": "Saudi Super Cup", "manchester-united": "UEFA Super Cup" }[club];
    }
  }
  return "UNKNOWN";
}

const strip = (s) =>
  s
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+ ([^\]]*)\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\{\{(?:flagicon|flag|fbaicon|fbicon)[^}]*\}\}/gi, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function isoDate(raw) {
  const s = raw.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "");
  let m = s.match(/\{\{\s*(?:start date|dts|date)[^|}]*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/i);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[0];
  const t = strip(s).toLowerCase();
  m = t.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (m && MONTHS.includes(m[2])) return `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = t.match(/([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MONTHS.includes(m[1])) return `${m[3]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

/** Ronaldo's goals in a scorers field: the text after his link, up to the next player link or line break. */
function ronaldoGoals(field) {
  if (!field) return null;
  // A missed penalty is not a goal: "{{penmiss}} {{small|17'}}".
  const parts = field
    .replace(/\{\{\s*penmiss\s*\}\}\s*(\{\{small\|[^}]*\}\}|\d+(\+\d+)?\s*['′])?/gi, " MISSED ")
    .split(/<br\s*\/?>|\n\*/i);
  const goals = [];
  let found = false;
  for (const part of parts) {
    // A part can hold several players ("A 12', B 30'"): split at each player link.
    // Split only at a player link, not at "([[Penalty kick|pen.]])" inside a player's entry.
    const chunks = part.split(/(?=\[\[(?!Penalty|Own goal|Free kick|Header))/i);
    for (const c of chunks) {
      if (!/^\[\[(Cristiano Ronaldo|Ronaldo)(\||\]\])/.test(c.trim()) && !/^\s*Ronaldo\b/.test(c)) continue;
      found = true;
      // Template form: {{goal|12|pen.|45+1}}
      for (const t of c.matchAll(/\{\{\s*(?:goal|gol)\s*((?:\|[^}]*)?)\}\}/gi)) {
        const args = t[1].split("|").slice(1);
        if (!args.length || (args.length === 1 && !args[0].trim())) goals.push({ minute: null, note: "" });
        for (let i = 0; i < args.length; i += 2) {
          const min = args[i].trim();
          if (!min) continue;
          goals.push({ minute: min, note: (args[i + 1] ?? "").trim() });
        }
      }
      // Plain form: Ronaldo 12', 45+1' (pen.)
      if (!/\{\{\s*(?:goal|gol)\b/i.test(c)) {
        const body = strip(c).replace(/^.*?Ronaldo/, "");
        for (const m of body.matchAll(/(\d{1,3}(?:\+\d{1,2})?)\s*['′]\s*(\((?:pen\.?|penalty|p)\))?/gi))
          goals.push({ minute: m[1], note: m[2] ? "pen." : "" });
      }
      if (/\{\{\s*pengoal/i.test(c)) goals.push({ shootout: true });
    }
  }
  return found ? goals.filter((g) => !g.shootout) : null;
}

function sections(w) {
  const out = [];
  const path = [];
  let start = 0;
  let cur = [];
  const re = /^(={2,5})\s*(.*?)\s*\1\s*$/gm;
  let m;
  while ((m = re.exec(w))) {
    out.push({ path: [...cur], text: w.slice(start, m.index) });
    const level = m[1].length - 2;
    path.length = level;
    path[level] = strip(m[2]);
    cur = [...path];
    start = re.lastIndex;
  }
  out.push({ path: [...cur], text: w.slice(start) });
  return out;
}

function boxField(box, name) {
  // Fields usually start a line, but some boxes chain them ("|id=|date = …").
  const clean = box.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "");
  const m = clean.match(
    new RegExp(`(?:\\n|=)\\s*\\|\\s*${name}\\s*=([\\s\\S]*?)(?=\\n\\s*\\|\\s*[a-z0-9_]+\\s*=|\\|\\s*[a-z0-9_]+\\s*=\\s*\\||\\n\\}\\}$)`, "i"),
  );
  return m ? m[1].trim() : "";
}

function fromBoxes(text, ctx) {
  const rows = [];
  // Balanced template scan for football boxes.
  let i = 0;
  while ((i = text.search(/\{\{\s*[Ff]ootball ?box/)) >= 0) {
    let depth = 0,
      j = i;
    for (; j < text.length; j++) {
      if (text.startsWith("{{", j)) {
        depth++;
        j++;
      }
      else if (text.startsWith("}}", j)) {
        depth--;
        j++;
        if (depth === 0) break;
      }
    }
    const box = text.slice(i, j + 1);
    text = text.slice(j + 1);
    const g1 = ronaldoGoals(boxField(box, "goals1"));
    const g2 = ronaldoGoals(boxField(box, "goals2"));
    const team1 = strip(boxField(box, "team1"));
    const team2 = strip(boxField(box, "team2"));
    const clubIs1 = ctx.clubRe.test(team1);
    const clubIs2 = ctx.clubRe.test(team2);
    const goals = clubIs1 ? g1 : clubIs2 ? g2 : g1 ?? g2;
    const own = clubIs1 ? g2 : clubIs2 ? g1 : null;
    if (!goals?.length && !own?.length) continue;
    rows.push({
      date: isoDate(boxField(box, "date")),
      home: team1,
      away: team2,
      score: strip(boxField(box, "score")).replace(/\s*\(.*$/, "").replace(/-/g, "–"),
      aet: /a\.?e\.?t|extra time/i.test(boxField(box, "score")) || /^y(es)?$/i.test(strip(boxField(box, "aet"))),
      penalties: strip(boxField(box, "penaltyscore")) || undefined,
      round: strip(boxField(box, "round")),
      goals: goals ?? [],
      opposingSideRonaldo: own?.length ? own : undefined,
      format: "box",
    });
  }
  return rows;
}

function fromTables(text, ctx) {
  const rows = [];
  for (const t of text.match(/\n\{\|[\s\S]*?\n\|\}/g) ?? []) {
    const headers = [...t.matchAll(/^!\s*(?:[^|\n]*\|)?\s*(.*)$/gm)].flatMap((h) => h[1].split("!!")).map((h) => strip(h).toLowerCase());
    const col = (re) => headers.findIndex((h) => re.test(h));
    const ci = { date: col(/^date/), opp: col(/^opponent/), ha: col(/h\s*\/\s*a|venue/), res: col(/result|score/), sc: col(/scorer|goalscorer/), round: col(/^round/) };
    if (ci.date < 0 || ci.sc < 0) continue;
    for (const r of t.split(/\n\|-[^\n]*/).slice(1)) {
      const cells = r
        .split(/\n\|(?!\})/)
        .slice(1)
        .flatMap((c) => c.split(/\|\|/))
        .map((c) => (/^[^[{|]*\|(?!\|)/.test(c) && /style=|bgcolor|align=|rowspan|colspan/.test(c.split("|")[0]) ? c.slice(c.indexOf("|") + 1) : c));
      if (cells.length < headers.length - 1) continue;
      const goals = ronaldoGoals(cells[ci.sc]);
      if (!goals?.length) continue;
      const opp = strip(cells[ci.opp] ?? "");
      const ha = strip(cells[ci.ha] ?? "").toUpperCase();
      rows.push({
        date: isoDate(cells[ci.date]),
        home: ha.startsWith("A") ? opp : ctx.clubName,
        away: ha.startsWith("A") ? ctx.clubName : opp,
        venue: ha,
        score: strip(cells[ci.res] ?? "").replace(/\s*\(.*$/, ""),
        scorePerspective: "club F–A",
        round: ci.round >= 0 ? strip(cells[ci.round]) : "",
        goals,
        format: "table",
      });
    }
  }
  return rows;
}

const CLUBS = {
  "manchester-united": { name: "Manchester United", re: /manchester united|man(chester)? utd|^united$/i },
  "real-madrid": { name: "Real Madrid", re: /real madrid/i },
  juventus: { name: "Juventus", re: /juventus/i },
  "al-nassr": { name: "Al Nassr", re: /al[- ]?nassr/i },
};

const all = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".wiki")).sort()) {
  const club = Object.keys(CLUBS).find((c) => f.startsWith(c));
  const season = f.slice(club.length + 1, club.length + 8);
  const w = fs.readFileSync(`${dir}/${f}`, "utf8");
  const ctx = { clubRe: CLUBS[club].re, clubName: CLUBS[club].name };
  for (const s of sections(w)) {
    if (s.path.some((p) => /statistic|squad|transfer|player|reference|kit|contract|award|goalscor|appearance|discipl|clean sheet/i.test(p))) continue;
    const found = [...fromBoxes(s.text, ctx), ...fromTables(s.text, ctx)];
    for (const r of found) {
      const competition = competitionOf(s.path, club);
      if (competition === null) continue;
      all.push({ club, season, competition, heading: s.path.join(" > "), page: f, ...r });
    }
  }
}
fs.writeFileSync(`${dir}/../wiki-scoring-matches.json`, JSON.stringify(all, null, 1));
const tally = {};
for (const r of all) {
  const k = `${r.club} ${r.season}`;
  tally[k] ??= { matches: 0, goals: 0, unknownComp: 0, noDate: 0, noMinute: 0 };
  tally[k].matches++;
  tally[k].goals += r.goals.length;
  if (r.competition === "UNKNOWN") tally[k].unknownComp++;
  if (!r.date) tally[k].noDate++;
  tally[k].noMinute += r.goals.filter((g) => !g.minute).length;
}
console.table(tally);
