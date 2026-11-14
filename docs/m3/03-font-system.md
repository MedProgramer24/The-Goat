# M3 Font System — Versions, Licences, Coverage, Fallbacks

**Status:** Verified 2026-11-14. Files are self-hosted under `public/fonts/`, recorded in `public/fonts/MANIFEST.json`, and checked by `npm run check:fonts`.

## 1. Exact files and versions

**Source:** `google/fonts` at commit **`cc39c4c2c304bc368c9b7c311ea2bcc6013299fe`**.

Versions are read from each file's own `name` table (nameID 5), not from metadata.

| Family | File in repo | Upstream path | Version (from the file) | Axes / weights |
|---|---|---|---|---|
| Big Shoulders | `bigshoulders/BigShoulders-VF.ttf` | `ofl/bigshoulders/BigShoulders[opsz,wght].ttf` | **Version 2.002** | opsz 10–72, wght 100–900 |
| IBM Plex Sans | `ibmplexsans/IBMPlexSans-VF.ttf` | `ofl/ibmplexsans/IBMPlexSans[wdth,wght].ttf` | **Version 3.201** | wdth, wght |
| IBM Plex Sans Arabic | `ibmplexsansarabic/IBMPlexSansArabic-Regular.ttf`, `-SemiBold.ttf` | same names | **Version 1.101** | 400, 600 |
| IBM Plex Mono | `ibmplexmono/IBMPlexMono-Regular.ttf`, `-SemiBold.ttf` | same names | **Version 2.3** | 400, 600 |
| Noto Kufi Arabic | `notokufiarabic/NotoKufiArabic-VF.ttf` | `ofl/notokufiarabic/NotoKufiArabic[wght].ttf` | **Version 2.109** | wght |

**Big Shoulders:** this is the 2025 family. It supersedes the separately listed "Big Shoulders Display" (2019), and its optical-size axis covers display sizes. Its upstream is `github.com/xotypeco/big_shoulders`.

## 2. Licences (official references)

Every family is licensed under the **SIL Open Font License 1.1** (official text: https://openfontlicense.org/). Each family's `OFL.txt` is committed next to its fonts, and its SHA-256 is recorded in the manifest.

| Family | Copyright line (verbatim from `OFL.txt`) | Reserved Font Name |
|---|---|---|
| Big Shoulders | "Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders)" | none stated |
| IBM Plex Sans / Sans Arabic / Mono | "Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"" | **"Plex"** |
| Noto Kufi Arabic | "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)" | none stated |

## 3. Glyph coverage (verified from each file's `cmap` table)

| Set | Big Shoulders | Plex Sans | Plex Sans Arabic | Plex Mono | Noto Kufi Arabic |
|---|---|---|---|---|---|
| Basic Latin (95) | ✓ 95/95 | ✓ | ✓ | ✓ | ✓ |
| Portuguese/Spanish letters (á à â ã ç é ê í ó ô õ ú ü ñ, the capitals, ¡ ¿ º ª: 31) | ✓ 31/31 | ✓ | ✓ | ✓ | ✓ |
| Latin-1 letters U+00C0–00FF (62) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Typographic (– — ‘ ’ “ ” … · € ′ ″ « »: 13) | ✓ 13/13 | ✓ | ✗ **11/13** (no ′ ″) | ✓ | ✗ **11/13** (no ′ ″) |
| Arabic letters U+0621–064A (37) | ✗ 0 | ✗ 0 | ✓ 37/37 | ✗ 0 | ✓ 37/37 |
| Arabic harakat U+064B–0652 (8) | ✗ | ✗ | ✓ 8/8 | ✗ | ✓ 8/8 |
| Arabic-Indic digits U+0660–0669 (10) | ✗ | ✗ | ✓ 10/10 | ✗ | ✓ 10/10 |
| Arabic punctuation (، ؛ ؟ ٪ ٫ ٬: 6) | ✗ | ✗ | ✓ 6/6 | ✗ | ✓ 6/6 |
| Western digits 0–9 | ✓ | ✓ | ✓ | ✓ | ✓ |

## 4. Fallback strategy

The rule: **Arabic text is always set in an Arabic-capable family first.** Latin families are never asked to render Arabic, and the browser falls back glyph by glyph through the stack.

| Role | Latin locales (`en`, later `pt`, `es`) | Arabic locale (`ar`) |
|---|---|---|
| **Display** | `"Big Shoulders"`, then `"Arial Narrow"`, `"Roboto Condensed"`, `system-ui`, sans-serif | `"Noto Kufi Arabic"`, then `"IBM Plex Sans Arabic"`, `"Segoe UI"`, `Tahoma`, `"Geeza Pro"`, sans-serif |
| **Text/UI** | `"IBM Plex Sans"`, then `system-ui`, `-apple-system`, `"Segoe UI"`, `Roboto`, sans-serif | `"IBM Plex Sans Arabic"` (it includes Latin, so mixed Arabic/Latin text matches), then `"Segoe UI"`, `Tahoma`, `"Geeza Pro"`, `"Noto Naskh Arabic"`, sans-serif |
| **Data (figures)** | `"IBM Plex Mono"`, then `ui-monospace`, `Consolas`, monospace | `"IBM Plex Mono"` for Western digits, then `"IBM Plex Sans Arabic"` for any Arabic glyphs or Arabic-Indic digits, then the system Arabic fonts |

**Details:**

- **Prime marks ′ ″ (missing from both Arabic families).** The Arabic text stacks continue to `"Segoe UI"` and the system fonts, which provide them. Minutes are written with an ASCII apostrophe (`14'`), which every family covers.
- **Which digits Arabic uses** (Western 0–9 or Arabic-Indic ٠–٩) is still an open decision for when the `ar` locale ships. Both are covered, but Arabic-Indic digits will render in Plex Sans Arabic, not in Plex Mono.
- **Loading:**
  - `font-display: swap`, so text is always visible while fonts load.
  - The style lab loads only the faces it uses.
  - No third-party font requests are made.
- **No letter-spacing on Arabic text, ever.** Arabic letters are connected.

## 5. Unmodified files: how it's confirmed

1. **Each file was downloaded from the pinned commit,** and its **git blob SHA-1 was compared with the blob SHA in the `google/fonts` tree** at that commit. All 7 files matched exactly.
2. **Only the names of the three variable-font files were changed,** to remove the `[...]` brackets. File contents are unchanged, and the manifest records each original `upstreamPath`.
3. **`npm run check:fonts`** (`scripts/verify-fonts.mjs`) fails the build if any file's SHA-256 differs from the manifest, if a licence file changes or goes missing, or if an unlisted font file appears. A tamper test (flipping one byte) was confirmed to fail, then the file was restored.
4. **No subsetting, format conversion (such as WOFF2) or editing is allowed.** That respects the Reserved Font Name "Plex". If smaller files are needed later, WOFF2 builds must come from the font's own upstream releases, and a new manifest entry recorded. We will never produce them ourselves.
