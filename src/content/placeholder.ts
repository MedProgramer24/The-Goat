/**
 * VIEW PLACEHOLDER CONTENT, not the M1 data schema (which is not frozen).
 *
 * Only structural, owner-provided facts appear here: the five clubs and their
 * chapter order come from the project brief. Years, cities, statistics and
 * matches are deliberately absent. They are research items, and the UI shows
 * them as "pending verification" until audited data replaces this file.
 */

export type ClubSlug =
  "sporting-cp" | "manchester-united" | "real-madrid" | "juventus" | "al-nassr";

export type PlaceholderClub = {
  slug: ClubSlug;
  /** Club name used descriptively (no crests, kit patterns or club lettering). */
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
];

export type Chapter = { n: number; club: PlaceholderClub; returning: boolean };

/** Chapters 1..6 in career order. A club's second chapter is a return. */
export const chapters: Chapter[] = clubs
  .flatMap((club) => club.chapters.map((n, i) => ({ n, club, returning: i > 0 })))
  .sort((a, b) => a.n - b.n);

export function getClub(slug: string): PlaceholderClub | undefined {
  return clubs.find((c) => c.slug === slug);
}

/** Placeholder match slugs per club, so the match view can be built and tested. */
export const placeholderMatches = clubs.flatMap((club) =>
  [1, 2].map((i) => ({ slug: `placeholder-${club.slug}-${i}`, club, index: i })),
);

export function getPlaceholderMatch(slug: string) {
  return placeholderMatches.find((m) => m.slug === slug);
}
