# P-001 — Source-Independence Rules: Proposal

| | |
|---|---|
| **Status** | **Adopted 2026-11-14: O2, O3 and O5 approved; O4 rejected.** Recorded as spec amendment A-002 (`docs/spec-amendments.md`). |
| **Author** | Claude (for owner review) |
| **Date** | 2026-11-14 |
| **Affects** | V8.1 §2.3 (Source `lineage`, effective lineage group), E45, verification (§2.6). EV1–EV3 are unchanged in form. |
| **If approved** | Recorded as spec amendment A-002. Calculated statuses recompute automatically. |

---

## 1. The problem

V8.1 counts independence in **effective lineage groups**. Under E45, every `reference_secondary` source with `lineage.basis = unknown_origin` falls into a single shared group, `UNKNOWN_SECONDARY`.

The rule exists for a good reason: football databases copy each other, so counting three websites as three confirmations of one original error would be false corroboration. The rule should stay strict.

The day-1 source spike (`docs/m1/02-source-access-spike.md`) showed what this does in practice for Sporting CP 2002–03:

| Reachable source | Class | Lineage today |
|---|---|---|
| RSSSF `port03.html` | `reference_secondary` | `unknown_origin` (states no sources) |
| Wikipedia season article | `reference_secondary` | `derived` (its tables cite ForaDeJogo and BDFutbol) or `unknown_origin` |
| futdados.com | `reference_secondary` | `unknown_origin` (states no sources) |
| Record (2019), A Bola (2025, 2026) retrospectives | `reference_secondary` (published more than 30 days after the matches) | `unknown_origin` |

Every reachable per-match source falls into one group, so:

- No fact can reach two independent groups, and every candidate is at best `single-reference`.
- EV1 and EV2 can never pass, and the ceiling is `resolved`.
- **The data model can't tell apart** "three sites that plainly copied one database" and "a newspaper's own retrospective, drawing on its own 2002 reporting, that agrees with an unrelated statistics compilation". Both count as one confirmation.

The second case is the gap. Pooling is correct when origin is genuinely unknown. It is too blunt when a source's origin can be shown.

## 2. What this proposal does *not* change

- **Primary evidence is still the real goal.** Official match sheets (LPFP, FPF) and contemporary print press remain the only route to strong verification.
- **EV3 is untouched.** `reconciled` and `reconciled_with_disputes` still need primary support: either a primary source per candidate, or an official per-competition total that matches. **No combination of secondary sources can reach `reconciled`** under this proposal.
- **The CRR, attribution, penalty and totals rules are untouched.** Only lineage grouping changes.
- **The default stays strict.** A source with no demonstrated origin is still pooled into `UNKNOWN_SECONDARY`.

## 3. Options considered

### O1 — Keep V8.1 as is (status quo)

- **Effect:** the ceiling stays at `resolved` until primary sources arrive. Every lead stays `single-reference`.
- **For:** simplest and maximally conservative. The public wording ("evidence is limited") is already honest.
- **Against:** it hides a real, demonstrable difference in evidence quality, and it keeps the UI from ever showing "corroborated" for secondary-only facts.

### O2 — Documented-compilation lineage *(recommended)*

A compiled database or reference work gets **its own lineage group** (new basis `documented_compilation`) only if **all** of these hold:

1. The source itself names its compilation sources for the relevant facts. A site-wide "we use newspapers" statement isn't enough. It needs per-season or per-match citations, or a specific, checkable statement of method.
2. The named sources are themselves contemporary reports or official records, not other databases.
3. A reviewer records the quote or locator for that statement, and the owner confirms it, using the same verification as for captures.
4. It doesn't share a `publisherDatasetId` or a named upstream source with another source counted as independent for the same fact.

If any condition fails, the source keeps `unknown_origin` and stays pooled.

*Today's expected effect:* probably none. RSSSF names no sources, and futdados names none. Whether ForaDeJogo, zerozero or BDFutbol qualify depends on the owner's browser checks (`03-browser-verification-checklist.md`, §1: "Does the site say where its data comes from?").

### O3 — Publisher-archive lineage *(recommended)*

A later article by **the same publication that covered the match at the time** gets its own lineage group (new basis `publisher_archive`, keyed by publication), but **not** primary status, if all of these hold:

1. The publication is documented as having covered the match contemporaneously. Evidence: a captured contemporary article, a print citation, or a catalogue record for that issue.
2. The later article doesn't cite a third-party database for the facts it states.
3. All articles from one publication share **one** group, whatever their date. Record 2019 and a future Record 2002 print citation are the same group.

The reasoning: a newspaper's own retrospective most plausibly draws on its own archive. That is a different origin from a statistics website. It still counts only as a secondary claim (`reference_secondary` class), because hindsight writing can introduce errors.

*Today's expected effect:* condition 1 can't be met yet, because no contemporary 2002 article has been reached (spike §1). It becomes usable once the owner finds any contemporary coverage of the match, through the Wayback Machine or print.

### O4 — Treat disagreement as proof of independence *(rejected)*

Two sources that disagree on a detail, such as RSSSF's "92" and Wikipedia's "90+5'" for the same goal, clearly weren't copied from each other in that detail.

- **Rejected because:** disagreement shows the sources aren't *identical copies*. It doesn't show *separate origins*: both could derive from one original and diverge through editing. It would also reward sources for being inconsistent.

### O5 — Show unknown-lineage corroboration, without status effect *(recommended, independent of O2/O3)*

Keep the pooling for every calculation, but show the count in the audit report and UI. For example: "Supported by 3 sources of unknown lineage (counted as one for verification)."

- **Effect:** transparency only. No change to CRR, verification, categories, EV1–EV3 or status.
- **For:** fans and reviewers can see the difference between one website and several, without the model overstating it.

## 4. Recommendation

Adopt **O2 + O3 + O5**, and keep `UNKNOWN_SECONDARY` pooling as the default.

Expected impact, stated honestly:

- **Right now, with the reachable sources, nothing changes.** No current source meets the O2 or O3 conditions. The ceiling stays `resolved`.
- **The proposal matters once the owner's checks find** a database that documents its sources (O2), or any contemporary 2002 coverage by a publication that also wrote a later retrospective (O3). Then facts could reach `corroborated` (two groups, no primary source) instead of `single-source`.
- **`reconciled` still needs primary evidence** (EV3), whatever happens with this proposal.

## 5. Worked example (structural, using lead L1 as currently described)

Suppose that, for L1's identity facts, the usable sources are RSSSF, Wikipedia and Record 2019. Assume Record 2019's statements are confirmed verbatim and in context. This hasn't been done yet: the spike only recorded a summary of that article.

| Rule set | Effective groups | Verification of identity facts | Category | Best status |
|---|---|---|---|---|
| V8.1 (O1) | `UNKNOWN_SECONDARY` only | `single-source` | `single-reference` | `resolved` |
| O3, after a contemporary Record report of the match is found | `UNKNOWN_SECONDARY` + `publisher_archive:Record` | `corroborated` | `confirmed` | `resolved` (EV3 still fails without primary support) |
| O3, where the contemporary Record report is itself captured and cited | Same two groups, plus a primary `contemporary_report` supporter | `verified` | `confirmed` | Depends on EV1–EV3 across the whole season |

Even in the best secondary-only case, the season status stays `resolved` until primary evidence exists. The proposal improves fact-level honesty, not the season-level claim.

## 6. Spec changes if adopted (A-002)

1. **`Source.lineage.basis`** gains `documented_compilation` and `publisher_archive`.
2. **New fields:**
   - `lineage.compilationStatement {locatorNote, quote, confirmedBy, confirmedAt}`, required for `documented_compilation`.
   - `lineage.publicationKey` and `lineage.contemporaryCoverageSourceIds[]`, required for `publisher_archive`.
3. **Effective lineage group** (§2.3) gains two rules:
   - `documented_compilation` → its own group, unless its named upstream sources overlap with another counted source for the same fact, in which case they share a group.
   - `publisher_archive` → the group `publication:<publicationKey>`.
4. **E45** is extended:
   - The new bases need their required fields and an owner confirmation.
   - `publisher_archive` needs ≥ 1 usable source showing contemporary coverage by the same publication.
5. **New rule E49:** a source can't change its lineage basis without a `history` entry. Recalculation happens automatically.
6. **O5:** the audit report and UI gain an "unknown-lineage supporters" count. It has no effect on calculations.
7. **Tests:** a broken-data fixture for each new condition, following the M1 criterion "one failing fixture per E-rule".

## 7. Risks

| Risk | Mitigation |
|---|---|
| A source's self-description of its method is false or vague | O2 needs specific, checkable statements, confirmed by the owner. Vague statements fail. |
| A newspaper retrospective copied a database despite having its own archive | O3 condition 2. Class stays `reference_secondary`, so it never counts as primary. |
| Judgement calls make lineage subjective | Every lineage decision records its quote, locator and confirmer. Statuses are recalculated, never set by hand. |
| The proposal raises expectations of reaching `reconciled` | Sections 2 and 4 state explicitly that it can't, without primary evidence. |

## 8. Decision

Owner decision, 2026-11-14:

| Option | Decision |
|---|---|
| O2: documented-compilation lineage | **Approved** |
| O3: publisher-archive lineage | **Approved** |
| O5: show unknown-lineage corroboration | **Approved** |
| O4: disagreement as proof of independence | **Rejected** |

The resulting rules are in spec amendment A-002.
