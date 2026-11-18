// Stage C — candidate goal videos per archive match (YouTube public search results).
// usage: node yt-search.mjs <project root> <club:season>... > candidates.json
import fs from "node:fs";

const root = process.argv[2];
const batches = process.argv.slice(3).map((x) => x.split(":"));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CLUB = { "manchester-united": /manchester united|man(chester)? utd|^united$/i, "real-madrid": /real madrid/i };
const SHORT = { "manchester-united": "Man Utd", "real-madrid": "Real Madrid" };

async function search(q) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=US`;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en" }, signal: AbortSignal.timeout(30000) });
      const s = await r.text();
      const m = s.match(/var ytInitialData = (\{.*?\});<\/script>/);
      if (!m) throw new Error("no data");
      const out = [];
      JSON.stringify(JSON.parse(m[1]), (k, v) => {
        if (v?.videoRenderer) {
          const x = v.videoRenderer;
          out.push({
            id: x.videoId,
            title: x.title?.runs?.map((r) => r.text).join("") ?? "",
            channel: x.ownerText?.runs?.[0]?.text ?? "",
            length: x.lengthText?.simpleText ?? "",
            age: x.publishedTimeText?.simpleText ?? "",
          });
        }
        return v;
      });
      await wait(1200);
      return out.slice(0, 10);
    } catch {
      await wait(3000 * (i + 1));
    }
  }
  return [];
}

const result = [];
for (const [club, season] of batches) {
  const rows = JSON.parse(fs.readFileSync(`${root}/src/content/archive/${club}.json`, "utf8")).filter((r) => r.season === season && r.goals.length);
  for (const r of rows) {
    const opp = CLUB[club].test(r.home) ? r.away : r.home;
    const [y, mo, d] = r.date.split("-");
    const queries = [
      `Cristiano Ronaldo goal vs ${opp} ${y}`,
      `${r.home} vs ${r.away} ${d}.${mo}.${y}`,
      `Ronaldo ${opp} ${SHORT[club]} ${season} ${r.competition}`,
    ];
    const seen = new Map();
    for (const q of queries) for (const c of await search(q)) if (!seen.has(c.id)) seen.set(c.id, { ...c, q });
    result.push({ club, season, slug: r.slug, date: r.date, match: `${r.home} ${r.score} ${r.away}`, competition: r.competition, goals: r.goals.map((g) => g.minute), candidates: [...seen.values()] });
    console.error(r.date, r.home, r.score, r.away, seen.size);
  }
}
console.log(JSON.stringify(result, null, 1));
