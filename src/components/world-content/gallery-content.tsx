import { getTranslations } from "next-intl/server";
import { EvidenceBadge } from "@/components/style-lab/evidence-badge";
import { clubs } from "@/content/placeholder";
import { exhibitNumber, exhibits, frameSize } from "@/content/gallery";

/**
 * The museum gallery's in-world interface: a small caption under each frame
 * (a real link that opens the exhibit's panel without changing the URL) and one
 * panel per exhibit. In the readable layout this is a list by chapter.
 * Placeholders only: no photograph has usage rights approved yet.
 */
export async function GalleryContent() {
  const t = await getTranslations("World.gallery");
  const th = await getTranslations("Home");
  const tp = await getTranslations("Pending");
  const clubName = (slug: string) => clubs.find((c) => c.slug === slug)!.name;
  const chapterNos = [...new Set(exhibits.map((x) => x.chapter))];
  const label = (chapter: number, club: string) =>
    t("chapterHeading", { chapter: th("chapter", { n: chapter }), club: clubName(club) });

  return (
    <section className="gallery" aria-labelledby="gallery-title">
      <h2 id="gallery-title" className="station-title gallery-title">
        {t("heading")}
      </h2>
      <p className="site-note gallery-intro">{t("intro")}</p>

      {chapterNos.map((n) => {
        const items = exhibits.filter((x) => x.chapter === n);
        return (
          <div key={n} className="gallery-chapter">
            <h3 className="gallery-chapter-title">{label(n, items[0].club)}</h3>
            <ol className="hotspots gallery-captions">
              {items.map((x) => (
                <li key={x.id} className="hotspot exhibit-caption" data-anchor={`exhibit:${x.id}`}>
                  <a href={`#exhibit-${x.id}`} data-exhibit-link={x.id}>
                    <span className="exhibit-caption-main">{label(x.chapter, x.club)}</span>
                    <span className="exhibit-caption-sub">
                      {t("pair", {
                        a: t("exhibit", { n: exhibitNumber(x) }),
                        b: x.year ? x.year.value : t("yearPending"),
                      })}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        );
      })}

      {exhibits.map((x) => {
        const [w, h] = frameSize(x);
        return (
          <section
            key={x.id}
            id={`exhibit-${x.id}`}
            className="station-panel exhibit-panel"
            data-exhibit-panel={x.id}
            tabIndex={-1}
            aria-labelledby={`exhibit-${x.id}-title`}
          >
            <div className="station-head">
              <h3 id={`exhibit-${x.id}-title`} className="station-title">
                {x.image ? label(x.chapter, x.club) : t("placeholderTitle")}
              </h3>
              <a href="#main" className="station-close" data-exhibit-close="">
                {t("panel.close")}
              </a>
            </div>
            {x.image ? (
              <figure className="exhibit-photo">
                {/* Pre-sized licensed file (resized only); next/image would re-encode it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={x.image.src}
                  width={x.image.width}
                  height={x.image.height}
                  alt={t(`alt.${x.id}`)}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>{x.image.attribution}</figcaption>
              </figure>
            ) : (
              // The placeholder at the frame's real proportions; no image is shown.
              <div className="exhibit-placeholder" style={{ aspectRatio: `${w} / ${h}` }}>
                <span>{t("placeholderTitle")}</span>
              </div>
            )}
            <dl className="exhibit-facts">
              <dt>{t("panel.chapter")}</dt>
              <dd>
                {t("pair", {
                  a: label(x.chapter, x.club),
                  b: t("exhibit", { n: exhibitNumber(x) }),
                })}
              </dd>
              <dt>{t("panel.year")}</dt>
              <dd>
                {x.year ? x.year.value : <EvidenceBadge state="pending" label={tp("badge")} />}
              </dd>
              <dt>{t("panel.photograph")}</dt>
              <dd>{x.image ? t("panel.photographLicensed") : t("panel.photographPending")}</dd>
              {x.image ? (
                <>
                  <dt>{t("panel.author")}</dt>
                  <dd>{x.image.author}</dd>
                  <dt>{t("panel.licence")}</dt>
                  <dd>
                    <a href={x.image.licenceUrl} rel="license noopener" target="_blank">
                      {x.image.licence}
                    </a>
                  </dd>
                  <dt>{t("panel.source")}</dt>
                  <dd>
                    <a href={x.image.sourceUrl} rel="noopener" target="_blank">
                      {t("panel.sourceLink")}
                    </a>
                  </dd>
                  <dt>{t("panel.changes")}</dt>
                  <dd>{t("panel.changesValue")}</dd>
                </>
              ) : (
                <>
                  <dt>{t("panel.credit")}</dt>
                  <dd>{t("panel.creditNone")}</dd>
                </>
              )}
            </dl>
          </section>
        );
      })}
    </section>
  );
}
