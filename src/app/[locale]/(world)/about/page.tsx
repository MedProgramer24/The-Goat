import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { InfoContent } from "@/components/world-content/info-content";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("About");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, "/about") };
}

/** /en/about: the info panel, shown over the tunnel. */
export default function AboutPage() {
  return <InfoContent />;
}
