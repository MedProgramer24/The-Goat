# M1 Source Access Spike — Sporting CP 2002–03

Status: **Day 1 findings for owner review** (2026-11-14).

This is **not data.** Every value below is a *discovery lead*: what a source says, recorded so it can be verified later. Nothing here has been entered into the dataset. Search-engine summaries contradicted themselves and were discarded. Only verbatim page text, read through the fetch tool, is recorded here.

## 1. Access results

"Fetcher" means the automated fetch tool Claude uses. A block on the fetcher does **not** mean the site is unavailable to a person using a normal browser.

| Source | Spec class (V8.1) | Fetcher access | What it offers for 2002–03 |
|---|---|---|---|
| UEFA.com match reports and news (2002 and 2017) | `official_record` (UEFA organised UEFA competitions) | ✅ Server-rendered text loads | Scores and narrative reports. A 2017 retrospective says Ronaldo came on for Toñito "with nearly an hour gone" vs Inter, 14 Aug 2002. No structured goal events in the text. |
| UEFA.com match centre pages | `official_record` | ⚠️ Page shell only; data is rendered by JavaScript | Nothing readable. `match.uefa.com/v5/matches?matchId=70011` returns JSON with the score and `"lineupStatus":"AVAILABLE"`, but no line-up content. |
| Liga Portugal (ligaportugal.pt) | `official_record` (LPFP) | ✅ Site loads | **No 2002–03 match archive found** on the linked pages |
| FPF (fpf.pt, resultados.fpf.pt) | `official_record` (FPF) | ❌ HTTP 403 | Unknown |
| Sporting CP (sporting.pt) | `club_official` | ✅ Homepage loads | No historical archive visible. Deeper pages not checked. |
| RSSSF `tablesp/port03.html` | `reference_secondary`, lineage `unknown_origin` | ✅ Read in full | League: every round, with scorers and minutes; `pen` and `og` marked inline, no legend. Cup: results only, **no scorers** for Sporting's cup matches. No Supertaça section. Last updated 6 Feb 2008. |
| RSSSF `ec/ec200203.html` | `reference_secondary`, `unknown_origin` | ✅ Partly verbatim | UEFA results; scorers for the Partizan tie |
| Wikipedia, "2002–03 Sporting CP season" (oldid 1323738848) | `reference_secondary`, lineage `derived`/`unknown_origin` | ✅ Read in full | Every competition, with scorers and minutes; pen and o.g. marked. Cites ForaDeJogo and BDFutbol for its tables. Its player statistics table **leaves out the Taça and the Supertaça**. |
| zerozero.pt | `reference_secondary` | ❌ HTTP 403 | Unknown |
| ForaDeJogo.net | `reference_secondary` | ❌ TLS certificate error | Unknown |
| BDFutbol | `reference_secondary` | ❌ HTTP 403 | Unknown |
| futdados.com | `reference_secondary`, `unknown_origin` | ✅ | Season totals only. No per-match data, no sources named. |
| Record, "Ronaldo despontou no Sporting…" (8 Nov 2019) | `reference_secondary` (more than 30 days after the matches) | ✅ | Season totals plus a description of which matches he scored in |
| A Bola (14 Aug 2026; 24 Apr 2025) | `reference_secondary` | ✅ | Season totals. Embeds a club X post about his debut, not about goals. |
| Contemporary press from 2002 (Record, A Bola, O Jogo, Público) | `contemporary_report` | ❌ Not reachable | Wayback availability shows only homepage snapshots (Sep 2002 and later). The fetcher is blocked from `web.archive.org`. Público's 2002 date pages return only the site shell. |
| Internet Archive (web.archive.org) | (capture host) | ❌ Fetcher blocked | The availability API works. Snapshots themselves cannot be fetched by the fetcher. |

## 2. Discovery leads (not verified, not data)

| # | Date (per sources) | Match | Competition | Says Ronaldo scored | Disagreements already visible |
|---|---|---|---|---|---|
| L1 | 7 Oct 2002 | Sporting 3–0 Moreirense | League, round 6 | RSSSF: "Cristiano Ronaldo 34, 92". Wikipedia: "34', 90+5'". Record 2019: two goals vs Moreirense. | **The second goal's minute conflicts** (92 vs 90+5). Under CRR the minute is unresolved and will be stored as `null`. |
| L2 | 26 Oct 2002 | Boavista 1–2 Sporting | League, round 8 | RSSSF: "Cristiano Ronaldo 88". Wikipedia: "88'". | None so far |
| L3 | 24 Nov 2002 | Sporting 4–1 Estarreja | Taça, 4th round | Wikipedia: "67'". Record 2019: one goal vs Estarreja. RSSSF: no scorer line printed. | RSSSF has the round header "[Nov 23] [Nov 24]", so the date needs confirming |
| L4 | 18 Dec 2002 | Sporting 8–1 Oliveira do Hospital | Taça, 5th round | Wikipedia: "13'". Record 2019: one goal vs Oliveira do Hospital. RSSSF: no scorer line printed. | None so far |

**Season total claims:**
- **5 goals** (A Bola 2026, Record 2019, futdados), split **3 league / 2 Taça** (Record 2019, futdados).
- **31 appearances** (A Bola 2026, Record 2019, futdados).
- Wikipedia's table says 26 appearances / 3 goals, but its scope excludes the Taça and Supertaça, so it is not an all-competitions total.
- The four leads add up to five goals, consistent with the 3/2 split. This is not yet evidence of completeness.

## 3. What this means under spec V8.1

**Every reachable per-match source is `reference_secondary`, and almost all are of unknown origin.** Under E45, secondary sources of unknown origin share a single lineage group (`UNKNOWN_SECONDARY`). As things stand:

- No identity or scorer fact can reach ≥ 2 independent lineage groups. Every candidate would be `single-reference`.
- EV1 (two independent reference lists) and EV2 (two independent goal totals) **cannot pass**.
- The realistic ceiling today is **`resolved`**, with public wording "evidence is limited: no primary or independent sources accessible".

**The one exception is UEFA**, which is a primary, official source for the UEFA matches. None of the leads, however, has Ronaldo scoring in a UEFA competition.

## 4. Ways to raise the ceiling (owner action needed; nothing done yet)

| Option | Effect | Who |
|---|---|---|
| A. Ask LPFP and FPF for the official 2002–03 match sheets (fichas de jogo) for L1–L4 | Adds `official_record` evidence. This would settle attribution, minutes and penalties under CRR. | Owner (an outward-facing request) |
| B. Contemporary print press (A Bola, Record, O Jogo, Público for Oct–Dec 2002) at the Biblioteca Nacional de Portugal or the Hemeroteca Municipal de Lisboa, or through their digitisation or reproduction services | Adds `contemporary_report` evidence, which is primary and lets us use print citations | Owner |
| C. Open zerozero, ForaDeJogo, BDFutbol and the Wayback snapshots in your own browser, and save captures (`project_evidence_copy`, verified by you) | Covers sources the fetcher can't reach. Lineage is probably still shared or unknown, so this is unlikely to add an independent group by itself. | Owner, with Claude preparing the checklist |
| D. Spec amendment: let compiled databases count as `original` lineage when they **document** compiling from contemporary sources | Could lift the pooling limit for some databases. RSSSF documents no sources, so it wouldn't qualify today. | Owner decision |

## 5. Fetcher limitations

Blocked or broken for the fetcher: `web.archive.org` snapshots and CDX, zerozero.pt, foradejogo.net (TLS), bdfutbol.com, fpf.pt. These are limits of the tool, not proof the sources are unavailable. Under V8.1 they are `not_accessible` search-log outcomes, never evidence.
