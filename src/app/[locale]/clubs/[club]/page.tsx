import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DoorElevation } from "@/components/style-lab/door-elevation";
import { EvidenceBadge } from "@/components/style-lab/evidence-badge";
import { clubs, getClub, placeholderMatches } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";

export function generateStaticParams() {
  return clubs.map((c) => ({ club: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/clubs/[club]">): Promise<Metadata> {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) return {};
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Club");
  return {
    title: t("metaTitle", { club: club.name }),
    alternates: alternatesFor(locale, `/clubs/${slug}`),
  };
}

export default async function ClubPage({ params }: PageProps<"/[locale]/clubs/[club]">) {
  const { club: slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();

  const t = await getTranslations("Club");
  const th = await getTranslations("Home");
  const tp = await getTranslations("Pending");
  const twoEras = club.chapters.length > 1;
  const matches = placeholderMatches.filter((m) => m.club.slug === club.slug);

  return (
    <div className="site-wrap">
      <p className="site-breadcrumb">
        {/* Returns to this club's door: the 3D tunnel faces it as it closes; in 2D, the door card. */}
        <Link href={`/?door=${club.slug}`}>{t("backToTunnel")}</Link>
      </p>

      <header
        className="club-hero club-room"
        style={{ "--club-tint": club.tint } as React.CSSProperties}
      >
        <DoorElevation
          id={`club-door-${club.slug}`}
          title={th("doorTitle", { club: club.name })}
          desc={th("doorDesc")}
          numerals={club.chapters.map(String)}
          clubName={club.name.toUpperCase()}
          plates={club.chapters.map(() => ({ line1: tp("plateLine"), years: tp("plateYears") }))}
          tint={club.tint}
        />
        <div>
          <p className="site-eyebrow">
            {twoEras
              ? t("chaptersLine", { a: club.chapters[0], b: club.chapters[1] })
              : t("chapterLine", { n: club.chapters[0] })}
          </p>
          <h1 className="site-h2" style={{ fontSize: "clamp(40px, 7vw, 72px)" }}>
            {t("heading", { club: club.name })}
          </h1>
          <p className="site-note">{tp("years")}</p>
          <EvidenceBadge state="pending" label={tp("badge")} />
          {twoEras && (
            <nav className="era-nav" aria-label={t("eraNav")}>
              <ul>
                {club.chapters.map((n, i) => (
                  <li key={n}>
                    <a href={`#era-${n}`}>
                      {i === 0 ? t("era", { i: i + 1, n }) : t("eraReturn", { i: i + 1, n })}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>

      {club.chapters.map((n, i) => (
        <section
          key={n}
          id={twoEras ? `era-${n}` : undefined}
          className="site-section era-block"
          aria-labelledby={`summary-${n}`}
        >
          {twoEras && (
            <p className="site-eyebrow">
              {i === 0 ? t("era", { i: i + 1, n }) : t("eraReturn", { i: i + 1, n })}
            </p>
          )}
          <h2 id={`summary-${n}`} className="site-h2">
            {t("summaryHeading")}
          </h2>
          <div className="sl-programme">
            <table className="sl-table sl-stack">
              <caption>{t("summaryCaption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("colSeason")}</th>
                  <th scope="col">{t("colCompetition")}</th>
                  <th scope="col">{t("colApps")}</th>
                  <th scope="col">{t("colGoals")}</th>
                  <th scope="col">{t("colEvidence")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label={t("colSeason")} className="sl-nr">
                    {tp("placeholder")}
                  </td>
                  <td data-label={t("colCompetition")} className="sl-nr">
                    {tp("placeholder")}
                  </td>
                  <td data-label={t("colApps")} className="sl-num sl-nr">
                    {tp("value")}
                  </td>
                  <td data-label={t("colGoals")} className="sl-num sl-nr">
                    {tp("value")}
                  </td>
                  <td data-label={t("colEvidence")}>
                    <EvidenceBadge state="pending" label={tp("badge")} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="site-section" aria-labelledby="matches-title">
        <h2 id="matches-title" className="site-h2">
          {t("matchesHeading")}
        </h2>
        <p className="site-note">{t("matchesIntro")}</p>
        <div className="sl-programme">
          <ul className="match-list">
            {matches.map((m) => (
              <li key={m.slug}>
                <Link href={`/matches/${m.slug}`}>
                  <span>{t("placeholderMatch", { i: m.index })}</span>
                  <EvidenceBadge state="pending" label={tp("badge")} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
