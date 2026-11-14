import { locales, type Locale } from "./locales";

/**
 * URL scheme (spec amendment A-001):
 *   localized page   /<locale><path>      e.g. /en, /en/clubs/sporting-cp
 *   x-default        <path> (unprefixed)  e.g. /, /clubs/sporting-cp
 *                    The proxy redirects it to the best-matching locale.
 *
 * `path` is the locale-independent pathname, starting with "/".
 */
export function localizedPath(locale: Locale, path: string): string {
  if (!path.startsWith("/")) throw new Error(`path must start with "/": ${path}`);
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

export type Alternates = {
  canonical: string;
  languages: Record<string, string>;
};

/** Canonical plus hreflang alternates (one per locale, plus x-default) for `path`. */
export function alternatesFor(locale: Locale, path: string): Alternates {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = localizedPath(l, path);
  languages["x-default"] = path;
  return { canonical: localizedPath(locale, path), languages };
}
