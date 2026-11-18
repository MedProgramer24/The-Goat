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
import { careerOf, factErrors, matchPages, sources, type Fact, type Moment } from "./career";
import alNassr from "./archive/al-nassr.json";
import juventus from "./archive/juventus.json";
import manchesterUnited from "./archive/manchester-united.json";
import realMadrid from "./archive/real-madrid.json";

type ArchiveGoal = {
  minute: string;
  penalty?: boolean;
  status: "cross-checked" | "single" | "ongoing";
  officialMinute?: string;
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
  note?: string;
};

const DATA: Record<string, ArchiveRow[]> = {
  "manchester-united": manchesterUnited as ArchiveRow[],
  "real-madrid": realMadrid as ArchiveRow[],
  juventus: juventus as ArchiveRow[],
  "al-nassr": [
    ...(alNassr as ArchiveRow[]),
    // Found by the 2026–27 count investigation (2026-11-18); the season page records it as an
    // own goal, so the extraction has no row for it. Listed as a dispute, not counted.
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
      status: "ongoing",
      wiki: "wiki-al-nassr-2026-27",
    } satisfies ArchiveRow,
  ].sort((a, b) => a.date.localeCompare(b.date)),
};

/** Goals whose attribution the sources dispute: listed, both sides shown, never counted. */
const DISPUTES: Record<string, { note: string; claims: { value: string; sources: string[] }[] }> = {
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
    note: "Disputed attribution of the 49th-minute goal (2–0): the Saudi Pro League credits Ronaldo; Opta and Wikipedia's season page record an own goal by Andrei Girotto. This is the difference between 8 and 9 goals in 2026–27. The league's credit is known from ESPN's report; the league's own record has not been read yet. Not counted in the confirmed total.",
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
    value: "8 or 9 goals",
    status: "ongoing",
    sources: ["wiki-al-nassr-2026-27", "wikipedia-career", "espn-al-faisaly-2026"],
    asOf: "2026-11-17",
    note: "The season page lists 8 goals (7 league, 1 AFC Champions League); the career table gives 9 as of 29 Oct 2026. The difference is one disputed goal: Al Faisaly 1–3 Al Nassr, 23 Oct 2026, 49', credited to him by the Saudi Pro League (per ESPN) and recorded as an own goal by Opta and the season page. Not resolved.",
    claims: [
      {
        value: "8 (the 23 Oct goal as an own goal)",
        sources: ["wiki-al-nassr-2026-27", "espn-al-faisaly-2026"],
      },
      {
        value: "9 (the 23 Oct goal credited to him)",
        sources: ["wikipedia-career", "espn-al-faisaly-2026"],
      },
    ],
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
  const pen = g.penalty ? " (penalty)" : "";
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
    facts.push({
      label: "His goals",
      fact: {
        value: "0 or 1",
        status: "ongoing",
        sources: [...new Set(d.claims.flatMap((c) => c.sources))],
        note: d.note,
        claims: d.claims,
      },
    });
  }
  const round = roundLabel(r.round);
  return {
    id: r.slug,
    page: true,
    date: matchFact(r, r.date),
    title: `${r.home} ${r.score} ${r.away}${r.aet ? " (after extra time)" : ""}`,
    competition: round ? `${r.competition}, ${round}` : r.competition,
    facts,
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
      if (!r.goals.length && (r.status !== "ongoing" || !DISPUTES[r.slug]))
        errors.push(`${where}: a match without his goal must be a documented dispute`);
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
  return errors;
}

const problems = validateArchive();
if (problems.length) throw new Error(`Match archive is invalid:\n- ${problems.join("\n- ")}`);
