// Stage C — the batch's final per-goal video record, integration data and report, built from
// the playback checks (batch-NN-checks.json), the candidates (batch-NN-candidates.json) and
// the visual verification decisions (batch-NN-verification.json).
// usage: node docs/research/archive/scripts/video-batch-report.mjs <NN> <club:season>...
import fs from "node:fs";

const [nn, ...batches] = process.argv.slice(2);
const dir = "docs/research/videos";
const cand = JSON.parse(fs.readFileSync(`${dir}/batch-${nn}-candidates.json`, "utf8"));
const check = JSON.parse(fs.readFileSync(`${dir}/batch-${nn}-checks.json`, "utf8"));
const ver = JSON.parse(fs.readFileSync(`${dir}/batch-${nn}-verification.json`, "utf8"));
const featured = JSON.parse(fs.readFileSync("tests/unit/fixtures/featured-matches.json", "utf8"));
const AVAIL = { plays: "plays when embedded", blocked: "embedding blocked (plays only on YouTube)", "embedding-disabled": "embedding disabled", unavailable: "removed or private" };
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const goals = [];
for (const b of batches) {
  const [club, season] = b.split(":");
  const rows = JSON.parse(fs.readFileSync(`src/content/archive/${club}.json`, "utf8")).filter((r) => r.season === season && r.goals.length);
  for (const r of rows) {
    const f = featured.find((x) => x.club === club && x.moment.date.value === r.date);
    r.goals.forEach((g, i) => {
      const base = { club, season, slug: f?.slug ?? r.slug, date: r.date, match: `${r.home} ${r.score} ${r.away}`, goal: i + 1, minute: g.minute };
      if (f) {
        const v = f.moment.videos?.[i] ?? f.moment.videos?.[0];
        goals.push({ ...base, category: v ? "featured" : "none", video: v ? { id: v.youtubeId, title: v.title, channel: v.channel } : null, note: "Featured match: its curated video is unchanged (checked 2026-11-17)." });
        return;
      }
      const v = ver[`${r.slug}#${i + 1}`];
      const tried = (cand[r.slug]?.[i] ?? []).map(([id, kind]) => ({ id, kind, availability: AVAIL[check[id]?.embed] ?? "not checked", title: check[id]?.title, channel: check[id]?.channel }));
      let category;
      if (v?.verdict === "goal-clip") category = "goal-clip";
      else if (v?.verdict === "match-video") category = "match-video";
      else if (v?.verdict === "plays-unconfirmed") category = "plays-unconfirmed";
      else if (tried.length && tried.every((t) => t.availability !== "plays when embedded")) category = "blocked";
      else if (!tried.length) category = "none";
      else category = "plays-unconfirmed";
      const id = v?.id ?? null;
      goals.push({
        ...base,
        category,
        video: id ? { id, url: `https://www.youtube.com/watch?v=${id}`, title: check[id].title, channel: check[id].channel, channelUrl: check[id].channelUrl, checked: check[id].checked, start: v.start || undefined } : null,
        seen: v?.seen,
        rejected: v?.rejected,
        candidate: v?.candidate,
        tried,
      });
    });
  }
}
fs.writeFileSync(`${dir}/batch-${nn}-goals.json`, JSON.stringify(goals, null, 1) + "\n");

// Integration data: the existing GoalVideo shape (career.ts), per match page, in goal order.
const integration = {};
for (const g of goals.filter((x) => x.category === "goal-clip" || x.category === "match-video")) {
  (integration[g.slug] ??= []).push({
    youtubeId: g.video.id,
    label: `Goal ${g.goal}, ${g.minute}'`,
    title: g.video.title,
    channel: g.video.channel,
    channelUrl: g.video.channelUrl,
    checked: g.video.checked,
    kind: g.category,
    ...(g.video.start ? { start: g.video.start } : {}),
  });
}
fs.writeFileSync(`${dir}/batch-${nn}-integration.json`, JSON.stringify(integration, null, 1) + "\n");

// Report.
const NAMES = { "goal-clip": "Confirmed individual goal clips", "match-video": "Match videos with the goal verified (timestamp)", "plays-unconfirmed": "Plays, but the goal is not visually confirmed (not used)", blocked: "Blocked from embedding (every candidate)", none: "No suitable video found", featured: "Featured matches (existing curated video, unchanged)" };
const md = [`# Goal videos — batch ${nn} (${batches.join(", ")})`, "", `Generated from the checks and the visual verification in this folder. Videos are embedded, never downloaded or re-hosted, and are never evidence.`, ""];
const clubs = [...new Set(goals.map((g) => `${g.club} ${g.season}`))];
md.push("| Club / season | Goals | Goal clips | Match videos (verified) | Plays, unconfirmed | Blocked | None | Featured |", "|---|---|---|---|---|---|---|---|");
for (const c of clubs) {
  const gs = goals.filter((g) => `${g.club} ${g.season}` === c);
  const n = (k) => gs.filter((g) => g.category === k).length;
  md.push(`| ${c} | ${gs.length} | ${n("goal-clip")} | ${n("match-video")} | ${n("plays-unconfirmed")} | ${n("blocked")} | ${n("none")} | ${n("featured")} |`);
}
for (const k of ["goal-clip", "match-video", "plays-unconfirmed", "blocked", "none", "featured"]) {
  const gs = goals.filter((g) => g.category === k);
  md.push("", `## ${NAMES[k]} (${gs.length})`, "");
  if (!gs.length) {
    md.push("None.");
    continue;
  }
  for (const g of gs) {
    const v = g.video;
    const line = `- ${g.date} ${g.match}, goal ${g.goal} (${g.minute}')`;
    if (k === "goal-clip" || k === "match-video")
      md.push(`${line}: [${v.title}](${v.url}) by ${v.channel}${v.start ? `, starts at ${fmt(v.start)}` : ""}. Seen: ${g.seen}`);
    else if (k === "plays-unconfirmed") md.push(`${line}: candidate ${g.candidate}. ${g.seen ?? ""}`);
    else if (k === "blocked") md.push(`${line}: ${g.tried.length} candidates, all blocked (${g.tried.map((t) => t.id).join(", ")}).`);
    else if (k === "featured") md.push(`${line}: ${v.title} (${v.channel}).`);
    else md.push(line);
  }
}
fs.writeFileSync(`${dir}/batch-${nn}-report.md`, md.join("\n") + "\n");
console.log(md.slice(4, 4 + clubs.length + 2).join("\n"));
console.log("integration matches:", Object.keys(integration).length, "videos:", Object.values(integration).flat().length);
