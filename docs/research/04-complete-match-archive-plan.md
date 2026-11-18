# Complete match archive — audit and implementation plan

**Status:** for owner review (2026-11-18). **Nothing is implemented.** No data, UI, commit or push until approved.
**Requirement (owner, 2026-11-18):** extend, do not replace. Keep every selected match; add every other match in which Ronaldo scored, for all five clubs; same match display and video player; all his goals shown on each match; videos where a playable one exists, the match shown without one otherwise; the match-wall design and room identity preserved.

---

## 1. Audit of the current data

Season goal totals come from the career record (Wikipedia career table, as of 29 Oct 2026, single source; Manchester United's and the Premier League's totals are cross-checked).

### Summary

| Club | Goals (record) | Scoring matches shown now | Goals they cover | Goals missing |
|---|---|---|---|---|
| Sporting CP | 5 | 4 (complete) | 5 | **0** |
| Manchester United | 145 | 8 | 14 | **131** |
| Real Madrid | 450 (451 disputed) | 8 | 15 | **435** |
| Juventus | 101 | 0 (room not built) | 0 | **101** |
| Al Nassr | 138 (as of 29 Oct 2026, ongoing) | 0 (room not built) | 0 | **138+** |
| **Total** | **839+** | **20** | **34** | **805+** |

### By season (goals in the record → goals already shown → missing)

| Club | Season | Record | Shown | Missing |
|---|---|---|---|---|
| Sporting CP | 2002–03 | 5 | 5 | 0 |
| Manchester United | 2003–04 | 6 | 2 | 4 |
| | 2004–05 | 9 | 0 | 9 |
| | 2005–06 | 12 | 0 | 12 |
| | 2006–07 | 23 | 0 | 23 |
| | 2007–08 | 42 | 4 | 38 |
| | 2008–09 | 26 | 3 | 23 |
| | 2021–22 | 24 | 5 | 19 |
| | 2022–23 | 3 | 0 | 3 |
| Real Madrid | 2009–10 | 33 | 1 | 32 |
| | 2010–11 | 53 | 1 | 52 |
| | 2011–12 | 60 | 1 | 59 |
| | 2012–13 | 55 | 0 | 55 |
| | 2013–14 | 51 | 1 | 50 |
| | 2014–15 | 61 | 0 | 61 |
| | 2015–16 | 51 | 7 | 44 |
| | 2016–17 | 42 | 2 | 40 |
| | 2017–18 | 44 | 2 | 42 |
| Juventus | 2018–19 | 28 | 0 | 28 |
| | 2019–20 | 37 | 0 | 37 |
| | 2020–21 | 36 | 0 | 36 |
| | 2021–22 | 0 | 0 | 0 |
| Al Nassr | 2022–23 | 14 | 0 | 14 |
| | 2023–24 | 50 | 0 | 50 |
| | 2024–25 | 35 | 0 | 35 |
| | 2025–26 | 30 | 0 | 30 |
| | 2026–27 | 9 (as of 29 Oct 2026) | 0 | 9+ |

The **exact list of missing matches** (date, opponent, competition, his goals and minutes) is the first output of implementation step A below. It cannot be listed honestly before the sources are extracted and reconciled. The season gaps above are exact against the record; the match count will be roughly 550–650 matches, as he often scored more than once.

## 2. How the complete list will be obtained

Tested on 2026-11-18 from this machine:

| Source | Covers | Class | Access |
|---|---|---|---|
| **UEFA match data** (match.uefa.com) | Every UEFA club match: Champions League (incl. qualifying), UEFA Cup / Europa League, UEFA Super Cup. Lists matches per competition and season with **goal events** (scorer, minute, type). | Competition organiser (official) | Readable programmatically; already used for Sporting 2002–03 |
| **Premier League data** (the league's own data service) | Every Premier League match and goal | Competition organiser (official) | Readable programmatically; confirms 236 appearances and 103 goals for player 2522 |
| **Wikipedia season pages** (one per club season) | Every competitive match of the club with scorers and minutes: domestic leagues, cups, super cups, Club World Cup, Saudi and Asian competitions | Unknown lineage (A-002 shared group) | Readable through the page reader, in parts; the raw-data API times out from this machine |
| mufcinfo.com | Every Manchester United match | Unknown lineage (same shared group) | Readable in parts |
| A Bola / O Jogo (Arquivo.pt), UEFA | Sporting CP | Contemporary press, official | Done (complete) |
| Club and league sites (laliga.com, juventus.com, spl.com.sa, manutd.com) | Spot checks | Official | Mostly rendered in the browser; individual pages where readable |
| Transfermarkt, worldfootball.net, FBref, zerozero, BDFutbol | — | — | Blocked (402/403) |

**Extraction:** scripts, not hand copying. Each source's raw response is saved with its SHA-256 and read date (as for the 2002 Arquivo.pt captures), so every figure can be traced and re-checked.

**Verification per match:**
- **Cross-checked** when two independent groups agree: UEFA or the Premier League (official) plus Wikipedia/mufcinfo (unknown lineage). This will cover all Premier League and UEFA matches, about 45% of the goals.
- **Single source** otherwise: La Liga, Serie A, Saudi Pro League and the cups rest on the season pages alone unless a readable official or contemporary page is found. They are labelled honestly, never "cross-checked".
- **Reconciliation:** for every club, season and competition, the goals extracted must add up to the totals already in the record (official totals where we have them: Premier League 103; UEFA per club). A season that does not add up is flagged "Research ongoing" with both counts, never silently corrected.

## 3. How disagreements are handled

Exactly as today: every disagreeing value is shown with its own sources and the fact is "Research ongoing". Expected cases:
- **Goal minutes** (as already seen: 48' / 35' / 34' for his first Real Madrid goal).
- **Attribution** (the Real Sociedad goal of 18 Sep 2010: Marca credits Ronaldo; La Liga and UEFA credit Pepe). Such a goal is listed with both attributions, and the match is included because one source credits him (the pilot-universe rule from M1).
- **Own goals** are never counted as his. **Friendlies, pre-season and B-team matches** are excluded.
- **Penalty shoot-outs** are not goals.
- **Al Nassr** is ongoing: its archive carries an "as of" date and is updated in batches.

## 4. Data model (reusing what exists)

- Every scoring match is a `Moment` with `page: true`, exactly like the current walls, so it opens on the same match display with the same player.
- The current curated matches gain a `featured: true` flag; they stay on the physical wall unchanged.
- One small addition: `goals?: Goal[]` on a match, one entry per goal, each with `minute` (a `Fact`), optional `kind` (penalty, header, free-kick, own-goal attribution note) and optional `video` (an existing `GoalVideo`). The match display lists every goal; the existing chip buttons switch between the goals that have a video.
- The archive (about 600 matches) lives in generated data files per club, `src/content/archive/<club>.ts`, produced by the extraction scripts and validated by the existing `validateCareer` (sources registered, statuses supported, reconciliation passing). The build fails on a bad record, as today.

## 5. UI (extending, not replacing)

- **The physical match wall is unchanged:** the same 4–8 featured tickets, design and room identity.
- **The archive opens from the match wall's panel:** below the featured tickets, a **"Every match he scored in"** section with **season tabs** and a **competition filter** (league, cups, Europe, other), listing each match (date, opponent, score, his goals). Each row is a link to `/matches/<slug>`, so it uses the same match display, URL, Back/Forward and keyboard behaviour.
- **The match display** lists all his goals in that match (minute, kind, status, sources). Goals with a playable video get the existing play buttons on the TV. Matches without a video show a short "No playable video found" line, and nothing else changes.
- **The readable (no-JS) layout** gets the same archive as plain lists and links.
- Each room's panel keeps its existing look; the archive uses the shared panel styles.
- About 600 new static match pages; build time grows (measured in the performance stage).

## 6. Goal videos (separate from evidence, as now)

- The same policy: embedded, never re-hosted; credit from YouTube's oEmbed; each upload checked to **play when embedded** before use; never evidence.
- Search order per match: official channels (club, league, UEFA, broadcasters), then reputable compilations, then fan uploads.
- Done in batches after the data, featured matches first, then by season. Coverage per club is reported, for example "Real Madrid: 312 of 450 goals have a playable video".
- Expect gaps: many official uploads refuse embedding, and some matches have no upload at all. Those matches stay listed with their facts.

## 7. Implementation stages (each reported before the next)

| Stage | What | Output for your review |
|---|---|---|
| **A. Data** | Extract and reconcile every scoring match, club by club: Manchester United, Real Madrid, Juventus, Al Nassr (Sporting is complete). | Per club: the full match list, statuses, reconciliation results, every disagreement. |
| **B. UI** | Archive section in the match-wall panel; goal lists on the match display; static pages; tests. | Working archive for the built rooms. |
| **C. Videos** | Video search and embed checks in batches. | Coverage report per club. |

Juventus and Al Nassr: their data can be prepared in stage A, but their archive can only appear once their rooms exist (designs in `docs/m2/09` await approval).

## 8. Decisions needed from you

1. **Archive navigation:** inside the match wall's panel with season and competition filters (recommended, no new 3D object), or a separate "Match archive" station (a new physical object in each room)?
2. **Juventus and Al Nassr:** approve their room designs so their archives have a home, or prepare their data now and display it later?
3. **Video scope:** search every match, or featured matches plus a first batch per season, extended later?
4. **Single-source labelling:** accept that most domestic-league and cup goals (La Liga, Serie A, Saudi league, cups) will show "Single source" until an official or contemporary source can be read for them?
