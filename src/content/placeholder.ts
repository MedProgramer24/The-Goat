/**
 * VIEW PLACEHOLDER CONTENT, not the M1 data schema (which is not frozen).
 *
 * Only structural, owner-provided facts appear here: the five clubs and their
 * chapter order come from the project brief; the Portugal national team is the final
 * chapter (amendment A-004, owner approval 2026-11-19). Years, statistics and matches are
 * not here: they come from the sourced career record (src/content/career.ts),
 * where every figure carries its sources and evidence status.
 */

export type ClubSlug =
  "sporting-cp" | "manchester-united" | "real-madrid" | "juventus" | "al-nassr" | "portugal";

export type PlaceholderClub = {
  slug: ClubSlug;
  /** Club or national-team name used descriptively (no crests, kit patterns or lettering). */
  name: string;
  /** Chapter numbers in career order; two entries for a returning club. */
  chapters: number[];
  /** Low-saturation door-light tint (#RRGGBB), as light only. */
  tint: string;
};

export const clubs: PlaceholderClub[] = [
  { slug: "sporting-cp", name: "Sporting CP", chapters: [1], tint: "#5E8F6E" },
  { slug: "manchester-united", name: "Manchester United", chapters: [2, 5], tint: "#8E5E5E" },
  { slug: "real-madrid", name: "Real Madrid", chapters: [3], tint: "#8A877C" },
  { slug: "juventus", name: "Juventus", chapters: [4], tint: "#7C7F88" },
  { slug: "al-nassr", name: "Al Nassr", chapters: [6], tint: "#8C7A4E" },
  // The national team, 2003–2026: the final chapter (A-004), alongside the club years.
  { slug: "portugal", name: "Portugal", chapters: [7], tint: "#8A5A52" },
];

/** The national team among the chapters (its pages say "national team", not "club"). */
export const isNationalTeam = (slug: string) => slug === "portugal";

export type Chapter = { n: number; club: PlaceholderClub; returning: boolean };

/** Chapters 1..7 in career order. A club's second chapter is a return. */
export const chapters: Chapter[] = clubs
  .flatMap((club) => club.chapters.map((n, i) => ({ n, club, returning: i > 0 })))
  .sort((a, b) => a.n - b.n);

export function getClub(slug: string): PlaceholderClub | undefined {
  return clubs.find((c) => c.slug === slug);
}

// Matches and statistics live in the sourced career record (src/content/career.ts).
