# Research note: Arquivo.pt access test (plan step 2)

**Date:** 2026-11-14. **Status:** reachability only. **No page content was read, and no facts were recorded.**

**Method:** queried the Arquivo.pt CDX API (`https://arquivo.pt/wayback/cdx`) for each domain, from 2002-10-01 to 2002-12-31, with JSON output and a row limit. Rows were then filtered for URLs that look like pages (article, `.asp`, `.htm`, `id=` and so on).

| Domain | Result | Status-200 rows (sample, limited) | Notes |
|---|---|---|---|
| `ojogo.pt` | ✅ Reachable | 494 of 500 returned | Article URLs such as `ojogo.pt/18-222/artigo212492.htm` captured from 2002-10-01. The list was **truncated by the 500-row limit**. |
| `sporting.pt` | ✅ Reachable | 60 of 111 returned | Club's own 2002 site, e.g. `AndCalendarioSeniores0203.asp` (2002/03 senior calendar) and `AndFichaJogadorAPires0203.asp` (per-player 2002/03 pages). A **club_official** source, captured in 2002. |
| `abola.pt` | ✅ Reachable (70 s) | 296 of 300 returned | The first rows are site sections (ads, entertainment). Truncated by the 300-row limit, and article pages are not yet identified. |
| `record.pt` | ⏱️ Timed out (180 s) | — | Retry with a narrower URL prefix or date window |
| `publico.pt` | ⏱️ Timed out (180 s) | — | Retry with a narrower URL prefix or date window |

## What this means (not yet evidence)

- Arquivo.pt may provide **contemporary** (2002) pages for O Jogo and A Bola (class `contemporary_report`, primary) and for Sporting CP (class `club_official`, primary). That would be the first primary evidence reachable online.
- Arquivo.pt captures are `third_party_archive` captures under V8.1. A snapshot URL counts as a valid capture once a reviewer confirms the cited content in it.
- The sporting.pt URL pattern suggests a 2002/03 player page may exist for Cristiano Ronaldo. **This is unconfirmed**: no such URL was listed in the truncated results, and none was opened.

## Proposed next research actions (need owner go-ahead under the approved plan)

1. Full CDX listings without row limits, paged, for `ojogo.pt`, `abola.pt` and `sporting.pt`, filtered to the lead date windows. Narrower queries for `record.pt` and `publico.pt`.
2. Look specifically for sporting.pt pages from the 2002/03 season matching `AndFichaJogador*0203*`, `AndCalendario*0203*`, and match-report pages.
3. Open candidate snapshots and record **claims only as printed**, with locators, in research notes. No dataset records.
