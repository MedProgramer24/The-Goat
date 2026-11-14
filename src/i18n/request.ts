import { locale as rootLocale } from "next/root-params";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isSupportedLocale } from "./locales";

/**
 * Per-request i18n configuration. The locale comes from the `[locale]` root
 * segment via `next/root-params` (the approach next-intl 4.15 recommends;
 * `requestLocale` is deprecated), which keeps pages statically renderable.
 */
export default getRequestConfig(async () => {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
