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

export const sources: Record<string, Source> = Object.fromEntries(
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
    ] satisfies Omit<Source, "read">[]
  ).map((s) => [s.id, { ...s, read: READ }]),
);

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
const WIKI = "wikipedia-career";
const SPORTING_ALL = ["wikipedia-career", "record-2019"];
const MU2 = ["wikipedia-career", "mufcinfo"];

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
            id: "2008-ucl-final",
            date: single("2007–08 final", ["uefa-third-final", "uefa-five-titles"]),
            title: "Manchester United 1–1 Chelsea, won on penalties",
            competition: "UEFA Champions League final",
            venue: "Moscow",
            facts: [
              {
                label: "Goal",
                fact: single("Scored in the final; missed in the shoot-out", ["uefa-third-final"]),
              },
              {
                label: "Title",
                fact: single("His first Champions League title", ["uefa-five-titles"]),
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
            id: "2014-ucl-final",
            date: single("2013–14 final", ["uefa-third-final", "uefa-five-titles"]),
            title: "Real Madrid 4–1 Atlético Madrid (after extra time)",
            competition: "UEFA Champions League final",
            venue: "Lisbon",
            facts: [{ label: "Goal", fact: single("A late penalty", ["uefa-third-final"]) }],
          },
          {
            id: "2017-ucl-final",
            date: single("2016–17 final", ["uefa-cardiff", "uefa-third-final"]),
            title: "Real Madrid 4–1 Juventus",
            competition: "UEFA Champions League final",
            venue: "National Stadium of Wales, Cardiff",
            facts: [
              {
                label: "Goals",
                fact: single("Two, the first in the 20th minute", ["uefa-cardiff"]),
              },
              {
                label: "Record",
                fact: single("First player to score in three Champions League finals", [
                  "uefa-third-final",
                ]),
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
          {
            id: "2018-09-16-juventus-sassuolo",
            date: single("2018-09-16", ["juve-rewind"]),
            title: "First goals for Juventus, against Sassuolo",
            competition: "Serie A",
            facts: [
              { label: "Goals", fact: single("His first two for the club", ["juve-rewind"]) },
              {
                label: "First season",
                fact: cross("28 goals in all competitions", ["juve-rewind", WIKI]),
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
        goals: { ...single("138", [WIKI]), asOf: "2026-10-29" },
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
                "110",
                [WIKI],
                "The league's own report gives 104 goals as of 28 Aug 2026.",
              ),
              asOf: "2026-10-29",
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
          {
            id: "2026-08-28-al-nassr-al-taawoun",
            date: single("2026-08-28", ["spl-top-scorer"]),
            title: "Al Nassr v Al Taawoun",
            competition: "Saudi Pro League",
            venue: "Al Awwal Park",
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
        ],
      },
    ],
  },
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
      for (const m of e.moments) {
        out.push({ where: `${w} ${m.id} date`, fact: m.date });
        for (const f of m.facts) out.push({ where: `${w} ${m.id} ${f.label}`, fact: f.fact });
      }
    }
  }
  return out;
}

export function validateCareer(list: ClubCareer[] = careers, registry = sources): string[] {
  const errors: string[] = [];
  for (const s of Object.values(registry)) {
    if (!/^https:\/\//.test(s.url)) errors.push(`source ${s.id}: url must be https`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) errors.push(`source ${s.id}: date must be ISO`);
  }
  for (const { where, fact } of allFacts(list)) {
    if (fact.sources.length === 0) errors.push(`${where}: no source`);
    for (const id of fact.sources)
      if (!registry[id]) errors.push(`${where}: unknown source "${id}"`);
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
      for (const m of e.moments)
        for (const v of m.videos ?? []) {
          if (!/^[\w-]{11}$/.test(v.youtubeId))
            errors.push(`${m.id}: bad YouTube id ${v.youtubeId}`);
          if (!/^https:\/\/www\.youtube\.com\/@/.test(v.channelUrl))
            errors.push(`${m.id}: video channel URL must be a YouTube channel`);
          if (!v.title || !v.channel || !/^\d{4}-\d{2}-\d{2}$/.test(v.checked))
            errors.push(`${m.id}: video credit incomplete`);
        }
  return errors;
}

const problems = validateCareer();
if (problems.length) throw new Error(`Career record is invalid:\n- ${problems.join("\n- ")}`);
