/**
 * The complete scoring-match archive (owner approval, 2026-11-18; data audit:
 * docs/research/05-complete-archive-audit.md). Every match in which he scored, for every club,
 * as ordinary match pages (a `Moment` with `page: true`), so each one opens on the same match
 * display, address scheme and player as the featured matches on the walls.
 *
 * The featured matches stay exactly as curated in `career.ts`: where an archive row and a
 * featured match share a club and date, the featured match (its slug, facts and videos) wins.
 *
 * Evidence (the same rules as the career record, checked by the same `factErrors`):
 * - cross-checked: official match data (UEFA or the Premier League) and Wikipedia agree on his
 *   goals in that match;
 * - single: Wikipedia's season page only (named on every such figure);
 * - ongoing: the sources disagree (both values shown), or the record is disputed.
 */
import {
  careerOf,
  factErrors,
  matchPages,
  sources,
  videoErrors,
  type Fact,
  type GoalVideo,
  type Moment,
} from "./career";
import alNassr from "./archive/al-nassr.json";
import juventus from "./archive/juventus.json";
import manchesterUnited from "./archive/manchester-united.json";
import portugal from "./archive/portugal.json";
import realMadrid from "./archive/real-madrid.json";
import archiveVideos from "./archive/videos.json";

/**
 * Goal videos for archive matches, by match page (video batches: each upload plays when
 * embedded and its goal was seen by eye; docs/research/videos/). Featured matches keep their own.
 */
const VIDEOS = archiveVideos as Record<string, GoalVideo[]>;

type ArchiveGoal = {
  minute: string;
  penalty?: boolean;
  /** A direct free kick (the national team's goal list records the method). */
  freeKick?: boolean;
  status: "cross-checked" | "single" | "ongoing";
  officialMinute?: string;
  /** Another minute from other sources than official match data (evidence corrections). */
  altMinute?: { value: string; sources: string[]; note: string };
};
export type ArchiveRow = {
  slug: string;
  season: string;
  date: string;
  competition: string;
  round?: string;
  home: string;
  away: string;
  score: string;
  aet?: boolean;
  penalties?: string;
  goals: ArchiveGoal[];
  status: "cross-checked" | "single" | "ongoing";
  /** Wikipedia season page (source id). */
  wiki: string;
  /** Official match data (source id), where read. */
  official?: string;
  /**
   * Where the goal minutes come from when the Wikipedia source gives none (the national team:
   * UEFA.com's goal list). A minute on which UEFA's match data differs is shown both ways.
   */
  minuteSource?: string;
  /** A date corrected against Wikipedia's, with the source that gives it and why. */
  dateCorrection?: { sources: string[]; note: string };
  note?: string;
};

const DATA: Record<string, ArchiveRow[]> = {
  "manchester-united": manchesterUnited as ArchiveRow[],
  "real-madrid": realMadrid as ArchiveRow[],
  juventus: juventus as ArchiveRow[],
  "al-nassr": [
    ...(alNassr as ArchiveRow[]),
    // Found by the 2026–27 count investigation (2026-11-18): first credited to him, then recorded
    // as an own goal (evidence batch 1, owner approval 2026-11-18). Listed with its history.
    {
      slug: "2026-10-23-al-nassr-al-faisaly",
      season: "2026–27",
      date: "2026-10-23",
      competition: "Saudi Pro League",
      round: "11",
      home: "Al Faisaly",
      away: "Al-Nassr",
      score: "1–3",
      goals: [],
      status: "cross-checked",
      wiki: "wiki-al-nassr-2026-27",
      official: "spl-match-al-faisaly-2026",
    } satisfies ArchiveRow,
  ].sort((a, b) => a.date.localeCompare(b.date)),
  // The national team (amendment A-004): every match he scored in, from the reconciled research
  // data (docs/research/08-portugal-research.md; generator in docs/research/portugal/scripts).
  portugal: portugal as ArchiveRow[],
};

/**
 * Goals whose attribution the sources dispute: listed, both sides shown, never counted. A
 * dispute settled by stronger evidence keeps its page and its history, with the outcome.
 */
type Dispute = {
  note: string;
  claims: { value: string; sources: string[] }[];
  /** Settled: the attribution the evidence supports, and why. */
  resolved?: { value: string; sources: string[]; note: string };
};
const DISPUTES: Record<string, Dispute> = {
  "2010-09-19-real-madrid-real-sociedad": {
    note: "Disputed attribution: Marca credits Ronaldo; La Liga and UEFA credit Pepe (74'), as do Wikipedia's season page and its career table. Not counted in his 450 Real Madrid goals unless new evidence resolves it.",
    claims: [
      {
        value: "1 (Marca, as cited in the career table's footnote)",
        sources: ["wikipedia-career"],
      },
      { value: "0: the goal is credited to Pepe", sources: ["wiki-real-madrid-2010-11"] },
    ],
  },
  "2026-10-23-al-nassr-al-faisaly": {
    note: "Disputed attribution of the 49th-minute goal (2–0): the Saudi Pro League credited Ronaldo on the day; Opta and Wikipedia's season page record an own goal by Andrei Girotto.",
    resolved: {
      value: "0: the 2–0 is an own goal by Andrei Girotto",
      sources: ["spl-match-al-faisaly-2026", "wiki-al-nassr-2026-27"],
      note: "Correction (18 Nov 2026). On the day, the referee's report and the Saudi Pro League credited Ronaldo with the 49th-minute goal from João Félix's free kick (ESPN, 23 Oct 2026), and it was presented as his 982nd career goal. The league's match centre now records it as an own goal by Andrei Girotto, Opta records the same, and the league's current statistics exclude it (Yahoo Sports, 28 Oct 2026). His header in the 52nd minute was ruled out by VAR. Not counted: Al Nassr 137 goals, 8 in 2026–27.",
    },
    claims: [
      {
        value: "1: the Saudi Pro League credits him (reported by ESPN)",
        sources: ["espn-al-faisaly-2026"],
      },
      {
        value: "0: an own goal by Andrei Girotto (Opta, reported by ESPN; Wikipedia's season page)",
        sources: ["espn-al-faisaly-2026", "wiki-al-nassr-2026-27"],
      },
    ],
  },
};

/** Season-level evidence notes (shown with the season in the archive). */
export const seasonNotes: Record<string, Fact> = {
  "al-nassr|2026–27": {
    value: "8 goals",
    status: "single",
    sources: ["wiki-al-nassr-2026-27"],
    asOf: "2026-11-17",
    note: "7 league, 1 AFC Champions League Elite. Corrected from 9 (Wikipedia's career table, 29 Oct 2026), which still counts the 2–0 at Al Faisaly on 23 Oct; the Saudi Pro League now records that goal as an own goal (see that match).",
  },
};

const roundLabel = (round?: string) =>
  !round ? "" : /^\d+$/.test(round) ? `Matchday ${round}` : round;

/** A match-level figure: cross-checked when official data agrees, else Wikipedia only. */
function matchFact(r: ArchiveRow, value: string): Fact {
  return r.official && r.status === "cross-checked"
    ? { value, status: "cross-checked", sources: [r.official, r.wiki] }
    : { value, status: "single", sources: [r.wiki] };
}

function goalFact(r: ArchiveRow, g: ArchiveGoal): Fact {
  const pen = g.penalty ? " (penalty)" : g.freeKick ? " (free kick)" : "";
  if (g.altMinute)
    return {
      value: `${g.minute}' or ${g.altMinute.value}'${pen}`,
      status: "ongoing",
      sources: [r.wiki, ...g.altMinute.sources],
      note: g.altMinute.note,
      claims: [
        { value: `${g.minute}'`, sources: [r.wiki] },
        { value: `${g.altMinute.value}'`, sources: g.altMinute.sources },
      ],
    };
  if (r.minuteSource) {
    // Both minute sources are UEFA's, one lineage group: never cross-checked on their own.
    if (g.status === "ongoing" && r.official && g.officialMinute)
      return {
        value: `${g.minute}' or ${g.officialMinute}'${pen}`,
        status: "ongoing",
        sources: [r.minuteSource, r.official],
        note: "UEFA.com's goal list and UEFA's match data give different minutes for this goal. Both are shown; not resolved.",
        claims: [
          { value: `${g.minute}'`, sources: [r.minuteSource] },
          { value: `${g.officialMinute}'`, sources: [r.official] },
        ],
      };
    return { value: `${g.minute}'${pen}`, status: "single", sources: [r.minuteSource] };
  }
  if (g.status === "ongoing" && r.official && g.officialMinute)
    return {
      value: `${g.minute}' or ${g.officialMinute}'${pen}`,
      status: "ongoing",
      sources: [r.official, r.wiki],
      note: "The two sources give different minutes for this goal (often a timing convention). Both are shown; not resolved.",
      claims: [
        { value: `${g.minute}'`, sources: [r.wiki] },
        { value: `${g.officialMinute}'`, sources: [r.official] },
      ],
    };
  if (g.status === "cross-checked" && r.official)
    return { value: `${g.minute}'${pen}`, status: "cross-checked", sources: [r.official, r.wiki] };
  return { value: `${g.minute}'${pen}`, status: "single", sources: [r.wiki] };
}

function toMoment(r: ArchiveRow): Moment {
  const result = `${r.score}${r.aet ? " (after extra time)" : ""}${r.penalties ? `, ${r.penalties} on penalties` : ""}`;
  const facts: Moment["facts"] = [{ label: "Result", fact: matchFact(r, result) }];
  if (r.goals.length) {
    facts.push({ label: "His goals", fact: matchFact(r, String(r.goals.length)) });
    r.goals.forEach((g, i) =>
      facts.push({ label: r.goals.length > 1 ? `Goal ${i + 1}` : "Goal", fact: goalFact(r, g) }),
    );
  } else {
    const d = DISPUTES[r.slug];
    const all = [...new Set(d.claims.flatMap((c) => c.sources))];
    if (d.resolved) {
      facts.push({
        label: "His goals",
        fact: {
          value: d.resolved.value,
          status: "cross-checked",
          sources: d.resolved.sources,
          note: d.resolved.note,
        },
      });
      // The disagreement stays on the page as history: what each source recorded.
      facts.push({
        label: "Earlier attribution",
        fact: {
          value: "credited to Ronaldo on the day; corrected to an own goal",
          status: "ongoing",
          sources: all,
          note: `Settled; kept as the record of the disagreement. ${d.note}`,
          claims: d.claims,
        },
      });
    } else
      facts.push({
        label: "His goals",
        fact: { value: "0 or 1", status: "ongoing", sources: all, note: d.note, claims: d.claims },
      });
  }
  const round = roundLabel(r.round);
  return {
    id: r.slug,
    page: true,
    date: r.dateCorrection
      ? {
          value: r.date,
          status: "single",
          sources: r.dateCorrection.sources,
          note: r.dateCorrection.note,
        }
      : matchFact(r, r.date),
    title: `${r.home} ${r.score} ${r.away}${r.aet ? " (after extra time)" : ""}`,
    competition: round ? `${r.competition}, ${round}` : r.competition,
    facts,
    ...(VIDEOS[r.slug] ? { videos: VIDEOS[r.slug] } : {}),
  };
}

export type ArchiveEntry = {
  /** The page to open: the featured match's slug when it is on the wall. */
  slug: string;
  season: string;
  date: string;
  competition: string;
  title: string;
  goals: number;
  status: ArchiveRow["status"];
  /** One of the curated matches on the physical wall. */
  featured: boolean;
  /** Counted in the confirmed totals (false for a disputed goal). */
  counted: boolean;
  /** A goal-less row: still disputed, or settled as not his (e.g. an own goal). */
  outcome?: "disputed" | "notHis";
  /** Minutes on which the sources disagree. */
  minuteDisputes: number;
  /** The official source that cross-checks it (UEFA, Premier League), if any. */
  officialPublisher?: string;
};

const featuredOn = (club: string, date: string) =>
  matchPages.find((p) => p.club === club && p.moment.date.value === date);

/** Every match in which he scored for a club, oldest first, with the featured ones marked. */
export function archiveFor(club: string): ArchiveEntry[] {
  return (DATA[club] ?? []).map((r) => {
    const f = featuredOn(club, r.date);
    return {
      slug: f?.slug ?? r.slug,
      season: r.season,
      date: r.date,
      competition: r.competition,
      title: f?.moment.title ?? `${r.home} ${r.score} ${r.away}`,
      goals: r.goals.length,
      status: r.status,
      featured: Boolean(f),
      counted: r.goals.length > 0,
      outcome: r.goals.length ? undefined : DISPUTES[r.slug]?.resolved ? "notHis" : "disputed",
      minuteDisputes: r.goals.filter((g) => g.status === "ongoing").length,
      officialPublisher:
        r.official && r.status === "cross-checked" ? sources[r.official]?.publisher : undefined,
    };
  });
}

/** Archive matches that are not already featured, as match pages. */
const archivePages = Object.entries(DATA).flatMap(([club, rows]) =>
  rows
    .filter((r) => !featuredOn(club, r.date))
    .map((r) => ({
      slug: r.slug,
      club: club as (typeof matchPages)[number]["club"],
      moment: toMoment(r),
    })),
);

/** Every match page: the featured ones (unchanged) first, then the rest of the archive. */
export const allMatchPages = [...matchPages, ...archivePages];
const bySlug = new Map(allMatchPages.map((m) => [m.slug, m]));

export function getAnyMatchPage(slug: string) {
  return bySlug.get(slug);
}

// ---------- Validation (runs at load: a bad archive record fails the build) ----------

export function validateArchive(): string[] {
  const errors: string[] = [];
  if (bySlug.size !== allMatchPages.length) errors.push("archive: duplicate match slug");
  for (const [club, rows] of Object.entries(DATA)) {
    if (!careerOf(club)) errors.push(`archive: unknown club ${club}`);
    for (const r of rows) {
      const where = `archive ${r.slug}`;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date)) errors.push(`${where}: date must be ISO`);
      if (
        !r.goals.length &&
        (!DISPUTES[r.slug] || (!DISPUTES[r.slug].resolved && r.status !== "ongoing"))
      )
        errors.push(`${where}: a match without his goal must be a documented dispute`);
      if (!r.goals.length && DISPUTES[r.slug]?.resolved && r.status !== "cross-checked")
        errors.push(`${where}: a settled dispute must rest on the official record`);
      if (r.status === "cross-checked" && !r.official)
        errors.push(`${where}: cross-checked needs the official match data`);
    }
  }
  for (const p of archivePages) {
    errors.push(...factErrors(`archive ${p.slug} date`, p.moment.date));
    for (const f of p.moment.facts)
      errors.push(...factErrors(`archive ${p.slug} ${f.label}`, f.fact));
  }
  for (const [k, f] of Object.entries(seasonNotes)) errors.push(...factErrors(`season ${k}`, f));
  for (const [slug, videos] of Object.entries(VIDEOS)) {
    const page = archivePages.find((p) => p.slug === slug);
    if (!page)
      errors.push(`videos: ${slug} is not an archive match page (featured matches keep their own)`);
    errors.push(...videoErrors(`videos ${slug}`, videos));
    const goals = page?.moment.facts.filter((f) => /^Goal( \d+)?$/.test(f.label)).length ?? 0;
    if (videos.length > goals) errors.push(`videos: ${slug} has more videos than goals`);
  }
  return errors;
}

const problems = validateArchive();
if (problems.length) throw new Error(`Match archive is invalid:\n- ${problems.join("\n- ")}`);
