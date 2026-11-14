import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ProgrammeMatchCard } from "@/components/style-lab/programme-match-card";
import { getPlaceholderMatch, placeholderMatches } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";

export function generateStaticParams() {
  return placeholderMatches.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/matches/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!getPlaceholderMatch(slug)) return {};
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Match");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, `/matches/${slug}`) };
}

export default async function MatchPage({ params }: PageProps<"/[locale]/matches/[slug]">) {
  const { slug } = await params;
  const match = getPlaceholderMatch(slug);
  if (!match) notFound();
  const t = await getTranslations("Match");

  return (
    <div className="site-wrap">
      <p className="site-breadcrumb">
        <Link href={`/clubs/${match.club.slug}`}>
          {t("breadcrumbClub", { club: match.club.name })}
        </Link>
      </p>
      <section className="site-section" aria-labelledby="match-title">
        <h1 id="match-title" className="site-h2">
          {t("heading")}
        </h1>
        <p className="site-note">{t("note")}</p>
        <ProgrammeMatchCard />
      </section>
    </div>
  );
}
