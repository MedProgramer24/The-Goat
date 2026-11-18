// Stage C — per-goal video coverage for one batch. For every goal of the batch's matches, the
// first candidate that PLAYS when embedded is chosen; every candidate tried is recorded with
// its availability. Featured matches keep their existing curated videos (career.ts).
// usage: node docs/research/archive/scripts/video-coverage.mjs <picks.json> <check.json> <out.json> <club:season>...
import fs from "node:fs";

const [picksFile, checkFile, outFile, ...batches] = process.argv.slice(2);
const picks = JSON.parse(fs.readFileSync(picksFile, "utf8"));
const check = JSON.parse(fs.readFileSync(checkFile, "utf8"));
const featured = JSON.parse(fs.readFileSync("tests/unit/fixtures/featured-matches.json", "utf8"));
const AVAIL = {
  plays: "plays when embedded",
  blocked: "embedding blocked (plays only on YouTube)",
  "embedding-disabled": "embedding disabled by the uploader",
  unavailable: "removed or private",
};

const goals = [];
for (const b of batches) {
  const [club, season] = b.split(":");
  const rows = JSON.parse(fs.readFileSync(`src/content/archive/${club}.json`, "utf8")).filter(
    (r) => r.season === season && r.goals.length,
  );
  for (const r of rows) {
    const f = featured.find((x) => x.club === club && x.moment.date.value === r.date);
    r.goals.forEach((g, i) => {
      const base = { club, season, date: r.date, match: `${r.home} ${r.score} ${r.away}`, goal: i + 1, minute: g.minute };
      if (f) {
        const v = f.moment.videos?.[i] ?? f.moment.videos?.[0];
        goals.push({
          ...base,
          slug: f.slug,
          featured: true,
          status: v ? "video (featured, unchanged)" : "no video",
          video: v ? { id: v.youtubeId, url: `https://www.youtube.com/watch?v=${v.youtubeId}`, title: v.title, channel: v.channel, channelUrl: v.channelUrl, checked: v.checked } : null,
          tried: [],
        });
        return;
      }
      const cands = picks[r.slug]?.[i] ?? [];
      const tried = cands.map(([id, kind]) => ({
        id,
        kind,
        url: `https://www.youtube.com/watch?v=${id}`,
        title: check[id]?.title,
        channel: check[id]?.channel,
        availability: AVAIL[check[id]?.embed] ?? `not confirmed (${check[id]?.detail ?? "not checked"})`,
      }));
      const ok = cands.find(([id]) => check[id]?.embed === "plays");
      goals.push({
        ...base,
        slug: r.slug,
        featured: false,
        status: ok ? "playable video" : cands.length ? "no playable video (candidates blocked)" : "no candidate found",
        video: ok
          ? {
              id: ok[0],
              kind: ok[1],
              url: `https://www.youtube.com/watch?v=${ok[0]}`,
              title: check[ok[0]].title,
              channel: check[ok[0]].channel,
              channelUrl: check[ok[0]].channelUrl,
              checked: check[ok[0]].checked,
            }
          : null,
        tried,
      });
    });
  }
}
fs.writeFileSync(outFile, JSON.stringify(goals, null, 1) + "\n");
const by = {};
for (const g of goals) {
  const k = `${g.club} ${g.season}`;
  by[k] ??= { goals: 0, playable: 0, featuredVideo: 0, none: 0, goalClip: 0, matchVideo: 0 };
  by[k].goals++;
  if (g.featured && g.video) by[k].featuredVideo++;
  else if (g.video) {
    by[k].playable++;
    if (g.video.kind === "goal") by[k].goalClip++;
    else by[k].matchVideo++;
  } else by[k].none++;
}
console.table(by);
