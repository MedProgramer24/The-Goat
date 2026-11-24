import { describe, expect, it } from "vitest";
import { sources } from "@/content/career";
import {
  BALLON_DOR,
  GOLDEN_SHOE,
  HALL_AWARDS,
  HALL_AWARD_TOTAL,
  HALL_TEAMS,
  HALL_TEAM_TOTAL,
  count,
  hallTeam,
} from "@/content/hall";

describe("the Hall of Trophies' honours (Wikipedia, revision 1387620804)", () => {
  it("lists 35 team titles across his six teams, in career order", () => {
    expect(HALL_TEAMS.map((t) => t.slug)).toEqual([
      "sporting-cp",
      "manchester-united",
      "real-madrid",
      "juventus",
      "al-nassr",
      "portugal",
    ]);
    expect(HALL_TEAMS.map((t) => count(t.titles))).toEqual([1, 9, 15, 5, 2, 3]);
    expect(HALL_TEAM_TOTAL).toBe(35);
  });

  it("counts the Champions Leagues: one with Manchester United, four with Real Madrid", () => {
    const ucl = (slug: string) =>
      hallTeam(slug)!.titles.find((t) => t.competition === "UEFA Champions League")!.years;
    expect(ucl("manchester-united")).toEqual(["2007–08"]);
    expect(ucl("real-madrid")).toEqual(["2013–14", "2015–16", "2016–17", "2017–18"]);
  });

  it("lists 75 individual awards, five Ballon d'Or and four European Golden Shoes first among them", () => {
    expect(HALL_AWARD_TOTAL).toBe(75);
    expect(BALLON_DOR.years).toEqual(["2008", "2013", "2014", "2016", "2017"]);
    expect(GOLDEN_SHOE.years).toHaveLength(4);
  });

  it("gives every value its single source, registered", () => {
    for (const x of [...HALL_TEAMS.flatMap((t) => t.titles), ...HALL_AWARDS]) {
      expect(x.fact.status).toBe("single");
      expect(x.fact.sources).toEqual(["wiki-cr-honours"]);
      expect(x.fact.value).toBe(x.years.join(", "));
    }
    expect(sources["wiki-cr-honours"].url).toContain("oldid=1387620804");
  });
});
