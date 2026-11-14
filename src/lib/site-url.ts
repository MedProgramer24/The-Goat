/**
 * Absolute origin used for canonical URLs, hreflang alternates and the sitemap.
 * Set `SITE_URL` at build time once a public domain exists (public-launch gate).
 * Until then it defaults to the loopback dev origin, which is never public.
 */
export const siteUrl = new URL(process.env.SITE_URL ?? "http://127.0.0.1:3000");
