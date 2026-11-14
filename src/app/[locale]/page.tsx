import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { ChapterDoorCard } from "@/components/chapter-door-card";
import {
  FloorStrip,
  TimelineNav,
  type TimelineChapter,
} from "@/components/style-lab/career-timeline";
import { SLICE_DOORS } from "@/components/tunnel/layout";
import { TunnelStage, type StageDoor } from "@/components/tunnel/tunnel-stage";
import type { DoorLabels } from "@/components/tunnel/tunnel-scene";
import { chapters, clubs } from "@/content/placeholder";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { getPathname } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  return { alternates: alternatesFor(locale, "/") };
}

export default async function HomePage() {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("Home");
  const tp = await getTranslations("Pending");

  // The HTML timeline is the real control: plain links to each chapter's club page.
  const timeline: TimelineChapter[] = chapters.map((c) => ({
    id:
      getPathname({ locale, href: `/clubs/${c.club.slug}` }) +
      (c.club.chapters.length > 1 ? `#era-${c.n}` : ""),
    label: c.returning ? t("returnChapter", { n: c.n }) : t("chapter", { n: c.n }),
    years: tp("years"),
    returning: c.returning,
  }));

  // M2 vertical slice: the 3D stage covers the first two doors only.
  const tt = await getTranslations("Tunnel");
  const sliceClubs = clubs.filter((c) => SLICE_DOORS.some((d) => d.club.slug === c.slug));
  const stageDoors: StageDoor[] = sliceClubs.map((c) => {
    const path = getPathname({ locale, href: `/clubs/${c.slug}` });
    return {
      slug: c.slug,
      href: path,
      tint: c.tint,
      chapterLabel:
        c.chapters.length > 1
          ? t("chapters", { list: c.chapters.join(" · ") })
          : t("chapter", { n: c.chapters[0] }),
      name: c.name,
      years: tp("years"),
      enterLabel: tt("enter"),
      eras:
        c.chapters.length > 1
          ? c.chapters.map((n, i) => ({
              label: tt("eraLink", { i: i + 1, n }),
              href: `${path}#era-${n}`,
            }))
          : [],
    };
  });
  const sceneLabels: DoorLabels = Object.fromEntries(
    sliceClubs.map((c) => [
      c.slug,
      {
        numerals: c.chapters.join(" · "),
        name: c.name.toUpperCase(),
        plates: c.chapters.map(() => [tp("plateLine"), tp("plateYears")] as [string, string]),
      },
    ]),
  );

  return (
    <>
      <TunnelStage
        doors={stageDoors}
        labels={sceneLabels}
        strings={{
          navLabel: tt("navLabel"),
          hint: tt("hint"),
          skipIntro: tt("skipIntro"),
          to2d: tt("to2d"),
          to3d: tt("to3d"),
          fallback: tt("fallback"),
          nearAnnouncement: tt("nearAnnouncement", { door: "{door}" }),
        }}
      >
        <section className="site-hero" aria-labelledby="home-title">
          <div className="site-wrap">
            <p className="site-eyebrow">{t("eyebrow")}</p>
            <h1 id="home-title" className="site-h1">
              {t("heading")}
            </h1>
            <p className="site-lead">{t("tagline")}</p>
            <div className="site-actions">
              <a className="site-btn site-btn-primary" href="#tunnel">
                {t("ctaTunnel")}
              </a>
              <a className="site-btn" href={getPathname({ locale, href: "/about" })}>
                {t("ctaAbout")}
              </a>
            </div>
            <p className="site-note">{t("status")}</p>
          </div>
        </section>
      </TunnelStage>

      <section id="tunnel" className="site-section" aria-labelledby="tunnel-title">
        <div className="site-wrap">
          <h2 id="tunnel-title" className="site-h2">
            {t("tunnelHeading")}
          </h2>
          <p className="site-note">{t("tunnelIntro")}</p>
          <FloorStrip chapters={timeline} returnLabel={t("returnMarker")} />
          <TimelineNav label={t("timelineLabel")} chapters={timeline} hrefIsPath />
          <p className="site-note">{t("youAreIn")}</p>
          <ul className="site-doors">
            {clubs.map((club) => (
              <ChapterDoorCard key={club.slug} club={club} />
            ))}
          </ul>
          <p className="site-portal">{t("endPortal")}</p>
        </div>
      </section>

      <section className="site-section" aria-labelledby="evidence-title">
        <div className="site-wrap">
          <h2 id="evidence-title" className="site-h2">
            {t("evidenceHeading")}
          </h2>
          <p className="site-note">{t("evidenceBody")}</p>
        </div>
      </section>
    </>
  );
}
