import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import { RoomContent } from "@/components/world-content/room-content";
import { allMatchPages, getAnyMatchPage } from "@/content/match-archive";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

/** Every scoring match (featured or archive) opens on the match display inside a built room. */
function roomMatch(slug: string) {
  const m = getAnyMatchPage(slug);
  return m && ROOMS[m.club]?.stations.some((s) => s.id === "match") ? m : undefined;
}

export function generateStaticParams() {
  return allMatchPages.filter((m) => roomMatch(m.slug)).map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/matches/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!roomMatch(slug)) return {};
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Match");
  const m = roomMatch(slug)!;
  return {
    title: t("metaTitle", { match: m.moment.title }),
    alternates: alternatesFor(locale, `/matches/${slug}`),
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

export default async function MatchPage({ params }: PageProps<"/[locale]/matches/[slug]">) {
  const { slug } = await params;
  const match = roomMatch(slug);
  if (!match) notFound();
  return <RoomContent slug={match.club} match={match.slug} />;
}
