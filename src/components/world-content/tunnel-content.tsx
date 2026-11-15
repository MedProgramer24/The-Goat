import { getTranslations } from "next-intl/server";
import { DOORS } from "@/components/world/layout";
import { Link } from "@/i18n/navigation";
import { ContentReady } from "./content-ready";
import { GalleryContent } from "./gallery-content";

/**
 * The tunnel's in-world interface: real links anchored to the 3D doors. In the
 * readable layout (no WebGL or no JavaScript) the same markup is a plain list.
 */
export async function TunnelContent() {
  const t = await getTranslations("World.tunnel");
  const th = await getTranslations("Home");
  const tp = await getTranslations("Pending");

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
            const chapterLabel =
              club.chapters.length > 1
                ? th("chapters", { list: club.chapters.join(" · ") })
                : th("chapter", { n: club.chapters[0] });
            const body = (
              <>
                <span className="door-hotspot-chapter">{chapterLabel}</span>
                <strong className="door-hotspot-name">{club.name}</strong>
                <span className="door-hotspot-meta">{tp("years")}</span>
                <span className="door-hotspot-cta">
                  {hasRoom ? t("enter") : t("inPreparation")}
                </span>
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
                    {body}
                  </Link>
                ) : (
                  <div className="door-hotspot-body" data-in-preparation="">
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <p className="world-note world-anchored" data-anchor="return">
        {t("returnNote")}
      </p>
      <p className="world-note world-anchored" data-anchor="portal">
        {t("portal")}
      </p>
      <GalleryContent />
      <ContentReady />
    </div>
  );
}
