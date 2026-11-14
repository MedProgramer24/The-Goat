import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

/**
 * `as-needed`: the default locale (English) is served at the root ("/"),
 * other locales get a prefix ("/pt", "/ar") when they are added.
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
});
