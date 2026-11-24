import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { ROOMS, type StationKind } from "@/components/world/layout";
import type { MenuEntry } from "@/components/world/hud";
import type { RoomLabels } from "@/components/world/room";
import { WorldShell, type ShellPaths, type ShellStrings } from "@/components/world/world-shell";
import type { SceneLabels } from "@/components/world/world-scene";
import { exhibitNumber, exhibits } from "@/content/gallery";
import { careerOf, matchPages, type Fact, type Status } from "@/content/career";
import { allMatchPages } from "@/content/match-archive";
import { formatWhen } from "@/components/world-content/evidence";
import { clubs } from "@/content/placeholder";
import { HALL_AWARD_TOTAL, HALL_TEAMS, count } from "@/content/hall";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { Link, getPathname } from "@/i18n/navigation";

const STATIONS: StationKind[] = [
  "chapter",
  "seasons",
  "stats",
  "matches",
  "match",
  "exit",
  "honours",
  "statue",
  "trophies-sporting-cp",
  "trophies-manchester-united",
  "trophies-real-madrid",
  "trophies-juventus",
  "trophies-al-nassr",
  "trophies-portugal",
  "awards",
];

/**
 * The persistent world: one R3F canvas, the HUD and the loader live here, so
 * moving between the tunnel, rooms and matches never unmounts the 3D scene.
 * Each page renders its own in-world HTML panels as children.
 */
export default async function WorldLayout({ children }: LayoutProps<"/[locale]">) {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  const t = await getTranslations("World");
  const th = await getTranslations("Home");
  const tf = await getTranslations("Footer");
  const tl = await getTranslations("Layout");
  const path = (href: string) => getPathname({ locale, href });

  // Every match page of a built room: the featured matches and the complete archive.
  const roomMatches = allMatchPages.filter((m) => ROOMS[m.club]);
  const paths: ShellPaths = {
    home: path("/"),
    about: path("/about"),
    club: Object.fromEntries(
      Object.keys(ROOMS).map((slug) => [slug, path(slug === "hall" ? "/hall" : `/clubs/${slug}`)]),
    ),
    // The physical wall's tickets (featured matches); archive rows are ordinary links.
    match: Object.fromEntries(
      roomMatches
        .filter((m) => matchPages.includes(m))
        .map((m) => [m.slug, path(`/matches/${m.slug}`)]),
    ),
    matchClub: Object.fromEntries(roomMatches.map((m) => [m.slug, m.club])),
  };

  const chapterLabel = (ch: number[]) =>
    ch.length > 1 ? th("chapters", { list: ch.join(" · ") }) : th("chapter", { n: ch[0] });

  const strings: ShellStrings = {
    hud: {
      brand: tl("siteName"),
      home: t("hud.home"),
      regionLabel: t("hud.regionLabel"),
      locationTunnel: t("hud.locationTunnel"),
      locationRoom: t("hud.locationRoom", { club: "{club}" }),
      locationInfo: t("hud.locationInfo"),
      menu: t("hud.menu"),
      menuHeading: t("hud.menuHeading"),
      menuTunnel: t("hud.menuTunnel"),
      menuWalkTo: t("hud.menuWalkTo"),
      sound: t("hud.sound"),
      help: t("hud.help"),
      helpHeading: t("help.heading"),
      helpLines: [
        t("help.walk"),
        t("help.doors"),
        t("help.stations"),
        t("help.esc"),
        t("help.tab"),
      ],
      gyro: t("hud.gyro"),
      gyroDenied: t("hud.gyroDenied"),
      skipIntro: t("hud.skipIntro"),
      close: t("hud.close"),
    },
    loader: {
      title: t("loader.title"),
      tagline: t("loader.tagline"),
      loading: t("loader.loading"),
      ready: t("loader.ready"),
      opening: t("loader.opening"),
      enter: t("loader.enter"),
      progressLabel: t("loader.progressLabel"),
      disclaimer: tf("disclaimer"),
    },
    flowNote: t("flow.note"),
    lostNote: t("flow.lost"),
    announce: {
      tunnel: t("announce.tunnel"),
      room: t("announce.room", { club: "{club}" }),
      info: t("announce.info"),
      near: t("announce.near", { door: "{door}" }),
      station: t("announce.station", { station: "{station}" }),
    },
    inPreparation: t("tunnel.inPreparation"),
    preparingRoom: t("room.preparing", { club: "{club}" }),
    hall: {
      location: t("hall.heading"),
      announce: t("hall.announce"),
      preparing: t("hall.preparing"),
    },
    galleryAnnounce: t("gallery.announce", { exhibit: "{exhibit}" }),
    exhibitNames: Object.fromEntries(
      exhibits.map((x) => [
        x.id,
        t("gallery.open", {
          exhibit: t("gallery.exhibit", { n: exhibitNumber(x) }),
          chapter: th("chapter", { n: x.chapter }),
          club: clubs.find((c) => c.slug === x.club)!.name,
        }),
      ]),
    ),
    stationNames: Object.fromEntries(STATIONS.map((k) => [k, t(`room.stations.${k}`)])) as Record<
      StationKind,
      string
    >,
    roomNames: {
      ...Object.fromEntries(clubs.map((c) => [c.slug, c.name])),
      hall: t("hall.heading"),
    },
  };

  // Text painted onto 3D surfaces (doors and room boards), from the sourced career record.
  // Every figure painted in the world carries its evidence status (owner rule, 2026-11-16).
  const STATUS_KEY: Record<Status, "crossChecked" | "single" | "ongoing"> = {
    "cross-checked": "crossChecked",
    single: "single",
    ongoing: "ongoing",
  };
  const status = (f: Fact) => t(`boards.status.${STATUS_KEY[f.status]}`);
  const up = (x: string) => x.toUpperCase();
  const withStatus = (text: string, f: Fact) =>
    t("boards.withStatus", { text: up(text), status: status(f) });
  const rooms: Record<string, RoomLabels> = Object.fromEntries(
    await Promise.all(
      Object.keys(ROOMS)
        .filter((slug) => slug !== "hall")
        .map(async (slug) => {
          const club = clubs.find((c) => c.slug === slug)!;
          const career = careerOf(slug)!;
          const twoEras = career.eras.length > 1;
          const pages = career.eras.flatMap((e) => e.moments.filter((m) => m.page));
          const total = career.combined ?? career.eras[0];
          const labels: RoomLabels = {
            chapter: Object.fromEntries(
              career.eras.map((e, i) => [
                e.chapter,
                {
                  title: twoEras
                    ? t("boards.era", { i: i + 1, n: e.chapter })
                    : t("boards.chapter", { n: e.chapter }),
                  lines: [
                    club.name.toUpperCase(),
                    withStatus(e.years.value, e.years),
                    t("boards.figures", { apps: e.apps.value, goals: e.goals.value }),
                  ],
                  footer: t("boards.statsFooter", { apps: status(e.apps), goals: status(e.goals) }),
                },
              ]),
            ),
            seasons: {
              title: t("boards.seasons"),
              lines: career.eras.map((e) => withStatus(e.years.value, e.years)),
              footer: t("boards.competitionsLine"),
            },
            stats: {
              title: t("boards.stats"),
              lines: [`APPS   ${total.apps.value}`, `GOALS   ${total.goals.value}`],
              footer: t("boards.statsFooter", {
                apps: status(total.apps),
                goals: status(total.goals),
              }),
            },
            matchWall: {
              title: t("boards.matchWall"),
              tickets: await Promise.all(
                pages.map(async (m) => ({
                  slug: m.id,
                  label: up(await formatWhen(m.date.value)),
                  sub: up(m.title),
                })),
              ),
            },
            matchIdle: { title: t("boards.matchDisplay"), lines: [t("boards.selectTicket")] },
            matchOpen: Object.fromEntries(
              await Promise.all(
                roomMatches
                  .filter((p) => p.club === slug)
                  .map((p) => p.moment)
                  .map(async (m) => [
                    m.id,
                    {
                      title: up(m.title),
                      lines: [
                        up(await formatWhen(m.date.value)),
                        up(m.competition),
                        ...m.facts
                          .slice(0, 2)
                          .map((f) => withStatus(`${f.label}: ${f.fact.value}`, f.fact)),
                      ],
                      footer: t("boards.seePanel"),
                    },
                  ]),
              ),
            ),
            exit: t("boards.exit"),
            ...(career.eras.some((e) => e.honours?.length) ? { honours: t("boards.honours") } : {}),
          };
          const titles = career.eras
            .flatMap((e) => e.moments)
            .find((m) => m.id === "real-madrid-titles")
            ?.facts.find((f) => f.label === "Seasons")?.fact;
          if (titles)
            labels.niches = titles.value
              .split(/,\s*/)
              .map((season) => [season, `${t("boards.championsLeague")} · ${status(titles)}`]);
          return [slug, labels] as const;
        }),
    ),
  );
  // The Hall of Trophies' plates: each vitrine's team, its titles and their evidence status.
  const single = t("boards.status.single");
  rooms.hall = {
    chapter: {},
    exit: t("boards.exit"),
    plates: {
      statue: { title: t("hall.plateStatue"), lines: [] },
      awards: {
        title: t("hall.plateAwards"),
        lines: [t("hall.plateAwardsLine", { n: HALL_AWARD_TOTAL })],
      },
      ...Object.fromEntries(
        HALL_TEAMS.map((team) => [
          `trophies-${team.slug}`,
          {
            title: clubs.find((c) => c.slug === team.slug)!.name.toUpperCase(),
            lines: team.titles.map((x) => `${up(x.competition)}  ×${x.years.length}`),
            footer: `${t("hall.plateTitles", { n: count(team.titles) })} · ${up(single)}`,
          },
        ]),
      ),
    },
  };
  // Door plates: the era's years and their evidence status.
  const plates = (slug: string) =>
    careerOf(slug)!.eras.map((e) => [up(e.years.value), status(e.years)] as [string, string]);
  const labels: SceneLabels = {
    doors: Object.fromEntries(
      clubs.map((c) => [
        c.slug,
        {
          numerals: c.chapters.join(" · "),
          name: c.name.toUpperCase(),
          plates: plates(c.slug),
        },
      ]),
    ),
    rooms,
    // Text painted on the placeholder faces (no photograph is shown).
    gallery: {
      line1: t("gallery.canvas.line1"),
      line2: t("gallery.canvas.line2"),
      chapter: Object.fromEntries(
        [...new Set(exhibits.map((x) => x.chapter))].map((n) => {
          const club = clubs.find((c) => c.slug === exhibits.find((x) => x.chapter === n)!.club)!;
          return [
            n,
            t("gallery.pair", {
              a: t("gallery.canvas.chapter", { n }),
              b: club.name.toUpperCase(),
            }),
          ];
        }),
      ),
    },
  };

  const menu: MenuEntry[] = clubs.map((c) => ({
    slug: c.slug,
    chapter: chapterLabel(c.chapters),
    name: c.name,
    href: ROOMS[c.slug] ? paths.club[c.slug] : null,
  }));

  return (
    <WorldShell strings={strings} paths={paths} labels={labels} menu={menu}>
      <main id="main" className="world-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="world-footer">
        <p>
          {tf("disclaimer")} <Link href="/about">{t("hud.locationInfo")}</Link>
        </p>
      </footer>
    </WorldShell>
  );
}
