import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import {
  FloorStrip,
  TimelineNav,
  type TimelineChapter,
} from "@/components/style-lab/career-timeline";
import { DoorElevation } from "@/components/style-lab/door-elevation";
import { EvidenceBadge, type EvidenceState } from "@/components/style-lab/evidence-badge";
import { ProgrammeMatchCard } from "@/components/style-lab/programme-match-card";
import { Swatch } from "@/components/style-lab/swatch";
import { programmeTokens, tunnelTokens, type Token } from "@/components/style-lab/tokens";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { contrastRatio, formatRatio } from "@/lib/contrast";
import "./style-lab.css";

/**
 * M3 style lab: local-only, placeholder content, static 2D components.
 * Not listed in the sitemap; inherits noindex from the layout.
 */
export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("StyleLab");
  return { title: t("metaTitle"), alternates: alternatesFor(locale, "/style-lab") };
}

const EVIDENCE_STATES: EvidenceState[] = [
  "verified",
  "corroborated",
  "single",
  "disputed",
  "notRecorded",
];

export default async function StyleLabPage() {
  const t = await getTranslations("StyleLab");

  const tokenDetail = (token: Token) => {
    if (token.role === "surface") return t("palette.surface");
    if (token.role === "decorative") return t("palette.decorative");
    const against = [...tunnelTokens, ...programmeTokens].find((x) => x.hex === token.against);
    return t("palette.contrastAgainst", {
      ratio: formatRatio(contrastRatio(token.hex, token.against!)),
      against: against?.name ?? token.against!,
    });
  };

  const chapters: TimelineChapter[] = [1, 2, 3, 4, 5, 6].map((n) => ({
    id: `sl-chapter-${n}`,
    label: n === 5 ? t("timeline.returnChapter", { n }) : t("timeline.chapter", { n }),
    years: t("timeline.years"),
    current: n === 1,
    returning: n === 5,
  }));

  return (
    <div className="style-lab">
      <header className="sl-header sl-wrap">
        <div className="sl-row">
          <span className="sl-eyebrow">{t("eyebrow")}</span>
          <span className="sl-tag">{t("placeholderTag")}</span>
        </div>
        <h1 className="sl-title">{t("heading")}</h1>
        <p className="sl-note">{t("intro")}</p>
      </header>

      <div className="sl-wrap">
        <section className="sl-section" aria-labelledby="sl-palette">
          <h2 id="sl-palette" className="sl-h2">
            {t("palette.heading")}
          </h2>
          <p className="sl-note">{t("palette.note")}</p>
          <h3 className="sl-h3">{t("palette.tunnelMode")}</h3>
          <div className="sl-grid">
            {tunnelTokens.map((token) => (
              <Swatch key={token.name} token={token} detail={tokenDetail(token)} />
            ))}
          </div>
          <h3 className="sl-h3" style={{ marginBlockStart: 24 }}>
            {t("palette.programmeMode")}
          </h3>
          <div className="sl-grid">
            {programmeTokens.map((token) => (
              <Swatch key={token.name} token={token} detail={tokenDetail(token)} />
            ))}
          </div>
        </section>

        <section className="sl-section" aria-labelledby="sl-type">
          <h2 id="sl-type" className="sl-h2">
            {t("type.heading")}
          </h2>
          <div className="sl-grid">
            <div className="sl-card">
              <h3 className="sl-h3">{t("type.displayLabel")}</h3>
              <p className="sl-display" style={{ margin: 0 }}>
                {t("type.displaySample")}
              </p>
              <p className="sl-note">{t("type.displayNote")}</p>
            </div>
            <div className="sl-card">
              <h3 className="sl-h3">{t("type.textLabel")}</h3>
              <p style={{ margin: 0 }}>{t("type.textSample")}</p>
            </div>
            <div className="sl-card">
              <h3 className="sl-h3">{t("type.dataLabel")}</h3>
              <ul className="sl-data" style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {(t.raw("type.dataLines") as string[]).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="sl-note">{t("type.dataNote")}</p>
            </div>
            <div className="sl-card sl-rtl-card">
              <h3 className="sl-h3">{t("type.arabicLabel")}</h3>
              <div lang="ar" dir="rtl">
                <p className="sl-ar-display" style={{ margin: 0 }}>
                  {t("type.arabicDisplay")}
                </p>
                <p style={{ marginBlock: "4px 8px" }}>{t("type.arabicText")}</p>
                <p className="sl-ar-digits" style={{ margin: 0 }}>
                  {t("type.arabicDigits")}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="sl-section" aria-labelledby="sl-evidence">
          <h2 id="sl-evidence" className="sl-h2">
            {t("evidence.heading")}
          </h2>
          <p className="sl-note">{t("evidence.note")}</p>
          <div className="sl-badges">
            {EVIDENCE_STATES.map((s) => (
              <EvidenceBadge key={s} state={s} label={t(`evidence.${s}`)} />
            ))}
          </div>
        </section>

        <section className="sl-section" aria-labelledby="sl-controls">
          <h2 id="sl-controls" className="sl-h2">
            {t("controls.heading")}
          </h2>
          <div className="sl-row">
            <button type="button" className="sl-btn sl-btn-primary">
              {t("controls.primary")}
            </button>
            <button type="button" className="sl-btn">
              {t("controls.secondary")}
            </button>
            <span className="sl-btn sl-is-focus" aria-hidden="true">
              {t("controls.focusedLabel")}
            </span>
          </div>
          <p className="sl-note">{t("controls.note")}</p>
        </section>

        <section className="sl-section" aria-labelledby="sl-door">
          <h2 id="sl-door" className="sl-h2">
            {t("door.heading")}
          </h2>
          <p className="sl-note">{t("door.note")}</p>
          <div className="sl-doors">
            <figure className="sl-door" style={{ margin: 0 }}>
              <DoorElevation
                id="sl-door-a"
                title={t("door.svgTitle", { n: 1 })}
                desc={t("door.svgDesc")}
                numerals={["1"]}
                clubName={t("door.clubName")}
                plates={[{ line1: t("door.plateLine1"), years: t("door.plateYears") }]}
                tint="#5E8F6E"
              />
              <figcaption className="sl-note">{t("door.single")}</figcaption>
            </figure>
            <figure className="sl-door" style={{ margin: 0 }}>
              <DoorElevation
                id="sl-door-b"
                title={t("door.svgTitleDouble", { a: 2, b: 5 })}
                desc={t("door.svgDesc")}
                numerals={["2", "5"]}
                clubName={t("door.clubName")}
                plates={[
                  { line1: t("door.plateLine1"), years: t("door.plateYears") },
                  { line1: t("door.plateLine1"), years: t("door.plateYears") },
                ]}
                tint="#8E5E5E"
              />
              <figcaption className="sl-note">{t("door.double")}</figcaption>
            </figure>
            <div>
              <h3 className="sl-h3">{t("door.signalsHeading")}</h3>
              <ul className="sl-signals sl-note">
                <li>{t("door.signalPosition")}</li>
                <li>{t("door.signalNumeral")}</li>
                <li>{t("door.signalName")}</li>
                <li>{t("door.signalPlate")}</li>
                <li>{t("door.signalWear")}</li>
                <li>{t("door.signalLight")}</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="sl-section" aria-labelledby="sl-timeline">
          <h2 id="sl-timeline" className="sl-h2">
            {t("timeline.heading")}
          </h2>
          <p className="sl-note">{t("timeline.note")}</p>
          <FloorStrip chapters={chapters} returnLabel={t("timeline.returnMarker")} />
          <TimelineNav label={t("timeline.navLabel")} chapters={chapters} />
          <p className="sl-note">{t("timeline.youAreIn", { n: 1 })}</p>
          <div className="sl-chapters">
            {chapters.map((c, i) => (
              <div key={c.id} id={c.id} className="sl-chapter" tabIndex={-1}>
                <h3 className="sl-h3">{t("timeline.panelHeading", { n: i + 1 })}</h3>
                <p className="sl-note" style={{ margin: 0 }}>
                  {t("timeline.panelBody")}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="sl-section" aria-labelledby="sl-programme">
          <h2 id="sl-programme" className="sl-h2">
            {t("programme.heading")}
          </h2>
          <p className="sl-note">{t("programme.note")}</p>
          <ProgrammeMatchCard />
        </section>
      </div>
    </div>
  );
}
