import type { MetadataRoute } from "next";
import { clubs } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { locales } from "@/i18n/locales";
import { siteUrl } from "@/lib/site-url";

/**
 * Locale-independent paths of every public page. Placeholder match pages are
 * deliberately excluded (they are layout scaffolding, not content); the style
 * lab is excluded (internal).
 */
const paths = ["/", "/about", ...clubs.map((c) => `/clubs/${c.slug}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  const abs = (p: string) => new URL(p, siteUrl).toString();
  return paths.flatMap((path) =>
    locales.map((locale) => {
      const { canonical, languages } = alternatesFor(locale, path);
      return {
        url: abs(canonical),
        alternates: {
          languages: Object.fromEntries(Object.entries(languages).map(([k, v]) => [k, abs(v)])),
        },
      };
    }),
  );
}
