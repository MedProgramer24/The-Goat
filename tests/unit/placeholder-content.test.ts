import { describe, expect, it } from "vitest";
import { chapters, clubs, getClub, placeholderMatches } from "@/content/placeholder";

describe("view placeholder content", () => {
  it("has five clubs and six chapters in order, with one return", () => {
    expect(clubs).toHaveLength(5);
    expect(chapters.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(chapters.filter((c) => c.returning).map((c) => c.club.slug)).toEqual([
      "manchester-united",
    ]);
  });

  it("contains no historical facts (years, cities, statistics)", () => {
    const serialised = JSON.stringify({ clubs, placeholderMatches });
    expect(serialised).not.toMatch(/\b(19|20)\d{2}\b/);
    for (const club of clubs)
      expect(Object.keys(club).sort()).toEqual(["chapters", "name", "slug", "tint"]);
  });

  it("looks clubs up by slug", () => {
    expect(getClub("juventus")?.name).toBe("Juventus");
    expect(getClub("nope")).toBeUndefined();
  });
});
