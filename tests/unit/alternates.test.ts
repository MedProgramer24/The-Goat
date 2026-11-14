import { describe, expect, it } from "vitest";
import { alternatesFor, localizedPath } from "@/i18n/alternates";

describe("localizedPath", () => {
  it("prefixes every path with the locale, including the home page", () => {
    expect(localizedPath("en", "/")).toBe("/en");
    expect(localizedPath("en", "/clubs/sporting-cp")).toBe("/en/clubs/sporting-cp");
  });

  it("never produces a trailing slash or double slash", () => {
    for (const p of ["/", "/a", "/a/b"]) {
      const out = localizedPath("en", p);
      expect(out.endsWith("/")).toBe(false);
      expect(out.includes("//")).toBe(false);
    }
  });

  it("rejects relative paths", () => {
    expect(() => localizedPath("en", "clubs")).toThrow();
  });
});

describe("alternatesFor", () => {
  it("gives a prefixed canonical, one hreflang per locale, and an unprefixed x-default", () => {
    expect(alternatesFor("en", "/")).toEqual({
      canonical: "/en",
      languages: { en: "/en", "x-default": "/" },
    });
    expect(alternatesFor("en", "/matches/x")).toEqual({
      canonical: "/en/matches/x",
      languages: { en: "/en/matches/x", "x-default": "/matches/x" },
    });
  });

  it("canonical is always one of the hreflang alternates", () => {
    const a = alternatesFor("en", "/goals");
    expect(Object.values(a.languages)).toContain(a.canonical);
  });
});
