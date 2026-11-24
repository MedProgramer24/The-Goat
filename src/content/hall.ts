import type { Fact } from "./career";

/**
 * The Hall of Trophies (owner request, 2026-11-24): every team title and individual award, as
 * Wikipedia's honours section lists them at a pinned revision (docs/research/trophies). A single
 * source for now: each value says so, until it is cross-checked against the competitions' own
 * records. Competitions are named descriptively; the room shows no crests or trophy replicas.
 */

export type HallTitle = { competition: string; years: string[]; fact: Fact };
export type HallTeam = { slug: string; titles: HallTitle[] };

const SOURCE = ["wiki-cr-honours"];
const single = (years: string[]): Fact => ({
  value: years.join(", "),
  status: "single",
  sources: SOURCE,
});
const t = (competition: string, years: string[]): HallTitle => ({
  competition,
  years,
  fact: single(years),
});

/** Team titles, one vitrine per team, in career order. */
export const HALL_TEAMS: HallTeam[] = [
  {
    slug: "sporting-cp",
    titles: [t("Supertaça Cândido de Oliveira", ["2002"])],
  },
  {
    slug: "manchester-united",
    titles: [
      t("Premier League", ["2006–07", "2007–08", "2008–09"]),
      t("FA Cup", ["2003–04"]),
      t("Football League Cup", ["2005–06", "2008–09"]),
      t("FA Community Shield", ["2007"]),
      t("UEFA Champions League", ["2007–08"]),
      t("FIFA Club World Cup", ["2008"]),
    ],
  },
  {
    slug: "real-madrid",
    titles: [
      t("La Liga", ["2011–12", "2016–17"]),
      t("Copa del Rey", ["2010–11", "2013–14"]),
      t("Supercopa de España", ["2012", "2017"]),
      t("UEFA Champions League", ["2013–14", "2015–16", "2016–17", "2017–18"]),
      t("UEFA Super Cup", ["2014", "2017"]),
      t("FIFA Club World Cup", ["2014", "2016", "2017"]),
    ],
  },
  {
    slug: "juventus",
    titles: [
      t("Serie A", ["2018–19", "2019–20"]),
      t("Coppa Italia", ["2020–21"]),
      t("Supercoppa Italiana", ["2018", "2020"]),
    ],
  },
  {
    slug: "al-nassr",
    titles: [t("Saudi Pro League", ["2025–26"]), t("Arab Club Champions Cup", ["2023"])],
  },
  {
    slug: "portugal",
    titles: [
      t("UEFA European Championship", ["2016"]),
      t("UEFA Nations League", ["2018–19", "2024–25"]),
    ],
  },
];

/** Individual awards, most prestigious first (as the source lists them). */
export const HALL_AWARDS: HallTitle[] = [
  t("Ballon d'Or / FIFA Ballon d'Or", ["2008", "2013", "2014", "2016", "2017"]),
  t("FIFA World Player of the Year", ["2008"]),
  t("The Best FIFA Men's Player", ["2016", "2017"]),
  t("The Best FIFA Special Award for Outstanding Career Achievement", ["2021"]),
  t("UEFA Club Footballer of the Year", ["2007–08"]),
  t("UEFA Men's Player of the Year Award", ["2013–14", "2015–16", "2016–17"]),
  t("UEFA Champions League All-Time Top Scorer special award", ["2024"]),
  t("FIFA Puskás Award", ["2009"]),
  t("FIFA Club World Cup Golden Ball", ["2016"]),
  t("UEFA Champions League top scorer", [
    "2007–08",
    "2012–13",
    "2013–14",
    "2014–15",
    "2015–16",
    "2016–17",
    "2017–18",
  ]),
  t("European Golden Shoe", ["2007–08", "2010–11", "2013–14", "2014–15"]),
  t("UEFA European Championship All-Time XI", ["2016"]),
  t("UEFA European Championship Golden Boot", ["2020"]),
  t("UEFA Nations League Finals top scorer", ["2019", "2025 (shared)"]),
  t("Premier League Player of the Season", ["2006–07", "2007–08"]),
  t("La Liga Best Player", ["2013–14"]),
  t("Serie A Footballer of the Year", ["2019", "2020"]),
  t("Premier League Golden Boot", ["2007–08"]),
  t("Pichichi Trophy", ["2010–11", "2013–14", "2014–15"]),
  t("Capocannoniere", ["2020–21"]),
  t("Saudi Pro League Golden Boot", ["2023–24", "2024–25"]),
  t("Golden Foot", ["2020"]),
  t("Globe Soccer 21st Century Awards", ["2020"]),
  t("Primeira Liga Best Player of All Time Award", ["2025"]),
  t("Ballon d'Or Dream Team", ["2020"]),
  t("FIFA FIFPRO World 11", [
    "2007",
    "2008",
    "2009",
    "2010",
    "2011",
    "2012",
    "2013",
    "2014",
    "2015",
    "2016",
    "2017",
    "2018",
    "2019",
    "2020",
    "2021",
  ]),
  t("Portuguese Sportsman of the Year", [
    "2011",
    "2012",
    "2014",
    "2015",
    "2016",
    "2017",
    "2018",
    "2019",
  ]),
  t("FPF Portuguese Player of the Year", ["2015", "2016", "2017", "2018", "2019"]),
];

export const count = (titles: HallTitle[]) => titles.reduce((n, x) => n + x.years.length, 0);
export const HALL_TEAM_TOTAL = HALL_TEAMS.reduce((n, x) => n + count(x.titles), 0);
export const HALL_AWARD_TOTAL = count(HALL_AWARDS);
export const hallTeam = (slug: string) => HALL_TEAMS.find((x) => x.slug === slug);

/** The awards shown as gold objects on the back wall (the rest are listed on its panel). */
export const BALLON_DOR = HALL_AWARDS[0];
export const GOLDEN_SHOE = HALL_AWARDS.find((x) => x.competition === "European Golden Shoe")!;
