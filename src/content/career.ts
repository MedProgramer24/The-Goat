/**
 * GOAT career record: sourced figures and important matches for all five clubs.
 *
 * Approved by the owner on 2026-11-16 (docs/research/01-sourced-figures-report.md).
 * Every displayed figure carries its sources and an evidence status:
 *
 * - "cross-checked": the same value from two or more independent lineage groups;
 * - "single": one lineage group only (an official source on its own, or any number of
 *   unknown-lineage secondary sources, which count as one group under amendment A-002);
 * - "ongoing": no reliable source read, or sources disagree. Every value is listed.
 *
 * `validateCareer()` runs when this module loads, so a figure without a registered
 * source, or a status its sources do not support, fails the build.
 * Scope: official competitive first-team matches only (no friendlies, B team or Portugal).
 */
import archiveSources from "./archive/sources.json";
import type { ClubSlug } from "./placeholder";

export type Group = `org:${string}` | `club:${string}` | `press:${string}` | "unknown-secondary";

export type Source = {
  id: string;
  publisher: string;
  title: string;
  url: string;
  /** Publication date as printed (ISO), or the data snapshot date. */
  date: string;
  /** When GOAT read it (ISO). */
  read: string;
  group: Group;
  official?: boolean;
  /** Published at the time of the match (2002–03 press, club site). */
  contemporary?: boolean;
  /** Archive capture hash, where GOAT holds one (docs/m1/evidence). */
  sha256?: string;
  note?: string;
};

export type Status = "cross-checked" | "single" | "ongoing";

/** One value as a set of sources gives it (used when sources disagree). */
export type Claim = { value: string; sources: string[] };

export type Fact = {
  value: string;
  status: Status;
  sources: string[];
  /** Why a figure is ongoing, or context the visitor needs (scope, dissent). */
  note?: string;
  /** For figures that change while the career continues (ISO date). */
  asOf?: string;
  /** Disagreeing values, each with its own sources. Required when sources disagree. */
  claims?: Claim[];
};

export type Row = { competition: string; apps: Fact; goals: Fact };

/**
 * A goal video embedded from its YouTube upload (owner decision, 2026-11-17: public
 * uploads may be embedded, credited to the uploader; nothing is downloaded or re-hosted).
 * Videos illustrate a match; they are never evidence for a figure.
 */
export type GoalVideo = {
  youtubeId: string;
  /** Which goal it shows, e.g. "First goal". */
  label: string;
  /** The upload's title, exactly as on YouTube (checked via oEmbed). */
  title: string;
  channel: string;
  channelUrl: string;
  /** When GOAT checked the upload exists and plays when embedded on another site (ISO). */
  checked: string;
  /**
   * What the upload is (complete archive, owner decision 2026-11-18): a clip of this goal, or a
   * longer match video in which the goal was found by eye. Featured videos predate the field.
   */
  kind?: "goal-clip" | "match-video" | "highlights";
  /** For a match video: where playback starts (seconds), just before the verified goal. */
  start?: number;
  /**
   * false: the uploader does not allow playback on other sites, so the match offers a link to
   * watch it on YouTube instead of the TV.
   */
  embed?: false;
};

export type Moment = {
  id: string;
  /**
   * Matches with a page of their own open on a room's match display (/matches/<slug>).
   * Only matches in which he scored (owner decision, 2026-11-17); others stay chapter moments.
   */
  page?: boolean;
  date: Fact;
  title: string;
  competition: string;
  venue?: string;
  /** Labelled facts about the match or moment, each with its own status. */
  facts: { label: string; fact: Fact }[];
  /** Goal videos, in the order the goals were scored. */
  videos?: GoalVideo[];
};

export type Era = {
  chapter: number;
  years: Fact;
  apps: Fact;
  goals: Fact;
  rows: Row[];
  moments: Moment[];
  /** Titles won, each a final with his part in it (the national team's honours vitrine). */
  honours?: Moment[];
};

export type ClubCareer = {
  slug: ClubSlug;
  eras: Era[];
  /** Both spells together (a returning club). */
  combined?: { apps: Fact; goals: Fact; rows: Row[] };
};

const READ = "2026-11-16";
const arquivo = (ts: string, url: string) => `https://arquivo.pt/wayback/${ts}/${url}`;
const uefaEvents = (id: number) =>
  `https://match.uefa.com/v5/matches/${id}/events?filter=LINEUP&offset=0&limit=100`;

// ---------- Sources ----------

const recordSources: Record<string, Source> = Object.fromEntries(
  (
    [
      // Competition organisers (official)
      {
        id: "uefa-ucl-ronaldo",
        publisher: "UEFA",
        title: "Cristiano Ronaldo in the Champions League: records, stats, who he scored against",
        url: "https://www.uefa.com/uefachampionsleague/news/02a7-2136b8f054ea-76a61b3f9d24-1000--cristiano-ronaldo-in-the-champions-league-records-stats-wh/",
        date: "2026-07-28",
        group: "org:uefa",
        official: true,
      },
      {
        id: "uefa-records",
        publisher: "UEFA",
        title: "What UEFA records does Cristiano Ronaldo hold?",
        url: "https://www.uefa.com/uefachampionsleague/news/0253-0d820b46805f-b78ccae2c451-1000--what-uefa-records-does-cristiano-ronaldo-hold/",
        date: "2026-09-27",
        group: "org:uefa",
        official: true,
      },
      {
        id: "uefa-five-titles",
        publisher: "UEFA",
        title: "Ronaldo first to win five Champions League titles",
        url: "https://uefa.com/uefachampionsleague/news/newsid=2475340.html",
        date: "2018-05-26",
        group: "org:uefa",
        official: true,
      },
      {
        id: "uefa-third-final",
        publisher: "UEFA",
        title: "Cristiano Ronaldo makes history by scoring in third final",
        url: "https://uefa.com/uefachampionsleague/news/newsid=2254057.html",
        date: "2017-06-03",
        group: "org:uefa",
        official: true,
      },
      {
        id: "uefa-cardiff",
        publisher: "UEFA",
        title: "Majestic Real Madrid win Champions League in Cardiff",
        url: "https://www.uefa.com/uefachampionsleague/news/0250-0c5117c008df-de0901ea6dae-1000--majestic-real-madrid-win-champions-league-in-cardiff/",
        date: "2017-06-03",
        group: "org:uefa",
        official: true,
      },
      {
        id: "uefa-70011",
        publisher: "UEFA",
        title: "Match data: Sporting CP 0–0 Inter, 14 Aug 2002 (line-ups and substitutions)",
        url: uefaEvents(70011),
        date: "2002-08-14",
        group: "org:uefa",
        official: true,
        sha256: "f584b504ec06a2fedddc9afac1b406ac64cc59cef42993583a89be114c31df0b",
      },
      {
        id: "uefa-70012",
        publisher: "UEFA",
        title: "Match data: Inter 2–0 Sporting CP, 27 Aug 2002 (line-ups)",
        url: "https://match.uefa.com/v5/matches/70012/lineups",
        date: "2002-08-27",
        group: "org:uefa",
        official: true,
        sha256: "02f6e44f292df82625591db16a77e13e7d825a74c002a23c34c2c330e162fb53",
      },
      {
        id: "uefa-70163",
        publisher: "UEFA",
        title: "Match data: Sporting CP 1–3 Partizan, 19 Sep 2002 (line-ups and substitutions)",
        url: uefaEvents(70163),
        date: "2002-09-19",
        group: "org:uefa",
        official: true,
        sha256: "30d041220d3658fa9fd5800e022df5297f6e61f0bff65ced8361d6061ecf3efd",
      },
      {
        id: "uefa-70164",
        publisher: "UEFA",
        title: "Match data: Partizan 3–3 Sporting CP, 3 Oct 2002 (line-ups)",
        url: "https://match.uefa.com/v5/matches/70164/lineups",
        date: "2002-10-03",
        group: "org:uefa",
        official: true,
        sha256: "996c58a9b8d353bba1d71f2656b0cb90927617d3c525f5e989569aae6a4f7b1b",
      },
      {
        id: "premier-league-departure",
        publisher: "Premier League",
        title: "Cristiano Ronaldo leaves Man Utd with immediate effect",
        url: "https://www.premierleague.com/news/2915108",
        date: "2022-11-22",
        group: "org:premier-league",
        official: true,
      },
      {
        id: "spl-top-scorer",
        publisher: "Saudi Pro League",
        title:
          "'So happy' – Ronaldo completes another comeback, becomes Al Nassr's all-time top scorer",
        url: "https://www.spl.com.sa/news/so-happy-ronaldo-completes-another-comeback-becomes-al-nassr-s-all-time-top-scorer",
        date: "2026-08-29",
        group: "org:saudi-pro-league",
        official: true,
      },
      {
        // Read 2026-11-18 (evidence batch 1: docs/research/06-evidence-batch-01-al-nassr.md).
        id: "spl-match-al-faisaly-2026",
        publisher: "Saudi Pro League",
        title: "Al Faisaly vs Al Nassr, match centre commentary",
        url: "https://www.spl.com.sa/en/match/4e9242db67254b5891d7929681bde699/al-faisaly-vs-al-nassr/commentary",
        date: "2026-10-23",
        group: "org:saudi-pro-league",
        official: true,
        note: "49': own goal by Andrei Girotto; 52': Ronaldo's header ruled out by VAR",
      },
      // Clubs (official)
      {
        id: "mufc-statement-2022",
        publisher: "Manchester United",
        title: "Club statement on Cristiano Ronaldo's departure (as quoted by the Premier League)",
        url: "https://www.premierleague.com/news/2915108",
        date: "2022-11-22",
        group: "club:manchester-united",
        official: true,
      },
      {
        id: "juve-goodbye",
        publisher: "Juventus",
        title: "Juventus says goodbye to Cristiano Ronaldo",
        url: "https://www.juventus.com/en/news/articles/juventus-says-goodbye-to-cristiano-ronaldo",
        date: "2021-08-31",
        group: "club:juventus",
        official: true,
      },
      {
        // Juventus match wall (read 2026-11-18).
        id: "juve-supercup-2019",
        publisher: "Juventus",
        title: "Juve, eight times Super!",
        url: "https://www.juventus.com/en/news/news/2019/juventus-milan-supercup-match.php",
        date: "2019-01-16",
        group: "club:juventus",
        official: true,
        contemporary: true,
      },
      {
        id: "juve-statofthegame-2019",
        publisher: "Juventus",
        title: "#StatOfTheGame | CR7 at 2.56m",
        url: "https://www.juventus.com/en/news/news/2019/-statofthegame-cr7-at-2-56m.php",
        date: "2019-12-19",
        group: "club:juventus",
        official: true,
        contemporary: true,
      },
      {
        id: "juve-superjuve-2021",
        publisher: "Juventus",
        title: "#SUPERJUVE!",
        url: "https://juventus.com/en/news/articles/superjuve",
        date: "2021-01-20",
        group: "club:juventus",
        official: true,
        contemporary: true,
      },
      {
        id: "juve-sassuolo-2021",
        publisher: "Juventus",
        title: "Three points for Juve against Sassuolo",
        url: "https://www.juventus.com/en/news/articles/three-points-for-juve-against-sassuolo",
        date: "2021-05-12",
        group: "club:juventus",
        official: true,
        contemporary: true,
      },
      {
        id: "juve-rewind",
        publisher: "Juventus",
        title: "Rewind: Cristiano Ronaldo's first for Juve",
        url: "https://www.juventus.com/en/news/articles/rewind-cristiano-ronaldo-s-first-for-juve",
        date: "2024-01-14",
        group: "club:juventus",
        official: true,
      },
      {
        id: "scp-moreirense-2002",
        publisher: "Sporting CP",
        title: "Sporting – Moreirense (club website, 2002)",
        url: arquivo(
          "20030114035324",
          "http://www.sporting.pt/NoticiasFutebol_FutVideosSCPMoreirense071002_3333.asp",
        ),
        date: "2002-10-07",
        group: "club:sporting-cp",
        official: true,
        contemporary: true,
        sha256: "19189364d6df68169b45ca2a5878b8121c465c6e95de9f69dd4aa84539c9359e",
      },
      {
        id: "scp-ohospital-2002",
        publisher: "Sporting CP",
        title: "O jogo dos golos bonitos (club website match report, 2002)",
        url: arquivo(
          "20021221092912",
          "http://www.sporting.pt/NoticiasFutebol_FutCroSCPOHospital_181202_4940.asp",
        ),
        date: "2002-12-18",
        group: "club:sporting-cp",
        official: true,
        contemporary: true,
        sha256: "0228d5adb00b1d26e29ef5c07d70b610b40222275c84e1297610ddcc07288b7a",
      },
      // Contemporary press, 2002 (Arquivo.pt captures)
      {
        id: "abola-r6-sheet",
        publisher: "A Bola",
        title: "Superliga round 6 match sheet: Sporting – Moreirense",
        url: arquivo(
          "20021217140558",
          "http://www.abola.pt/ArqEpocas/20022003/1LJornadas/1volta/Jornada06/FichaJogo/FJ01.htm",
        ),
        date: "2002-10-07",
        group: "press:a-bola",
        sha256: "9d23852025beb218d0391ea6f99a1ece4476936492fbc50726106ca8b5b5fb39",
        note: "Publication date not printed; captured 71 days after the match.",
      },
      {
        id: "abola-r8-sheet",
        publisher: "A Bola",
        title: "Superliga round 8 match sheet: Boavista – Sporting",
        url: arquivo(
          "20021030103816",
          "http://www.abola.pt/ArqEpocas/20022003/1LJornadas/1volta/Jornada08/FichaJogo/FJ02.htm",
        ),
        date: "2002-10-26",
        group: "press:a-bola",
        contemporary: true,
        sha256: "f4ad8ff1a0b325527a513c0d80b9aee6fbaf455f6a1c0ea74b18b2a14122d8ce",
      },
      {
        id: "abola-taca4-goals",
        publisher: "A Bola",
        title: "Taça de Portugal 4th round goals: Sporting – Estarreja",
        url: arquivo(
          "20021228230516",
          "http://www.abola.pt/ArqEpocas/20022003/ArqTaca/4eliminatoria/sporting-estarreja/wtpgolos.htm",
        ),
        date: "2002-11-24",
        group: "press:a-bola",
        sha256: "e0410d577c3f3f1e98ca4ab71d69fa43c183a09f062efeeb38f3746e17bae583",
        note: "Publication date not printed; captured 34 days after the match.",
      },
      {
        id: "abola-taca5-sheet",
        publisher: "A Bola",
        title: "Taça de Portugal 5th round match sheet: Sporting – Oliveira do Hospital",
        url: arquivo(
          "20021228020926",
          "http://www.abola.pt/ArqEpocas/20022003/ArqTaca/5eliminatoria/sporting-olhospital/wtpFJ.htm",
        ),
        date: "2002-12-18",
        group: "press:a-bola",
        contemporary: true,
        sha256: "94bc9d697f65b4f4c274f47d15081bff7e950556694e84686b390e360eb97b9f",
      },
      {
        id: "ojogo-moreirense",
        publisher: "O Jogo",
        title: "Um doce regresso (match report, 8 Oct 2002)",
        url: arquivo("20021008080609", "http://www.ojogo.pt/18-229/artigo214557.htm"),
        date: "2002-10-08",
        group: "press:o-jogo",
        contemporary: true,
        sha256: "70f279aa784d5b186d0bc11b35937aa614697fdb43051dabdc839231792cadb7",
      },
      {
        id: "ojogo-boavista",
        publisher: "O Jogo",
        title: "Momento: the 88th-minute winner at Boavista (27 Oct 2002)",
        url: arquivo("20021027081230", "http://www.ojogo.pt/18-248/artigo219124.htm"),
        date: "2002-10-27",
        group: "press:o-jogo",
        contemporary: true,
        sha256: "c0510a43d3547cfc296175ae687390661a640e6adcfb3e62e6260e6534cc1b23",
      },
      {
        id: "ojogo-estarreja",
        publisher: "O Jogo",
        title: "League report mentioning his Taça goal against Estarreja (1 Dec 2002)",
        url: arquivo("20021201080720", "https://ojogo.pt/18-283/artigo227797.htm"),
        date: "2002-12-01",
        group: "press:o-jogo",
        contemporary: true,
      },
      {
        id: "ojogo-ohospital",
        publisher: "O Jogo",
        title: "Feitos num oito (report and match sheet, 19 Dec 2002)",
        url: arquivo("20021219080553", "http://www.ojogo.pt/18-301/artigo231745.htm"),
        date: "2002-12-19",
        group: "press:o-jogo",
        contemporary: true,
        sha256: "f42957ee2c14d203e74f16c3febaa35e5abbcf01b0c98ad042d01ceeacbe5411",
      },
      // Unknown-lineage secondary sources: one shared group (A-002).
      {
        id: "wikipedia-career",
        publisher: "Wikipedia",
        title: "Cristiano Ronaldo — Career statistics (club), as of 29 Oct 2026",
        url: "https://en.wikipedia.org/wiki/Cristiano_Ronaldo",
        date: "2026-10-29",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-sporting-0203",
        publisher: "Wikipedia",
        title: "2002–03 Sporting CP season",
        url: "https://en.wikipedia.org/wiki/2002%E2%80%9303_Sporting_CP_season",
        date: "2026-11-16",
        group: "unknown-secondary",
      },
      {
        id: "mufcinfo",
        publisher: "mufcinfo.com",
        title: "A–Z player archive: Cristiano Ronaldo",
        url: "https://www.mufcinfo.com/manupag/a-z_player_archive/a-z_player_archive_pages/ronaldo_cristiano.html",
        date: "2026-11-16",
        group: "unknown-secondary",
      },
      {
        id: "record-2019",
        publisher: "Record (Lusa)",
        title: "Ronaldo despontou no Sporting, mas partiu cedo demais",
        url: "https://www.record.pt/o-diario-de-cr7/detalhe/ronaldo-despontou-no-sporting-mas-partiu-cedo-demais",
        date: "2019-11-08",
        group: "unknown-secondary",
      },
      {
        id: "abola-2024",
        publisher: "A Bola",
        title: "Lembra-se da estreia de Ronaldo pelo Sporting? (2024 retrospective)",
        url: "https://www.abola.pt/noticias/lembra-se-da-estreia-de-ronaldo-pelo-sporting-foi-ha-22-anos-contra-sergio-conceicao-video-2024081412420925718",
        date: "2024-08-14",
        group: "unknown-secondary",
        note: "A later retrospective; it does not cite its sources.",
      },
      {
        id: "sky-2022",
        publisher: "Sky Sports",
        title: "Cristiano Ronaldo leaves Manchester United by mutual consent",
        url: "https://www.skysports.com/football/news/11667/12753309/cristiano-ronaldo-manchester-united-forward-to-leave-immmediately-by-mutual-consent",
        date: "2022-11-23",
        group: "press:sky-sports",
        contemporary: true,
      },

      // Manchester United match wall (2026-11-17)
      {
        id: "mufc-first-goal",
        publisher: "Manchester United",
        title: "Goal of the Day: Ronaldo's first for United (headline as read)",
        url: "https://www.manutd.com/en/news/detail/goal-of-the-day-cristiano-ronaldo-first-goal-v-portsmouth",
        date: "2026-11-17",
        group: "club:manchester-united",
        official: true,
        note: "Only the headline loaded; the article body is rendered in the browser. Date is the read date.",
      },
      {
        id: "mufc-spurs-report",
        publisher: "Manchester United",
        title: "Report: United 3 Tottenham 2 (headline as read)",
        url: "https://www.manutd.com/en/news/detail/match-report-united-v-spurs-march-12-2022",
        date: "2022-03-12",
        group: "club:manchester-united",
        official: true,
        note: "Only the headline loaded; the article body is rendered in the browser.",
      },
      {
        id: "sky-newcastle-2008",
        publisher: "Sky Sports",
        title: "Ronaldo hits Toon for six",
        url: "https://www.skysports.com/football/news/3042007/ronaldo-hits-toon-for-six",
        date: "2008-01-12",
        group: "press:sky-sports",
        contemporary: true,
      },
      {
        id: "afp-porto-2009",
        publisher: "AFP (Taipei Times)",
        title: "Ronaldo puts United into semis",
        url: "https://www.taipeitimes.com/News/sport/archives/2009/04/17/2003441290",
        date: "2009-04-17",
        group: "press:afp",
        contemporary: true,
      },
      {
        id: "sky-arsenal-2009",
        publisher: "Sky Sports",
        title: "United cruise into final (Arsenal v Man Utd, 5 May 2009)",
        url: "https://www.skysports.com/football/arsenal-vs-man-utd/19027",
        date: "2009-05-05",
        group: "press:sky-sports",
        contemporary: true,
      },
      {
        id: "espn-newcastle-2021",
        publisher: "ESPN",
        title: "Cristiano Ronaldo scores two on Manchester United return",
        url: "https://www.espn.com/soccer/report/_/gameId/606004",
        date: "2021-09-11",
        group: "press:espn",
        contemporary: true,
        note: "Page shows an update timestamp of 17 May 2023; the match date is in its title.",
      },
      {
        id: "sky-tottenham-2022",
        publisher: "Sky Sports",
        title:
          "Manchester United 3-2 Tottenham: Cristiano Ronaldo's hat-trick lifts Ralf Rangnick's side up to fourth",
        url: "https://www.skysports.com/football/news/11661/12562474/manchester-united-3-2-tottenham-cristiano-ronaldo-s-hat-trick-lifts-ralf-rangnick-s-side-up-to-fourth",
        date: "2022-03-13",
        group: "press:sky-sports",
        contemporary: true,
      },
      {
        id: "wikipedia-mu-0304",
        publisher: "Wikipedia",
        title: "2003–04 Manchester United F.C. season (match results)",
        url: "https://en.wikipedia.org/wiki/2003%E2%80%9304_Manchester_United_F.C._season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-mu-0708",
        publisher: "Wikipedia",
        title: "2007–08 Manchester United F.C. season (match results)",
        url: "https://en.wikipedia.org/wiki/2007%E2%80%9308_Manchester_United_F.C._season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-mu-0809",
        publisher: "Wikipedia",
        title: "2008–09 Manchester United F.C. season (match results)",
        url: "https://en.wikipedia.org/wiki/2008%E2%80%9309_Manchester_United_F.C._season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-mu-2122",
        publisher: "Wikipedia",
        title: "2021–22 Manchester United F.C. season (match results)",
        url: "https://en.wikipedia.org/wiki/2021%E2%80%9322_Manchester_United_F.C._season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-fa-cup-final-2004",
        publisher: "Wikipedia",
        title: "2004 FA Cup final",
        url: "https://en.wikipedia.org/wiki/2004_FA_Cup_final",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-ucl-final-2008",
        publisher: "Wikipedia",
        title: "2008 UEFA Champions League final",
        url: "https://en.wikipedia.org/wiki/2008_UEFA_Champions_League_final",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      // Real Madrid match wall (2026-11-17)
      {
        id: "uefa-first-madrid-goal",
        publisher: "UEFA",
        title: "Snap shot: Ronaldo gets off the mark for Madrid",
        url: "https://uefa.com/uefachampionsleague/news/0226-0e9217cd3353-c10fa0625f0b-1000--snap-shot-ronaldo-gets-off-the-mark-for-madrid",
        date: "2015-10-18",
        group: "org:uefa",
        official: true,
      },
      {
        id: "espn-deportivo-2009",
        publisher: "ESPN",
        title: "Real Madrid 3-2 Deportivo (Aug 29, 2009): match sheet",
        url: "https://www.espn.com/soccer/report/_/gameId/275652",
        date: "2009-08-29",
        group: "press:espn",
        note: "Score sheet only (no story); the match date is in the page title.",
      },
      {
        id: "uefa-copa-final-2011",
        publisher: "UEFA",
        title: "Ronaldo heads Madrid to Copa del Rey glory",
        url: "https://www.uefa.com/insideuefa/news/newsid=1622110.html",
        date: "2011-04-20",
        group: "org:uefa",
        official: true,
        contemporary: true,
      },
      {
        id: "rte-clasico-2012",
        publisher: "RTÉ",
        title: "Barcelona 1-2 Real Madrid",
        url: "https://www.rte.ie/sport/soccer/2012/0421/317771-barcelona-v-real-madrid/",
        date: "2012-04-21",
        group: "press:rte",
        contemporary: true,
      },
      {
        id: "uefa-malmo-2015",
        publisher: "UEFA",
        title: "Ronaldo rampant as Madrid put eight past Malmö",
        url: "https://www.uefa.com/uefachampionsleague/news/0228-0e92cb1b045d-13a834dc2ded-1000--ronaldo-rampant-as-madrid-put-eight-past-malmo",
        date: "2015-12-08",
        group: "org:uefa",
        official: true,
        contemporary: true,
      },
      {
        id: "espn-wolfsburg-2016",
        publisher: "ESPN (PA Sport)",
        title: "Cristiano Ronaldo hat trick carries Real Madrid past Wolfsburg into semifinals",
        url: "https://www.espn.co.uk/football/report/_/gameId/446395",
        date: "2016-04-12",
        group: "press:espn",
        note: "Shows an update timestamp of 17 May 2023; the match date is in its title.",
      },
      {
        id: "laliga-wolfsburg-2016",
        publisher: "LaLiga",
        title: "Cristiano Ronaldo fires Real Madrid into the Champions League semi-finals",
        url: "https://www.laliga.com/en-ES/news/cristiano-ronaldo-fires-real-madrid-into-the-champions-league-semi-finals",
        date: "2016-04-13",
        group: "org:laliga",
        official: true,
        contemporary: true,
      },
      {
        id: "uefa-juventus-2018",
        publisher: "UEFA",
        title: "Ronaldo brilliance puts Madrid in charge against Juventus",
        url: "https://www.uefa.com/uefachampionsleague/match/2021701--juventus-vs-real-madrid/postmatch/report/",
        date: "2018-04-03",
        group: "org:uefa",
        official: true,
        contemporary: true,
      },
      {
        id: "si-juventus-2018",
        publisher: "Sports Illustrated",
        title:
          "Juventus 0-3 Real Madrid: Ronaldo Stunner All But Secures Semi-Final Spot for Los Blancos",
        url: "https://www.si.com/soccer/2018/04/03/juventus-0-3-real-madrid-ronaldo-stunner-all-secures-semi-final-spot-los-blancos",
        date: "2018-04-03",
        group: "press:sports-illustrated",
        contemporary: true,
      },
      {
        id: "wikipedia-rm-0910",
        publisher: "Wikipedia",
        title: "2009–10 Real Madrid CF season (match results)",
        url: "https://en.wikipedia.org/wiki/2009%E2%80%9310_Real_Madrid_CF_season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-rm-1516",
        publisher: "Wikipedia",
        title: "2015–16 Real Madrid CF season (match results)",
        url: "https://en.wikipedia.org/wiki/2015%E2%80%9316_Real_Madrid_CF_season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-rm-1617",
        publisher: "Wikipedia",
        title: "2016–17 Real Madrid CF season (match results)",
        url: "https://en.wikipedia.org/wiki/2016%E2%80%9317_Real_Madrid_CF_season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-rm-1718",
        publisher: "Wikipedia",
        title: "2017–18 Real Madrid CF season (match results)",
        url: "https://en.wikipedia.org/wiki/2017%E2%80%9318_Real_Madrid_CF_season",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        id: "wikipedia-copa-final-2011",
        publisher: "Wikipedia",
        title: "2011 Copa del Rey final",
        url: "https://en.wikipedia.org/wiki/2011_Copa_del_Rey_final",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
      {
        // Read 2026-11-18 for the Al Nassr 2026–27 goal-count investigation (match archive).
        id: "espn-al-faisaly-2026",
        publisher: "ESPN",
        title: "Cristiano Ronaldo claims disputed goal in Al Nassr win over Al Faisaly",
        url: "https://www.espn.com/soccer/story/_/id/50258631/cristiano-ronaldo-portugal-al-nassr-goal-saudi-pro-league",
        date: "2026-10-23",
        group: "press:espn",
        contemporary: true,
        note: "Reports that the Saudi Pro League credits Ronaldo and that Opta records an own goal",
      },
      {
        // Read 2026-11-18 (evidence batch 1). States AI assistance and human editing.
        id: "yahoo-al-faisaly-2026",
        publisher: "Yahoo Sports (Gameday Chatter)",
        title:
          "Cristiano Ronaldo's disputed goal is reclassified as Al Nassr keep Saudi Pro League title hopes alive",
        url: "https://sports.yahoo.com/articles/cristiano-ronaldo-disputed-goal-reclassified-193000402.html",
        date: "2026-10-28",
        group: "press:yahoo",
        note: "Reports the league's initial credit to Ronaldo and its current statistics excluding the goal",
      },
      // Al Nassr match wall (read 2026-11-19).
      {
        id: "tnt-fateh-2023",
        publisher: "TNT Sports",
        title:
          "Cristiano Ronaldo scores his first Al Nassr goal with late penalty to salvage draw against Al Fateh",
        url: "https://www.tntsports.co.uk/football/cristiano-ronaldo-scores-his-first-al-nassr-goal-with-last-minute-penalty-to-salvage-draw-against-al_sto9370140/story.shtml",
        date: "2023-02-03",
        group: "press:tnt-sports",
        contemporary: true,
      },
      {
        id: "espn-wehda-2023",
        publisher: "ESPN (Reuters)",
        title: "Cristiano Ronaldo scores 4 goals, including 500th league goal, in Al Nassr rout",
        url: "https://www.espn.com/soccer/report/_/gameId/663262",
        date: "2023-02-09",
        group: "press:espn",
        contemporary: true,
      },
      {
        id: "national-acc-final-2023",
        publisher: "The National",
        title:
          "Cristiano Ronaldo at the double as Al Nassr beat Al Hilal in King Salman Club Cup final",
        url: "https://thenationalnews.com/sport/football/2023/08/12/cristiano-ronaldo-at-the-double-as-al-nassr-beat-al-hilal-king-salman-club-cup-final",
        date: "2023-08-12",
        group: "press:the-national",
        contemporary: true,
      },
      {
        id: "arabnews-abha-2024",
        publisher: "Arab News (AP)",
        title: "Cristiano Ronaldo nets another hat trick as Al-Nassr trounce Abha 8-0",
        url: "https://www.arabnews.pk/node/2487246",
        date: "2024-04-03",
        group: "press:arab-news",
        contemporary: true,
      },
      {
        id: "espn-record-2024",
        publisher: "ESPN",
        title: "Ronaldo breaks Saudi League's single-season scoring record",
        url: "https://global.espn.com/football/story/_/id/40230050/cristiano-ronaldo-saudi-league-scoring-record",
        date: "2024-05-27",
        group: "press:espn",
        contemporary: true,
      },
      {
        id: "arabnews-yokohama-2025",
        publisher: "Arab News (AP)",
        title: "Ronaldo scores and leads Al-Nassr into AFC Champions Elite semifinals",
        url: "https://www.arabnews.pk/node/2598591",
        date: "2025-04-27",
        group: "press:arab-news",
        contemporary: true,
      },
      {
        id: "gulfnews-kholood-2026",
        publisher: "Gulf News",
        title: "Ronaldo's hat-trick fires Al Nassr to 5-3 thriller",
        url: "https://gulfnews.com/sport/football/ronaldos-hat-trick-fires-al-nassr-to-5-3-thriller-1.500729039",
        date: "2026-10-30",
        group: "press:gulf-news",
        contemporary: true,
      },
      {
        id: "wikipedia-ucl-final-2014",
        publisher: "Wikipedia",
        title: "2014 UEFA Champions League final",
        url: "https://en.wikipedia.org/wiki/2014_UEFA_Champions_League_final",
        date: "2026-11-17",
        group: "unknown-secondary",
      },
    ] satisfies Omit<Source, "read">[]
  ).map((s) => [s.id, { ...s, read: READ }]),
);

/**
 * The Portugal chapter's sources (amendment A-004; research: docs/research/08-portugal-research.md,
 * data and hashes in docs/research/portugal/). Read on 2026-11-19.
 */
/**
 * Sources behind the archive corrections of 20 Nov 2026 (owner approval; open issues 1–3 in
 * docs/research/07-open-evidence-issues.md).
 */
const correctionSources: Record<string, Source> = Object.fromEntries(
  (
    [
      {
        id: "uefa-news-racing-2010",
        publisher: "UEFA",
        title: "Usual suspects spearhead Madrid",
        url: "https://www.uefa.com/news-media/news/01e4-0e74404502db-c6054f9a9bb1-1000--usual-suspects-spearhead-madrid",
        date: "2010-04-04",
        group: "org:uefa",
        official: true,
        contemporary: true,
        note: "Racing Santander 0–2 Real Madrid: Ronaldo scores from the penalty spot eight minutes after a 15th-minute miss, i.e. the 23rd minute.",
      },
      {
        id: "taipei-racing-2010",
        publisher: "Taipei Times (Associated Press)",
        title: "LFP: Ronaldo, Higuain score, Real win",
        url: "https://www.taipeitimes.com/News/sport/archives/2010/04/06/2003469851",
        date: "2010-04-06",
        group: "press:ap",
        contemporary: true,
        note: "Ronaldo scored from the penalty spot in the 23rd minute, after being tripped by José Moratón.",
      },
      {
        id: "uefa-news-osasuna-2010",
        publisher: "UEFA",
        title: "Timely Ronaldo maintains Madrid bid",
        url: "https://www.uefa.com/news-media/news/01e5-0f85eddaf800-b843d008c7c8-1000--timely-ronaldo-maintains-madrid-bid",
        date: "2010-05-02",
        group: "org:uefa",
        official: true,
        contemporary: true,
        note: "Real Madrid 3–2 Osasuna: Ronaldo's second goal, the winner, 'a minute from time'.",
      },
      {
        id: "uefa-news-zaragoza-2009",
        publisher: "UEFA",
        title: "Rampant Madrid end year with flourish",
        url: "https://www.uefa.com/news-media/news/01e0-0f85d5cfcc9b-f2e851d2246c-1000--rampant-madrid-end-year-with-flourish/",
        date: "2009-12-19",
        group: "org:uefa",
        official: true,
        contemporary: true,
        note: "Published Saturday 19 Dec 2009: Madrid beat Zaragoza 'on Saturday'; Ronaldo (50') added the fifth.",
      },
    ] satisfies Omit<Source, "read">[]
  ).map((s) => [s.id, { ...s, read: "2026-11-20" }]),
);

const portugalSources: Record<string, Source> = Object.fromEntries(
  (
    [
      {
        id: "wiki-portugal-goals",
        publisher: "Wikipedia",
        title: "List of international goals scored by Cristiano Ronaldo (revision 1385409656)",
        url: "https://en.wikipedia.org/w/index.php?oldid=1385409656",
        date: "2026-11-13",
        group: "unknown-secondary",
        sha256: "46b14a8652f9c4d06b1feb9b5d249d9db3b49805798e93f648544918a8398fad",
        note: "Goal list with caps, venues and the score after each goal; appearances and goals by year and by competition (competitive and friendly).",
      },
      {
        id: "uefa-goals-article",
        publisher: "UEFA",
        title:
          "Cristiano Ronaldo's 146 international goals: Opposition, when they were scored and how they were scored",
        url: "https://www.uefa.com/european-qualifiers/news/0257-0e001aafb4e9-7c6ad3889ce0-1000--cristiano-ronaldo-s-146-international-goals-opposition-w/",
        date: "2026-09-27",
        group: "org:uefa",
        official: true,
        note: "Minute, method and assist for every goal. It prints 22/11/22 for goal 118 against Ghana, which was played on 24 Nov 2022 (UEFA's match data, Wikipedia).",
      },
      {
        id: "uefa-portugal-lineups",
        publisher: "UEFA",
        title:
          "Portugal's matches 2003–2026 in UEFA's match data: lineups and substitutions (297 matches)",
        url: "https://match.uefa.com/v5/matches",
        date: "2026-11-19",
        group: "org:uefa",
        official: true,
        note: "European Championship and qualifying, FIFA World Cup and UEFA-zone qualifying, Nations League and friendlies. Every response is hashed in docs/research/portugal/lineups-manifest.json. Not covered: the 2017 Confederations Cup (a FIFA event) and the friendly against Luxembourg on 10 Aug 2011, which this data marks cancelled.",
      },
      {
        id: "uefa-match-74542",
        publisher: "UEFA",
        title: "Portugal 1–0 Kazakhstan (2003-08-20), match data",
        url: "https://match.uefa.com/v5/matches/74542",
        date: "2003-08-20",
        group: "org:uefa",
        official: true,
        note: "Lineups and substitutions read from UEFA's match data",
      },
      {
        id: "uefa-match-2017907",
        publisher: "UEFA",
        title: "Portugal 1–0 France (2016-07-10), UEFA EURO 2016 final, match data",
        url: "https://match.uefa.com/v5/matches/2017907",
        date: "2016-07-10",
        group: "org:uefa",
        official: true,
        note: "Score, lineups and substitutions read from UEFA's match data",
      },
      {
        id: "uefa-match-2024422",
        publisher: "UEFA",
        title: "Portugal 1–0 Netherlands (2019-06-09), UEFA Nations League final, match data",
        url: "https://match.uefa.com/v5/matches/2024422",
        date: "2019-06-09",
        group: "org:uefa",
        official: true,
        note: "Score, lineups and substitutions read from UEFA's match data",
      },
      {
        id: "uefa-match-2048002",
        publisher: "UEFA",
        title: "Portugal 1–0 Wales (2026-09-24), match data",
        url: "https://match.uefa.com/v5/matches/2048002",
        date: "2026-09-24",
        group: "org:uefa",
        official: true,
        note: "Lineups and substitutions read from UEFA's match data",
      },
      {
        id: "espn-retirement-2026",
        publisher: "ESPN",
        title: "Cristiano Ronaldo retires from international duty after Portugal boss fallout",
        url: "https://www.espn.com/soccer/story/_/id/49266866/cristiano-ronaldo-portugal-jorge-jesus-retires-international",
        date: "2026-11-05",
        group: "press:espn",
        contemporary: true,
      },
      {
        id: "ap-retirement-2026",
        publisher: "ABC News (Associated Press)",
        title: "Cristiano Ronaldo announces his retirement from international soccer",
        url: "https://abcnews.com/Sports/wireStory/portugal-great-cristiano-ronaldo-announced-retirement-international-soccer-137870659",
        date: "2026-11-05",
        group: "press:ap",
        contemporary: true,
      },
    ] satisfies Omit<Source, "read">[]
  ).map((s) => [s.id, { ...s, read: "2026-11-19" }]),
);

/**
 * Every registered source: the curated record above, plus the sources of the complete
 * scoring-match archive (Wikipedia season pages at pinned revisions; UEFA and Premier League
 * match data), generated with the archive (docs/research/05-complete-archive-audit.md).
 */
/** The Hall of Trophies' honours list (owner request, 2026-11-24; docs/research/trophies). */
const hallSources: Record<string, Source> = {
  "wiki-cr-honours": {
    id: "wiki-cr-honours",
    publisher: "Wikipedia",
    title: "Cristiano Ronaldo, section Honours (revision 1387620804)",
    url: "https://en.wikipedia.org/w/index.php?title=Cristiano_Ronaldo&oldid=1387620804#Honours",
    date: "2026-11-24",
    read: "2026-11-24",
    group: "unknown-secondary",
    note: "Team titles by club and national team, and individual awards (league and federation-sanctioned only). Read at this revision; not yet cross-checked against each competition's records.",
  },
};

export const sources: Record<string, Source> = {
  ...recordSources,
  ...hallSources,
  ...portugalSources,
  ...correctionSources,
  ...Object.fromEntries((archiveSources as Source[]).map((s) => [s.id, s])),
};

// ---------- Helpers ----------

const cross = (value: string, ids: string[], note?: string): Fact => ({
  value,
  status: "cross-checked",
  sources: ids,
  note,
});
const single = (value: string, ids: string[], note?: string): Fact => ({
  value,
  status: "single",
  sources: ids,
  note,
});
const ongoing = (value: string, note: string, claims: Claim[]): Fact => ({
  value,
  status: "ongoing",
  sources: [...new Set(claims.flatMap((c) => c.sources))],
  note,
  claims,
});
const row = (competition: string, apps: Fact, goals: Fact): Row => ({ competition, apps, goals });

/** Al Nassr's goals, counted match by match from the season pages (the complete archive). */
const NASSR_SEASONS = ["2022-23", "2023-24", "2024-25", "2025-26", "2026-27"].map(
  (x) => `wiki-al-nassr-${x}`,
);
const NASSR_CORRECTION =
  "Corrected on 18 Nov 2026 from 138 (110 league), the career table's figure as of 29 Oct 2026. The difference is the 2–0 at Al Faisaly on 23 Oct 2026: first credited to Ronaldo by the league, it is recorded as an own goal by Andrei Girotto in the Saudi Pro League's match centre and by Opta; his header in the 52nd minute was ruled out by VAR.";

const CRONOLOGIA = {
  channel: "Cronologia CR7",
  channelUrl: "https://www.youtube.com/@CronologiaCR7",
  checked: "2026-11-17",
};
const EVERY_GOAL = {
  channel: "Every Ronaldo Goal",
  channelUrl: "https://www.youtube.com/@EveryRonaldoGoal",
  checked: "2026-11-17",
};
const MU_VIDEO = (
  youtubeId: string,
  label: string,
  title: string,
  channel: string,
  handle: string,
): GoalVideo => ({
  youtubeId,
  label,
  title,
  channel,
  channelUrl: `https://www.youtube.com/@${handle}`,
  checked: "2026-11-17",
});
const WIKI = "wikipedia-career";
const SPORTING_ALL = ["wikipedia-career", "record-2019"];
const MU2 = ["wikipedia-career", "mufcinfo"];

// ---------- Portugal: the final chapter (amendment A-004) ----------

const PWIKI = "wiki-portugal-goals";
const UART = "uefa-goals-article";
const ULINE = "uefa-portugal-lineups";
const RETIRED = ["espn-retirement-2026", "ap-retirement-2026"];
const um = (id: number) => `uefa-match-${id}`;
/** A featured international: date and result from UEFA's match data and Wikipedia's list. */
const intl = (
  id: string,
  uefa: number,
  title: string,
  competition: string,
  venue: string,
  result: string,
  facts: Moment["facts"],
): Moment => ({
  id,
  page: true,
  date: cross(id.slice(0, 10), [um(uefa), PWIKI]),
  title,
  competition,
  venue,
  facts: [...facts, { label: "Result", fact: cross(result, [um(uefa), PWIKI]) }],
  ...(PT_VIDEOS[id] ? { videos: PT_VIDEOS[id] } : {}),
});

/** One goal video of the Portugal batch (each goal seen by eye; docs/research/videos/portugal-featured.md). */
const ptVideo = (
  youtubeId: string,
  label: string,
  title: string,
  channel: string,
  channelUrl: string,
  start?: number,
): GoalVideo => ({
  youtubeId,
  label,
  title,
  channel,
  channelUrl,
  checked: "2026-11-20",
  kind: start ? "match-video" : "goal-clip",
  ...(start ? { start } : {}),
});
const PT_NIR = [
  "Q5_1M1WxUT8",
  "Cristiano Ronaldo - Hat Trick - Northern Ireland 2 x 4 Portugal - Goals - 06/09/2013",
  "PatrickSportX",
  "https://www.youtube.com/@PatrickSportX",
] as const;
const PT_SWE = [
  "4szhFZR9Ss4",
  "Suecia vs Portugal 2-3 All Goals & Highlights 19/11/2013 (World Cup Qualification 2014)",
  "Fútbol Para Todos",
  "https://www.youtube.com/@futbolparatodos4104",
] as const;
const PT_HUN = [
  "1Wwk7si_yjE",
  "Hungary 3–3 Portugal | UEFA Euro 2016 Group Stage | Highlights & Goals | Road to Glory",
  "TYFC HD",
  "https://www.youtube.com/@TYFCHD",
] as const;
const PT_ESP = [
  "CrN2YFQxNkg",
  "Portugal vs Spain | 3-3 | World Cup 2018 Highlights",
  "IU Football",
  "https://www.youtube.com/@iufootball1",
] as const;
const PT_SUI = [
  "Gn9JH8tZ5es",
  "Portugal vs Switzerland 3 1 Highlights & Goals   Semi Finals   UEFA Nations League 2018 19",
  "المؤمن بالله",
  "https://www.youtube.com/@%D8%A7%D9%84%D9%85%D8%A4%D9%85%D9%86%D8%A8%D8%A7%D9%84%D9%84%D9%87-%D9%878%D9%84",
] as const;
const PT_IRL = [
  "RCKuFJ9r4YU",
  "HIGHLIGHTS | Portugal 2-1 Ireland | 2022 FIFA World Cup Qualifier",
  "FAI TV",
  "https://www.youtube.com/@FAITV",
] as const;
/** Goal videos of Portugal's featured matches, in the order the goals were scored. */
const PT_VIDEOS: Record<string, GoalVideo[]> = {
  "2004-06-12-portugal-greece": [
    ptVideo(
      "YX6s43FUF38",
      "Header, 90+3'",
      "Cristiano Ronaldo First Goal for Portugal | Portugal vs Greece | Euro 2004",
      "D99 Football Prime",
      "https://www.youtube.com/@D99.FootballPrime",
    ),
  ],
  "2004-06-30-portugal-netherlands": [
    ptVideo(
      "qEcVeud0Bqw",
      "Header, 26'",
      "Cristiano Ronaldo (1-0) | Portugal 2-1 Holanda | Euro 2004 - Meias-Finais",
      "Mário Ramos",
      "https://www.youtube.com/@M%C3%A1rioRamos-h5x",
    ),
  ],
  "2013-09-06-portugal-northern-ireland": [
    ptVideo(PT_NIR[0], "Header, 68'", PT_NIR[1], PT_NIR[2], PT_NIR[3], 1),
    ptVideo(PT_NIR[0], "Header, 77'", PT_NIR[1], PT_NIR[2], PT_NIR[3], 46),
    ptVideo(PT_NIR[0], "Free kick, 83'", PT_NIR[1], PT_NIR[2], PT_NIR[3], 108),
  ],
  "2013-11-19-portugal-sweden": [
    ptVideo(PT_SWE[0], "First goal, 50'", PT_SWE[1], PT_SWE[2], PT_SWE[3], 1),
    ptVideo(PT_SWE[0], "Second goal, 77'", PT_SWE[1], PT_SWE[2], PT_SWE[3], 140),
    ptVideo(PT_SWE[0], "Third goal, 79'", PT_SWE[1], PT_SWE[2], PT_SWE[3], 190),
  ],
  "2016-06-22-portugal-hungary": [
    ptVideo(PT_HUN[0], "First goal, 50'", PT_HUN[1], PT_HUN[2], PT_HUN[3], 174),
    ptVideo(PT_HUN[0], "Header, 62'", PT_HUN[1], PT_HUN[2], PT_HUN[3], 222),
  ],
  "2016-07-06-portugal-wales": [
    ptVideo(
      "Zo7M2J7wjFo",
      "Header, 50'",
      "2016 Euro France-Portugal vs Wales 2-0 Cristiano Ronaldo (C) Goal 50' (06-07-2016)",
      "Zyriab RKA",
      "https://www.youtube.com/@ZyriabRKA",
    ),
  ],
  "2018-06-15-portugal-spain": [
    ptVideo(PT_ESP[0], "Penalty, 4'", PT_ESP[1], PT_ESP[2], PT_ESP[3], 36),
    ptVideo(PT_ESP[0], "Second goal, 44'", PT_ESP[1], PT_ESP[2], PT_ESP[3], 176),
    ptVideo(PT_ESP[0], "Free kick, 88'", PT_ESP[1], PT_ESP[2], PT_ESP[3], 392),
  ],
  "2019-06-05-portugal-switzerland": [
    ptVideo(PT_SUI[0], "Free kick, 25'", PT_SUI[1], PT_SUI[2], PT_SUI[3], 184),
    ptVideo(PT_SUI[0], "Second goal, 88'", PT_SUI[1], PT_SUI[2], PT_SUI[3], 530),
    ptVideo(PT_SUI[0], "Third goal, 90'", PT_SUI[1], PT_SUI[2], PT_SUI[3], 548),
  ],
  "2021-09-01-portugal-republic-of-ireland": [
    ptVideo(PT_IRL[0], "Header, 89'", PT_IRL[1], PT_IRL[2], PT_IRL[3], 598),
    ptVideo(PT_IRL[0], "Header, 90+6'", PT_IRL[1], PT_IRL[2], PT_IRL[3], 626),
  ],
  "2022-11-24-portugal-ghana": [
    ptVideo(
      "ysSDr1O29rs",
      "Penalty, 65'",
      "Cristiano Ronaldo Penalty Goal vs Ghana • World Cup 2022 • 4K 60FPS • Topaz Upscaled",
      "ArizFi Comps",
      "https://www.youtube.com/@ArizFiComps",
    ),
  ],
  "2025-06-08-portugal-spain": [
    ptVideo(
      "ekslFHc_WQU",
      "Goal, 61'",
      "Cristiano Ronaldo Goal vs Spain | Nations League 2025 🔥🇵🇹",
      "VLADIATOR",
      "https://www.youtube.com/@VLADIATOR1",
    ),
  ],
  "2026-07-02-portugal-croatia": [
    ptVideo(
      "FX_JrZY0rVs",
      "Penalty, 68'",
      "🐐 Cristiano Ronaldo Penalty Goal vs Croatia | Portugal 2-1 Croatia | FIFA World Cup 2026 ⚽🇵🇹",
      "The Football Edit",
      "https://www.youtube.com/@thefootballedit123",
    ),
  ],
};
/** A goal's minute and method, as UEFA.com lists them. */
const goal = (label: string, value: string): Moment["facts"][number] => ({
  label,
  fact: single(value, [UART]),
});

const PORTUGAL: ClubCareer = {
  slug: "portugal",
  eras: [
    {
      chapter: 7,
      years: cross(
        "2003–2026",
        [ULINE, PWIKI, ...RETIRED],
        "First cap 20 Aug 2003, last 24 Sep 2026; retirement from the national team announced on 5 Nov 2026.",
      ),
      apps: cross(
        "234",
        [ULINE, PWIKI, ...RETIRED],
        "UEFA's lineups show 229 of them. The other five: the friendly against Luxembourg on 10 Aug 2011 (marked cancelled in UEFA's data; his goal there is in UEFA.com's list) and four matches at the 2017 Confederations Cup, a FIFA event.",
      ),
      goals: cross("146", [UART, PWIKI, ...RETIRED]),
      rows: [
        row("UEFA EURO final tournaments", cross("30", [ULINE, PWIKI]), cross("14", [UART, PWIKI])),
        row("UEFA EURO qualifying", cross("44", [ULINE, PWIKI]), cross("41", [UART, PWIKI])),
        row(
          "FIFA World Cup final tournaments",
          cross("27", [ULINE, PWIKI]),
          cross("11", [UART, PWIKI]),
        ),
        row(
          "FIFA World Cup qualifying",
          cross("52", [ULINE, PWIKI], "Includes the play-offs of 2013 and 2022."),
          cross("41", [UART, PWIKI]),
        ),
        row("UEFA Nations League", cross("21", [ULINE, PWIKI]), cross("15", [UART, PWIKI])),
        row(
          "FIFA Confederations Cup 2017",
          single("4", [PWIKI], "A FIFA event, outside UEFA's match data."),
          cross("2", [UART, PWIKI]),
        ),
        row(
          "Friendlies",
          cross(
            "56",
            [ULINE, UART, PWIKI],
            "Friendlies are counted as internationals but are not competitive matches. UEFA's lineups list 55; the 56th is the friendly against Luxembourg on 10 Aug 2011.",
          ),
          cross("22", [UART, PWIKI]),
        ),
      ],
      moments: [
        {
          id: "portugal-record",
          date: cross("2003–2026", [ULINE, PWIKI]),
          title: "234 caps, 146 goals",
          competition: "All internationals",
          facts: [
            {
              label: "Competitive matches",
              fact: cross("178 appearances, 124 goals", [ULINE, UART, PWIKI]),
            },
            {
              label: "Friendlies",
              fact: cross("56 appearances, 22 goals", [ULINE, UART, PWIKI]),
            },
            {
              label: "Set pieces",
              fact: single(
                "23 penalties and 11 direct free kicks",
                [UART],
                "Wikipedia's list marks 22 penalties: it misses those of 13 Jun 2015 and 12 Oct 2021 and marks an open-play goal of 5 Jun 2022 as one. UEFA's match data agrees with UEFA.com.",
              ),
            },
          ],
        },
        {
          id: "2003-08-20-portugal-kazakhstan",
          date: cross("2003-08-20", [um(74542), PWIKI]),
          title: "Portugal 1–0 Kazakhstan",
          competition: "Friendly",
          venue: "Chaves",
          facts: [{ label: "First cap", fact: single("Came on in the 46th minute", [um(74542)]) }],
        },
        intl(
          "2004-06-12-portugal-greece",
          73736,
          "Portugal 1–2 Greece",
          "UEFA EURO 2004, group stage",
          "Estádio do Dragão, Porto",
          "1–2",
          [
            { label: "Milestone", fact: cross("His first international goal", [UART, PWIKI]) },
            goal("Goal", "90+3', header (assist: Luís Figo)"),
          ],
        ),
        intl(
          "2004-06-30-portugal-netherlands",
          79107,
          "Portugal 2–1 Netherlands",
          "UEFA EURO 2004, semi-final",
          "Estádio José Alvalade, Lisbon",
          "2–1",
          [
            goal("Goal", "26', header (assist: Deco)"),
            { label: "Score after his goal", fact: single("1–0", [PWIKI]) },
          ],
        ),
        intl(
          "2013-09-06-portugal-northern-ireland",
          2008682,
          "Northern Ireland 2–4 Portugal",
          "2014 FIFA World Cup qualifying",
          "Windsor Park, Belfast",
          "2–4",
          [
            { label: "Milestone", fact: single("His first international hat-trick", [PWIKI]) },
            goal("Goal 1", "68', header (assist: João Moutinho)"),
            goal("Goal 2", "77', header (assist: Fábio Coentrão)"),
            goal("Goal 3", "83', free kick (right foot)"),
          ],
        ),
        intl(
          "2013-11-19-portugal-sweden",
          2008758,
          "Sweden 2–3 Portugal",
          "2014 FIFA World Cup qualifying, play-off second leg",
          "Friends Arena, Solna",
          "2–3",
          [
            {
              label: "The tie",
              fact: single(
                "Portugal won 4–2 on aggregate and qualified for the 2014 World Cup; he had scored the only goal of the first leg in Lisbon (82')",
                [um(2008754), um(2008758)],
              ),
            },
            goal("Goal 1", "50', left foot (assist: João Moutinho)"),
            goal("Goal 2", "77', left foot (assist: Hugo Almeida)"),
            goal("Goal 3", "79', right foot (assist: João Moutinho)"),
          ],
        ),
        intl(
          "2016-06-22-portugal-hungary",
          2017964,
          "Hungary 3–3 Portugal",
          "UEFA EURO 2016, group stage",
          "Parc Olympique Lyonnais, Lyon",
          "3–3",
          [
            goal("Goal 1", "50', right foot (assist: João Mário)"),
            goal("Goal 2", "62', header (assist: Ricardo Quaresma)"),
            { label: "Scores after his goals", fact: single("2–2, then 3–3", [PWIKI]) },
          ],
        ),
        intl(
          "2016-07-06-portugal-wales",
          2017905,
          "Portugal 2–0 Wales",
          "UEFA EURO 2016, semi-final",
          "Parc Olympique Lyonnais, Lyon",
          "2–0",
          [
            goal("Goal", "50', header (assist: Raphaël Guerreiro)"),
            {
              label: "Then",
              fact: single("Portugal won the final against France, 1–0 after extra time", [
                um(2017907),
              ]),
            },
          ],
        ),
        intl(
          "2018-06-15-portugal-spain",
          2024551,
          "Portugal 3–3 Spain",
          "2018 FIFA World Cup, group stage",
          "Fisht Olympic Stadium, Sochi",
          "3–3",
          [
            goal("Goal 1", "4', penalty (right foot)"),
            goal("Goal 2", "44', left foot (assist: Gonçalo Guedes)"),
            goal("Goal 3", "88', free kick (right foot)"),
            { label: "Score after his free kick", fact: single("3–3", [PWIKI]) },
          ],
        ),
        intl(
          "2019-06-05-portugal-switzerland",
          2024419,
          "Portugal 3–1 Switzerland",
          "UEFA Nations League Finals, semi-final",
          "Estádio do Dragão, Porto",
          "3–1",
          [
            goal("Goal 1", "25', free kick (right foot)"),
            goal("Goal 2", "88', right foot (assist: Bernardo Silva)"),
            goal("Goal 3", "90', right foot (assist: Gonçalo Guedes)"),
            {
              label: "Then",
              fact: single("Portugal won the final against the Netherlands, 1–0", [um(2024422)]),
            },
          ],
        ),
        intl(
          "2021-09-01-portugal-republic-of-ireland",
          2030839,
          "Portugal 2–1 Republic of Ireland",
          "2022 FIFA World Cup qualifying",
          "Estádio Algarve, Faro",
          "2–1",
          [
            {
              label: "Milestone",
              fact: cross("His 110th and 111th goals for Portugal", [UART, PWIKI]),
            },
            goal("Goal 1", "89', header (assist: Gonçalo Guedes)"),
            goal("Goal 2", "90+6', header (assist: João Mário)"),
            { label: "Scores after his goals", fact: single("1–1, then 2–1", [PWIKI]) },
          ],
        ),
        intl(
          "2022-11-24-portugal-ghana",
          2036041,
          "Portugal 3–2 Ghana",
          "2022 FIFA World Cup, group stage",
          "Stadium 974, Doha",
          "3–2",
          [
            {
              label: "Milestone",
              fact: cross("A goal at his fifth World Cup (2006, 2010, 2014, 2018, 2022)", [
                UART,
                PWIKI,
              ]),
            },
            goal("Goal", "65', penalty (right foot)"),
          ],
        ),
        intl(
          "2025-06-08-portugal-spain",
          2044949,
          "Portugal 2–2 Spain",
          "UEFA Nations League Finals, final",
          "Munich Football Arena, Munich",
          "2–2, Portugal won 5–3 on penalties",
          [
            goal("Goal", "61', right foot"),
            { label: "Score after his goal", fact: single("2–2", [PWIKI]) },
          ],
        ),
        {
          id: "2026-07-02-portugal-croatia",
          page: true,
          date: cross(
            "2026-07-02",
            [UART, PWIKI],
            "Played in Toronto on the evening of 2 July; UEFA's match data gives the kick-off in UTC, 3 July.",
          ),
          title: "Portugal 2–1 Croatia",
          competition: "2026 FIFA World Cup, round of 32",
          venue: "BMO Field, Toronto",
          videos: PT_VIDEOS["2026-07-02-portugal-croatia"],
          facts: [
            {
              label: "Milestone",
              fact: cross("Goal 146, his last for Portugal", [UART, PWIKI, ...RETIRED]),
            },
            goal("Goal", "68', penalty (right foot)"),
            { label: "Score after his goal", fact: single("1–1", [PWIKI]) },
            { label: "Result", fact: cross("2–1", [um(2048981), PWIKI]) },
          ],
        },
        {
          id: "2026-09-24-portugal-wales",
          date: cross("2026-09-24", [um(2048002), "espn-retirement-2026"]),
          title: "Portugal 1–0 Wales",
          competition: "UEFA Nations League",
          venue: "Estádio José Alvalade, Lisbon",
          facts: [
            {
              label: "Last cap",
              fact: single("Started; replaced in the 67th minute", [um(2048002)]),
            },
            { label: "Retirement", fact: cross("Announced on 5 Nov 2026", RETIRED) },
          ],
        },
      ],
      honours: [
        {
          id: "honours-euro-2016",
          date: single("2016-07-10", [um(2017907)]),
          title: "UEFA EURO 2016",
          competition: "Final: Portugal 1–0 France, after extra time",
          venue: "Stade de France, Saint-Denis",
          facts: [
            { label: "Result", fact: single("1–0 after extra time", [um(2017907)]) },
            {
              label: "His final",
              fact: single("Started; replaced in the 25th minute", [um(2017907)]),
            },
          ],
        },
        {
          id: "honours-nations-league-2019",
          date: single("2019-06-09", [um(2024422)]),
          title: "UEFA Nations League 2019",
          competition: "Final: Portugal 1–0 Netherlands",
          venue: "Estádio do Dragão, Porto",
          facts: [
            { label: "Result", fact: single("1–0", [um(2024422)]) },
            {
              label: "His final",
              fact: single("Started and played the whole match", [um(2024422)]),
            },
          ],
        },
        {
          id: "honours-nations-league-2025",
          date: single("2025-06-08", [um(2044949)]),
          title: "UEFA Nations League 2025",
          competition: "Final: Portugal 2–2 Spain, 5–3 on penalties",
          venue: "Munich Football Arena, Munich",
          facts: [
            { label: "Result", fact: single("2–2, 5–3 on penalties", [um(2044949)]) },
            {
              label: "His final",
              fact: single("Started; scored in the 61st minute; replaced in the 88th minute", [
                um(2044949),
              ]),
            },
          ],
        },
      ],
    },
  ],
};

// ---------- Careers ----------

export const careers: ClubCareer[] = [
  {
    slug: "sporting-cp",
    eras: [
      {
        chapter: 1,
        years: cross("2002–03", ["uefa-70011", "abola-r6-sheet", "ojogo-moreirense", WIKI]),
        apps: single("31", SPORTING_ALL),
        goals: cross(
          "5",
          [
            "abola-r6-sheet",
            "abola-r8-sheet",
            "abola-taca4-goals",
            "abola-taca5-sheet",
            "ojogo-moreirense",
            "uefa-70011",
            WIKI,
            "record-2019",
          ],
          "A Bola's sheets for all 34 league and 4 Taça matches, UEFA's data for the 4 European matches and a scan of O Jogo's 2002–03 editions show no other goal.",
        ),
        rows: [
          row(
            "Primeira Liga (Superliga)",
            single("25", [WIKI]),
            cross("3", [
              "abola-r6-sheet",
              "abola-r8-sheet",
              "ojogo-moreirense",
              "ojogo-boavista",
              "scp-moreirense-2002",
              WIKI,
            ]),
          ),
          row(
            "Taça de Portugal",
            single("3", [WIKI]),
            cross("2", [
              "abola-taca4-goals",
              "abola-taca5-sheet",
              "ojogo-estarreja",
              "ojogo-ohospital",
              "scp-ohospital-2002",
              WIKI,
            ]),
          ),
          row(
            "UEFA Champions League (qualifying)",
            cross(
              "1",
              ["uefa-70011", "uefa-70012", WIKI],
              "On as a substitute at home to Inter; not in the squad for the return leg.",
            ),
            cross("0", ["uefa-70011", WIKI]),
          ),
          row(
            "UEFA Cup",
            cross(
              "2",
              ["uefa-70163", "uefa-70164", WIKI],
              "On as a substitute at home to Partizan, then started in Belgrade. UEFA's data files the competition under its current name, the Europa League.",
            ),
            cross("0", ["uefa-70163", "uefa-70164", WIKI]),
          ),
        ],
        moments: [
          {
            id: "2002-08-14-sporting-cp-inter",
            date: cross("2002-08-14", ["uefa-70011", "record-2019"]),
            title: "Sporting CP 0–0 Inter",
            competition: "UEFA Champions League, third qualifying round, first leg",
            venue: "Estádio José Alvalade, Lisbon",
            facts: [
              {
                label: "Debut",
                fact: cross("First official first-team match", [
                  "uefa-70011",
                  "record-2019",
                  "abola-2024",
                ]),
              },
              {
                label: "Came on",
                fact: cross("58th minute, for Toñito", ["uefa-70011", "record-2019", "abola-2024"]),
              },
              { label: "Shirt number", fact: cross("28", ["uefa-70011", "abola-2024"]) },
              { label: "Result", fact: cross("0–0", ["uefa-70011", "abola-2024"]) },
            ],
          },
          {
            id: "2002-10-07-sporting-cp-moreirense",
            page: true,
            date: cross(
              "2002-10-07",
              ["abola-r6-sheet", "scp-moreirense-2002", "ojogo-moreirense", "record-2019"],
              "Wikipedia's season page dates the match 6 October.",
            ),
            title: "Sporting CP 3–0 Moreirense",
            competition: "Superliga, round 6",
            venue: "Estádio José Alvalade, Lisbon",
            videos: [
              // The Cronologia CR7 uploads of these two goals refuse embedding ("video unavailable"),
              // so the Moreirense goals use uploads that play on other sites (checked 2026-11-17).
              {
                youtubeId: "7Qmiz-nboRo",
                label: "First goal",
                title: "O primeiro golo de Cristiano Ronaldo",
                channel: "Com quem é que joga o Sporting?",
                channelUrl: "https://www.youtube.com/@Comquem%C3%A9quejogaoSporting",
                checked: "2026-11-17",
              },
              {
                youtubeId: "bn4Am4HZcMg",
                label: "Both goals",
                title:
                  "Day 1 : Cristiano Ronaldo 1st Goal [29/09/2002] Ronaldo scored a brace against Moreirense",
                channel: "Striker Saga",
                channelUrl: "https://www.youtube.com/@StrikerSaga-7",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "First senior goals",
                fact: cross("Two goals", [
                  "abola-r6-sheet",
                  "ojogo-moreirense",
                  "scp-moreirense-2002",
                  "record-2019",
                ]),
              },
              {
                label: "Result",
                fact: cross("3–0", ["abola-r6-sheet", "ojogo-moreirense", "scp-moreirense-2002"]),
              },
              {
                label: "Goal minutes",
                fact: ongoing("Sources disagree", "Each source records the minutes differently.", [
                  { value: "33' and 94'", sources: ["ojogo-moreirense"] },
                  { value: "34' and 90'", sources: ["abola-r6-sheet"] },
                  {
                    value: "33' and the 49th minute of the second half",
                    sources: ["scp-moreirense-2002"],
                  },
                  { value: "34' and 90+5'", sources: ["wikipedia-sporting-0203"] },
                ]),
              },
            ],
          },
          {
            id: "2002-10-26-boavista-sporting-cp",
            page: true,
            date: cross("2002-10-26", ["abola-r8-sheet", "ojogo-boavista", "record-2019"]),
            title: "Boavista 1–2 Sporting CP",
            competition: "Superliga, round 8",
            venue: "Estádio do Bessa, Porto",
            videos: [
              {
                youtubeId: "UkVP1gO9VQw",
                label: "Winning goal",
                title: "Cristiano Ronaldo — 3º gol da carreira | vs Boavista (26/10/2002)",
                ...CRONOLOGIA,
              },
            ],
            facts: [
              {
                label: "Winning goal",
                fact: cross("88th minute", ["ojogo-boavista", "abola-r8-sheet", "record-2019"]),
              },
              { label: "Result", fact: single("1–2", ["wikipedia-sporting-0203", "record-2019"]) },
            ],
          },
          {
            id: "2002-11-24-sporting-cp-estarreja",
            page: true,
            date: single("2002-11-24", ["wikipedia-sporting-0203"]),
            title: "Sporting CP 4–1 Estarreja",
            competition: "Taça de Portugal, 4th round",
            videos: [
              {
                youtubeId: "7darPYaGi0M",
                label: "Goal",
                title: "Cristiano Ronaldo's 4th Career Goal!!⚽🌟",
                ...EVERY_GOAL,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("One goal", [
                  "abola-taca4-goals",
                  "ojogo-estarreja",
                  "wikipedia-sporting-0203",
                ]),
              },
              {
                label: "Goal minute",
                fact: ongoing("Sources disagree", "Two different minutes are recorded.", [
                  { value: "69'", sources: ["abola-taca4-goals"] },
                  { value: "67'", sources: ["wikipedia-sporting-0203"] },
                ]),
              },
              { label: "Result", fact: single("4–1", ["wikipedia-sporting-0203"]) },
            ],
          },
          {
            id: "2002-12-18-sporting-cp-oliveira-do-hospital",
            page: true,
            date: cross("2002-12-18", [
              "scp-ohospital-2002",
              "abola-taca5-sheet",
              "wikipedia-sporting-0203",
            ]),
            title: "Sporting CP 8–1 Oliveira do Hospital",
            competition: "Taça de Portugal, 5th round",
            videos: [
              {
                youtubeId: "gdh_nrXZU90",
                label: "Goal",
                title:
                  "Cristiano Ronaldo — 5º gol da carreira | vs Oliveira do Hospital (18/12/2002)",
                ...CRONOLOGIA,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("One goal", [
                  "abola-taca5-sheet",
                  "ojogo-ohospital",
                  "scp-ohospital-2002",
                ]),
              },
              {
                label: "Goal minute",
                fact: ongoing("Sources disagree", "Two different minutes are recorded.", [
                  { value: "13'", sources: ["abola-taca5-sheet", "wikipedia-sporting-0203"] },
                  { value: "14'", sources: ["ojogo-ohospital"] },
                ]),
              },
              {
                label: "Result",
                fact: cross("8–1", ["ojogo-ohospital", "wikipedia-sporting-0203"]),
              },
            ],
          },
          {
            id: "2003-06-01-fc-porto-sporting-cp",
            date: single("2003-06-01", ["record-2019"]),
            title: "FC Porto 2–0 Sporting CP",
            competition: "Superliga, round 34",
            facts: [
              {
                label: "Last official match for Sporting CP",
                fact: single("Final round of the season", ["record-2019"]),
              },
              { label: "Result", fact: single("2–0", ["record-2019"]) },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "manchester-united",
    combined: {
      apps: cross("346", ["mufc-statement-2022", WIKI, "mufcinfo"]),
      goals: cross("145", ["mufc-statement-2022", WIKI, "mufcinfo"]),
      rows: [
        row(
          "Premier League",
          cross("236", ["premier-league-departure", WIKI, "mufcinfo"]),
          cross("103", ["premier-league-departure", WIKI, "mufcinfo"]),
        ),
        row("FA Cup", single("27", MU2), single("13", MU2)),
        row("League Cup", single("12", MU2), single("4", MU2)),
        row(
          "UEFA Champions League",
          single(
            "59",
            ["uefa-ucl-ronaldo"],
            "Group stage onwards (UEFA). Including qualifying: 62 appearances and 22 goals (Wikipedia, mufcinfo).",
          ),
          single(
            "21",
            ["uefa-ucl-ronaldo"],
            "Group stage onwards (UEFA). Including qualifying: 22 goals (Wikipedia, mufcinfo).",
          ),
        ),
        row("UEFA Europa League", single("6", MU2), single("2", MU2)),
        row("FIFA Club World Cup", single("2", MU2), single("1", MU2)),
        row("FA Community Shield", single("1", MU2), single("0", MU2)),
      ],
    },
    eras: [
      {
        chapter: 2,
        years: single("2003–2009", MU2),
        apps: single("292", MU2),
        goals: single("118", MU2),
        rows: [
          row("Premier League", single("196", MU2), single("84", MU2)),
          row("FA Cup", single("26", MU2), single("13", MU2)),
          row("League Cup", single("12", MU2), single("4", MU2)),
          row("UEFA Champions League (incl. qualifying)", single("55", MU2), single("16", MU2)),
          row("Other (Community Shield, Club World Cup)", single("3", MU2), single("1", MU2)),
        ],
        moments: [
          {
            id: "2003-08-16-manchester-united-bolton",
            date: single("2003-08-16", ["mufcinfo"]),
            title: "Manchester United 4–0 Bolton Wanderers",
            competition: "Premier League",
            facts: [
              { label: "Debut", fact: single("First match for Manchester United", ["mufcinfo"]) },
            ],
          },
          {
            id: "2003-11-01-manchester-united-portsmouth",
            page: true,
            date: single("2003-11-01", ["wikipedia-mu-0304"]),
            title: "Manchester United 3–0 Portsmouth",
            competition: "Premier League",
            videos: [
              MU_VIDEO(
                "ucBoG2v3fTY",
                "Goal",
                "Ronaldo's HISTORIC first goal in the Premier League.",
                "Premier League",
                "premierleague",
              ),
            ],
            facts: [
              { label: "Goal", fact: single("80th minute", ["wikipedia-mu-0304"]) },
              {
                label: "Milestone",
                fact: single("His first goal for Manchester United", ["mufc-first-goal"]),
              },
              { label: "Result", fact: single("3–0", ["wikipedia-mu-0304"]) },
            ],
          },
          {
            id: "2004-05-22-manchester-united-millwall",
            page: true,
            date: single("2004-05-22", ["wikipedia-fa-cup-final-2004"]),
            title: "Manchester United 3–0 Millwall",
            competition: "FA Cup final",
            venue: "Millennium Stadium, Cardiff",
            videos: [
              MU_VIDEO(
                "Z0HeZVP4p4M",
                "Goal",
                "Happy Birthday Ronaldo! Watch his goal for Manchester United vs Millwall 2004 FA Cup Final",
                "The Emirates FA Cup",
                "thefacup",
              ),
            ],
            facts: [
              {
                label: "Goal",
                fact: single("A header, 44th minute", ["wikipedia-fa-cup-final-2004"]),
              },
              { label: "Result", fact: single("3–0", ["wikipedia-fa-cup-final-2004"]) },
            ],
          },
          {
            id: "2007-08-season",
            date: single("2007–08", MU2),
            title: "The 2007–08 season",
            competition: "All competitions",
            facts: [
              { label: "Goals, all competitions", fact: single("42 in 49 appearances", MU2) },
              { label: "Premier League goals", fact: single("31 in 34 appearances", MU2) },
            ],
          },
          {
            id: "2008-01-12-manchester-united-newcastle",
            page: true,
            date: cross("2008-01-12", ["sky-newcastle-2008", "wikipedia-mu-0708"]),
            title: "Manchester United 6–0 Newcastle United",
            competition: "Premier League",
            venue: "Old Trafford",
            videos: [
              MU_VIDEO(
                "k_1zhVm2FKc",
                "Hat-trick",
                "Classics | Goals Galore as Ronaldo hat-trick sinks Newcastle | Manchester United v Newcastle (07/08)",
                "Manchester United",
                "manutd",
              ),
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick", ["sky-newcastle-2008", "wikipedia-mu-0708"]),
              },
              { label: "Minutes", fact: single("49', 70', 88'", ["wikipedia-mu-0708"]) },
              {
                label: "Milestone",
                fact: single("His first hat-trick in England", ["sky-newcastle-2008"]),
              },
              { label: "Result", fact: cross("6–0", ["sky-newcastle-2008", "wikipedia-mu-0708"]) },
            ],
          },
          {
            id: "2008-05-21-manchester-united-chelsea",
            page: true,
            date: single("2008-05-21", ["wikipedia-ucl-final-2008", "wikipedia-mu-0708"]),
            title: "Manchester United 1–1 Chelsea, won on penalties",
            competition: "UEFA Champions League final",
            venue: "Luzhniki Stadium, Moscow",
            videos: [
              MU_VIDEO(
                "m47Wd-U4Br8",
                "Header",
                "50 Great UCL Moments: Ronaldo's Beautiful Header vs. Chelsea in 2008 UCL Final | CBS Sports Golazo",
                "CBS Sports Golazo",
                "cbssportsgolazo",
              ),
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("Scored in the final", [
                  "uefa-third-final",
                  "wikipedia-ucl-final-2008",
                ]),
              },
              {
                label: "How",
                fact: single("A header from a Wes Brown cross", ["wikipedia-ucl-final-2008"]),
              },
              {
                label: "Goal minute",
                fact: ongoing(
                  "Sources disagree",
                  "Two pages of the same encyclopedia give different minutes.",
                  [
                    { value: "26'", sources: ["wikipedia-ucl-final-2008"] },
                    { value: "25'", sources: ["wikipedia-mu-0708"] },
                  ],
                ),
              },
              {
                label: "Shoot-out",
                fact: cross("Missed his kick; United won the shoot-out", [
                  "uefa-third-final",
                  "wikipedia-ucl-final-2008",
                ]),
              },
              {
                label: "Title",
                fact: single("His first Champions League title", ["uefa-five-titles"]),
              },
            ],
          },
          {
            id: "2009-04-15-porto-manchester-united",
            page: true,
            date: single("2009-04-15", ["wikipedia-mu-0809"]),
            title: "Porto 0–1 Manchester United",
            competition: "UEFA Champions League quarter-final, second leg",
            venue: "Estádio do Dragão, Porto",
            videos: [
              MU_VIDEO(
                "7H56QszsqsI",
                "Goal",
                "50 Great UCL Moments: Ronaldo's Insane Strike Against Porto in 2009 | CBS Sports Golazo",
                "CBS Sports Golazo",
                "cbssportsgolazo",
              ),
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("Sixth minute", ["afp-porto-2009", "wikipedia-mu-0809"]),
              },
              {
                label: "Strike",
                fact: single("From about 35 metres into the top corner", ["afp-porto-2009"]),
              },
              {
                label: "Result",
                fact: cross("0–1, United through 3–2 on aggregate", [
                  "afp-porto-2009",
                  "wikipedia-mu-0809",
                ]),
              },
            ],
          },
          {
            id: "2009-05-05-arsenal-manchester-united",
            page: true,
            date: cross("2009-05-05", ["sky-arsenal-2009", "wikipedia-mu-0809"]),
            title: "Arsenal 1–3 Manchester United",
            competition: "UEFA Champions League semi-final, second leg",
            venue: "Emirates Stadium",
            videos: [
              MU_VIDEO(
                "wN4LReYiG6o",
                "Free-kick",
                "Cristiano Ronaldo Free Kick Man UTD vs Arsenal 05 05 2009 HD",
                "Jake Brereton",
                "jakebrereton1977",
              ),
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two goals", ["sky-arsenal-2009", "wikipedia-mu-0809"]),
              },
              { label: "Minutes", fact: single("11' and 61'", ["wikipedia-mu-0809"]) },
              {
                label: "First goal",
                fact: single("A free-kick from distance", ["sky-arsenal-2009"]),
              },
              {
                label: "Result",
                fact: cross("1–3, United through 4–1 on aggregate", [
                  "sky-arsenal-2009",
                  "wikipedia-mu-0809",
                ]),
              },
            ],
          },
          {
            id: "2009-ucl-final",
            date: single("2008–09 final", ["uefa-ucl-ronaldo"]),
            title: "Champions League final against Barcelona",
            competition: "UEFA Champions League final",
            facts: [{ label: "Result", fact: single("Lost", ["uefa-ucl-ronaldo"]) }],
          },
        ],
      },
      {
        chapter: 5,
        years: single("2021–2022", MU2),
        apps: single("54", MU2),
        goals: single("27", MU2),
        rows: [
          row("Premier League", single("40", MU2), single("19", MU2)),
          row("FA Cup", single("1", MU2), single("0", MU2)),
          row("UEFA Champions League", single("7", MU2), single("6", MU2)),
          row("UEFA Europa League", single("6", MU2), single("2", MU2)),
        ],
        moments: [
          {
            id: "2021-09-11-manchester-united-newcastle",
            page: true,
            date: cross("2021-09-11", ["espn-newcastle-2021", "wikipedia-mu-2122"]),
            title: "Manchester United 4–1 Newcastle United",
            competition: "Premier League",
            venue: "Old Trafford",
            videos: [
              MU_VIDEO(
                "Ahnby2vUlxM",
                "Both goals",
                "Cristiano Ronaldo RETURNS! 🏟️🐐 | Man Utd 4-1 Newcastle",
                "Manchester United",
                "manutd",
              ),
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two goals, 45+2' and 62'", [
                  "espn-newcastle-2021",
                  "wikipedia-mu-2122",
                ]),
              },
              {
                label: "Milestone",
                fact: single("Scored twice on his return to Manchester United", [
                  "espn-newcastle-2021",
                ]),
              },
              { label: "Result", fact: cross("4–1", ["espn-newcastle-2021", "wikipedia-mu-2122"]) },
            ],
          },
          {
            id: "2022-03-12-manchester-united-tottenham",
            page: true,
            date: cross("2022-03-12", ["mufc-spurs-report", "wikipedia-mu-2122"]),
            title: "Manchester United 3–2 Tottenham Hotspur",
            competition: "Premier League",
            venue: "Old Trafford",
            videos: [
              MU_VIDEO(
                "AmHsd9NG_fs",
                "Hat-trick",
                "Ronaldo hat-trick seals vital win! | Manchester United 3-2 Tottenham | Highlights | Premier League",
                "Manchester United",
                "manutd",
              ),
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick", ["sky-tottenham-2022", "wikipedia-mu-2122"]),
              },
              { label: "Minutes", fact: single("12', 38', 81'", ["wikipedia-mu-2122"]) },
              {
                label: "Milestone",
                fact: single("His first hat-trick since returning to the club", [
                  "sky-tottenham-2022",
                ]),
              },
              {
                label: "Result",
                fact: cross("3–2", [
                  "sky-tottenham-2022",
                  "mufc-spurs-report",
                  "wikipedia-mu-2122",
                ]),
              },
            ],
          },
          {
            id: "2022-11-22-manchester-united-departure",
            date: cross("2022-11-22", ["mufc-statement-2022", "sky-2022"]),
            title: "Leaves Manchester United",
            competition: "Club statement",
            facts: [
              {
                label: "Departure",
                fact: cross("By mutual agreement, with immediate effect", [
                  "mufc-statement-2022",
                  "sky-2022",
                ]),
              },
              {
                label: "Career at the club, per the statement",
                fact: cross("145 goals in 346 appearances", [
                  "mufc-statement-2022",
                  WIKI,
                  "mufcinfo",
                ]),
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "real-madrid",
    eras: [
      {
        chapter: 3,
        years: single("2009–2018", [WIKI]),
        apps: single("438", [WIKI]),
        goals: single(
          "450",
          [WIKI],
          "One goal, against Real Sociedad on 18 Sep 2010, is disputed: Marca credits Ronaldo, while La Liga and UEFA credit Pepe (recorded in Wikipedia's footnote). Counting it gives 451.",
        ),
        rows: [
          row("La Liga", single("292", [WIKI]), single("311", [WIKI])),
          row("Copa del Rey", single("30", [WIKI]), single("22", [WIKI])),
          row(
            "UEFA Champions League",
            cross("101", ["uefa-ucl-ronaldo", WIKI]),
            cross("105", ["uefa-ucl-ronaldo", WIKI]),
          ),
          row(
            "Other (Supercopa, UEFA Super Cup, Club World Cup)",
            single("15", [WIKI]),
            single("12", [WIKI]),
          ),
        ],
        moments: [
          {
            id: "2009-08-29-real-madrid-deportivo",
            page: true,
            date: cross("2009-08-29", [
              "uefa-first-madrid-goal",
              "espn-deportivo-2009",
              "wikipedia-rm-0910",
            ]),
            title: "Real Madrid 3–2 Deportivo La Coruña",
            competition: "La Liga",
            venue: "Santiago Bernabéu",
            videos: [
              {
                youtubeId: "0h24SqApTpY",
                label: "Goal",
                title:
                  "Cristiano Ronaldo's First Goal for Real Madrid! | #Ronaldo #cr7 #RealMadrid #FootballHistory #shorts",
                channel: "UR • Cristiano edits ",
                channelUrl: "https://www.youtube.com/@Ronaldoedits7g",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "Milestone",
                fact: single("His first goal for Real Madrid", ["uefa-first-madrid-goal"]),
              },
              {
                label: "Goal",
                fact: cross("A penalty", [
                  "uefa-first-madrid-goal",
                  "espn-deportivo-2009",
                  "wikipedia-rm-0910",
                ]),
              },
              {
                label: "Goal minute",
                fact: ongoing("Sources disagree", "Three sources record three different minutes.", [
                  { value: "48'", sources: ["uefa-first-madrid-goal"] },
                  { value: "35'", sources: ["espn-deportivo-2009"] },
                  { value: "34'", sources: ["wikipedia-rm-0910"] },
                ]),
              },
              { label: "Result", fact: cross("3–2", ["espn-deportivo-2009", "wikipedia-rm-0910"]) },
            ],
          },
          {
            id: "2011-04-20-barcelona-real-madrid",
            page: true,
            date: single("2011-04-20", ["wikipedia-copa-final-2011"]),
            title: "Barcelona 0–1 Real Madrid (after extra time)",
            competition: "Copa del Rey final",
            venue: "Mestalla, Valencia",
            videos: [
              {
                youtubeId: "e-Wnj-brmNA",
                label: "Header",
                title: "Final Copa del Rey 2011 gol de Cristiano Ronaldo HD",
                channel: "Eduardo Martínez Nicolás",
                channelUrl: "https://www.youtube.com/@edumn1",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("A header in extra time, the only goal", [
                  "uefa-copa-final-2011",
                  "wikipedia-copa-final-2011",
                ]),
              },
              { label: "Minute", fact: single("103'", ["wikipedia-copa-final-2011"]) },
              {
                label: "Trophy",
                fact: single("Real Madrid's first Copa del Rey since 1993", [
                  "uefa-copa-final-2011",
                ]),
              },
              {
                label: "Result",
                fact: cross("0–1 after extra time", [
                  "uefa-copa-final-2011",
                  "wikipedia-copa-final-2011",
                ]),
              },
            ],
          },
          {
            id: "2012-04-21-barcelona-real-madrid",
            page: true,
            date: single("2012-04-21", ["rte-clasico-2012"]),
            title: "Barcelona 1–2 Real Madrid",
            competition: "La Liga",
            venue: "Camp Nou",
            videos: [
              {
                youtubeId: "im1PAjGSRlc",
                label: "Winning goal",
                title:
                  "RONALDO HUMILIATE BARCELONA| The day Ronaldo did the first Calma calma celebration",
                channel: "W.B.F.C",
                channelUrl: "https://www.youtube.com/@W.B.F.C",
                checked: "2026-11-17",
              },
            ],
            facts: [
              { label: "Goal", fact: single("The winner, 73rd minute", ["rte-clasico-2012"]) },
              { label: "Result", fact: single("1–2", ["rte-clasico-2012"]) },
            ],
          },
          {
            id: "2013-14-ucl-season",
            date: cross("2013–14", ["uefa-ucl-ronaldo", "uefa-records", WIKI]),
            title: "17 goals in one Champions League season",
            competition: "UEFA Champions League",
            facts: [
              {
                label: "Record",
                fact: cross("Most goals in a Champions League season: 17", ["uefa-records", WIKI]),
              },
            ],
          },
          {
            id: "2014-05-24-real-madrid-atletico-madrid",
            page: true,
            date: single("2014-05-24", ["wikipedia-ucl-final-2014"]),
            title: "Real Madrid 4–1 Atlético Madrid (after extra time)",
            competition: "UEFA Champions League final",
            venue: "Estádio da Luz, Lisbon",
            videos: [
              {
                youtubeId: "1561oKABYh4",
                label: "Penalty",
                title:
                  "Cristiano Ronaldo Penalty Kick - Real Madrid 4 x 1 Atletico Madrid - 24/05/2014",
                channel: "MustachePlayer",
                channelUrl: "https://www.youtube.com/@MustachePlayer",
                checked: "2026-11-17",
              },
            ],
            facts: [
              { label: "Goal", fact: single("A late penalty", ["uefa-third-final"]) },
              {
                label: "Result",
                fact: cross("4–1 after extra time", [
                  "uefa-third-final",
                  "wikipedia-ucl-final-2014",
                ]),
              },
              {
                label: "Title",
                fact: single("Champions League winner, 2013–14", ["uefa-five-titles"]),
              },
            ],
          },
          {
            id: "2015-12-08-real-madrid-malmo",
            page: true,
            date: cross("2015-12-08", ["uefa-malmo-2015", "wikipedia-rm-1516"]),
            title: "Real Madrid 8–0 Malmö FF",
            competition: "UEFA Champions League, group stage",
            venue: "Santiago Bernabéu",
            videos: [
              {
                youtubeId: "E8NRxxSovo8",
                label: "Four goals",
                title: "Real Madrid vs Malmo 8-0 all goals and highlights 08.12.15 HD",
                channel: "BAT TV",
                channelUrl: "https://www.youtube.com/@battv2628",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Four goals", ["uefa-malmo-2015", "wikipedia-rm-1516"]),
              },
              { label: "Minutes", fact: single("39', 47', 50', 59'", ["wikipedia-rm-1516"]) },
              {
                label: "Record",
                fact: single(
                  "The first player to reach double figures in a Champions League group stage (11 goals)",
                  ["uefa-malmo-2015"],
                ),
              },
              { label: "Result", fact: cross("8–0", ["uefa-malmo-2015", "wikipedia-rm-1516"]) },
            ],
          },
          {
            id: "2016-04-12-real-madrid-wolfsburg",
            page: true,
            date: cross("2016-04-12", [
              "espn-wolfsburg-2016",
              "laliga-wolfsburg-2016",
              "wikipedia-rm-1516",
            ]),
            title: "Real Madrid 3–0 VfL Wolfsburg",
            competition: "UEFA Champions League quarter-final, second leg",
            venue: "Santiago Bernabéu",
            videos: [
              {
                youtubeId: "EFEcZBvKlY0",
                label: "Hat-trick",
                title: "Ronaldo's EPIC Hat-Trick vs. Wolfsburg (2016) | Real Madrid UCL Highlight",
                channel: "Goal Stream",
                channelUrl: "https://www.youtube.com/@GoalStream-7",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick", [
                  "espn-wolfsburg-2016",
                  "laliga-wolfsburg-2016",
                  "wikipedia-rm-1516",
                ]),
              },
              {
                label: "Minutes",
                fact: cross(
                  "15', 17', 77'",
                  ["espn-wolfsburg-2016", "wikipedia-rm-1516"],
                  "ESPN's report text places the first goal in the 16th minute.",
                ),
              },
              {
                label: "Third goal",
                fact: cross("A free-kick through the wall", [
                  "espn-wolfsburg-2016",
                  "laliga-wolfsburg-2016",
                ]),
              },
              {
                label: "Result",
                fact: cross("3–0, Real Madrid through 3–2 on aggregate", [
                  "espn-wolfsburg-2016",
                  "laliga-wolfsburg-2016",
                  "wikipedia-rm-1516",
                ]),
              },
              {
                label: "Milestone",
                fact: single("His fifth Champions League hat-trick", ["espn-wolfsburg-2016"]),
              },
            ],
          },
          {
            id: "2017-06-03-juventus-real-madrid",
            page: true,
            date: single("2017-06-03", ["wikipedia-rm-1617"]),
            title: "Juventus 1–4 Real Madrid",
            competition: "UEFA Champions League final",
            venue: "National Stadium of Wales, Cardiff",
            videos: [
              {
                youtubeId: "9BdwQC6fKKU",
                label: "Highlights",
                title:
                  "Real Madrid's Dominance: UCL Final 2017 Clash Against Juventus 4-1 | Extended Highlights & Goals 🔥",
                channel: "GoalGlory Classics",
                channelUrl: "https://www.youtube.com/@GoalGloryClassics",
                checked: "2026-11-17",
              },
            ],
            facts: [
              { label: "Goals", fact: cross("Two goals", ["uefa-cardiff", "wikipedia-rm-1617"]) },
              {
                label: "First goal",
                fact: cross("20th minute", ["uefa-cardiff", "wikipedia-rm-1617"]),
              },
              { label: "Minutes", fact: single("20' and 64'", ["wikipedia-rm-1617"]) },
              {
                label: "Record",
                fact: single("First player to score in three Champions League finals", [
                  "uefa-third-final",
                ]),
              },
            ],
          },
          {
            id: "2018-04-03-juventus-real-madrid",
            page: true,
            date: cross("2018-04-03", ["uefa-juventus-2018", "wikipedia-rm-1718"]),
            title: "Juventus 0–3 Real Madrid",
            competition: "UEFA Champions League quarter-final, first leg",
            venue: "Allianz Stadium, Turin",
            videos: [
              {
                youtubeId: "T2EcMiEywE8",
                label: "Overhead kick",
                title:
                  "50 Great UCL Moments: Ronaldo's 2018 Bicycle Kick | Real Madrid vs. Juventus | CBS Sports Golazo",
                channel: "CBS Sports Golazo",
                channelUrl: "https://www.youtube.com/@cbssportsgolazo",
                checked: "2026-11-17",
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two goals", [
                  "uefa-juventus-2018",
                  "si-juventus-2018",
                  "wikipedia-rm-1718",
                ]),
              },
              {
                label: "Second goal",
                fact: cross(
                  "An overhead kick, just after the hour",
                  ["uefa-juventus-2018", "si-juventus-2018"],
                  "Sports Illustrated calls it a bicycle kick.",
                ),
              },
              { label: "Minutes", fact: single("3' and 64'", ["wikipedia-rm-1718"]) },
              {
                label: "Result",
                fact: cross("0–3", ["uefa-juventus-2018", "si-juventus-2018", "wikipedia-rm-1718"]),
              },
            ],
          },
          {
            id: "real-madrid-titles",
            date: single("2014, 2016, 2017, 2018", ["uefa-five-titles"]),
            title: "Four Champions League titles with Real Madrid",
            competition: "UEFA Champions League",
            facts: [
              {
                label: "Seasons",
                fact: single("2013–14, 2015–16, 2016–17, 2017–18", ["uefa-five-titles"]),
              },
              {
                label: "Record",
                fact: single("First player to win the Champions League five times", [
                  "uefa-five-titles",
                ]),
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "juventus",
    eras: [
      {
        chapter: 4,
        years: cross("2018–2021", ["juve-goodbye", "juve-rewind", WIKI]),
        apps: ongoing(
          "134",
          "Juventus's own 2021 farewell article gives 133; its 2024 article and Wikipedia give 134.",
          [
            { value: "134", sources: ["juve-rewind", WIKI] },
            { value: "133", sources: ["juve-goodbye"] },
          ],
        ),
        goals: cross("101", ["juve-goodbye", "juve-rewind", WIKI]),
        rows: [
          row("Serie A", single("98", [WIKI]), cross("81", ["juve-goodbye", WIKI])),
          row("Coppa Italia", single("10", [WIKI]), single("4", [WIKI])),
          row(
            "UEFA Champions League",
            cross("23", ["uefa-ucl-ronaldo", WIKI]),
            cross("14", ["uefa-ucl-ronaldo", WIKI]),
          ),
          row("Supercoppa Italiana", single("3", [WIKI]), single("2", [WIKI])),
        ],
        moments: [
          {
            id: "2018-07-10-juventus-signing",
            date: single("2018-07-10", ["juve-goodbye"]),
            title: "Becomes a Juventus player",
            competition: "Transfer from Real Madrid",
            facts: [{ label: "Signing", fact: single("10 July 2018", ["juve-goodbye"]) }],
          },
          // Juventus match wall (2026-11-18; room: docs/m2/10-juventus-room.md): the matches in which
          // he scored, chosen for what they mean in the chapter; every goal's video was seen by
          // eye (docs/research/videos/juventus-featured.md).
          {
            id: "2018-09-16-juventus-sassuolo",
            page: true,
            date: cross("2018-09-16", ["juve-rewind", "wiki-juventus-2018-19"]),
            title: "Juventus 2–1 Sassuolo",
            competition: "Serie A, matchday 4",
            venue: "Allianz Stadium, Turin",
            videos: [
              {
                youtubeId: "1ktw5KjaQYA",
                label: "First goal, 50'",
                title: "#ONTHISDAY | CRISTIANO RONALDO'S FIRST GOALS FOR JUVENTUS!",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "goal-clip",
              },
              {
                youtubeId: "1ktw5KjaQYA",
                label: "Second goal, 65'",
                title: "#ONTHISDAY | CRISTIANO RONALDO'S FIRST GOALS FOR JUVENTUS!",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 70,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two, his first for Juventus", [
                  "juve-rewind",
                  "wiki-juventus-2018-19",
                ]),
              },
              {
                label: "Minutes",
                fact: single(
                  "50', 65'",
                  ["wiki-juventus-2018-19"],
                  "Juventus gives the first in the 50th minute and the second halfway through the second half.",
                ),
              },
              {
                label: "Result",
                fact: cross("2–1", ["juve-rewind", "wiki-juventus-2018-19"]),
              },
              {
                label: "First season",
                fact: cross("28 goals in all competitions", ["juve-rewind", WIKI]),
              },
            ],
          },
          {
            id: "2019-01-16-juventus-milan",
            page: true,
            date: cross("2019-01-16", ["juve-supercup-2019", "wiki-juventus-2018-19"]),
            title: "Juventus 1–0 AC Milan",
            competition: "Supercoppa Italiana",
            venue: "King Abdullah Sports City, Jeddah",
            videos: [
              {
                youtubeId: "NnLjcbBVLCM",
                label: "The winner, 61'",
                title:
                  "Juventus 1-0 Milan | Ronaldo Scores to Win First Trophy with Juve! | Supercoppa Final 18/19",
                channel: "Serie A",
                channelUrl: "https://www.youtube.com/@seriea",
                checked: "2026-11-18",
                kind: "match-video",
                start: 138,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("The only goal, a header from Pjanić's ball, 61'", [
                  "juve-supercup-2019",
                  "wiki-juventus-2018-19",
                ]),
              },
              {
                label: "Trophy",
                fact: single("Juventus's eighth Super Cup, more than any other club", [
                  "juve-supercup-2019",
                ]),
              },
            ],
          },
          {
            id: "2019-03-12-juventus-atletico-madrid",
            page: true,
            date: cross("2019-03-12", ["uefa-match-2026856", "wiki-juventus-2018-19"]),
            title: "Juventus 3–0 Atlético Madrid",
            competition: "UEFA Champions League round of 16, second leg",
            venue: "Allianz Stadium, Turin",
            videos: [
              {
                youtubeId: "cLfSpFg6Pxg",
                label: "Goal 1, 27'",
                title:
                  "HIGHLIGHTS | Juventus 3-0 Atletico Madrid | Ronaldo greatest hat-trick | UEFA Champions League",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 108,
              },
              {
                youtubeId: "cLfSpFg6Pxg",
                label: "Goal 2, 48'",
                title:
                  "HIGHLIGHTS | Juventus 3-0 Atletico Madrid | Ronaldo greatest hat-trick | UEFA Champions League",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 124,
              },
              {
                youtubeId: "cLfSpFg6Pxg",
                label: "Goal 3, 86' (penalty)",
                title:
                  "HIGHLIGHTS | Juventus 3-0 Atletico Madrid | Ronaldo greatest hat-trick | UEFA Champions League",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 318,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick: 27', 48', 86' (penalty)", [
                  "uefa-match-2026856",
                  "wiki-juventus-2018-19",
                ]),
              },
              {
                label: "Result",
                fact: single("3–0, Juventus through 3–2 on aggregate after losing the first leg", [
                  "uefa-match-2026856",
                ]),
              },
            ],
          },
          {
            id: "2019-12-18-sampdoria-juventus",
            page: true,
            date: single("2019-12-18", ["wiki-juventus-2019-20"]),
            title: "Sampdoria 1–2 Juventus",
            competition: "Serie A",
            venue: "Stadio Luigi Ferraris, Genoa",
            videos: [
              {
                youtubeId: "AunImole9HI",
                label: "The header, 45'",
                title:
                  "Ronaldo Scores Insane Goal With Giant Leap! | Sampdoria 1-2 Juventus | Top Moment | Serie A TIM",
                channel: "Serie A",
                channelUrl: "https://www.youtube.com/@seriea",
                checked: "2026-11-18",
                kind: "goal-clip",
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("The winner, a header", [
                  "juve-statofthegame-2019",
                  "wiki-juventus-2019-20",
                ]),
              },
              {
                label: "The leap",
                fact: single("Met the ball at 2.56 m, after a 71 cm jump", [
                  "juve-statofthegame-2019",
                ]),
              },
              { label: "Minute", fact: single("45'", ["wiki-juventus-2019-20"]) },
            ],
          },
          {
            id: "2020-08-07-juventus-lyon",
            page: true,
            date: cross("2020-08-07", ["uefa-match-2027133", "wiki-juventus-2019-20"]),
            title: "Juventus 2–1 Lyon",
            competition: "UEFA Champions League round of 16, second leg",
            venue: "Allianz Stadium, Turin",
            videos: [
              {
                youtubeId: "yun9cGfOsfI",
                label: "Goal 1, 43' (penalty)",
                title: "Juventus vs Lyon 2-1 All goals & Extended highlights UCL 2019-2020 HD",
                channel: "Sports R30",
                channelUrl: "https://www.youtube.com/@sportsr30",
                checked: "2026-11-18",
                kind: "match-video",
                start: 250,
              },
              {
                youtubeId: "yun9cGfOsfI",
                label: "Goal 2, 60'",
                title: "Juventus vs Lyon 2-1 All goals & Extended highlights UCL 2019-2020 HD",
                channel: "Sports R30",
                channelUrl: "https://www.youtube.com/@sportsr30",
                checked: "2026-11-18",
                kind: "match-video",
                start: 316,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two: 43' (penalty), 60'", [
                  "uefa-match-2027133",
                  "wiki-juventus-2019-20",
                ]),
              },
              {
                label: "Result",
                fact: single("2–1; 2–2 on aggregate, Lyon through on away goals", [
                  "uefa-match-2027133",
                ]),
              },
            ],
          },
          {
            id: "2020-12-08-barcelona-juventus",
            page: true,
            date: cross("2020-12-08", ["uefa-match-2029466", "wiki-juventus-2020-21"]),
            title: "Barcelona 0–3 Juventus",
            competition: "UEFA Champions League group stage",
            venue: "Camp Nou, Barcelona",
            videos: [
              {
                youtubeId: "Aug28sXhBvY",
                label: "Goal 1, 13' (penalty)",
                title:
                  "Barcelona 0-3 Juventus | Ronaldo & McKennie Seal Top spot in Camp Nou! | Champions League Highlights",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 4,
              },
              {
                youtubeId: "Aug28sXhBvY",
                label: "Goal 2, 52' (penalty)",
                title:
                  "Barcelona 0-3 Juventus | Ronaldo & McKennie Seal Top spot in Camp Nou! | Champions League Highlights",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 60,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two penalties: 13', 52'", [
                  "uefa-match-2029466",
                  "wiki-juventus-2020-21",
                ]),
              },
              {
                label: "Result",
                fact: cross("0–3", ["uefa-match-2029466", "wiki-juventus-2020-21"]),
              },
            ],
          },
          {
            id: "2021-01-20-juventus-napoli",
            page: true,
            date: cross("2021-01-20", ["juve-superjuve-2021", "wiki-juventus-2020-21"]),
            title: "Juventus 2–0 Napoli",
            competition: "Supercoppa Italiana",
            venue: "Mapei Stadium, Reggio Emilia",
            videos: [
              {
                youtubeId: "9x1RtisyATQ",
                label: "Goal, 64'",
                title:
                  "Ronaldo & Morata Goals Secure 9th Super Cup! | Juventus 2-0 Napoli | Supercoppa Italiana Final",
                channel: "Juventus",
                channelUrl: "https://www.youtube.com/@Juventus",
                checked: "2026-11-18",
                kind: "match-video",
                start: 96,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("The opener, 64'", ["juve-superjuve-2021", "wiki-juventus-2020-21"]),
              },
              {
                label: "Trophy",
                fact: single("Juventus's ninth Italian Super Cup", ["juve-superjuve-2021"]),
              },
            ],
          },
          {
            id: "2021-05-12-sassuolo-juventus",
            page: true,
            date: single("2021-05-12", ["wiki-juventus-2020-21"]),
            title: "Sassuolo 1–3 Juventus",
            competition: "Serie A",
            videos: [
              {
                youtubeId: "2A6TpecXClw",
                label: "100th Juventus goal, 45'",
                title:
                  "Ronaldo scores his 100th goal with Juve! | Sassuolo 1-3 Juventus | Top Moment | Serie A TIM",
                channel: "Serie A",
                channelUrl: "https://www.youtube.com/@seriea",
                checked: "2026-11-18",
                kind: "match-video",
                start: 44,
              },
            ],
            facts: [
              {
                label: "Milestone",
                fact: single("His 100th goal for Juventus", ["juve-sassuolo-2021"]),
              },
              {
                label: "Goal",
                fact: single(
                  "Beat Marlon with a flick and finished past the keeper, on the brink of half-time",
                  ["juve-sassuolo-2021"],
                ),
              },
              { label: "Minute", fact: single("45'", ["wiki-juventus-2020-21"]) },
              {
                label: "Result",
                fact: cross("3–1 to Juventus", ["juve-sassuolo-2021", "wiki-juventus-2020-21"]),
              },
            ],
          },
          {
            id: "juventus-record",
            date: single("2018–2021", ["juve-goodbye"]),
            title: "100 goals in his first three seasons",
            competition: "All competitions",
            facts: [
              {
                label: "Club record",
                fact: single(
                  "First Juventus player to score at least 100 goals in all competitions in his first three seasons",
                  ["juve-goodbye"],
                ),
              },
              {
                label: "Trophies",
                fact: single("Five, including the Supercoppa, the Scudetto and the Coppa Italia", [
                  "juve-goodbye",
                ]),
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "al-nassr",
    eras: [
      {
        chapter: 6,
        years: single("2022–present", [WIKI]),
        apps: { ...single("160", [WIKI]), asOf: "2026-10-29" },
        goals: {
          ...single("137", NASSR_SEASONS, NASSR_CORRECTION),
          asOf: "2026-11-17",
        },
        rows: [
          row(
            "Saudi Pro League",
            {
              ...single(
                "117",
                [WIKI],
                "The league's own report gives 110 appearances as of 28 Aug 2026.",
              ),
              asOf: "2026-10-29",
            },
            {
              ...single(
                "109",
                NASSR_SEASONS,
                `${NASSR_CORRECTION} The league's own report gave 104 goals as of 28 Aug 2026.`,
              ),
              asOf: "2026-11-17",
            },
          ),
          row(
            "King's Cup",
            { ...single("8", [WIKI]), asOf: "2026-10-29" },
            { ...single("3", [WIKI]), asOf: "2026-10-29" },
          ),
          row(
            "AFC club competitions",
            { ...single("23", [WIKI]), asOf: "2026-10-29" },
            { ...single("16", [WIKI]), asOf: "2026-10-29" },
          ),
          row(
            "Other (Arab Club Champions Cup, Saudi Super Cup)",
            {
              ...single(
                "12",
                [WIKI],
                "Includes 6 goals in 6 Arab Club Champions Cup matches (2023).",
              ),
              asOf: "2026-10-29",
            },
            { ...single("9", [WIKI]), asOf: "2026-10-29" },
          ),
        ],
        moments: [
          // Al Nassr match wall (2026-11-19; room: docs/m2/11-al-nassr-room.md): matches in which he
          // scored, chosen for what they mean in the chapter; every goal's video was seen by eye
          // (docs/research/videos/al-nassr-featured.md).
          {
            id: "2023-02-03-al-nassr-al-fateh",
            page: true,
            date: cross("2023-02-03", ["tnt-fateh-2023", "wiki-al-nassr-2022-23"]),
            title: "Al Fateh 2–2 Al Nassr",
            competition: "Saudi Pro League",
            videos: [
              {
                youtubeId: "Wg_DDGVDnHs",
                label: "Penalty, 90+3'",
                title:
                  "Cristiano Ronaldo's 1st RSL goal comes on a penalty kick | February 3, 2023 | Al-Nassr @ Al-Fateh",
                channel: "Milestone Highlights",
                channelUrl: "https://www.youtube.com/@milestonehighlights",
                checked: "2026-11-19",
                kind: "goal-clip",
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("His first for Al Nassr, a penalty in stoppage time", [
                  "tnt-fateh-2023",
                  "wiki-al-nassr-2022-23",
                ]),
              },
              { label: "Minute", fact: single("90+3'", ["wiki-al-nassr-2022-23"]) },
              {
                label: "Result",
                fact: cross("2–2", ["tnt-fateh-2023", "wiki-al-nassr-2022-23"]),
              },
            ],
          },
          {
            id: "2023-02-09-al-nassr-al-wehda",
            page: true,
            date: cross("2023-02-09", ["espn-wehda-2023", "wiki-al-nassr-2022-23"]),
            title: "Al Wehda 0–4 Al Nassr",
            competition: "Saudi Pro League",
            venue: "King Abdulaziz Sports City, Mecca",
            videos: [
              {
                youtubeId: "MVvNzpfGvFo",
                label: "All four goals",
                title: "Cristiano Ronaldo Brilliant 4 Goals For Al-Nassr vs Al-Wehda",
                channel: "M4HComps",
                channelUrl: "https://www.youtube.com/@M4HComps",
                checked: "2026-11-19",
                kind: "goal-clip",
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("All four", ["espn-wehda-2023", "wiki-al-nassr-2022-23"]),
              },
              {
                label: "Minutes",
                fact: cross(
                  "21', 40', 53' (penalty), 61'",
                  ["espn-wehda-2023", "wiki-al-nassr-2022-23"],
                  "ESPN's report text places the penalty in the 51st minute; its scoreboard gives 53'.",
                ),
              },
              {
                label: "Milestone",
                fact: single("The first of the four was the 500th league goal of his career", [
                  "espn-wehda-2023",
                ]),
              },
            ],
          },
          {
            id: "2023-08-12-al-nassr-al-hilal",
            page: true,
            date: cross("2023-08-12", ["national-acc-final-2023", "wiki-al-nassr-2023-24"]),
            title: "Al Hilal 1–2 Al Nassr (after extra time)",
            competition: "Arab Club Champions Cup final",
            videos: [
              {
                youtubeId: "8VWhGXcLing",
                label: "Equaliser, 74'",
                title:
                  "أهداف مباراة | النصر 2 - 1 الهلال | نهائي كأس الملك سلمان للأندية | AlNassr - Al Hilal Goals Final",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 72,
              },
              {
                youtubeId: "8VWhGXcLing",
                label: "Winner, 98'",
                title:
                  "أهداف مباراة | النصر 2 - 1 الهلال | نهائي كأس الملك سلمان للأندية | AlNassr - Al Hilal Goals Final",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 158,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Both: the equaliser and the extra-time winner", [
                  "national-acc-final-2023",
                  "wiki-al-nassr-2023-24",
                ]),
              },
              {
                label: "Minutes",
                fact: single(
                  "74', 98'",
                  ["wiki-al-nassr-2023-24"],
                  "The National gives the equaliser on 74 minutes and the winner, a header, deep into the first period of extra time.",
                ),
              },
              {
                label: "Trophy",
                fact: single("Al Nassr's first Arab Club Champions Cup", [
                  "national-acc-final-2023",
                ]),
              },
              {
                label: "Tournament",
                fact: single("Top scorer, with six", ["national-acc-final-2023"]),
              },
            ],
          },
          {
            id: "2024-04-02-al-nassr-abha",
            page: true,
            date: cross("2024-04-02", ["arabnews-abha-2024", "wiki-al-nassr-2023-24"]),
            title: "Abha 0–8 Al Nassr",
            competition: "Saudi Pro League",
            videos: [
              {
                youtubeId: "4rwH_PRlUtM",
                label: "Goal 1, 11' (free kick)",
                title:
                  "Cristiano Ronaldo's Hattrick and 2 assists in one half 🤯 هاتريك وصناعتان لرونالدو في شوط أمام أبها",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 1,
              },
              {
                youtubeId: "4rwH_PRlUtM",
                label: "Goal 2, 21' (free kick)",
                title:
                  "Cristiano Ronaldo's Hattrick and 2 assists in one half 🤯 هاتريك وصناعتان لرونالدو في شوط أمام أبها",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 62,
              },
              {
                youtubeId: "4rwH_PRlUtM",
                label: "Goal 3, 42' (chip)",
                title:
                  "Cristiano Ronaldo's Hattrick and 2 assists in one half 🤯 هاتريك وصناعتان لرونالدو في شوط أمام أبها",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 180,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick, all in the first half", [
                  "arabnews-abha-2024",
                  "wiki-al-nassr-2023-24",
                ]),
              },
              { label: "Minutes", fact: single("11', 21', 42'", ["wiki-al-nassr-2023-24"]) },
              {
                label: "How",
                fact: single("Two free kicks, then a chip from outside the area", [
                  "arabnews-abha-2024",
                ]),
              },
              {
                label: "Context",
                fact: single("His second hat-trick in the space of 72 hours", [
                  "arabnews-abha-2024",
                ]),
              },
            ],
          },
          {
            id: "2024-05-27-al-nassr-al-ittihad",
            page: true,
            date: cross("2024-05-27", ["espn-record-2024", "wiki-al-nassr-2023-24"]),
            title: "Al Nassr 4–2 Al Ittihad",
            competition: "Saudi Pro League, final matchday",
            videos: [
              {
                youtubeId: "riC4u1bnbqE",
                label: "Goal 1, 45+3'",
                title:
                  "أهداف مباراة النصر 4 - 2 الاتحاد | دوري روشن السعودي 23/24 | الجولة 34 AlNassr Vs Al Ittihad Goals",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 10,
              },
              {
                youtubeId: "riC4u1bnbqE",
                label: "Goal 2, 69' (header)",
                title:
                  "أهداف مباراة النصر 4 - 2 الاتحاد | دوري روشن السعودي 23/24 | الجولة 34 AlNassr Vs Al Ittihad Goals",
                channel: "نادي النصر السعودي - AlNassr FC",
                channelUrl: "https://www.youtube.com/@AlNassrSaudi",
                checked: "2026-11-19",
                kind: "match-video",
                start: 58,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Two", ["espn-record-2024", "wiki-al-nassr-2023-24"]),
              },
              {
                label: "Minutes",
                fact: single(
                  "45+3', 69'",
                  ["wiki-al-nassr-2023-24"],
                  "ESPN: the first in the final seconds of the first half, the second a header from Brozović's corner with 21 minutes left.",
                ),
              },
              {
                label: "Record",
                fact: single(
                  "35 in the league season, a Saudi Pro League record (Abderrazak Hamdallah scored 34 in 2018–19)",
                  ["espn-record-2024"],
                ),
              },
            ],
          },
          {
            id: "2025-04-26-al-nassr-yokohama-f-marinos",
            page: true,
            date: cross("2025-04-26", ["arabnews-yokohama-2025", "wiki-al-nassr-2024-25"]),
            title: "Yokohama F. Marinos 1–4 Al Nassr",
            competition: "AFC Champions League Elite quarter-final",
            venue: "Prince Abdullah Al-Faisal Sports City, Jeddah",
            videos: [
              {
                youtubeId: "YV6v_4lgOCc",
                label: "Goal, 38'",
                title: "Yokohama FM vs Al-Nassr 1-4 | FULL HIGHLIGHTS | AFC Champions League",
                channel: "TrillerTV Football",
                channelUrl: "https://www.youtube.com/@TrillerTVFootball",
                checked: "2026-11-19",
                kind: "match-video",
                start: 68,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: cross("One, in the first half", [
                  "arabnews-yokohama-2025",
                  "wiki-al-nassr-2024-25",
                ]),
              },
              { label: "Minute", fact: single("38'", ["wiki-al-nassr-2024-25"]) },
              {
                label: "Tournament",
                fact: single("His eighth goal of the tournament", ["arabnews-yokohama-2025"]),
              },
              {
                label: "Result",
                fact: cross("4–1, Al Nassr into the semi-finals", [
                  "arabnews-yokohama-2025",
                  "wiki-al-nassr-2024-25",
                ]),
              },
            ],
          },
          {
            id: "2026-08-28-al-nassr-al-taawoun",
            page: true,
            date: cross("2026-08-28", ["spl-top-scorer", "wiki-al-nassr-2026-27"]),
            title: "Al Nassr 2–1 Al Taawoun",
            competition: "Saudi Pro League",
            venue: "Al Awwal Park",
            videos: [
              {
                youtubeId: "ObPx7cZOTzg",
                label: "The winner, 50'",
                title: "Ronaldo AGAIN, comeback AGAIN for Al Nassr 🟡 | Powered by Toyota",
                channel: "الدوري السعودي للمحترفين - Saudi Pro League",
                channelUrl: "https://www.youtube.com/@-saudiproleague",
                checked: "2026-11-19",
                kind: "match-video",
                start: 250,
              },
            ],
            facts: [
              {
                label: "Goal",
                fact: single("Scored the winner, five minutes after half-time", ["spl-top-scorer"]),
              },
              {
                label: "Club record",
                fact: {
                  ...single(
                    "104 Saudi Pro League goals in 110 appearances: Al Nassr's all-time top-flight scorer of the Saudi Pro League era",
                    ["spl-top-scorer"],
                  ),
                  asOf: "2026-08-28",
                },
              },
            ],
          },
          {
            id: "2026-10-29-al-nassr-al-kholood",
            page: true,
            date: cross("2026-10-29", ["gulfnews-kholood-2026", "wiki-al-nassr-2026-27"]),
            title: "Al Nassr 5–3 Al Kholood",
            competition: "Saudi Pro League, matchday 12",
            venue: "Al Awwal Park, Riyadh",
            videos: [
              {
                youtubeId: "GqjvEWOvqEI",
                label: "Goal 1, 66'",
                title: "ثلاثية كريستيانو رونالدو ضد الخلود",
                channel: "رياضة ثمانية",
                channelUrl: "https://www.youtube.com/@thmanyahsports",
                checked: "2026-11-19",
                kind: "match-video",
                start: 1,
              },
              {
                youtubeId: "GqjvEWOvqEI",
                label: "Goal 2, 72'",
                title: "ثلاثية كريستيانو رونالدو ضد الخلود",
                channel: "رياضة ثمانية",
                channelUrl: "https://www.youtube.com/@thmanyahsports",
                checked: "2026-11-19",
                kind: "match-video",
                start: 66,
              },
              {
                youtubeId: "GqjvEWOvqEI",
                label: "Goal 3, 81'",
                title: "ثلاثية كريستيانو رونالدو ضد الخلود",
                channel: "رياضة ثمانية",
                channelUrl: "https://www.youtube.com/@thmanyahsports",
                checked: "2026-11-19",
                kind: "match-video",
                start: 148,
              },
            ],
            facts: [
              {
                label: "Goals",
                fact: cross("Hat-trick: 66', 72', 81'", [
                  "gulfnews-kholood-2026",
                  "wiki-al-nassr-2026-27",
                ]),
              },
              {
                label: "Result",
                fact: cross("5–3", ["gulfnews-kholood-2026", "wiki-al-nassr-2026-27"]),
              },
              {
                label: "Milestone",
                fact: {
                  ...single("985 career goals, 15 short of 1,000", ["gulfnews-kholood-2026"]),
                  asOf: "2026-10-29",
                },
              },
            ],
          },
        ],
      },
    ],
  },
  PORTUGAL,
];

// ---------- Lookups ----------

export function careerOf(slug: string): ClubCareer | undefined {
  return careers.find((c) => c.slug === slug);
}

/** Matches with a page of their own (opened on a room's match display). */
export const matchPages = careers.flatMap((c) =>
  c.eras.flatMap((e) =>
    e.moments.filter((m) => m.page).map((m) => ({ slug: m.id, club: c.slug, moment: m })),
  ),
);

export function getMatchPage(slug: string) {
  return matchPages.find((m) => m.slug === slug);
}

/** The independent lineage groups behind a fact's sources. */
export function groupsOf(ids: string[]): Set<Group> {
  return new Set(ids.map((id) => sources[id]?.group).filter((g): g is Group => Boolean(g)));
}

// ---------- Validation (runs at load: a bad record fails the build) ----------

export function allFacts(list: ClubCareer[] = careers): { where: string; fact: Fact }[] {
  const out: { where: string; fact: Fact }[] = [];
  for (const c of list) {
    if (c.combined) {
      out.push({ where: `${c.slug} combined apps`, fact: c.combined.apps });
      out.push({ where: `${c.slug} combined goals`, fact: c.combined.goals });
      for (const r of c.combined.rows) {
        out.push({ where: `${c.slug} combined ${r.competition} apps`, fact: r.apps });
        out.push({ where: `${c.slug} combined ${r.competition} goals`, fact: r.goals });
      }
    }
    for (const e of c.eras) {
      const w = `${c.slug} chapter ${e.chapter}`;
      out.push(
        { where: `${w} years`, fact: e.years },
        { where: `${w} apps`, fact: e.apps },
        { where: `${w} goals`, fact: e.goals },
      );
      for (const r of e.rows) {
        out.push({ where: `${w} ${r.competition} apps`, fact: r.apps });
        out.push({ where: `${w} ${r.competition} goals`, fact: r.goals });
      }
      for (const m of [...e.moments, ...(e.honours ?? [])]) {
        out.push({ where: `${w} ${m.id} date`, fact: m.date });
        for (const f of m.facts) out.push({ where: `${w} ${m.id} ${f.label}`, fact: f.fact });
      }
    }
  }
  return out;
}

/** The evidence rules for one figure (shared by the career record and the match archive). */
export function factErrors(where: string, fact: Fact, registry = sources): string[] {
  const errors: string[] = [];
  if (fact.sources.length === 0) errors.push(`${where}: no source`);
  for (const id of fact.sources) if (!registry[id]) errors.push(`${where}: unknown source "${id}"`);
  const groups = new Set(fact.sources.map((id) => registry[id]?.group).filter(Boolean));
  if (fact.status === "cross-checked" && groups.size < 2)
    errors.push(`${where}: cross-checked needs two independent groups`);
  if (fact.status === "single" && groups.size !== 1)
    errors.push(`${where}: single source must rest on exactly one group (has ${groups.size})`);
  if (fact.status === "ongoing" && !fact.note)
    errors.push(`${where}: research ongoing needs a note`);
  if (fact.claims) {
    if (fact.claims.length < 2) errors.push(`${where}: a disagreement lists at least two values`);
    for (const c of fact.claims)
      for (const id of c.sources)
        if (!fact.sources.includes(id)) errors.push(`${where}: claim source ${id} missing`);
  }
  return errors;
}

export function validateCareer(list: ClubCareer[] = careers, registry = sources): string[] {
  const errors: string[] = [];
  for (const s of Object.values(registry)) {
    if (!/^https:\/\//.test(s.url)) errors.push(`source ${s.id}: url must be https`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) errors.push(`source ${s.id}: date must be ISO`);
  }
  for (const { where, fact } of allFacts(list)) {
    errors.push(...factErrors(where, fact, registry));
    if (
      where.startsWith("al-nassr") &&
      /apps|goals/.test(where) &&
      !/ date$/.test(where) &&
      !fact.asOf
    )
      errors.push(`${where}: an ongoing career figure needs an "as of" date`);
  }
  for (const c of list)
    for (const e of c.eras)
      for (const m of e.moments) errors.push(...videoErrors(m.id, m.videos ?? []));
  return errors;
}

/** The rules every embedded goal video follows (featured matches and the archive). */
export function videoErrors(where: string, videos: GoalVideo[]): string[] {
  const errors: string[] = [];
  for (const v of videos) {
    if (!/^[\w-]{11}$/.test(v.youtubeId)) errors.push(`${where}: bad YouTube id ${v.youtubeId}`);
    if (!/^https:\/\/www\.youtube\.com\/@/.test(v.channelUrl))
      errors.push(`${where}: video channel URL must be a YouTube channel`);
    if (!v.title || !v.channel || !/^\d{4}-\d{2}-\d{2}$/.test(v.checked))
      errors.push(`${where}: video credit incomplete`);
    if (
      v.kind !== undefined &&
      v.kind !== "goal-clip" &&
      v.kind !== "match-video" &&
      v.kind !== "highlights"
    )
      errors.push(`${where}: unknown video kind ${v.kind}`);
    if (v.start !== undefined && !(Number.isInteger(v.start) && v.start > 0))
      errors.push(`${where}: a start time is a whole number of seconds`);
    if (v.kind === "match-video" && v.start === undefined)
      errors.push(`${where}: a match video starts at the verified goal`);
    if (v.kind === "highlights" && v.start !== undefined)
      errors.push(`${where}: match highlights play from the start`);
  }
  return errors;
}

const problems = validateCareer();
if (problems.length) throw new Error(`Career record is invalid:\n- ${problems.join("\n- ")}`);
