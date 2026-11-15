import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import { RoomContent } from "@/components/world-content/room-content";
import { getClub } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

/** Only clubs with a built room have an address; the others show "Room in preparation". */
export function generateStaticParams() {
  return Object.keys(ROOMS).map((club) => ({ club }));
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

async function ClubRoom({ params }: { params: Promise<{ club: string }> }) {
  const { club: slug } = await params;
  if (!getClub(slug) || !ROOMS[slug]) notFound();
  return <RoomContent slug={slug} match={null} />;
}

/** The URL is read inside Suspense, so entering a room stays an instant navigation. */
export default function ClubRoomPage({ params }: PageProps<"/[locale]/clubs/[club]">) {
  return (
    <Suspense>
      <ClubRoom params={params} />
    </Suspense>
  );
}
