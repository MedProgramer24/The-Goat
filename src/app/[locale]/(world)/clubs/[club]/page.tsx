import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import { RoomContent } from "@/components/world-content/room-content";
import { getClub } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

/** Only clubs with a built room have an address; the others show "Room in preparation". */
export function generateStaticParams() {
  // The Hall of Trophies has its own address (/hall).
  return Object.keys(ROOMS)
    .filter((club) => club !== "hall")
    .map((club) => ({ club }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/clubs/[club]">): Promise<Metadata> {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club || !ROOMS[slug]) return {};
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Club");
  return {
    title: t("metaTitle", { club: club.name }),
    alternates: alternatesFor(locale, `/clubs/${slug}`),
  };
}

/**
 * The room is rendered in full into the static HTML (every room address is known at
 * build time), so visitors without JavaScript always get its content. A Suspense
 * boundary here let the pre-render defer heavy rooms into a hidden, script-revealed
 * block; opting out of instant-navigation validation keeps the content inline.
 * Client navigations stay fast: the router prefetches these static pages.
 */
export const instant = false;

export default async function ClubRoomPage({ params }: PageProps<"/[locale]/clubs/[club]">) {
  const { club: slug } = await params;
  if (!getClub(slug) || !ROOMS[slug]) notFound();
  return <RoomContent slug={slug} match={null} />;
}
