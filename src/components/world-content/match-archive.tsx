import { getFormatter, getTranslations } from "next-intl/server";
import { archiveFor, seasonNotes, type ArchiveEntry } from "@/content/match-archive";
import { Link } from "@/i18n/navigation";
import { FactView, refsFor, SourceList } from "./evidence";
import { ArchiveFilter } from "./archive-filter";

/**
 * Every match in which he scored for the club (owner decision, 2026-11-18), inside the match
 * wall's panel, below the featured tickets. Grouped by season in native disclosure widgets, so
 * it works without JavaScript; a small filter (season, competition) enhances it when scripts
 * run. Each row opens the same match display as the tickets (/matches/<slug>).
 */
export async function MatchArchive({ club, current }: { club: string; current: string | null }) {
  const list = archiveFor(club);
  if (!list.length) return null;
  const t = await getTranslations("World.archive");
  const te = await getTranslations("World.evidence");
  // One formatter for the whole list (hundreds of rows on every page of the room).
  const format = await getFormatter();
  const day = (iso: string) =>
    format.dateTime(new Date(`${iso}T12:00:00Z`), {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const seasons = [...new Set(list.map((m) => m.season))];
  const competitions = [...new Set(list.map((m) => m.competition))];
  const counted = list.filter((m) => m.counted);
  const goals = counted.reduce((n, m) => n + m.goals, 0);
  const notes = seasons
    .map((s) => [s, seasonNotes[`${club}|${s}`]] as const)
    .filter((x): x is [string, NonNullable<(typeof x)[1]>] => Boolean(x[1]));
  const noteRefs = refsFor(
    "archive",
    notes.map(([, f]) => f),
  );

  // The status in words; the icon beside it is drawn in CSS from data-status (shape, not colour).
  const status = (m: ArchiveEntry) =>
    m.status === "cross-checked"
      ? `${te("crossChecked")} · ${m.officialPublisher} + Wikipedia`
      : m.status === "single"
        ? te("singleFrom", { who: "Wikipedia" })
        : te("ongoing");

  return (
    <section className="archive" aria-labelledby="archive-title" data-archive="">
      <h3 id="archive-title" className="moment-heading">
        {t("heading")}
      </h3>
      <p className="site-note">{t("intro", { matches: counted.length, goals })}</p>
      <ArchiveFilter
        seasons={seasons}
        competitions={competitions}
        strings={{
          season: t("filterSeason"),
          competition: t("filterCompetition"),
          all: t("all"),
          shown: t("shown", { n: "{n}" }),
        }}
      />
      {seasons.map((s) => {
        const ms = list.filter((m) => m.season === s);
        const note = seasonNotes[`${club}|${s}`];
        const g = ms.filter((m) => m.counted).reduce((n, m) => n + m.goals, 0);
        return (
          <details
            key={s}
            className="archive-season"
            data-season={s}
            open={ms.some((m) => m.slug === current) || undefined}
          >
            <summary>
              <span className="archive-season-name">{s}</span>
              <span className="archive-season-count">
                {t("seasonCount", { matches: ms.filter((m) => m.counted).length, goals: g })}
              </span>
            </summary>
            {note && (
              <p className="archive-season-note">
                <FactView fact={note} refs={noteRefs} />
              </p>
            )}
            <ul className="archive-list">
              {ms.map((m) => (
                <li key={m.slug} data-competition={m.competition}>
                  <Link
                    href={`/matches/${m.slug}`}
                    className="archive-row"
                    aria-current={m.slug === current ? "page" : undefined}
                    data-featured={m.featured ? "" : undefined}
                    prefetch={false}
                  >
                    <span className="archive-date">{day(m.date)}</span>
                    <span className="archive-title">{m.title}</span>
                    <span className="archive-meta">
                      {m.competition} ·{" "}
                      {m.counted
                        ? t("goals", { n: m.goals })
                        : t(m.outcome === "notHis" ? "notHis" : "disputed")}
                      {m.featured && ` · ${t("featured")}`}
                      {m.minuteDisputes > 0 && ` · ${t("minutesDisputed")}`}
                    </span>
                    <span className="archive-status" data-status={m.status}>
                      {status(m)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
      <p className="site-note">{t("evidenceNote")}</p>
      {notes.length > 0 && <SourceList refs={noteRefs} />}
    </section>
  );
}
