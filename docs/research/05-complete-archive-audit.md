# Complete scoring-match archive — Stage A data audit

**Status:** for owner review (2026-11-18). **Data only.** No interface, app data, commit or push. Plan and decisions: `docs/research/04-complete-match-archive-plan.md` (owner decisions of 2026-11-18).
**Full match lists (generated, every match and goal):**
- `docs/research/archive/manchester-united.md`
- `docs/research/archive/real-madrid.md`
- `docs/research/archive/juventus.md`
- `docs/research/archive/al-nassr.md`

Machine-readable copies are in `docs/research/archive/data/*.json`. Sporting CP is already complete in the career record (4 matches, 5 goals) and is unchanged.

---

## 1. Result

| Club | Matches he scored in | His goals | Record (career table) | Cross-checked matches | Single source | Minute disagreements |
|---|---|---|---|---|---|---|
| Sporting CP | 4 | 5 | 5 | (existing record) | — | — |
| Manchester United | **111** | **145** | 145 ✓ | 94 | 17 | 18 goals |
| Real Madrid | **274** | **450** | 450 ✓ (451 with the disputed goal) | 67 | 207 | 10 goals |
| Juventus | **75** | **101** | 101 ✓ | 10 | 65 | 0 |
| Al Nassr | **101** | **137** | 138 ✗ (see §4.1) | 0 | 101 | 0 |
| **Total** | **565** | **838** | 839 | 171 | 390 | 28 goals |

- **All 20 matches on today's walls are in the archive** (marked ★ in the lists). Their curated facts, sources, statuses and videos stay as they are; where a featured match already shows a disagreement (e.g. the 48' / 35' / 34' minute of his first Real Madrid goal), the existing curated fact takes precedence over the archive row.
- Every club, season and competition total reconciles with the record, except Al Nassr's current season (§4.1).

## 2. Sources

| Source | Covers | Lineage group (A-002) | What was read |
|---|---|---|---|
| **UEFA match data** (match.uefa.com, the competition organiser) | Every UEFA Champions League (incl. qualifying), UEFA Cup/Europa League and UEFA Super Cup match, 2002–03 to 2022–23, with goal events (scorer id 63706, minute, penalty) | `org:uefa` (official) | 170 raw listings, each saved with SHA-256 and read time |
| **Premier League data** (the league's own data service) | All 8 United Premier League seasons: per-season official totals for player 2522 and every United fixture's goal events | `org:premier-league` (official) | 321 raw files (season list, 8 season stats, 8 fixture lists, 304 fixtures), each with SHA-256 |
| **Wikipedia club season pages** (26 pages) | Every competitive match of each club season, with scorers and minutes | `unknown-secondary` | Raw wikitext at the revisions below (pinned `oldid` links in each match's sources) |

Wikipedia revisions used (pinned; read 2026-11-18):

| Page file | Revision | Revision date | SHA-256 |
|---|---|---|---|
| manchester-united-2003–04 | 1367300187 | 2026-08-02 | `65345f5fa1e624aa…` |
| manchester-united-2004–05 | 1366449822 | 2026-07-28 | `3d31fdb3f87befee…` |
| manchester-united-2005–06 | 1366449827 | 2026-07-28 | `0816d14bd1434063…` |
| manchester-united-2006–07 | 1374669330 | 2026-09-13 | `61eea117f870de63…` |
| manchester-united-2007–08 | 1370468096 | 2026-08-21 | `63bcded6b36cc3b9…` |
| manchester-united-2008–09 | 1368059680 | 2026-08-06 | `041451676af19a22…` |
| manchester-united-2021–22 | 1376280507 | 2026-09-23 | `6307b8731e5edd82…` |
| manchester-united-2022–23 | 1377002633 | 2026-09-27 | `b2322a8d76ef120a…` |
| real-madrid-2009–10 | 1386094664 | 2026-11-16 | `d98db2cd0d81c543…` |
| real-madrid-2010–11 | 1385251547 | 2026-11-12 | `e065693d0ed8d357…` |
| real-madrid-2011–12 | 1385342225 | 2026-11-12 | `0cd48792d96ff9af…` |
| real-madrid-2012–13 | 1384572747 | 2026-11-08 | `c6b64bd98d153f2d…` |
| real-madrid-2013–14 | 1383751798 | 2026-11-04 | `a426f4f7cc77ea5f…` |
| real-madrid-2014–15 | 1376277368 | 2026-09-23 | `a70a1b213a8eb323…` |
| real-madrid-2015–16 | 1376278386 | 2026-09-23 | `9246123d5fe0b0ae…` |
| real-madrid-2016–17 | 1382705375 | 2026-10-29 | `b731ab32c868a081…` |
| real-madrid-2017–18 | 1385347040 | 2026-11-12 | `ee86bbe542cef9db…` |
| juventus-2018–19 | 1374510829 | 2026-09-12 | `e4fae493baee6294…` |
| juventus-2019–20 | 1375307848 | 2026-09-17 | `77d202b0a1225c75…` |
| juventus-2020–21 | 1384575798 | 2026-11-08 | `da9e55148908fae2…` |
| juventus-2021–22 | 1376270249 | 2026-09-23 | `256f418cdc5fbc0e…` |
| al-nassr-2022–23 | 1384889550 | 2026-11-10 | `bb568e9f6812335a…` |
| al-nassr-2023–24 | 1385008326 | 2026-11-11 | `6abae208857a6b50…` |
| al-nassr-2024–25 | 1385009154 | 2026-11-11 | `5403df252e39e5c8…` |
| al-nassr-2025–26 | 1380375752 | 2026-10-15 | `980f5926d5018a5e…` |
| al-nassr-2026–27 | 1386289150 | 2026-11-17 | `7e15469afb99ecd3…` |

Not usable from this machine: Transfermarkt, worldfootball.net, FBref, zerozero, BDFutbol (blocked, 402/403); laliga.com's data service (no response). The Premier League's service refused a request carrying a browser-style origin header; that was not pursued, and the plain public requests were used.

## 3. Method

1. **Extraction by script, not by hand.** The season pages' match boxes and results tables were parsed for his goals (goal templates with minutes and penalty notes). Pre-season, friendlies, tours and testimonials are excluded by section. Missed penalties (`{{penmiss}}`), shoot-out kicks and his one own goal are not counted as goals.
2. **Official cross-check, match by match.** Every Premier League and UEFA match was compared with the competition organiser's own goal events: 171 matches agree on the number of his goals, none differ, and neither side has a match the other lacks.
3. **Totals.** For each club, season and competition, the extracted goals were added up and compared with:
   - the record in `src/content/career.ts` (Wikipedia's career table: same lineage, so this checks the extraction, not the facts);
   - the official totals where they exist: Premier League season totals (4, 5, 9, 17, 31, 18, 18, 1 = **103**, all equal) and UEFA per match.
4. **Status per match** (the existing rules; copies are never independent):
   - **Cross-checked**: an official source (Premier League or UEFA) and Wikipedia agree on his goals in that match.
   - **Single source**: Wikipedia only. This applies to La Liga, Serie A, the Saudi league, all domestic cups and super cups, the Club World Cup, and AFC and Arab competitions.
   - **Research ongoing**: a disagreement, shown with both values.
5. **Minutes per goal**: cross-checked when both sources give the same minute, otherwise "Research ongoing" with both values shown; Wikipedia-only minutes are single source.

## 4. Discrepancies and uncertain records

### 4.1 Al Nassr 2026–27 (current season): 8 or 9 goals — research ongoing
- **The season page** (revision of 17 Nov 2026) lists 8 goals: 7 league + 1 AFC Champions League. It also states "season topscorer: Cristiano Ronaldo (8)".
- **Our record** (the career table, as of 29 Oct 2026) says 9; its league row says 110 Al Nassr league goals, against the 109 found.
- Both are Wikipedia, so neither settles it. The archive shows the 8 matched goals with an "as of 17 Nov 2026" date, and the season total is flagged "Research ongoing: 8 (season page) v 9 (career table)" until an official Saudi Pro League or AFC page can be read.
- The season continues, so this archive will need batch updates.

**Investigation (2026-11-18): the missing goal is identified. Resolved the same day on the Saudi Pro League's own match record (own goal by Andrei Girotto) with the owner's approval: see `docs/research/06-evidence-batch-01-al-nassr.md`. The history below is kept as recorded.**

- **The goal:** Al Faisaly 1–3 Al Nassr, Saudi Pro League matchday 11, 23 Oct 2026. The 49th-minute goal made it 2–0: a João Félix free kick that deflected in off Al Faisaly defender Andrei Girotto.
- **What the sources say:**
  - **The Saudi Pro League credits Ronaldo** (his 982nd career goal), according to ESPN, 23 Oct 2026 (`espn-al-faisaly-2026`).
  - **Opta**, ESPN's stats provider, records it as an own goal (same report).
  - **Wikipedia's season page** records it as an own goal by Girotto (49').
- **Why the counts differ:** the career table evidently counts the goal, giving 9 (110 league goals); the season page does not, giving 8 (109).
- **Status:** "Research ongoing" in the archive, as its own match with both attributions, and **not counted** in the confirmed 137. The season note names this goal.
- **What would settle it:** the league's own match record. So far the league's credit is known only through ESPN's report.
- **Other gaps on the season page, which do not affect the count up to 29 Oct:**
  - League matchday 9 (between 12 Sep and 9 Oct) and matchday 13 have no match entry.
  - The third AFC Champions League match also has no entry.
  - A search found no report of a Ronaldo goal in matchday 9. These matches are to be checked in the next evidence batch.

### 4.2 Disputed attribution: Real Sociedad 1–2 Real Madrid, 19 Sep 2010
Already in the record: Marca credits Ronaldo, while La Liga, UEFA and Wikipedia credit Pepe (74'). The archive lists the match as **Research ongoing, not counted in the 450**, with both attributions. (The record's note dates it 18 Sep 2010; the season page has 19 Sep 2010. The match date should be checked before it is published.)

### 4.3 His own goal: Granada 1–0 Real Madrid, 2 Feb 2013 (22')
Credited to the opponent; **excluded** (not a goal for his team).

### 4.4 United's Champions League: 21 or 22 goals
Not a conflict: the record's 21 counts the group stage onwards (UEFA's convention). The archive includes the qualifying-round goal against Debrecen (9 Aug 2005), giving 22, which the record's own note already states.

### 4.5 Goal minutes (28 goals)
Official data and Wikipedia differ by one minute (or on stoppage-time notation, e.g. 90' v 90+4') for 18 United and 10 Real Madrid goals. The Premier League's older data stores whole minutes, so this is a convention difference between sources, but per the evidence rules each is shown as a disagreement with both values, not resolved silently. Full list in §6.

### 4.6 Limitations (stated plainly)
- **390 matches (69%) rest on Wikipedia alone.** Independent per-match data for La Liga, Serie A, the Saudi league and the cups could not be read from here. The "Single source" label says so on each match.
- **Juventus and Al Nassr** competitions outside UEFA have no official cross-check yet. Al Nassr has none at all.
- **Scores** come from the season pages (cross-checked only where the official data was read: Premier League and UEFA). Extra time and shoot-outs are recorded where the page records them.
- **Opponent names** follow the season pages (e.g. "Al-Hilal", "Internazionale") and will be normalised for display in stage B.

## 5. What happens next (after your review)

- **Stage B (interface)** only on your approval. It extends the existing match pages and the match-wall panel with this list.
- **Stage C (videos)**: a search for a playable embed for every goal, with coverage reported per club.
- **Improving the evidence (optional):** try readable official match pages for La Liga, Serie A, the Saudi league and the AFC to raise "Single source" matches to "Cross-checked". This is slower, and each would be checked page by page.

## 6. Tables: goals (matches) by season and competition

(Generated from the same data as the lists.)

### Manchester United

| Season | Premier League | FA Cup | UEFA Champions League | League Cup | FIFA Club World Cup | UEFA Europa League | Matches | Goals |
|---|---|---|---|---|---|---|---|---|
| 2003–04 | 4 (4) | 2 (2) | — | — | — | — | 6 | 6 |
| 2004–05 | 5 (4) | 4 (4) | — | — | — | — | 8 | 9 |
| 2005–06 | 9 (6) | — | 1 (1) | 2 (2) | — | — | 9 | 12 |
| 2006–07 | 17 (14) | 3 (3) | 3 (2) | — | — | — | 19 | 23 |
| 2007–08 | 31 (21) | 3 (2) | 8 (7) | — | — | — | 30 | 42 |
| 2008–09 | 18 (12) | 1 (1) | 4 (3) | 2 (2) | 1 (1) | — | 19 | 26 |
| 2021–22 | 18 (12) | — | 6 (5) | — | — | — | 17 | 24 |
| 2022–23 | 1 (1) | — | — | — | — | 2 (2) | 3 | 3 |
| **Total** | **103** | **13** | **22** | **4** | **1** | **2** | **111** | **145** |

### Real Madrid

| Season | La Liga | UEFA Champions League | Copa del Rey | Supercopa de España | UEFA Super Cup | FIFA Club World Cup | Matches | Goals |
|---|---|---|---|---|---|---|---|---|
| 2009–10 | 26 (19) | 7 (4) | — | — | — | — | 23 | 33 |
| 2010–11 | 40 (18) | 6 (5) | 7 (5) | — | — | — | 28 | 53 |
| 2011–12 | 46 (27) | 10 (6) | 3 (3) | 1 (1) | — | — | 37 | 60 |
| 2012–13 | 34 (20) | 12 (9) | 7 (4) | 2 (2) | — | — | 35 | 55 |
| 2013–14 | 31 (22) | 17 (10) | 3 (2) | — | — | — | 34 | 51 |
| 2014–15 | 48 (25) | 10 (9) | 1 (1) | — | 2 (1) | — | 36 | 61 |
| 2015–16 | 35 (20) | 16 (7) | — | — | — | — | 27 | 51 |
| 2016–17 | 25 (17) | 12 (6) | 1 (1) | — | — | 4 (2) | 26 | 42 |
| 2017–18 | 26 (15) | 15 (10) | — | 1 (1) | — | 2 (2) | 28 | 44 |
| **Total** | **311** | **105** | **22** | **4** | **2** | **6** | **274** | **450** |

### Juventus

| Season | Serie A | UEFA Champions League | Supercoppa Italiana | Coppa Italia | Matches | Goals |
|---|---|---|---|---|---|---|
| 2018–19 | 21 (17) | 6 (4) | 1 (1) | — | 22 | 28 |
| 2019–20 | 31 (24) | 4 (3) | — | 2 (2) | 29 | 37 |
| 2020–21 | 29 (19) | 4 (3) | 1 (1) | 2 (1) | 24 | 36 |
| **Total** | **81** | **14** | **2** | **4** | **75** | **101** |

### Al Nassr

| Season | Saudi Pro League | Arab Club Champions Cup | AFC Champions League | King's Cup | Saudi Super Cup | Matches | Goals |
|---|---|---|---|---|---|---|---|
| 2022–23 | 14 (8) | — | — | — | — | 8 | 14 |
| 2023–24 | 35 (22) | 6 (5) | 6 (5) | 3 (2) | — | 34 | 50 |
| 2024–25 | 25 (21) | — | 8 (6) | — | 2 (2) | 29 | 35 |
| 2025–26 | 28 (22) | — | 1 (1) | — | 1 (1) | 24 | 30 |
| 2026–27 | 7 (5) | — | 1 (1) | — | — | 6 | 8 |
| **Total** | **109** | **6** | **16** | **3** | **3** | **101** | **137** |

### Minute disagreements (official data v Wikipedia)

| Club | Date | Match | Wikipedia | Official |
|---|---|---|---|---|
| Manchester United | 2005-10-29 | Middlesbrough 4–1 Manchester United | 90' | 90+4' (Premier League) |
| Manchester United | 2006-02-11 | Portsmouth 1–3 Manchester United | 45' | 45+1' (Premier League) |
| Manchester United | 2006-03-06 | Wigan Athletic 1–2 Manchester United | 74' | 73' (Premier League) |
| Manchester United | 2006-12-26 | Manchester United 3–1 Wigan Athletic | 51' | 50' (Premier League) |
| Manchester United | 2006-12-30 | Manchester United 3–2 Reading | 59' | 58' (Premier League) |
| Manchester United | 2007-09-29 | Birmingham City 0–1 Manchester United | 52' | 51' (Premier League) |
| Manchester United | 2007-10-06 | Manchester United 4–0 Wigan Athletic | 58' | 59' (Premier League) |
| Manchester United | 2007-11-03 | Arsenal 2–2 Manchester United | 81' | 82' (Premier League) |
| Manchester United | 2007-11-11 | Manchester United 2–0 Blackburn Rovers | 34' | 33' (Premier League) |
| Manchester United | 2007-12-26 | Sunderland 0–4 Manchester United | 45' | 45+2' (Premier League) |
| Manchester United | 2008-01-19 | Reading 0–2 Manchester United | 90' | 90+3' (Premier League) |
| Manchester United | 2008-01-30 | Manchester United 2–0 Portsmouth | 12' | 13' (Premier League) |
| Manchester United | 2008-03-29 | Manchester United 4–0 Aston Villa | 16' | 17' (Premier League) |
| Manchester United | 2008-05-21 | Manchester United 1–1 Chelsea | 25' | 26' (UEFA) |
| Manchester United | 2009-04-05 | Manchester United 3–2 Aston Villa | 13' | 14' (Premier League) |
| Manchester United | 2009-04-05 | Manchester United 3–2 Aston Villa | 81' | 80' (Premier League) |
| Manchester United | 2009-04-25 | Manchester United 5–2 Tottenham Hotspur | 56' | 57' (Premier League) |
| Manchester United | 2009-05-10 | Manchester United 2–0 Manchester City | 17' | 18' (Premier League) |
| Real Madrid | 2010-11-23 | Ajax 0–4 Real Madrid | 69' | 70' (UEFA) |
| Real Madrid | 2013-04-09 | Galatasaray 3–2 Real Madrid | 8' | 7' (UEFA) |
| Real Madrid | 2014-03-18 | Real Madrid 3–1 Schalke 04 | 74' | 73' (UEFA) |
| Real Madrid | 2014-09-16 | Real Madrid 5–1 Basel | 32' | 31' (UEFA) |
| Real Madrid | 2014-10-01 | Ludogorets Razgrad 1–2 Real Madrid | 23' | 24' (UEFA) |
| Real Madrid | 2014-10-22 | Liverpool 0–3 Real Madrid | 22' | 23' (UEFA) |
| Real Madrid | 2014-11-26 | Basel 0–1 Real Madrid | 34' | 35' (UEFA) |
| Real Madrid | 2014-12-09 | Real Madrid 4–0 Ludogorets Razgrad | 21' | 20' (UEFA) |
| Real Madrid | 2015-02-18 | Schalke 04 0–2 Real Madrid | 27' | 26' (UEFA) |
| Real Madrid | 2017-09-26 | Borussia Dortmund 1–3 Real Madrid | 49' | 50' (UEFA) |
