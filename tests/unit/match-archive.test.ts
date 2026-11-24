import { describe, expect, it } from "vitest";
import { careerOf, matchPages, sources } from "@/content/career";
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
    // Rooms built later add their own featured matches; the original 20 stay as committed.
    const original = matchPages.filter((m) => featuredBefore.some((f) => f.slug === m.slug));
    expect(JSON.parse(JSON.stringify(original))).toEqual(featuredBefore);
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
    // The clubs' archive (the national team's minutes are UEFA's own; tested below).
    const clubPages = allMatchPages.filter((m) => !matchPages.includes(m) && m.club !== "portugal");
    for (const p of clubPages) {
      for (const f of [p.moment.date, ...p.moment.facts.map((x) => x.fact)]) {
        const publishers = new Set(f.sources.map((id) => sources[id].publisher));
        // Cross-checked always includes a competition organiser's own record (UEFA, the
        // Premier League, the Saudi Pro League), never Wikipedia alone.
        if (f.status === "cross-checked")
          expect(f.sources.some((id) => sources[id].official)).toBe(true);
        // A corrected date rests on the source that corrected it (owner approval, 2026-11-20).
        if (f.status === "single" && !f.note?.startsWith("Corrected"))
          expect([...publishers]).toEqual(["Wikipedia"]);
        if (f.status === "single") expect(publishers.size).toBe(1);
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

  it("shows both values for each of the 29 disputed goal minutes", () => {
    // 28 from the audit, plus Racing Santander 2010 (22' or 23', evidence check 2026-11-20).
    // Archive pages only: the featured matches keep their own curated facts.
    const disputed = allMatchPages
      .filter((m) => !matchPages.includes(m) && m.club !== "portugal")
      .flatMap((p) => p.moment.facts)
      .filter((f) => /^Goal/.test(f.label) && f.fact.status === "ongoing");
    const featuredDisputed = ["manchester-united", "real-madrid"]
      .flatMap(archiveFor)
      .filter((m) => m.featured)
      .reduce((n, m) => n + m.minuteDisputes, 0);
    expect(disputed.length + featuredDisputed).toBe(29);
    for (const d of disputed) {
      expect(d.fact.claims).toHaveLength(2);
      expect(new Set(d.fact.claims!.map((c) => c.value)).size).toBe(2);
    }
  });

  it("lists all 96 of Portugal's scoring matches and 146 goals, friendlies labelled", () => {
    const rows = archiveFor("portugal");
    expect(rows).toHaveLength(96);
    expect(rows.reduce((n, r) => n + r.goals, 0)).toBe(146);
    expect(rows.filter((r) => r.competition === "Friendly").reduce((n, r) => n + r.goals, 0)).toBe(
      22,
    );
    // Goal counts are cross-checked (UEFA and Wikipedia) in every match.
    expect(rows.every((r) => r.status === "cross-checked" && r.counted)).toBe(true);
    expect(rows.filter((r) => r.featured)).toHaveLength(12);
  });

  it("shows both of UEFA's values for Portugal's 11 disputed minutes, and follows UEFA on penalties", () => {
    const facts = allMatchPages
      .filter((m) => m.club === "portugal" && !matchPages.includes(m))
      .flatMap((p) => p.moment.facts.filter((f) => /^Goal/.test(f.label)));
    const disputed = facts.filter((f) => f.fact.status === "ongoing");
    expect(disputed).toHaveLength(11);
    for (const d of disputed) expect(d.fact.claims).toHaveLength(2);
    // A minute rests on UEFA alone: single source, never cross-checked.
    expect(facts.every((f) => f.fact.status !== "cross-checked")).toBe(true);
    // Penalties as UEFA records them (owner decision, 2026-11-19).
    const goalsOf = (slug: string) =>
      getAnyMatchPage(slug)!
        .moment.facts.filter((f) => /^Goal/.test(f.label))
        .map((f) => f.fact.value);
    expect(goalsOf("2015-06-13-portugal-armenia")[0]).toBe("29' (penalty)");
    expect(goalsOf("2021-10-12-portugal-luxembourg")[1]).toBe("13' (penalty)");
    expect(goalsOf("2022-06-05-portugal-switzerland")[0]).toBe("35'");
  });

  it("applies the evidence corrections of 20 Nov 2026 (Racing, Osasuna, Zaragoza)", () => {
    const goals = (slug: string) =>
      getAnyMatchPage(slug)!.moment.facts.filter((f) => /^Goal/.test(f.label));
    // Racing Santander 2010: a penalty; 22' (Wikipedia) or 23' (UEFA, AP), both shown.
    const racing = goals("2010-04-04-real-madrid-racing-santander")[0].fact;
    expect(racing.value).toBe("22' or 23' (penalty)");
    expect(racing.status).toBe("ongoing");
    // Osasuna 2010: the 89' winner stands (UEFA: "a minute from time"); no change.
    expect(goals("2010-05-02-real-madrid-osasuna")[1].fact.value).toBe("89'");
    // Zaragoza: played on Saturday 19 Dec 2009 (UEFA), not 20 Dec.
    expect(getAnyMatchPage("2009-12-20-real-madrid-zaragoza")).toBeUndefined();
    const zaragoza = getAnyMatchPage("2009-12-19-real-madrid-zaragoza")!.moment.date;
    expect(zaragoza.value).toBe("2009-12-19");
    expect(zaragoza.sources).toEqual(["uefa-news-zaragoza-2009"]);
  });

  it("keeps the 2010 Real Sociedad goal disputed and out of the confirmed total", () => {
    const m = getAnyMatchPage("2010-09-19-real-madrid-real-sociedad")!;
    const goals = m.moment.facts.find((f) => f.label === "His goals")!.fact;
    expect(goals.status).toBe("ongoing");
    expect(goals.claims).toHaveLength(2);
    expect(archiveFor("real-madrid").find((x) => x.date === "2010-09-19")?.counted).toBe(false);
  });

  it("settles the Al Faisaly 2026 goal as an own goal, keeping its history (owner approval)", () => {
    const facts = getAnyMatchPage("2026-10-23-al-nassr-al-faisaly")!.moment.facts;
    const goal = facts.find((f) => f.label === "His goals")!.fact;
    // Settled on the league's own record plus an independent source.
    expect(goal.status).toBe("cross-checked");
    expect(goal.value).toMatch(/own goal by Andrei Girotto/);
    expect(goal.sources.map((id) => sources[id].group)).toContain("org:saudi-pro-league");
    expect(goal.note).toMatch(/credited Ronaldo/);
    // The disagreement stays on the page, with both values and their sources.
    const history = facts.find((f) => f.label === "Earlier attribution")!.fact;
    expect(history.claims).toHaveLength(2);
    const entry = archiveFor("al-nassr").find((m) => m.date === "2026-10-23");
    expect(entry?.counted).toBe(false);
    expect(entry?.outcome).toBe("notHis");
    // Season 8 goals; Al Nassr 137 (league 109).
    expect(seasonNotes["al-nassr|2026–27"].value).toBe("8 goals");
    const nassr = careerOf("al-nassr")!.eras[0];
    expect(nassr.goals.value).toBe("137");
    expect(nassr.rows.find((r) => r.competition === "Saudi Pro League")!.goals.value).toBe("109");
  });

  it("passes the evidence rules", () => {
    expect(validateArchive()).toEqual([]);
  });
});

describe("goal videos, batch 1 (owner approval 2026-11-18)", () => {
  const archive = allMatchPages.filter((m) => !matchPages.includes(m));
  const all = archive.flatMap((m) => (m.moment.videos ?? []).map((v) => ({ slug: m.slug, v })));
  // Batch 1 entries were checked on 2026-11-18; later batches have their own tests below.
  const videos = all.filter((x) => x.v.checked === "2026-11-18");

  it("integrates exactly the 22 verified entries (13 goal clips, 9 match videos) on 18 pages", () => {
    expect(videos).toHaveLength(22);
    expect(new Set(videos.map((x) => x.slug)).size).toBe(18);
    expect(videos.filter((x) => x.v.kind === "goal-clip")).toHaveLength(13);
    expect(videos.filter((x) => x.v.kind === "match-video")).toHaveLength(9);
  });

  it("starts every match video at its verified goal; goal clips start at the beginning", () => {
    const starts = Object.fromEntries(
      videos
        .filter((x) => x.v.kind === "match-video")
        .map((x) => [`${x.slug} ${x.v.label}`, x.v.start]),
    );
    expect(starts).toEqual({
      "2009-09-30-real-madrid-marseille Goal 1, 58'": 232,
      "2009-09-30-real-madrid-marseille Goal 2, 64'": 334,
      "2009-12-05-real-madrid-almeria Goal 1, 84'": 24,
      "2010-02-13-real-madrid-xerez Goal 1, 69'": 465,
      "2010-02-13-real-madrid-xerez Goal 2, 71'": 522,
      "2010-02-27-real-madrid-tenerife Goal 1, 80'": 314,
      "2010-04-04-real-madrid-racing-santander Goal 1, 22'": 54,
      "2010-05-02-real-madrid-osasuna Goal 1, 25'": 242,
      "2010-05-02-real-madrid-osasuna Goal 2, 89'": 750,
    });
    for (const x of videos.filter((y) => y.v.kind === "goal-clip"))
      expect(x.v.start, x.slug).toBeUndefined();
  });

  it("leaves out unconfirmed and blocked uploads", () => {
    const ids = new Set(videos.map((x) => x.v.youtubeId));
    // Played, but the goal could not be seen (fan recordings, a fan feature, scorer unclear).
    for (const id of ["7eWfKNBOoyQ", "2o0FMrUgSCE", "IQ45Eac_2KE", "qxQKPsrIzNU"])
      expect(ids.has(id), id).toBe(false);
    // Matches whose every candidate is blocked from embedding stay listed, without a video.
    for (const slug of [
      "2009-09-12-real-madrid-espanyol",
      "2010-01-24-real-madrid-malaga",
      "2010-03-25-real-madrid-getafe",
      "2010-04-18-real-madrid-valencia",
    ]) {
      const page = getAnyMatchPage(slug)!;
      // Since 2026-11-24 a match may carry one automatic "highlights" video; no goal video was
      // added from the blocked candidates.
      expect(
        (page.moment.videos ?? []).filter((v) => v.kind !== "highlights"),
        slug,
      ).toEqual([]);
      expect(page.moment.facts.some((f) => /^Goal/.test(f.label))).toBe(true);
    }
  });

  it("keeps the 21 featured videos exactly as committed", () => {
    const now = matchPages
      .filter((m) => featuredBefore.some((f) => f.slug === m.slug))
      .flatMap((m) => m.moment.videos ?? []);
    const before = featuredBefore.flatMap((m) => m.moment.videos ?? []);
    expect(before).toHaveLength(21);
    expect(JSON.parse(JSON.stringify(now))).toEqual(before);
  });
});

describe("goal videos, batch 2 (owner approval 2026-11-23): Manchester United 2004–06, Real Madrid 2010–11", () => {
  const archive = allMatchPages.filter((m) => !matchPages.includes(m));
  const videos = archive
    .flatMap((m) => (m.moment.videos ?? []).map((v) => ({ slug: m.slug, v })))
    .filter((x) => x.v.checked === "2026-11-23");

  it("integrates exactly the 13 goals confirmed by eye (10 goal clips, 3 match-video starts) on 11 pages", () => {
    expect(videos).toHaveLength(13);
    expect(new Set(videos.map((x) => x.slug)).size).toBe(11);
    expect(videos.filter((x) => x.v.kind === "goal-clip")).toHaveLength(10);
    expect(videos.filter((x) => x.v.kind === "match-video")).toHaveLength(3);
  });

  it("starts every match video at its verified goal; goal clips start at the beginning", () => {
    const starts = Object.fromEntries(
      videos
        .filter((x) => x.v.kind === "match-video")
        .map((x) => [`${x.slug} ${x.v.label}`, x.v.start]),
    );
    expect(starts).toEqual({
      "2006-05-07-manchester-united-charlton-athletic Goal 1, 23'": 41,
      "2010-10-16-real-madrid-malaga Goal 1, 45'": 28,
      "2010-10-16-real-madrid-malaga Goal 2, 50'": 41,
    });
    for (const x of videos.filter((y) => y.v.kind === "goal-clip"))
      expect(x.v.start, x.slug).toBeUndefined();
  });

  it("leaves out uploads that play but do not show the goal", () => {
    const ids = new Set(videos.map((x) => x.v.youtubeId));
    // Debrecen 2005: overlay hides the finish; Portsmouth 2006 goal 2: which goal is unclear;
    // Milan 2010: a different match.
    for (const id of ["GeaEbmE9So0", "re56QqxOWxo", "NKSkIs6OfFo"])
      expect(ids.has(id), id).toBe(false);
    const portsmouth = getAnyMatchPage("2006-02-11-manchester-united-portsmouth")!;
    expect(portsmouth.moment.videos?.map((v) => v.label)).toEqual(["Goal 1, 38'"]);
  });
});

describe("goal videos, quick pass (owner request 2026-11-24: every match its own video)", () => {
  const archive = allMatchPages.filter((m) => !matchPages.includes(m));
  const entries = archive.flatMap((m) => (m.moment.videos ?? []).map((v) => ({ slug: m.slug, v })));
  const highlights = entries.filter((x) => x.v.kind === "highlights");

  it("adds the 8 goals verified by eye (batch 2, continued), each with its own entry", () => {
    const eye = entries.filter((x) => x.v.checked === "2026-11-24" && x.v.kind !== "highlights");
    expect(eye).toHaveLength(8);
    expect(eye.filter((x) => x.v.kind === "match-video").every((x) => (x.v.start ?? 0) > 0)).toBe(
      true,
    );
  });

  it("gives other matches one highlights video, from the start, credited, at most one per match", () => {
    expect(highlights.length).toBeGreaterThan(500);
    for (const { slug, v } of highlights) {
      expect(v.start, slug).toBeUndefined();
      expect(v.label, slug).toBe("Match highlights");
      expect(v.channelUrl.startsWith("https://www.youtube.com/@"), slug).toBe(true);
    }
    const per = new Map<string, number>();
    for (const { slug } of highlights) per.set(slug, (per.get(slug) ?? 0) + 1);
    expect(Math.max(...per.values())).toBe(1);
    // A highlights video is never mixed with goal-by-goal videos on the same match.
    for (const slug of per.keys())
      expect(entries.filter((x) => x.slug === slug).length, slug).toBe(1);
  });

  it("marks uploads that play on YouTube only, which the TV links to instead", () => {
    const external = highlights.filter((x) => x.v.embed === false);
    expect(external.length).toBeLessThan(20);
  });

  it("leaves almost no archive match without a video", () => {
    const without = archive.filter((m) => !m.moment.videos?.length);
    expect(without.length).toBeLessThan(15);
  });
});
