import type { MetadataRoute } from "next";
import { alternatesFor } from "@/i18n/alternates";
import { locales } from "@/i18n/locales";
import { siteUrl } from "@/lib/site-url";

/** Locale-independent paths of every public page. Grows as routes are added. */
const paths = ["/"];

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
