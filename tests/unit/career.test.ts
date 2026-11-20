import { describe, expect, it } from "vitest";
import {
  allFacts,
  careerOf,
  careers,
  matchPages,
  sources,
  validateCareer,
  type ClubCareer,
} from "@/content/career";
import { clubs } from "@/content/placeholder";
import { ROOMS } from "@/components/world/layout";

/** Owner-approved figures (docs/research/01-sourced-figures-report.md, 2026-11-16). */
describe("career record", () => {
  it("covers all five clubs and every chapter, in order", () => {
    expect(careers.map((c) => c.slug)).toEqual(clubs.map((c) => c.slug));
    for (const club of clubs)
      expect(careerOf(club.slug)!.eras.map((e) => e.chapter)).toEqual(club.chapters);
  });

  it("is valid: every fact has registered sources and a status they support", () => {
    expect(validateCareer()).toEqual([]);
  });

  it("never labels one lineage group as cross-checked", () => {
    for (const { where, fact } of allFacts()) {
      const groups = new Set(fact.sources.map((id) => sources[id].group));
      if (fact.status === "cross-checked") expect(groups.size, where).toBeGreaterThanOrEqual(2);
      if (fact.status === "single") expect(groups.size, where).toBe(1);
    }
  });

  it("keeps disagreements visible: each value listed with its own sources", () => {
    const disputed = allFacts().filter(({ fact }) => fact.claims);
    expect(disputed.length).toBeGreaterThan(0);
    for (const { fact } of disputed) {
      expect(fact.status).toBe("ongoing");
      expect(new Set(fact.claims!.map((c) => c.value)).size).toBe(fact.claims!.length);
    }
  });

  it("dates every figure of the ongoing Al Nassr career", () => {
    const era = careerOf("al-nassr")!.eras[0];
    for (const f of [era.apps, era.goals, ...era.rows.flatMap((r) => [r.apps, r.goals])])
      expect(f.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("holds the approved headline figures", () => {
    const sp = careerOf("sporting-cp")!.eras[0];
    expect([sp.apps.value, sp.apps.status, sp.goals.value, sp.goals.status]).toEqual([
      "31",
      "single",
      "5",
      "cross-checked",
    ]);
    const mu = careerOf("manchester-united")!.combined!;
    expect([mu.apps.value, mu.goals.value, mu.apps.status]).toEqual([
      "346",
      "145",
      "cross-checked",
    ]);
    const juve = careerOf("juventus")!.eras[0];
    expect(juve.goals.value).toBe("101");
    expect(juve.apps.claims!.map((c) => c.value)).toEqual(["134", "133"]);
    expect(careerOf("real-madrid")!.eras[0].goals.note).toMatch(/451/);
  });

  it("adds up: competition rows match each era's totals where both are known", () => {
    for (const c of careers)
      for (const e of c.eras) {
        const sum = (k: "apps" | "goals") => e.rows.reduce((n, r) => n + Number(r[k].value), 0);
        expect(sum("apps"), `${c.slug} ${e.chapter} apps`).toBe(Number(e.apps.value));
        expect(sum("goals"), `${c.slug} ${e.chapter} goals`).toBe(Number(e.goals.value));
      }
  });

  it("gives match pages unique, dated slugs, only in rooms with a match display", () => {
    const slugs = matchPages.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const m of matchPages) {
      expect(m.slug).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/);
      expect(m.slug.startsWith(m.moment.date.value)).toBe(true);
    }
    for (const m of matchPages)
      expect(
        ROOMS[m.club]?.stations.some((st) => st.id === "match"),
        m.slug,
      ).toBe(true);
  });

  it("rejects broken records (one fixture per rule)", () => {
    const base = structuredClone(careerOf("juventus")!) as ClubCareer;
    const withGoals = (patch: object): ClubCareer[] => [
      { ...base, eras: [{ ...base.eras[0], goals: { ...base.eras[0].goals, ...patch } }] },
    ];
    expect(validateCareer(withGoals({ sources: [] })).join()).toMatch(/no source/);
    expect(validateCareer(withGoals({ sources: ["nope"] })).join()).toMatch(/unknown source/);
    expect(validateCareer(withGoals({ sources: ["juve-goodbye", "juve-rewind"] })).join()).toMatch(
      /cross-checked needs two independent groups/,
    );
    expect(
      validateCareer(
        withGoals({ status: "single", sources: ["juve-goodbye", "wikipedia-career"] }),
      ).join(),
    ).toMatch(/exactly one group/);
    expect(validateCareer(withGoals({ status: "ongoing", note: undefined })).join()).toMatch(
      /needs a note/,
    );
    const nassr = structuredClone(careerOf("al-nassr")!) as ClubCareer;
    delete nassr.eras[0].apps.asOf;
    expect(validateCareer([nassr]).join()).toMatch(/"as of" date/);
  });

  it("gives every match on a match wall its goal video, credited to the uploader", () => {
    const scoring = matchPages.filter((m) => m.moment.facts.some((f) => /goal/i.test(f.label)));
    const wall = (club: string) => scoring.filter((m) => m.club === club).map((m) => m.slug);
    expect(wall("sporting-cp")).toEqual([
      "2002-10-07-sporting-cp-moreirense",
      "2002-10-26-boavista-sporting-cp",
      "2002-11-24-sporting-cp-estarreja",
      "2002-12-18-sporting-cp-oliveira-do-hospital",
    ]);
    // Manchester United: a curated wall (docs/research/02), both eras.
    expect(wall("manchester-united")).toEqual([
      "2003-11-01-manchester-united-portsmouth",
      "2004-05-22-manchester-united-millwall",
      "2008-01-12-manchester-united-newcastle",
      "2008-05-21-manchester-united-chelsea",
      "2009-04-15-porto-manchester-united",
      "2009-05-05-arsenal-manchester-united",
      "2021-09-11-manchester-united-newcastle",
      "2022-03-12-manchester-united-tottenham",
    ]);
    // Real Madrid: a curated wall (docs/research/03).
    expect(wall("real-madrid")).toEqual([
      "2009-08-29-real-madrid-deportivo",
      "2011-04-20-barcelona-real-madrid",
      "2012-04-21-barcelona-real-madrid",
      "2014-05-24-real-madrid-atletico-madrid",
      "2015-12-08-real-madrid-malmo",
      "2016-04-12-real-madrid-wolfsburg",
      "2017-06-03-juventus-real-madrid",
      "2018-04-03-juventus-real-madrid",
    ]);
    // Portugal: 12 featured matches (docs/research/08 §5), 22 goals, each video seen by eye
    // (docs/research/videos/portugal-featured.md, owner approval 2026-11-20).
    expect(wall("portugal")).toEqual([
      "2004-06-12-portugal-greece",
      "2004-06-30-portugal-netherlands",
      "2013-09-06-portugal-northern-ireland",
      "2013-11-19-portugal-sweden",
      "2016-06-22-portugal-hungary",
      "2016-07-06-portugal-wales",
      "2018-06-15-portugal-spain",
      "2019-06-05-portugal-switzerland",
      "2021-09-01-portugal-republic-of-ireland",
      "2022-11-24-portugal-ghana",
      "2025-06-08-portugal-spain",
      "2026-07-02-portugal-croatia",
    ]);
    const portugalVideos = scoring
      .filter((m) => m.club === "portugal")
      .reduce((n, m) => n + (m.moment.videos?.length ?? 0), 0);
    expect(portugalVideos).toBe(22);
    for (const m of scoring) {
      expect(m.moment.videos?.length, m.slug).toBeGreaterThan(0);
      for (const v of m.moment.videos!) {
        expect(v.youtubeId).toMatch(/^[\w-]{11}$/);
        expect(v.channelUrl).toMatch(/^https:\/\/www\.youtube\.com\/@/);
        expect(v.title.length).toBeGreaterThan(5);
      }
    }
    // The match wall holds only matches in which he scored (owner decision, 2026-11-17).
    expect(matchPages.map((m) => m.slug)).toEqual(scoring.map((m) => m.slug));
    const broken = structuredClone(careerOf("sporting-cp")!) as ClubCareer;
    broken.eras[0].moments.find((m) => m.videos)!.videos![0].youtubeId = "not an id";
    expect(validateCareer([broken]).join()).toMatch(/bad YouTube id/);
  });
});
