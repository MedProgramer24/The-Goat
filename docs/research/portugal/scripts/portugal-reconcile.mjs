// Three-way reconciliation of the 146 goals:
//  W = Wikipedia list (pinned rev 1385409656), U = UEFA match-data goal events,
//  A = UEFA.com article "Cristiano Ronaldo's 146 international goals" (27 Sep 2026): minute + method.
import fs from "node:fs";
const dir = process.argv[2];
const W = JSON.parse(fs.readFileSync(`${dir}/goals.json`, "utf8"));
const U = JSON.parse(fs.readFileSync(`${dir}/uefa/uefa-portugal.json`, "utf8"));
// Article minutes, goal 1..146 (as printed on the page).
const AM = "90+3 26 57 76 39 69 28 42 32 30 84 80 24 63 30 55 75 37 73 90+1 63 78 87 85 3 20 43 35 85 90+2 8 53 28 74 79 51 28 23 36 87 68 77 83 82 50 77 79 21 83 80 90+5 72 29 55 58 40 36 45 50 62 50 2 4 47 68 65 28 85 36 65 18 41 63 8 33 3 29 64 63 90+2 90+4 4 44 88 4 25 88 90 80 7 62 65 76 65 72 7 22 65 86 45 72 85 51 44 87 90+2 15 31 60 89 90+6 37 8 13 87 35 39 65 51 63 9 31 89 29 72 5 20 46 50 60 34 88 37 72 87 72 68 61 21 46 58 22 45+3 6 39 68".split(" ");
// Article penalties and free-kicks (goal numbers).
const AP = [12, 22, 28, 53, 67, 75, 77, 82, 90, 95, 96, 105, 108, 109, 113, 114, 118, 119, 124, 126, 134, 141, 146];
const AF = [8, 25, 27, 30, 31, 43, 70, 84, 86, 100, 120];
if (AM.length !== 146) throw new Error("article minutes " + AM.length);
const out = [];
const wByDate = {};
for (const g of W) (wByDate[g.date] ??= []).push(g);
// UEFA kick-off dates are UTC; a late kick-off in the Americas lands on the next UTC day.
const uFor = (date) => U.find((m) => m.date === date) ?? U.find((m) => m.goals.length && Math.abs(new Date(m.date) - new Date(date)) <= 864e5 && m.date > date);
for (const [date, gs] of Object.entries(wByDate)) {
  const u = uFor(date);
  const ug = (u?.goals ?? []).filter((g) => g.type !== "OWN_GOAL").sort((a, b) => a.minute - b.minute || (a.injury ?? 0) - (b.injury ?? 0));
  gs.forEach((g, i) => {
    const a = AM[g.no - 1];
    const e = ug[i];
    const um = e ? (e.injury ? `${e.minute}+${e.injury}` : String(e.minute)) : null;
    const issues = [];
    if (um && um !== a) issues.push(`minute UEFA-data ${um} vs article ${a}`);
    const wp = Boolean(g.penalty), ap = AP.includes(g.no), up = e ? e.type === "PENALTY" : null;
    if (wp !== ap || (up !== null && up !== ap)) issues.push(`penalty W ${wp} A ${ap} U ${up}`);
    out.push({ ...g, minute: a, method: AF.includes(g.no) ? "free-kick" : ap ? "penalty" : "", uefaMatchId: u?.uefaId, uefaComp: u?.comp, sources: [u ? "uefa-data" : null, "uefa-article", "wikipedia"].filter(Boolean), issues });
  });
}
out.sort((a, b) => a.no - b.no);
fs.writeFileSync(`${dir}/goals-reconciled.json`, JSON.stringify(out, null, 1));
const withIssues = out.filter((g) => g.issues.length);
console.log("goals", out.length, "| UEFA match data covers", out.filter((g) => g.uefaMatchId).length, "| issues", withIssues.length);
for (const g of withIssues) console.log(`#${g.no} ${g.date} ${g.opponent} ${g.competition}: ${g.issues.join("; ")}`);
console.log("not in UEFA match data:", out.filter((g) => !g.uefaMatchId).map((g) => `#${g.no} ${g.date} ${g.opponent} ${g.competition}`).join(" | "));
