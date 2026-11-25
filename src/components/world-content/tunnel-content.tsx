import { getTranslations } from "next-intl/server";
import { DOORS } from "@/components/world/layout";
import { careerOf, type Era } from "@/content/career";
import { Link } from "@/i18n/navigation";
import { ContentReady } from "./content-ready";
import { FactView } from "./evidence";
import { END_PHOTO } from "@/content/gallery";
import { GalleryContent } from "./gallery-content";

/**
 * A door's label: the years of each era with their evidence status. Appearances, goals and
 * matches are shown inside the rooms only (owner decision, 2026-11-17).
 */
async function DoorYears({ eras }: { eras: Era[] }) {
  return (
    <span className="door-hotspot-meta door-figures">
      {eras.map((e) => (
        <span key={e.chapter} className="door-figure-line">
          <FactView fact={e.years} compact />
        </span>
      ))}
    </span>
  );
}

/**
 * The tunnel's in-world interface: real links anchored to the 3D doors. In the
 * readable layout (no WebGL or no JavaScript) the same markup is a plain list.
 */
export async function TunnelContent() {
  const t = await getTranslations("World.tunnel");
  const th = await getTranslations("Home");

  return (
    <div className="tunnel-content">
      <header className="world-heading world-anchored" data-anchor="title">
        <p className="site-eyebrow">{th("eyebrow")}</p>
        <h1 className="world-h1">{t("title")}</h1>
        <p className="world-lead">{t("tagline")}</p>
      </header>

      <nav aria-label={t("doorsLabel")}>
        <ol className="hotspots door-hotspots">
          {DOORS.map(({ club, hasRoom }) => {
            const career = careerOf(club.slug)!;
            const chapterLabel =
              club.chapters.length > 1
                ? th("chapters", { list: club.chapters.join(" · ") })
                : th("chapter", { n: club.chapters[0] });
            const head = (
              <>
                <span className="door-hotspot-chapter">{chapterLabel}</span>
                <strong className="door-hotspot-name">{club.name}</strong>
              </>
            );
            return (
              <li
                key={club.slug}
                className="hotspot door-hotspot"
                data-anchor={`door:${club.slug}`}
                style={{ "--club-tint": club.tint } as React.CSSProperties}
              >
                {hasRoom ? (
                  <Link
                    href={`/clubs/${club.slug}`}
                    className="door-hotspot-body"
                    data-door-link={club.slug}
                  >
                    {head}
                    <DoorYears eras={career.eras} />
                    <span className="door-hotspot-cta">{t("enter")}</span>
                  </Link>
                ) : (
                  <div className="door-hotspot-body" data-in-preparation="">
                    {head}
                    <DoorYears eras={career.eras} />
                    <span className="door-hotspot-cta">{t("inPreparation")}</span>
                  </div>
                )}
              </li>
            );
          })}
          {/* The end door, closing the tunnel's end: the journey starts again from the entrance. */}
          <li
            className="hotspot door-hotspot"
            data-anchor="door:end"
            style={{ "--club-tint": "#c9a24e" } as React.CSSProperties}
          >
            <Link href="/" className="door-hotspot-body" data-restart="">
              <strong className="door-hotspot-name">{th("endDoor")}</strong>
              <span className="door-hotspot-cta">{t("endDoorCta")}</span>
            </Link>
          </li>
        </ol>
      </nav>

      <p className="world-note world-anchored" data-anchor="return">
        {t("returnNote")}
      </p>
      <p className="world-note world-anchored" data-anchor="portal">
        {t("portal")}
        <a
          className="world-note-credit"
          href={END_PHOTO.sourceUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          {END_PHOTO.attribution}
        </a>
      </p>
      <GalleryContent />
      <ContentReady />
    </div>
  );
}
