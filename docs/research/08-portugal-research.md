# Portugal: data and evidence research (amendment A-004)

Status: **research complete, for owner review.** Nothing is built or integrated. Research date: 19 Nov 2026.

## 1. Headline record (closed: international career ended 5 Nov 2026)

| Figure | Value | Sources (lineages) | Status |
|---|---|---|---|
| Appearances (caps) | **234** | UEFA official lineups (229 matches) + FIFA-event and friendly press (5 matches), Wikipedia year table, FPF statement quoted by ESPN, AP | cross-checked |
| Goals | **146** | UEFA match-data goal events, UEFA.com goal-by-goal article (27 Sep 2026), Wikipedia list (rev 1385409656) | cross-checked |
| Competitive: apps / goals | **178 / 124** | UEFA lineups + events; Wikipedia year table | cross-checked |
| Friendlies: apps / goals | **56 / 22** | as above | cross-checked |
| Matches with at least one goal | **96** | derived from the 146 goals | cross-checked |
| Debut | 20 Aug 2003, Portugal–Kazakhstan, friendly, on at 46' | UEFA lineup + substitution event; Wikipedia | cross-checked |
| Last cap | 24 Sep 2026, Portugal 1–0 Wales, Nations League, Lisbon | UEFA lineup (started); ESPN 5 Nov 2026 | cross-checked |
| Retirement announced | 5 Nov 2026 (Thursday) | ESPN (Nov 5, 2026), AP via ABC News (Nov 5, 2026) | cross-checked |

The yearly table (apps and goals for every year 2003–2026, competitive and friendly) matches UEFA's lineups year by year exactly, except for the five matches UEFA's data doesn't cover (section 3).

### Goals by competition
| Competition | Goals |
|---|---|
| EURO qualifying | 41 |
| World Cup qualifying | 41 |
| Friendlies | 22 |
| Nations League | 15 |
| EURO final tournaments (2004, 2008, 2012, 2016, 2020) | 14 |
| World Cup final tournaments (2006, 2010, 2014, 2018, 2022, 2026) | 11 |
| Confederations Cup 2017 | 2 |
| **Total** | **146** |

By method (UEFA.com, which agrees with the reconciled data): 23 penalties, 11 direct free kicks, 112 from open play. Right foot 85, left foot 33, head 28.

Multi-goal matches with 3 or more goals: Northern Ireland 2013 (3), Sweden 2013 (3), Armenia 2015 (3), Andorra 2016 (4), Faroe Islands 2017 (3), Spain 2018 (3), Switzerland 2019 (3), Lithuania Sep 2019 (4), Lithuania Nov 2019 (3), Luxembourg 2021 (3). Ten in total.

### Honours (Portugal), with his part in each final
| Title | Final | His part | Source |
|---|---|---|---|
| UEFA EURO 2016 | 10 Jul 2016, Portugal 1–0 France (aet), Saint-Denis | started; off injured at 25' | UEFA lineup + substitution event |
| UEFA Nations League 2019 | 9 Jun 2019, Portugal 1–0 Netherlands, Porto | started; full match | UEFA lineup |
| UEFA Nations League 2025 | 8 Jun 2025, Portugal 2–2 Spain (5–3 pens), Munich | started; scored the 61' equaliser; off at 88' | UEFA lineup, UEFA article, DFB data centre, Al Jazeera |

## 2. How the data was checked

1. **Wikipedia**, "List of international goals scored by Cristiano Ronaldo", pinned at revision 1385409656 (13 Nov 2026), SHA-256 `46b14a86…8fad`. Parsed to one row per goal (146), plus the yearly appearances table.
2. **UEFA match data** (`match.uefa.com/v5`): every senior Portugal match in four competitions:
   - European Championship, including qualifiers
   - FIFA World Cup, including UEFA-zone qualifiers
   - Nations League
   - friendlies

   That is 318 matches, 297 of them finished from his debut onwards. For each one: the official goal events, starting lineup, bench and substitutions. Every raw response is hashed (`docs/research/portugal/*manifest.json`).
3. **UEFA.com article**, "Cristiano Ronaldo's 146 international goals" (27 Sep 2026): minute, method and assist for every goal.
4. **Three-way reconciliation** (`scripts/portugal-reconcile.mjs`): goal counts agree in all 96 scoring matches. The differences are listed in section 4.

Derived files are in `docs/research/portugal/`:
- `goals-reconciled.json`: 146 goals
- `uefa-appearances.json`: 297 matches with his role (started, substitute, unused or not in squad, plus minutes on and off)
- `years.json`
- the scripts

## 3. Matches UEFA's data doesn't cover (5 caps, 2 goals)
| Match | Why missing | Other sources | Proposed status |
|---|---|---|---|
| 10 Aug 2011, Portugal 5–0 Luxembourg, friendly (goal 43', free kick) | UEFA's data wrongly marks this match "CANCELED" with no score | UEFA.com article (goal 27), Wikipedia, FOX Sports report, Sky Sports match page | cross-checked |
| 18 Jun 2017, Portugal–Mexico, Confederations Cup | FIFA event, not in UEFA's data | Wikipedia; FIFA match report still to be read | single until the FIFA report is read |
| 21 Jun 2017, Russia 0–1 Portugal (goal 8', header) | as above | UEFA.com article (goal 74), Wikipedia | cross-checked |
| 24 Jun 2017, New Zealand 0–4 Portugal (goal 33', penalty) | as above | UEFA.com article (goal 75), Wikipedia | cross-checked |
| 28 Jun 2017, Portugal 0–0 Chile (Chile won 3–0 on pens), semi-final | as above | Wikipedia; press reports. He then left the squad, so he missed the third-place match of 2 Jul (CBS Sports, World Soccer Talk). | single until the FIFA report is read |

## 4. Differences found (no data changed; proposals for approval)
**Penalties: Wikipedia is wrong on 3 goals.** Proposal: follow UEFA, record the correction, and keep the evidence.
- **#53, Armenia (a), 13 Jun 2015, 29':** UEFA article and UEFA events both say penalty; Wikipedia has no penalty mark. Mark it a penalty.
- **#114, Luxembourg (h), 12 Oct 2021, 13':** UEFA article and UEFA events both say penalty; Wikipedia has no mark. Mark it a penalty.
- **#116, Switzerland (h), 5 Jun 2022, 35':** UEFA article and UEFA events both say open play (assist Diogo Jota); Wikipedia marks it a penalty. Remove the penalty mark.
- **#12, Iran (WC 2006), and #22, Finland (2009):** UEFA's event data doesn't mark them as penalties, but the UEFA article and Wikipedia both do. Keep them as penalties.

**Minutes: 11 goals differ by 1–3 minutes (corrected from 10 on 19 Nov 2026: #22 was first listed only under penalties)** between UEFA's event data and UEFA's article:
- #3, #5, #7, #8, #22, #26, #37 and #78: 1 minute apart
- #11: 84' or 86'
- #29: 82' or 85'
- #100: 45' or 45+1'

Proposal: show them as disputed minutes, the same way as the club archive's 28 minute disputes, without choosing one.

**Dates:** UEFA's kick-off dates are UTC. Evening kick-offs in North America at the 2026 World Cup fall on the next UTC day. For example, Croatia played on 2 Jul local time, which UEFA lists as 3 Jul. Proposal: use local match dates, taken from Wikipedia and the match reports, and check each 2026 World Cup date when building the dataset.

## 5. Proposed featured matches for the room (12 matches, 22 goals; first written as 21, corrected 20 Nov 2026)
Every goal is cross-checked as in section 1. **Videos are not searched yet.** After you approve this list, they go through the usual pipeline: playback check, frame-by-frame confirmation of each goal, and a report to you. A goal without a verified video keeps its place, just without a player.

| # | Match | Goals | Why |
|---|---|---|---|
| 1 | Portugal 1–2 Greece, EURO 2004 opener, 12 Jun 2004 | 90+3' header | His first international goal |
| 2 | Portugal 2–1 Netherlands, EURO 2004 semi, 30 Jun 2004 | 26' header | Sent Portugal to a home EURO final |
| 3 | Northern Ireland 2–4 Portugal, 6 Sep 2013 | 68', 77', 83' FK | His first international hat-trick |
| 4 | Sweden 2–3 Portugal, WC play-off, 19 Nov 2013 | 50', 77', 79' | Hat-trick that qualified Portugal for Brazil 2014 |
| 5 | Hungary 3–3 Portugal, EURO 2016, 22 Jun 2016 | 50', 62' header | Kept the eventual champions in the tournament |
| 6 | Portugal 2–0 Wales, EURO 2016 semi, 6 Jul 2016 | 50' header | Into the final they won |
| 7 | Portugal 3–3 Spain, World Cup 2018, 15 Jun 2018 | 4' pen, 44', 88' FK | World Cup hat-trick, finished with a free kick |
| 8 | Portugal 3–1 Switzerland, Nations League semi, 5 Jun 2019 | 25' FK, 88', 90' | Hat-trick into the first Nations League final, which they won |
| 9 | Portugal 2–1 Rep. of Ireland, 1 Sep 2021 | 89', 90+6' (headers) | Goals 110 and 111: passed Ali Daei's men's record of 109. The record claim needs one more source before it's used. |
| 10 | Portugal 3–2 Ghana, World Cup 2022, 24 Nov 2022 (the UEFA.com article prints 22/11/22, a slip on that page; Wikipedia and UEFA match data give 24 Nov) | 65' pen | Scoring at a fifth World Cup. The "first player to do it" claim needs a source. |
| 11 | Portugal 2–2 Spain (5–3 pens), Nations League final, 8 Jun 2025 | 61' | Equaliser in a final Portugal won |
| 12 | Portugal 2–1 Croatia, World Cup 2026 round of 32, 2 Jul 2026 | 68' pen | Goal 146, his last for Portugal. FOX Sports says it was his first World Cup knockout goal; a second source is needed. |

The EURO 2016 final (no goal; injured at 25') appears on the honours display, not the match wall.

## 6. The complete archive
All 96 scoring matches (146 goals) go into the match-wall archive, as at the clubs. Each match carries:
- competition, with friendlies clearly labelled "Friendly"
- result, venue, and minute(s), with disputed minutes shown both ways
- method (penalty or free kick)
- evidence status

The full list of 234 appearances (started or substitute, minutes on and off) is kept as research data. It also backs the competitive and friendly totals. Showing all 234 appearances in the room is optional.

## 7. Schema and process changes needed (at build time)
- `career.ts`:
  - a national-team chapter type
  - match category `competitive` | `friendly`
  - no `asOf`, because the record is closed
- Sources added for:
  - UEFA match data
  - the UEFA.com article
  - the Wikipedia revision
  - ESPN and AP (retirement)
  - FOX, Sky, CBS and others where used
- `match-archive.ts`: a Portugal JSON file generated from `goals-reconciled.json` once you approve the section 4 decisions; the validators extended to the friendly label.
- Spec amendment A-004 text: `docs/spec-amendments.md` (to be added with the build).

## 8. Decisions for the owner
1. Penalty corrections #53, #114 and #116: follow UEFA?
2. The one-to-three-minute differences (11): show as disputed minutes?
3. The 12 featured matches: approve, or swap any?
4. The 234-appearance list: research only, or also browsable in the room?
