/**
 * Locale registry. Pure module (no Next.js imports) so it can be unit-tested.
 *
 * Launch scope (M1): English only. Portuguese, Spanish and Arabic are planned;
 * adding one means adding it here plus a `src/messages/<locale>.json` catalogue.
 */
export const locales = ["en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Locales written right-to-left. Includes planned locales so `dir` is correct the day they ship. */
const rtlLocales: ReadonlySet<string> = new Set(["ar"]);

export function getDirection(locale: string): "ltr" | "rtl" {
  return rtlLocales.has(locale) ? "rtl" : "ltr";
}

export function isSupportedLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}
