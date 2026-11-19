import { describe, expect, it } from "vitest";
import { chapters, clubs, getClub } from "@/content/placeholder";

describe("view placeholder content", () => {
  it("has five clubs and Portugal, seven chapters in order, with one return", () => {
    expect(clubs).toHaveLength(6);
    expect(clubs.at(-1)?.slug).toBe("portugal");
    expect(chapters.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(chapters.filter((c) => c.returning).map((c) => c.club.slug)).toEqual([
      "manchester-united",
    ]);
  });

  it("contains no historical facts: those live in the sourced career record", () => {
    const serialised = JSON.stringify({ clubs });
    expect(serialised).not.toMatch(/\b(19|20)\d{2}\b/);
    for (const club of clubs)
      expect(Object.keys(club).sort()).toEqual(["chapters", "name", "slug", "tint"]);
  });

  it("looks clubs up by slug", () => {
    expect(getClub("juventus")?.name).toBe("Juventus");
    expect(getClub("nope")).toBeUndefined();
  });
});
