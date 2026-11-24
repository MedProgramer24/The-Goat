import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { HallContent } from "@/components/world-content/hall-content";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("World.hall");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, "/hall") };
}

/** Rendered in full into the static HTML, like the rooms (see clubs/[club]/page.tsx). */
export const instant = false;

/** /en/hall: the Hall of Trophies, past the tunnel's end. */
export default function HallPage() {
  return <HallContent />;
}
