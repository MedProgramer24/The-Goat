import { describe, expect, it } from "vitest";
import { defaultLocale, getDirection, isSupportedLocale, locales } from "@/i18n/locales";

describe("locale registry", () => {
  it("launches with English only, as the default", () => {
    expect(locales).toEqual(["en"]);
    expect(defaultLocale).toBe("en");
  });

  it("reports text direction, including for planned RTL locales", () => {
    expect(getDirection("en")).toBe("ltr");
    expect(getDirection("pt")).toBe("ltr");
    expect(getDirection("ar")).toBe("rtl");
  });

  it("only accepts supported locales", () => {
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("ar")).toBe(false);
    expect(isSupportedLocale(undefined)).toBe(false);
    expect(isSupportedLocale("robots.txt")).toBe(false);
  });
});
