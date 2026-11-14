import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./locales";

/**
 * `always` (spec amendment A-001): every page lives under a locale prefix
 * ("/en", later "/pt", "/ar"). "/" is a redirect, never a rewrite. Adding a
 * locale never changes existing URLs.
 *
 * `alternateLinks: false`: hreflang alternates come from page metadata only
 * (see `alternates.ts`). That keeps one source of truth, built on the configured
 * site URL instead of the request host.
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "always",
  alternateLinks: false,
});
