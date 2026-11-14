# M3 Clarifications — Doors, Timeline, Programme Mode, Typefaces

**Status:** For owner review (2026-11-14). Not implemented.
**Responds to:** owner review of `01-art-direction-proposal.md`.
**Mockup:** `docs/m3/mockups/style-lab-mockup.html`, a static file opened directly in a browser. It is not part of the app.

> **Placeholder rule.** Every date, year range and chapter number in this document and in the mockup is *illustrative*, used to explain the design. They are **not** verified historical claims. In the product, door and timeline content comes only from audited data. Anything not yet verified is shown as pending, never as fact.

---

## 1. How each door tells its chapter, without crests or copyrighted assets

A door communicates its chapter through **six original, factual signals**. None of them is a trademark or a copyrighted asset.

| Signal | What it shows | Why it's safe |
|---|---|---|
| **Position on the timeline** | The door stands at the floor marker for the year the chapter begins. Its distance from the next door matches the chapter's length. | Pure chronology |
| **Chapter number** | A large stencilled numeral ("1", "2", …) above the vision panel, in the chronological order of the career | Our own numbering |
| **Club name stencil** | The club's plain name in *our* display typeface, as if painted by a kit man, e.g. "SPORTING CP" | A club's name used to describe it (nominative use). No logo, and no club lettering style. |
| **Era plate** | A small brass plate: city · country · years, e.g. "Lisbon · Portugal · 2002–2003" (illustrative) | Facts in our typography |
| **Age of the door** | The finish wears by era: older paint and fittings for early chapters, cleaner ones for later chapters | Original material design |
| **Club light** | A low-saturation tint, spilling from under the door and through the vision panel | A colour used as light, never as a kit pattern or a crest shape |

**Manchester United, one door with two eras:**
- **Two era plates** on one door, each with its own chapter numeral (illustratively "2" and "5").
- The floor timeline has **two markers** that lead to this door: the first chapter's start year, and the return year. At the return year, a thin inlaid line branches from the timeline back to the United door, so the return is visible as a return.
- Inside, the club room opens with an era switch (V4 decision).

**Information shown on approach (hover or focus), in the HTML layer:**
- Before the data is audited: club name, chapter number, era years, and "Records: pending verification".
- After the data is audited: the same, plus verified totals with their evidence state (for example "Goals: 5 · Verified"). Numbers never appear on a door without their evidence state.

**Explicitly excluded:** crests, kit patterns, sponsor marks, stadium photos, player images, club fonts and chants.

**The reserved end portal:** the future Portugal door is shown only as an unlit, empty frame at the tunnel mouth, with no text, until that scope is approved.

---

## 2. The floor timeline as navigation, not decoration

The floor timeline is the **same data in two forms**: the inlaid floor in 3D, and a real HTML timeline control that is always present.

**Amended after owner review (2026-11-14):**
- The HTML timeline is the control. It works **without JavaScript** through ordinary links.
- Keeping the 3D floor in sync with it is a **progressive enhancement**, applied only when JavaScript and WebGL are available.
- Full synchronisation is **not** promised without JavaScript.

| Function | In the 3D tunnel | In the HTML timeline (always present) |
|---|---|---|
| **Where am I?** | The year marker under the camera glows, and the HUD shows the current year | `aria-current` on the current chapter; the visible label "You are in: 2009" |
| **Jump to a year or chapter** | Click a floor marker; the camera glides there (or cuts, with reduced motion) | A list of chapters and years as real links; also the ← → keys, Home and End |
| **Chapter boundaries** | Each door stands at its marker, and the material changes between eras | Chapters as list items with headings. Each door is an `<a>` to the club page. |
| **Transfers and returns** | Summer transitions are a gap in the inlay. United's return is a branch line. | Transitions listed as separate rows ("Moves to … · 2003"), with the return clearly labelled |
| **Where the records are** | After the data is audited: fine tick marks along the inlay, one per verified scoring match, with density showing activity | The same counts as text ("12 verified matches"), never by tick density alone |
| **Not yet verified** | Unaudited spans show a dashed inlay, not a solid one | The label "Records pending verification" |

**Accessibility and direction:**
- The HTML timeline is a `<nav aria-label="Career timeline">` with an ordered list. It works with a keyboard, a screen reader and no JavaScript (plain links).
- In the 3D view, time runs forward **in depth**, so it doesn't depend on reading direction. The HTML timeline follows the locale's direction, using logical CSS: right to left in Arabic.
- **Mobile:** the HTML timeline becomes a horizontal strip pinned to the bottom edge, with large tap targets of at least 44 px.

---

## 3. Programme Mode: clear, readable and accessible without 3D

Programme Mode is the **primary content layer**, not a fallback. Every route in it is complete server-rendered HTML. The 3D view only decorates the same pages.

**Guarantees:**

1. **Same URLs.** `/en/clubs/...` and `/en/matches/...` serve full content with or without WebGL or JavaScript. The 3D view is an optional layer on top.
2. **Structure** (placeholder content in the mockup):
   - **Club page:** chapter heading → era switch (United) → season summary table → list of verified scoring matches.
   - **Match page:**
     1. A scoreboard block: date, competition, teams, result, and how the match was decided.
     2. A goal timeline for both teams, as an ordered list with minutes, or "not recorded".
     3. A card for each Ronaldo goal: technique, body part, assist (each "not recorded" if unknown), the evidence state, and sources.
     4. The video state.
     5. The sources list.
3. **Typography for data:**
   - **Mono font** with tabular figures for scores and minutes, so columns align.
   - **Reading width** 65–75 characters for prose.
   - **Body text** at 16–18 px.
4. **Tables are real tables:**
   - `<caption>`, `<th scope>`, and units in the headers.
   - On narrow screens, rows become stacked cards with labels, so there's **no horizontal page scroll**.
5. **Uncertainty is part of the design:**
   - Evidence states always pair an **icon, a text label and a colour**.
   - Disputes show both values side by side, each with its sources.
   - "Not recorded" is calm and neutral. It never looks like an error.
6. **Accessibility:**
   - Contrast measured at **5.76:1 or better** for all text (see `01` §6.1), and 3:1 or better for interactive boundaries.
   - Visible `sodium` focus ring.
   - Reflows at 200% zoom.
   - Landmarks and a heading order that make sense.
   - Screen-reader friendly scoreboard: "Sporting CP 3, Opponent 0. Full time", with the visual score marked `aria-hidden`.
7. **Print:** the light programme palette plus a print stylesheet, so a match page prints as a clean A4 "programme page" including its sources.
8. **Performance:** no WebGL on Programme Mode routes. The HTML/CSS budget follows V2 §4.

---

## 4. Typefaces: verified licences and script coverage

I checked each family against the Google Fonts repository files on 2026-11-14: `ofl/<family>/OFL.txt` and `METADATA.pb` at `github.com/google/fonts`.

| Family | Licence (verified) | Copyright / Reserved Font Name | Scripts (verified subsets) | Arabic? | Role |
|---|---|---|---|---|---|
| **Big Shoulders** (2025 family) / **Big Shoulders Display** (2019) | SIL OFL 1.1 | © 2019 The Big Shoulders Project Authors. No RFN stated. | latin, latin-ext, vietnamese | ❌ | Latin display |
| **IBM Plex Sans** | SIL OFL 1.1 | © 2017 IBM Corp., **Reserved Font Name "Plex"** | latin, latin-ext, cyrillic, cyrillic-ext, greek, vietnamese | ❌ | Latin text/UI |
| **IBM Plex Sans Arabic** | SIL OFL 1.1 | © 2017 IBM Corp., **RFN "Plex"** | **arabic**, latin, latin-ext, cyrillic-ext | ✅ | Arabic text/UI |
| **IBM Plex Mono** | SIL OFL 1.1 | © 2017 IBM Corp., **RFN "Plex"** | latin, latin-ext, cyrillic, cyrillic-ext, vietnamese, symbols2 | ❌ | Data figures (all locales) |
| **Noto Kufi Arabic** | SIL OFL 1.1 | © 2022 The Noto Project Authors. No RFN stated. | **arabic**, latin, latin-ext, math, symbols | ✅ | Arabic display |

**What this means for us:**

- **All five are free for this project**, including self-hosting and embedding.
- **The Arabic locale is fully covered:** IBM Plex Sans Arabic for text and Noto Kufi Arabic for display. Big Shoulders, Plex Sans and Plex Mono have **no Arabic**, so in the `ar` locale, Arabic text uses the Arabic families. Plex Mono is kept only for **figures**.
- **Digits in Arabic are an open decision for later**: Western digits (0–9) or Arabic-Indic digits. If Arabic-Indic, they must come from an Arabic family, not Plex Mono.
- **Plex's Reserved Font Name.** Under OFL 1.1, a *modified* version of a font with a Reserved Font Name must not use that name. Creating our own subsets can count as a modification. **Rule for implementation:** self-host the **unmodified** official files, and don't re-subset Plex ourselves. If we ever need custom subsets, rename the font's internal family name, and don't call it "Plex".
- **Big Shoulders:** Google Fonts now has both "Big Shoulders" (2025) and "Big Shoulders Display" (2019), by the same designer under the same licence. At implementation, I'll confirm which one is current and maintained, and record the choice.
- **Each family's `OFL.txt` will be committed** next to the font files when they're added.

---

## 5. The style-lab mockup

**File:** `docs/m3/mockups/style-lab-mockup.html`. Open it by double-clicking. It's static, uses placeholder content only, and is **not part of the app**.

It shows:

1. The palette in both modes, with contrast ratios
2. Typography specimens (Latin and Arabic)
3. Evidence-state badges (icon + label + colour)
4. Button and focus states
5. A 2D door elevation with its chapter signals
6. A floor-timeline strip with the HTML timeline control
7. A Programme Mode match card with placeholder values

**Note:** the mockup loads the five typefaces from Google Fonts **for preview only**, so your browser fetches them from Google when you open it. The real implementation will self-host the files with no third-party requests. If the fonts can't load, the mockup falls back to system fonts.
