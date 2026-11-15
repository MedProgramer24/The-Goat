import { getTranslations } from "next-intl/server";
import { EvidenceBadge } from "@/components/style-lab/evidence-badge";
import { ProgrammeMatchCard } from "@/components/style-lab/programme-match-card";
import { ROOMS } from "@/components/world/layout";
import { getClub, getPlaceholderMatch, placeholderMatches } from "@/content/placeholder";
import { Link } from "@/i18n/navigation";
import { EraSwitch } from "./era-switch";
import { Station } from "./station";
import { ContentReady } from "./content-ready";

/** Placeholder statistics table: every value pending verification, never a number. */
async function StatsTable({ caption }: { caption: string }) {
  const t = await getTranslations("Club");
  const tp = await getTranslations("Pending");
  return (
    <table className="sl-table sl-stack">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t("colCompetition")}</th>
          <th scope="col">{t("colApps")}</th>
          <th scope="col">{t("colGoals")}</th>
          <th scope="col">{t("colEvidence")}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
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
  );
}

/**
 * A club room's in-world interface: station hotspots anchored to 3D objects and
 * one panel per station. `match` opens the match display (URL /matches/<slug>).
 */
export async function RoomContent({ slug, match }: { slug: string; match: string | null }) {
  const club = getClub(slug)!;
  const room = ROOMS[slug];
  const kinds = room.stations.map((s) => s.id);
  const t = await getTranslations("World.room");
  const tc = await getTranslations("Club");
  const tp = await getTranslations("Pending");
  const twoEras = club.chapters.length > 1;
  const matches = placeholderMatches.filter((m) => m.club.slug === slug);
  const current = match ? getPlaceholderMatch(match) : undefined;
  const eraLabel = (n: number, i: number) =>
    i === 0 ? tc("era", { i: i + 1, n }) : tc("eraReturn", { i: i + 1, n });

  const close = (
    <a href="#main" className="station-close" data-station-close="">
      {t("close")}
    </a>
  );

  return (
    <div
      className="room-content"
      data-room={slug}
      style={{ "--club-tint": club.tint } as React.CSSProperties}
    >
      <header className="world-heading room-heading">
        <p className="site-eyebrow">
          {twoEras
            ? tc("chaptersLine", { a: club.chapters[0], b: club.chapters[1] })
            : tc("chapterLine", { n: club.chapters[0] })}
        </p>
        <h1 className="world-h1">{t("heading", { club: club.name })}</h1>
        <p className="world-lead">{tp("years")}</p>
      </header>

      <ul className="hotspots station-hotspots" aria-label={t("stationsLabel")}>
        {kinds.map((k) => (
          <li key={k} className="hotspot station-hotspot" data-anchor={`station:${slug}:${k}`}>
            {k === "exit" ? (
              <Link href="/" className="hotspot-btn" data-return="" data-exit="">
                {t("stations.exit")}
              </Link>
            ) : (
              <a href={`#station-${k}`} className="hotspot-btn" data-station-link={k}>
                {t(`stations.${k}`)}
              </a>
            )}
          </li>
        ))}
      </ul>

      {kinds.includes("chapter") && (
        <Station id="chapter" title={t("stations.chapter")} close={close}>
          {twoEras && (
            <EraSwitch
              label={t("eraSwitch")}
              eras={club.chapters.map((n, i) => ({ n, label: eraLabel(n, i) }))}
            />
          )}
          {club.chapters.map((n, i) => (
            <div
              key={n}
              id={twoEras ? `era-${n}` : undefined}
              className="era-panel"
              data-era-panel={n}
            >
              <p className="site-eyebrow">{twoEras ? eraLabel(n, i) : tc("chapterLine", { n })}</p>
              <p className="station-plate">{tp("plate")}</p>
              <p className="world-lead">{tp("years")}</p>
              <p>{t("chapterBody")}</p>
              <EvidenceBadge state="pending" label={tp("badge")} />
            </div>
          ))}
        </Station>
      )}

      {kinds.includes("seasons") && (
        <Station id="seasons" title={t("stations.seasons")} close={close}>
          <table className="sl-table sl-stack">
            <caption>{t("seasonsCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">{tc("colSeason")}</th>
                <th scope="col">{tc("colEvidence")}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label={tc("colSeason")} className="sl-nr">
                  {t("seasonRow")}
                </td>
                <td data-label={tc("colEvidence")}>
                  <EvidenceBadge state="pending" label={tp("badge")} />
                </td>
              </tr>
            </tbody>
          </table>
        </Station>
      )}

      {kinds.includes("stats") && (
        <Station id="stats" title={t("stations.stats")} close={close}>
          {twoEras ? (
            club.chapters.map((n, i) => (
              <div key={n} className="era-panel" data-era-panel={n}>
                <StatsTable caption={t("statsEraCaption", { i: i + 1, n })} />
              </div>
            ))
          ) : (
            <StatsTable caption={t("statsCaption")} />
          )}
        </Station>
      )}

      {kinds.includes("matches") && (
        <Station id="matches" title={t("stations.matches")} close={close}>
          <p className="site-note">{tc("matchesIntro")}</p>
          <ul className="ticket-list">
            {matches.map((m) => (
              <li key={m.slug}>
                <Link
                  href={`/matches/${m.slug}`}
                  className="ticket"
                  aria-current={m.slug === current?.slug ? "page" : undefined}
                >
                  <span>{tc("placeholderMatch", { i: m.index })}</span>
                  <EvidenceBadge state="pending" label={tp("badge")} />
                </Link>
              </li>
            ))}
          </ul>
        </Station>
      )}

      {kinds.includes("match") && (
        <Station
          id="match"
          title={current ? tc("placeholderMatch", { i: current.index }) : t("stations.match")}
          close={
            current ? (
              <Link href={`/clubs/${slug}`} className="station-close" data-return="">
                {t("matchClose")}
              </Link>
            ) : (
              close
            )
          }
        >
          {current ? (
            <ProgrammeMatchCard />
          ) : (
            <>
              <p>{t("matchEmpty")}</p>
              <a href="#station-matches" className="site-btn" data-station-link="matches">
                {t("matchEmptyLink")}
              </a>
            </>
          )}
        </Station>
      )}
      <ContentReady />
    </div>
  );
}
