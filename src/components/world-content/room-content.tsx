import { getTranslations } from "next-intl/server";
import { ROOMS } from "@/components/world/layout";
import { careerOf, matchPages, type Era, type Fact, type Moment, type Row } from "@/content/career";
import { getAnyMatchPage } from "@/content/match-archive";
import { getClub, isNationalTeam } from "@/content/placeholder";
import { Link } from "@/i18n/navigation";
import { EraSwitch } from "./era-switch";
import { FactView, formatWhen, refsFor, SourceList, type Refs } from "./evidence";
import { GoalPlayer, type GoalPlayerStrings } from "./goal-player";
import { videoKind } from "./video-kind";
import { Station } from "./station";
import { ContentReady } from "./content-ready";
import { MatchArchive } from "./match-archive";

/** Every fact an era shows, in display order (for source numbering). */
const eraFacts = (e: Era): Fact[] => [
  e.years,
  e.apps,
  e.goals,
  ...e.rows.flatMap((r) => [r.apps, r.goals]),
  ...e.moments.flatMap(momentFacts),
];
const momentFacts = (m: Moment): Fact[] => [m.date, ...m.facts.map((f) => f.fact)];
const rowFacts = (rows: Row[]) => rows.flatMap((r) => [r.apps, r.goals]);

/** Appearances and goals by competition, every cell with its status and sources. */
async function StatsTable({
  caption,
  rows,
  total,
  refs,
}: {
  caption: string;
  rows: Row[];
  total: { apps: Fact; goals: Fact };
  refs: Refs;
}) {
  const t = await getTranslations("World.career");
  return (
    <table className="sl-table sl-stack career-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{t("competition")}</th>
          <th scope="col">{t("appearances")}</th>
          <th scope="col">{t("goalsLabel")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.competition}>
            <th scope="row" data-label={t("competition")}>
              {r.competition}
            </th>
            <td data-label={t("appearances")} className="sl-num">
              <FactView fact={r.apps} refs={refs} />
            </td>
            <td data-label={t("goalsLabel")} className="sl-num">
              <FactView fact={r.goals} refs={refs} />
            </td>
          </tr>
        ))}
        <tr className="career-total">
          <th scope="row" data-label={t("competition")}>
            {t("total")}
          </th>
          <td data-label={t("appearances")} className="sl-num">
            <FactView fact={total.apps} refs={refs} />
          </td>
          <td data-label={t("goalsLabel")} className="sl-num">
            <FactView fact={total.goals} refs={refs} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** One important match or moment: title, date, competition and its labelled facts. */
export async function MomentView({
  m,
  refs,
  href,
  level = 3,
  titled = true,
}: {
  m: Moment;
  refs: Refs;
  href?: string;
  level?: 3 | 4;
  /** False when the surrounding panel already uses the moment as its heading. */
  titled?: boolean;
}) {
  const H = `h${level}` as const;
  return (
    <article className="moment" data-moment={m.id}>
      {titled && (
        <H className="moment-title">{href ? <Link href={href}>{m.title}</Link> : m.title}</H>
      )}
      <p className="moment-meta">
        <FactView fact={m.date} refs={refs} date compact />
        <span>
          {" · "}
          {m.competition}
          {m.venue ? ` · ${m.venue}` : ""}
        </span>
      </p>
      <dl className="fact-list">
        {m.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>
              <FactView fact={f.fact} refs={refs} />
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/**
 * A club room's in-world interface: station hotspots anchored to 3D objects and
 * one panel per station, filled from the sourced career record. `match` opens the
 * match display (URL /matches/<slug>).
 */
export async function RoomContent({ slug, match }: { slug: string; match: string | null }) {
  const club = getClub(slug)!;
  const career = careerOf(slug)!;
  const room = ROOMS[slug];
  const kinds = room.stations.map((s) => s.id);
  const t = await getTranslations("World.room");
  const tc = await getTranslations("Club");
  const tk = await getTranslations("World.career");
  const te = await getTranslations("World.evidence");
  const tg = await getTranslations("World.goals");
  const goalStrings: GoalPlayerStrings = {
    play: tg("play", { goal: "{goal}" }),
    frame: tg("frame", { title: "{title}" }),
    choose: tg("choose"),
    clip: tg("clip"),
    matchFrom: tg("matchFrom", { time: "{time}" }),
    watch: tg("watch"),
    blocked: tg("blocked"),
  };
  const twoEras = career.eras.length > 1;
  const pages = career.eras.flatMap((e) => e.moments.filter((m) => m.page));
  const current = match ? getAnyMatchPage(match)?.moment : undefined;
  const eraLabel = (n: number, i: number) =>
    i === 0 ? tc("era", { i: i + 1, n }) : tc("eraReturn", { i: i + 1, n });
  const years = await Promise.all(career.eras.map((e) => formatWhen(e.years.value)));

  const close = (
    <a href="#main" className="station-close" data-station-close="">
      {t("close")}
    </a>
  );

  const chapterRefs = refsFor("chapter", career.eras.flatMap(eraFacts));
  const statsRefs = refsFor("stats", [
    ...(career.combined
      ? [career.combined.apps, career.combined.goals, ...rowFacts(career.combined.rows)]
      : []),
    ...career.eras.flatMap((e) => [e.apps, e.goals, ...rowFacts(e.rows)]),
  ]);
  const seasonRefs = refsFor(
    "seasons",
    career.eras.map((e) => e.years),
  );
  const matchesRefs = refsFor(
    "matches",
    pages.map((m) => m.date),
  );
  const matchRefs = current ? refsFor("match", momentFacts(current)) : null;
  const honours = career.eras.flatMap((e) => e.honours ?? []);
  const honoursRefs = refsFor("honours", honours.flatMap(momentFacts));
  // The national team counts friendlies too (labelled apart); the clubs count competitive matches.
  const scope = te(isNationalTeam(slug) ? "scopeNational" : "scope");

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
        <p className="world-lead">{years.join(" · ")}</p>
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
              eras={career.eras.map((e, i) => ({ n: e.chapter, label: eraLabel(e.chapter, i) }))}
            />
          )}
          {career.eras.map((e, i) => (
            <div
              key={e.chapter}
              id={twoEras ? `era-${e.chapter}` : undefined}
              className="era-panel"
              data-era-panel={e.chapter}
            >
              <p className="site-eyebrow">
                {twoEras ? eraLabel(e.chapter, i) : tc("chapterLine", { n: e.chapter })}
              </p>
              <dl className="fact-list fact-list-headline">
                <div>
                  <dt>{tk("years")}</dt>
                  <dd>
                    <FactView fact={e.years} refs={chapterRefs} />
                  </dd>
                </div>
                <div>
                  <dt>{tk("appearances")}</dt>
                  <dd>
                    <FactView fact={e.apps} refs={chapterRefs} />
                  </dd>
                </div>
                <div>
                  <dt>{tk("goalsLabel")}</dt>
                  <dd>
                    <FactView fact={e.goals} refs={chapterRefs} />
                  </dd>
                </div>
              </dl>
              <h3 className="moment-heading">{tk("keyMoments")}</h3>
              {e.moments.map((m) => (
                <MomentView
                  key={m.id}
                  m={m}
                  refs={chapterRefs}
                  href={m.page && kinds.includes("match") ? `/matches/${m.id}` : undefined}
                  level={4}
                />
              ))}
            </div>
          ))}
          <p className="site-note">{scope}</p>
          <SourceList refs={chapterRefs} />
        </Station>
      )}

      {kinds.includes("honours") && honours.length > 0 && (
        <Station id="honours" title={t("stations.honours")} close={close}>
          <p className="site-note">{te("honoursIntro")}</p>
          {honours.map((m) => (
            <MomentView key={m.id} m={m} refs={honoursRefs} />
          ))}
          <SourceList refs={honoursRefs} />
        </Station>
      )}

      {kinds.includes("seasons") && (
        <Station id="seasons" title={t("stations.seasons")} close={close}>
          <table className="sl-table sl-stack">
            <caption>{tk("seasonsCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">{tk("season")}</th>
                <th scope="col">{tk("competitions")}</th>
              </tr>
            </thead>
            <tbody>
              {career.eras.map((e) => (
                <tr key={e.chapter}>
                  <td data-label={tk("season")}>
                    <FactView fact={e.years} refs={seasonRefs} />
                  </td>
                  <td data-label={tk("competitions")}>
                    {e.rows.map((r) => r.competition).join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <SourceList refs={seasonRefs} />
        </Station>
      )}

      {kinds.includes("stats") && (
        <Station id="stats" title={t("stations.stats")} close={close}>
          {career.combined && (
            <StatsTable
              caption={tk("combinedCaption")}
              rows={career.combined.rows}
              total={career.combined}
              refs={statsRefs}
            />
          )}
          {career.eras.map((e, i) => (
            <div key={e.chapter} className="era-panel" data-era-panel={e.chapter}>
              <StatsTable
                caption={
                  twoEras ? tk("statsEraCaption", { i: i + 1, n: e.chapter }) : tk("statsCaption")
                }
                rows={e.rows}
                total={e}
                refs={statsRefs}
              />
            </div>
          ))}
          <p className="site-note">{scope}</p>
          <SourceList refs={statsRefs} />
        </Station>
      )}

      {kinds.includes("matches") && (
        <Station id="matches" title={t("stations.matches")} close={close}>
          <p className="site-note">{tk("matchesIntro")}</p>
          <ul className="ticket-list">
            {await Promise.all(
              pages.map(async (m) => (
                <li key={m.id}>
                  <Link
                    href={`/matches/${m.id}`}
                    className="ticket"
                    aria-current={m.id === match ? "page" : undefined}
                  >
                    <span className="ticket-title">{m.title}</span>
                    <span className="ticket-meta">
                      {await formatWhen(m.date.value)} · {m.competition}
                    </span>
                  </Link>
                </li>
              )),
            )}
          </ul>
          <SourceList refs={matchesRefs} />
          <MatchArchive club={slug} current={match} />
        </Station>
      )}

      {kinds.includes("match") && (
        <Station
          id="match"
          title={current ? current.title : t("stations.match")}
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
          {current && matchRefs ? (
            <>
              <MomentView m={current} refs={matchRefs} titled={false} />
              {!current.videos?.length && <p className="site-note goal-none">{tg("none")}</p>}
              {/* Archive matches: some goals can have a video while others have none yet. */}
              {!!current.videos?.length &&
                !matchPages.some((p) => p.slug === match) &&
                !current.videos.some((v) => v.kind === "highlights") &&
                current.videos.length <
                  current.facts.filter((f) => /^Goal( \d+)?$/.test(f.label)).length && (
                  <p className="site-note goal-none">{tg("partial")}</p>
                )}
              {current.videos && (
                <section className="goal-videos" aria-labelledby="goal-videos-title">
                  <h3 id="goal-videos-title" className="moment-heading">
                    {tg("heading")}
                  </h3>
                  <GoalPlayer videos={current.videos} strings={goalStrings} variant="inline" />
                  <ul className="goal-credits">
                    {current.videos.map((v) => (
                      <li key={`${v.youtubeId}@${v.start ?? 0}`} data-video-kind={v.kind}>
                        <strong>{v.label}</strong>
                        {videoKind(v, goalStrings) && ` · ${videoKind(v, goalStrings)}`}{" "}
                        {tg("credit", { title: v.title, channel: v.channel })}{" "}
                        <a
                          href={`https://www.youtube.com/watch?v=${v.youtubeId}${v.start ? `&t=${v.start}s` : ""}`}
                          rel="noopener"
                          target="_blank"
                        >
                          {tg("watch")}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="site-note">{tg("note")}</p>
                </section>
              )}
              <SourceList refs={matchRefs} />
            </>
          ) : (
            <>
              <p>{tk("matchEmpty")}</p>
              <a href="#station-matches" className="site-btn" data-station-link="matches">
                {t("matchEmptyLink")}
              </a>
            </>
          )}
        </Station>
      )}
      {current?.videos && (
        // On the match display itself (3D world only): laid over the TV picture.
        <GoalPlayer
          videos={current.videos}
          strings={goalStrings}
          variant="tv"
          anchor={`screen:${slug}`}
          match={current.id}
        />
      )}
      <ContentReady />
    </div>
  );
}
