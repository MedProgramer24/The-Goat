# Specification Amendments

Spec V8.1 is the frozen baseline (approved 2026-11-14). Changes are recorded here as dated amendments. Each states what changed, why, and who approved it.

---

## A-001 — Locale prefix on every URL (2026-11-14)

**Supersedes:** V2 §7 "English at the root, `/pt`, `/es` and `/ar` added later" (`localePrefix: "as-needed"`).

**Change:**

- Every page lives under a locale prefix: `/en`, `/en/clubs/...`, `/en/matches/...`. Future locales follow the same pattern (`/pt/...`, `/es/...`, `/ar/...`).
- `/` and any unprefixed path redirect (HTTP 307) to the `/en` equivalent. They are never rewritten.
- **Canonical:** the page's own locale URL (`/en/...`).
- **hreflang:** one alternate per locale, plus `x-default` pointing at the unprefixed path, which redirects to the best-matching locale.
- The sitemap lists every locale URL, with the same alternates.
- hreflang is declared in page metadata only. next-intl's `Link` response header is disabled (`alternateLinks: false`) so there is one source of truth.

**Why:** with `as-needed`, serving English at `/` relies on an internal proxy rewrite (`/` → `/en`). In Next.js 16.4.6, when the server binds to an explicit address (`-H 127.0.0.1`, required so local servers aren't reachable from the network), the proxy's request URL uses `localhost` while the router's origin is `127.0.0.1`. Next.js then treats the rewrite as external, proxies it over the network, and the page fails to load. `always` uses only redirects, so the problem can't occur. A side benefit: adding a locale never changes an existing URL.

**Approved by:** project owner, 2026-11-14.

**Verification:** `tests/e2e/routing.spec.ts` checks the root redirect, direct `/en`, unprefixed redirects, no redirect loops, 404 under the locale, no rewrite, no duplicate `Link` hreflang, canonical/hreflang/x-default, the sitemap, and that internal links carry the locale.

---

## A-002 — Source-independence: documented lineage and visible corroboration (2026-11-14)

**Source:** proposal P-001 (`docs/proposals/P-001-source-independence.md`). O2, O3 and O5 approved; O4 rejected.

**Amends:** V8.1 §2.3 (Source `lineage`, effective lineage group), E45, and the audit report (§4.6). Adds E49. CRR, verification thresholds and EV1–EV3 are **unchanged**.

**Unchanged default:** a `reference_secondary` source with `lineage.basis = unknown_origin` still falls into the shared group `UNKNOWN_SECONDARY`.

### 1. New lineage bases

`Source.lineage.basis` is now one of `original` · `derived` · `unknown_origin` · **`documented_compilation`** · **`publisher_archive`**.

**`documented_compilation`** (from O2) is allowed only if **all** of these hold:

1. The source itself names its compilation sources for the relevant facts: per-season or per-match citations, or a specific, checkable statement of method. A general site-wide claim is not enough.
2. The named upstream sources are contemporary reports or official records, not other databases.
3. `lineage.compilationStatement = {locatorNote, quote, confirmedBy, confirmedAt}` is recorded, and `confirmedBy` is the project owner.
4. `lineage.upstreamSourceIds[]` lists the named upstream sources where they are registered as Sources.

**`publisher_archive`** (from O3) is allowed only if **all** of these hold:

1. `lineage.publicationKey` identifies the publication (for example `record`, `a-bola`).
2. `lineage.contemporaryCoverageSourceIds[]` has ≥ 1 usable source showing that **the same publication** covered the match at the time. Acceptable forms: a captured contemporary article, a print citation, or a catalogue record for the issue.
3. The article doesn't cite a third-party database for the facts it states. This is recorded by the reviewer in `lineage.note`.
4. The source's `class` stays `reference_secondary`. A `publisher_archive` basis never makes a source primary.

### 2. Effective lineage group (replaces the V8.1 §2.3 rule)

| Basis | Effective group |
|---|---|
| `original` | its own `groupId` |
| `derived` | the `groupId` it derives from |
| `unknown_origin`, primary class | its own source `id` |
| `unknown_origin`, `reference_secondary` | `UNKNOWN_SECONDARY` (shared) |
| `documented_compilation` | its own group, **unless** its `upstreamSourceIds` overlap with the upstream or own identity of another source counted for the same fact. In that case they share one group. |
| `publisher_archive` | `publication:<publicationKey>`. Every source from one publication (contemporary or later) shares this group. |

These rules still apply, as before:
- Sources sharing a `publisherDatasetId` always share one group.
- Only usable sources are counted.

### 3. Validation

- **E45 (extended):**
  - `documented_compilation` requires conditions 1–4 above, including a confirmed `compilationStatement`.
  - `publisher_archive` requires conditions 1–4 above, including ≥ 1 usable contemporary-coverage source from the same `publicationKey`.
  - If any condition fails, the build fails. The curator must then fix the evidence or set the basis to `unknown_origin`.
- **E49 (new):** every change to a source's `lineage.basis` adds a `history` entry `{at, from, to, reason, confirmedBy}`. Lineage is never changed silently. All statuses are recalculated automatically.
- **Test fixtures:** one deliberately broken fixture per new condition, under the M1 rule "one failing fixture per E-rule".

### 4. Transparency (from O5)

The audit report and the fact display show the number of usable supporters in `UNKNOWN_SECONDARY`, for example: "Supported by 3 sources of unknown lineage (counted as one for verification)."

This is informational only. It has **no effect** on CRR, verification, categories, EV1–EV3 or the audit status.

### 5. Rejected (O4)

Disagreement between two sources is **not** evidence that they're independent.

### 6. Expected effect

- **None with the sources reachable today.** No current source meets the conditions for `documented_compilation` or `publisher_archive`.
- **The new bases take effect only once** the owner's browser checks document a database's compilation sources, or contemporary coverage of a match by a publication that also published a later retrospective.
- **`reconciled` still needs primary support (EV3).** That is unchanged.

**Approved by:** project owner, 2026-11-14.

---

## A-003 — Sourced figures shown now, with visible evidence status (2026-11-16)

**Source:** owner decision on the research report `docs/research/01-sourced-figures-report.md` (option 2: "sourced figures now", all five clubs).

**Amends:** the presentation rule that no figure appears before the evidence review gate. Evidence standards (V8.1, A-002 lineage groups, CRR) are **unchanged**; only what may be shown, and how, changes.

**Change:**

- Figures from the approved report are displayed now: in the rooms, on the 3D boards and door plates, and on the tunnel door cards.
- Every figure shows one of three statuses, decided by A-002 lineage groups:
  - **Cross-checked:** the same value from two or more independent groups.
  - **Single source:** one group only. The label names the source and says whether it is official or of unknown lineage.
  - **Research ongoing:** no reliable source read, or sources disagree. Every disagreeing value is shown with its own sources.
- A single source is never labelled verified or cross-checked. Figures of the ongoing Al Nassr career carry an "as of" date.
- Every figure links to its sources (publisher, title, URL, publication date, read date, archive hash where held).
- Scope: official competitive first-team matches only. Appearances include substitute appearances; starts and substitute appearances are not split unless a source prints the split.

**Enforcement:** `validateCareer()` runs when `src/content/career.ts` loads, so the build fails if a figure has no registered source, or if its status is not supported by the lineage groups of its sources. Unit tests add one failing fixture per rule; end-to-end tests check that every displayed figure carries a status badge and resolvable source links.

**Not changed:** the evidence review gate still governs the M1 dataset and schema (`docs/m1/04-research-plan.md`). "Verified" and "reconciled" remain reserved for that process.

**Approved by:** project owner, 2026-11-16.

---

## A-004 — Portugal, the national team, as the final chapter (2026-11-19)

**Source:** owner approval, 19 Nov 2026 ("I approve amendment A-004 and adding Portugal as the final chapter of GOAT"), on the research report `docs/research/08-portugal-research.md` and the design `docs/m2/12-portugal-room-proposal.md`.

**Amends:** the scope "official competitive first-team matches only (no friendlies, B team or Portugal)". The five club chapters keep that scope unchanged.

**Change:**

- Portugal is chapter 7, the final door of the tunnel (the frame reserved for it at z −84), with its own room.
- Its record counts every senior international, **including friendlies**. Friendlies are counted and labelled separately from competitive matches everywhere they appear (statistics rows, match archive, chapter facts).
- The complete scoring-match archive covers all 96 matches in which he scored for Portugal (146 goals).
- Owner decisions on the evidence (19 Nov 2026): penalties follow UEFA (UEFA.com's goal list and UEFA's match data) where Wikipedia differs; a goal minute on which UEFA's two sources differ is shown both ways; dates are local match dates.
- The record is closed (retirement announced on 5 Nov 2026), so its figures carry no "as of" date.

**Not changed:** the evidence rules (A-002 lineage groups, A-003 statuses). Both of UEFA's sources are one lineage group: a minute or method from UEFA alone is "single source", never cross-checked. Goal videos are never evidence, and none is shown before it is verified and reviewed.

**Approved by:** project owner, 2026-11-19.
