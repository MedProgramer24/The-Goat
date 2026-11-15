import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import { RoomContent } from "@/components/world-content/room-content";
import { getPlaceholderMatch, placeholderMatches } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

/** Matches are opened on the match display inside a built room (slice: Sporting CP). */
function roomMatch(slug: string) {
  const m = getPlaceholderMatch(slug);
  return m && ROOMS[m.club.slug]?.stations.some((s) => s.id === "match") ? m : undefined;
}

export function generateStaticParams() {
  return placeholderMatches.filter((m) => roomMatch(m.slug)).map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/matches/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!roomMatch(slug)) return {};
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Match");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, `/matches/${slug}`) };
}

async function MatchRoom({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const match = roomMatch(slug);
  if (!match) notFound();
  return <RoomContent slug={match.club.slug} match={match.slug} />;
}

/** The URL is read inside Suspense, so moving between matches stays an instant navigation. */
export default function MatchPage({ params }: PageProps<"/[locale]/matches/[slug]">) {
  return (
    <Suspense>
      <MatchRoom params={params} />
    </Suspense>
  );
}
