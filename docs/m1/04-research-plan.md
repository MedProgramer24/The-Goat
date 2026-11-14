# M1 Research Plan — Evidence for Sporting CP 2002–03

**Status:** Proposal for owner review (2026-11-14). Nothing in this plan has been executed.
**Workstream:** 1 (M1, critical path). Kept separate from the M3 art direction work.
**Governing rules:** spec V8.1 + amendments A-001 and A-002. No dataset records, and no schema freeze, until the evidence review gate (§6) is passed.

---

## 1. Goal

For each lead (L1–L4) and for the season as a whole:

1. Gather enough usable evidence to categorise every candidate. That means reaching at least the audit status `resolved`.
2. Look for **primary** evidence (official match sheets, contemporary press). It is the only route to `reconciled`.
3. Check completeness: find any scoring match **not** in L1–L4, and confirm or reject each lead.

L1–L4 remain **leads**. Agreement of the four leads with a five-goal total is not evidence of completeness.

## 2. Source tracks

| Track | Sources | Spec class | Who | Notes |
|---|---|---|---|---|
| **R1 Reference databases** | zerozero, ForaDeJogo, BDFutbol | `reference_secondary` | Owner (browser checklist §4.1–4.3) | **zerozero is treated as a documented secondary source.** It starts as `unknown_origin` (shared group `UNKNOWN_SECONDARY`). It becomes `documented_compilation` (its own group) **only** if it meets every A-002 condition: specific named contemporary or official sources, quoted, and confirmed by the owner. It is never primary. |
| **R2 Web archives** | Wayback Machine (CDX + snapshots); **Arquivo.pt** (the Portuguese national web archive, new to this plan) | Depends on the archived page; a captured 2002 news article is `contemporary_report` (primary) | Owner (Wayback). Claude first tests whether it can reach Arquivo.pt. | Arquivo.pt archives the Portuguese web from the 1990s onward, and may hold 2002 pages from record.pt, abola.pt, ojogo.pt and publico.pt that the Wayback Machine lacks. |
| **R3 Official records** | Liga Portugal (LPFP): league match sheets. FPF: Taça de Portugal match sheets, plus the 2002 Supertaça (appearances only). | `official_record` | Owner sends the requests (drafts in `05-request-drafts-pt.md`) | Strongest possible evidence. Settles scorers, minutes and penalties under CRR. The response time is unknown. |
| **R4 Print press** | Biblioteca Nacional de Portugal (BNP); Hemeroteca Municipal de Lisboa: A Bola, Record, O Jogo, Público for the days after each lead | `contemporary_report` (primary), cited as print | Owner sends the requests (drafts included) | Gives primary support (EV3), and lets A-002 `publisher_archive` apply to later retrospectives |
| **R5 Club** | Sporting CP museum or archive, and the official club newspaper (*Jornal Sporting*) | `club_official` (primary, but never official in CRR) | Optional; owner decides later | Primary for verification and EV3. Not an official record. |
| **R6 UEFA** | uefa.com (already reachable) | `official_record` for the UEFA matches | Claude | Appearances only. None of the leads is a UEFA match. |

## 3. What gets recorded (no dataset records yet)

During research, everything goes into **research notes** under `docs/m1/evidence/`, never into dataset files:

- **Source entries:** every source V8.1 + A-002 field, including class, lineage basis with evidence, availability and capture details (file name + SHA-256 + capture date, or snapshot URL).
- **Claim notes:** for each source and each fact, the value exactly as printed, with its locator. One claim per source per fact.
- **Search-log entries:** every place searched, including `silent`, `not_found` and `not_accessible` outcomes.
- **A candidate list:** L1–L4, plus any newly discovered candidates, each with the sources that list it.

These notes are the raw input for the three-match modelling step after the gate. They are deliberately **not** in the final schema format, so the schema can still change.

## 4. Sequence (part-time)

| Step | What | Depends on |
|---|---|---|
| 1 | The owner reviews the request drafts, and sends them if approved (R3, R4) | Your approval of this plan |
| 2 | Claude tests whether Arquivo.pt is reachable, and reports the outcome only | Your approval of this plan |
| 3 | The owner runs the browser checklist (R1, R2) | — |
| 4 | Claude turns the owner's results into research notes (§3) | Step 3 |
| 5 | Claude writes an **evidence review pack** for L1, L2 and L3: every claim per fact, the CRR outcome per fact, lineage groups, and the projected category and status | Step 4. R3 and R4 responses are added whenever they arrive. |
| 6 | **The owner reviews the evidence review pack: this is the gate** | Step 5 |
| 7 | Only after the gate: model the three matches in the draft schema, review them, then freeze the schema | Gate passed |

The three matches for the review pack are L1, L2 and L3. Together they cover two league matches (one with a known minute conflict) and one Taça match (where RSSSF has no scorers). If the evidence shows L4 is better documented, I'll propose swapping it in before step 5.

## 5. Expected outcome, stated honestly

| Scenario | Likely audit status |
|---|---|
| Only R1 (secondary sources) responds | `resolved`, with every lead `single-reference` unless A-002 conditions are met |
| R2 or R4 provides contemporary press | Individual facts can become `verified`. Season status depends on EV1–EV3. |
| R3 provides official match sheets | Attribution and penalty status settled by the official record. `reconciled` becomes possible if the totals (EV2) also reconcile. |

## 6. Evidence review gate (unchanged from your instruction)

Before any historical record is created or the schema is frozen, the owner reviews the evidence review pack for three matches. Passing the gate means the owner confirms that:

1. Every claim in the pack is traceable to a usable source, with a locator.
2. Lineage and class decisions are documented, and A-002 conditions are checked where they're claimed.
3. The projected CRR outcomes and categories match the rules.
4. Nothing was inferred, estimated or filled in from memory.

## 7. Boundaries

- Local only. Requests are drafted by Claude and **sent by the owner**. Claude never contacts outside parties.
- No dataset records, schema changes or validator work in this workstream until the gate is passed.
- Captured copies of copyrighted press stay **outside the repository** (in the owner's evidence folder). Only hashes and citations are committed.
