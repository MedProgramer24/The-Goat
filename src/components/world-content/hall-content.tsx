import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import {
  HALL_AWARDS,
  HALL_AWARD_TOTAL,
  HALL_TEAMS,
  HALL_TEAM_TOTAL,
  count,
  type HallTitle,
} from "@/content/hall";
import { getClub } from "@/content/placeholder";
import { Link } from "@/i18n/navigation";
import { ContentReady } from "./content-ready";
import { FactView, refsFor, SourceList, type Refs } from "./evidence";
import { Station } from "./station";

/** A list of titles or awards: name, how many, the years with their evidence status. */
async function TitleList({ titles, refs }: { titles: HallTitle[]; refs: Refs }) {
  const t = await getTranslations("World.hall");
  return (
    <dl className="fact-list hall-titles">
      {titles.map((x) => (
        <div key={x.competition}>
          <dt>
            {x.competition}
            <span className="hall-count">{t("times", { n: x.years.length })}</span>
          </dt>
          <dd>
            <FactView fact={x.fact} refs={refs} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The Hall of Trophies' in-world interface (owner request, 2026-11-24): the statue, one vitrine
 * per team and the awards wall, each with a panel listing every title with its years and source.
 */
export async function HallContent() {
  const t = await getTranslations("World.hall");
  const tr = await getTranslations("World.room");
  const kinds = ROOMS.hall.stations.map((s) => s.id);
  const close = (
    <a href="#main" className="station-close" data-station-close="">
      {tr("close")}
    </a>
  );
  const teamRefs = (slug: string) =>
    refsFor(
      `hall-${slug}`,
      HALL_TEAMS.find((x) => x.slug === slug)!.titles.map((x) => x.fact),
    );
  const awardRefs = refsFor(
    "hall-awards",
    HALL_AWARDS.map((x) => x.fact),
  );
  const statueRefs = refsFor("hall-statue", [HALL_TEAMS[0].titles[0].fact]);

  return (
    <div
      className="room-content"
      data-room="hall"
      style={{ "--club-tint": "#c9a24e" } as React.CSSProperties}
    >
      <header className="world-heading room-heading">
        <p className="site-eyebrow">{t("eyebrow")}</p>
        <h1 className="world-h1">{t("heading")}</h1>
        <p className="world-lead">
          {t("lead", { titles: HALL_TEAM_TOTAL, awards: HALL_AWARD_TOTAL })}
        </p>
      </header>

      <ul className="hotspots station-hotspots" aria-label={tr("stationsLabel")}>
        {kinds.map((k) => (
          <li key={k} className="hotspot station-hotspot" data-anchor={`station:hall:${k}`}>
            {k === "exit" ? (
              <Link href="/" className="hotspot-btn" data-return="" data-exit="">
                {tr("stations.exit")}
              </Link>
            ) : (
              <a href={`#station-${k}`} className="hotspot-btn" data-station-link={k}>
                {tr(`stations.${k}`)}
              </a>
            )}
          </li>
        ))}
      </ul>

      <Station id="statue" title={t("statueTitle")} close={close}>
        <p className="world-lead">{t("statueText")}</p>
        <dl className="fact-list fact-list-headline">
          <div>
            <dt>{t("teamTitles")}</dt>
            <dd>{HALL_TEAM_TOTAL}</dd>
          </div>
          <div>
            <dt>{t("individualAwards")}</dt>
            <dd>{HALL_AWARD_TOTAL}</dd>
          </div>
        </dl>
        <p className="site-note">{t("sourceNote")}</p>
        <SourceList refs={statueRefs} />
      </Station>

      {HALL_TEAMS.map((team) => {
        const refs = teamRefs(team.slug);
        const name = getClub(team.slug)?.name ?? team.slug;
        return (
          <Station
            key={team.slug}
            id={`trophies-${team.slug}` as (typeof kinds)[number]}
            title={t("teamTitle", { team: name, n: count(team.titles) })}
            close={close}
          >
            <TitleList titles={team.titles} refs={refs} />
            <SourceList refs={refs} />
          </Station>
        );
      })}

      <Station id="awards" title={t("awardsTitle", { n: HALL_AWARD_TOTAL })} close={close}>
        <p className="site-note">{t("awardsNote")}</p>
        <TitleList titles={HALL_AWARDS} refs={awardRefs} />
        <SourceList refs={awardRefs} />
      </Station>

      <ContentReady />
    </div>
  );
}
