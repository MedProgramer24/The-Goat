import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { ROOMS, type StationKind } from "@/components/world/layout";
import type { MenuEntry } from "@/components/world/hud";
import type { RoomLabels } from "@/components/world/room";
import { WorldShell, type ShellPaths, type ShellStrings } from "@/components/world/world-shell";
import type { SceneLabels } from "@/components/world/world-scene";
import { exhibitNumber, exhibits } from "@/content/gallery";
import { clubs, placeholderMatches } from "@/content/placeholder";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";
import { Link, getPathname } from "@/i18n/navigation";

const STATIONS: StationKind[] = ["chapter", "seasons", "stats", "matches", "match", "exit"];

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
  const tp = await getTranslations("Pending");
  const tf = await getTranslations("Footer");
  const tl = await getTranslations("Layout");
  const path = (href: string) => getPathname({ locale, href });

  const paths: ShellPaths = {
    home: path("/"),
    about: path("/about"),
    club: Object.fromEntries(Object.keys(ROOMS).map((slug) => [slug, path(`/clubs/${slug}`)])),
    match: Object.fromEntries(placeholderMatches.map((m) => [m.slug, path(`/matches/${m.slug}`)])),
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
    roomNames: Object.fromEntries(clubs.map((c) => [c.slug, c.name])),
  };

  // Text painted onto 3D surfaces (doors and room boards). Placeholders only.
  const pending = t("boards.pending");
  const rooms: Record<string, RoomLabels> = Object.fromEntries(
    Object.keys(ROOMS).map((slug) => {
      const club = clubs.find((c) => c.slug === slug)!;
      const twoEras = club.chapters.length > 1;
      const matches = placeholderMatches.filter((m) => m.club.slug === slug);
      const labels: RoomLabels = {
        chapter: Object.fromEntries(
          club.chapters.map((n, i) => [
            n,
            {
              title: twoEras ? t("boards.era", { i: i + 1, n }) : t("boards.chapter", { n }),
              lines: [club.name.toUpperCase(), tp("plateLine"), t("boards.years")],
              footer: pending,
            },
          ]),
        ),
        seasons: { title: t("boards.seasons"), lines: [t("boards.seasonLine")], footer: pending },
        stats: {
          title: t("boards.stats"),
          lines: [t("boards.apps"), t("boards.goals")],
          footer: pending,
        },
        matchWall: {
          title: t("boards.matchWall"),
          tickets: matches.map((m) => ({
            slug: m.slug,
            label: t("boards.ticket", { i: m.index }),
            sub: t("boards.ticketSub"),
          })),
        },
        matchIdle: { title: t("boards.matchDisplay"), lines: [t("boards.selectTicket")] },
        matchOpen: Object.fromEntries(
          matches.map((m) => [
            m.slug,
            {
              title: t("boards.matchDisplay"),
              lines: [t("boards.openMatch", { i: m.index })],
              footer: pending,
            },
          ]),
        ),
        exit: t("boards.exit"),
      };
      return [slug, labels];
    }),
  );
  const labels: SceneLabels = {
    doors: Object.fromEntries(
      clubs.map((c) => [
        c.slug,
        {
          numerals: c.chapters.join(" · "),
          name: c.name.toUpperCase(),
          plates: c.chapters.map(() => [tp("plateLine"), tp("plateYears")] as [string, string]),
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
