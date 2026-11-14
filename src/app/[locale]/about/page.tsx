import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { EvidenceBadge, type EvidenceState } from "@/components/style-lab/evidence-badge";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("About");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, "/about") };
}

const STATES: Exclude<EvidenceState, "pending">[] = [
  "verified",
  "corroborated",
  "single",
  "disputed",
  "notRecorded",
];

export default async function AboutPage() {
  const t = await getTranslations("About");
  const tev = await getTranslations("StyleLab.evidence");
  const tp = await getTranslations("Pending");

  return (
    <div className="site-wrap">
      <section className="site-section" aria-labelledby="about-title">
        <h1 id="about-title" className="site-h2" style={{ fontSize: "clamp(40px, 7vw, 72px)" }}>
          {t("heading")}
        </h1>
        <p className="site-lead">{t("intro")}</p>
      </section>
      <section className="site-section" aria-labelledby="principles-title">
        <h2 id="principles-title" className="site-h2">
          {t("principlesHeading")}
        </h2>
        <ul className="site-note">
          <li>{t("p1")}</li>
          <li>{t("p2")}</li>
          <li>{t("p3")}</li>
        </ul>
      </section>
      <section className="site-section" aria-labelledby="states-title">
        <h2 id="states-title" className="site-h2">
          {t("statesHeading")}
        </h2>
        <div className="sl-badges">
          {STATES.map((s) => (
            <EvidenceBadge key={s} state={s} label={tev(s)} />
          ))}
          <EvidenceBadge state="pending" label={tp("badge")} />
        </div>
      </section>
      <section className="site-section" aria-labelledby="status-title">
        <h2 id="status-title" className="site-h2">
          {t("statusHeading")}
        </h2>
        <p className="site-note">{t("statusBody")}</p>
      </section>
    </div>
  );
}
