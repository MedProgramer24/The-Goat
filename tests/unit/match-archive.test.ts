import { describe, expect, it } from "vitest";
import { matchPages, sources } from "@/content/career";
import {
  allMatchPages,
  archiveFor,
  getAnyMatchPage,
  seasonNotes,
  validateArchive,
} from "@/content/match-archive";
import featuredBefore from "./fixtures/featured-matches.json";

/**
 * The complete scoring-match archive (owner approval 2026-11-18; audit:
 * docs/research/05-complete-archive-audit.md). It extends the featured matches; it never
 * replaces or alters them.
 */
describe("match archive", () => {
  it("keeps the 20 featured matches and their videos exactly as they were", () => {
    // Fixture: the featured matches as committed before the archive existed.
    expect(JSON.parse(JSON.stringify(matchPages))).toEqual(featuredBefore);
    expect(featuredBefore).toHaveLength(20);
    for (const f of featuredBefore)
      expect(getAnyMatchPage(f.slug)?.moment).toBe(
        matchPages.find((m) => m.slug === f.slug)!.moment,
      );
  });

  it("holds every scoring match of the approved audit (565 matches, 838 goals)", () => {
    const counts = Object.fromEntries(
      ["manchester-united", "real-madrid", "juventus", "al-nassr"].map((c) => {
        const scored = archiveFor(c).filter((m) => m.counted);
        return [c, [scored.length, scored.reduce((n, m) => n + m.goals, 0)]];
      }),
    );
    expect(counts).toEqual({
      "manchester-united": [111, 145],
      "real-madrid": [274, 450],
      juventus: [75, 101],
      "al-nassr": [101, 137],
    });
    // Sporting CP's 4 matches (5 goals) are its featured pages.
    expect(matchPages.filter((m) => m.club === "sporting-cp")).toHaveLength(4);
  });

  it("puts every featured match in the archive under its featured slug", () => {
    for (const f of matchPages.filter((m) => m.club !== "sporting-cp")) {
      const entry = archiveFor(f.club).find((m) => m.slug === f.slug);
      expect(entry?.featured, f.slug).toBe(true);
    }
    const slugs = allMatchPages.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("labels Wikipedia-only matches as single source, never cross-checked", () => {
    let single = 0;
    for (const p of allMatchPages.filter((m) => !matchPages.includes(m))) {
      for (const f of [p.moment.date, ...p.moment.facts.map((x) => x.fact)]) {
        const publishers = new Set(f.sources.map((id) => sources[id].publisher));
        if (f.status === "cross-checked")
          expect([...publishers].some((x) => x === "UEFA" || x === "Premier League")).toBe(true);
        if (f.status === "single") expect([...publishers]).toEqual(["Wikipedia"]);
      }
      // Scoring matches only (the disputed 2010 goal is not one).
      const scored = p.moment.facts.find((x) => x.label === "His goals")?.fact.status !== "ongoing";
      if (scored && p.moment.date.status === "single") single++;
    }
    // 390 Wikipedia-only matches in the audit, less the featured ones among them.
    const featuredSingle = ["manchester-united", "real-madrid", "juventus", "al-nassr"]
      .flatMap(archiveFor)
      .filter((m) => m.featured && m.status === "single").length;
    expect(single + featuredSingle).toBe(390);
  });

  it("shows both values for each of the 28 disputed goal minutes", () => {
    // Archive pages only: the featured matches keep their own curated facts.
    const disputed = allMatchPages
      .filter((m) => !matchPages.includes(m))
      .flatMap((p) => p.moment.facts)
      .filter((f) => /^Goal/.test(f.label) && f.fact.status === "ongoing");
    const featuredDisputed = ["manchester-united", "real-madrid"]
      .flatMap(archiveFor)
      .filter((m) => m.featured)
      .reduce((n, m) => n + m.minuteDisputes, 0);
    expect(disputed.length + featuredDisputed).toBe(28);
    for (const d of disputed) {
      expect(d.fact.claims).toHaveLength(2);
      expect(new Set(d.fact.claims!.map((c) => c.value)).size).toBe(2);
    }
  });

  it("keeps the 2010 Real Sociedad goal disputed and out of the confirmed total", () => {
    const m = getAnyMatchPage("2010-09-19-real-madrid-real-sociedad")!;
    const goals = m.moment.facts.find((f) => f.label === "His goals")!.fact;
    expect(goals.status).toBe("ongoing");
    expect(goals.claims).toHaveLength(2);
    expect(archiveFor("real-madrid").find((x) => x.date === "2010-09-19")?.counted).toBe(false);
  });

  it("keeps the Al Nassr 2026–27 count under research (8 v 9), not resolved", () => {
    const note = seasonNotes["al-nassr|2026–27"];
    expect(note.status).toBe("ongoing");
    expect(note.claims?.map((c) => c.value.split(" ")[0])).toEqual(["8", "9"]);
    const goal = getAnyMatchPage("2026-10-23-al-nassr-al-faisaly")!.moment.facts.find(
      (f) => f.label === "His goals",
    )!.fact;
    expect(goal.status).toBe("ongoing");
    expect(archiveFor("al-nassr").find((m) => m.date === "2026-10-23")?.counted).toBe(false);
  });

  it("passes the evidence rules", () => {
    expect(validateArchive()).toEqual([]);
  });
});
