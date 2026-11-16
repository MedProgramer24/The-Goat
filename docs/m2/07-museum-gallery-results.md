# M2 — Museum Gallery: Implementation Results

**Status:** built for owner review (2026-11-15). **The 1080p performance gate is not met** (see Performance). Committed locally on `m1`; not pushed, not merged.

## What was built

| Area | Delivered |
|---|---|
| Layout | 29 frames, placed per `05-museum-gallery-proposal.md` §2. Each chapter's frames lead up to its door. Sporting 6 · United 6 · Real Madrid 6 · Juventus 5 · United (return) 3 · Al Nassr 3. The Al Nassr centrepiece is the finale before the pitch. |
| Size | Enlarged ~30% at the owner's request: centrepieces 1.7 × 1.15 m (landscape) or 1.15 × 1.5 m (portrait), standard 0.85 × 0.64 m, small 0.5 × 0.64 m. All layout rules still hold. |
| Rules (unit-tested) | Chronological order; frames before their own door and after the previous one; ≥ 1.8 m from doors on the same wall and ≥ 1.0 m opposite; no overlaps; hung between 0.8 and 2.5 m (below the cable tray); each door's centrepiece on the opposite wall. |
| Photographs | **15 owner-approved Wikimedia Commons photos**: the shortlist's recommended set (G1, G5, G6, G9, G10–G12, G15–G22), approved 2026-11-15. They are resized copies in `public/gallery/`: not cropped, not edited. Each frame takes its photo's orientation and the mat absorbs any difference. The other **14 frames stay labelled placeholders** ("Photograph pending licence"). |
| Licence records | Every photo carries: shortlist id, author, licence and licence URL, Commons file page, attribution line. A unit test fails if any field is missing, if a photo isn't in the approved set, or if its file is absent. |
| Museum treatment | Satin frames, pale mats, ceiling spots with soft baked light washes, and brass rails under centrepieces. Approaching a frame lifts its light slightly. |
| Information panel | Click or tap a frame (or Tab to its hidden caption and press Enter). Licensed photos show the photo, photographer, licence link, Commons source link, "Resized for display. Not cropped or edited." and the year as **Pending verification**. Placeholders show their placeholder notice. |
| History rule | Opening or closing an exhibit **never changes the URL or browser history**. **Esc restores the earlier rail position and orientation.** Walking closes the panel; entering a room or opening About closes it. |
| Owner changes (2026-11-15) | The floating tunnel title and the captions under frames are removed from the 3D view. The tunnel heading stays for screen readers. Captions appear only while focused by keyboard, so the gallery stays fully keyboard-accessible. |
| Readable layout / no JS | A "Gallery" section listing all 29 exhibits by chapter, with photos (lazy-loaded), credits and placeholders. |

**Unchanged:** the tunnel geometry, doors, rooms, URLs, Back/Forward, the camera path, the loader, HUD and sound. The photograph shortlist document (`06-…`) is unchanged.

### Visual review of the 15 approved photos

All 15 show Cristiano Ronaldo with the stated club; G1 shows his no. 28 shirt in the Sporting museum. Two are weak as gallery pictures:
- **G9** (United free kick): he's small in the frame.
- **G17** (Juventus friendly): he's hard to identify at frame size.

G22 carries the Fars News Agency watermark from the original. Replacing G9 and G17 is suggested for later.

## Tests

- **Unit (Vitest): 89 passing.** Includes 13 gallery tests: layout rules, the approved-photo set, licence-record completeness, file presence and orientation.
- **E2E (Playwright, production build): all passing**, with 36 skipped (3D and axe checks under no-JS). New tests cover:
  - opening an exhibit with no URL or history change, the panel focused, and the camera facing the frame
  - Esc restoring progress, yaw and camera, with focus returning to the exhibit's link
  - keyboard open, and walking closing the panel
  - entering a room closing an exhibit
  - the readable layout
  - 15 photos with alt text, credit, licence and source links, plus 14 placeholders
- **Changed guard:** the "no unverified years" guard now checks displayed text and image alt text, but not script data. Next.js's serialized page data contains the Commons source URLs, whose file names include dates. No date is displayed anywhere.
- **Test environment:** headless Chromium uses software WebGL (~200 ms per frame on this laptop, for the baseline as well). Under two parallel workers some world tests timed out, so world tests get 60 s each, 20 s to settle, and 5 s for the reduced-motion check. No assertion was loosened.

## Performance (production, Intel HD 520, ANGLE/D3D11)

**Method:** baseline build (`fb282f4`, no gallery) against the gallery build, alternating B/G, in one session. The measurement is frame time during a full tunnel walk (through all 29 frames and back), door transitions and room stations.

| Scenario | Δ p95, gallery − baseline | Result |
|---|---|---|
| **1080p tunnel walk** (6 alternating runs each, final build) | **+6.1 ms** (26.3 vs 20.2 ms); median unchanged (16.6 vs 16.7) | ❌ fails the 1 ms limit |
| 1080p door transition / room stations | −0.8 / −0.4 ms | ✅ |
| 720p tunnel walk | −4.4 to +1.7 ms across rounds | ⚠ within noise, not proven ≤ 1 ms |
| 720p door / room | +1.8 / +21.9 ms in the final round, −0.1 / −0.1 ms in the previous one | ⚠ the final round was disturbed (baseline also spiked to 45 ms) |
| Mobile emulation (CPU 4×) | walk +12.9 to +17.1 ms | ❌ (noisy, but consistently worse) |

**Budgets:**

| Budget | Gallery | Limit | Result |
|---|---|---|---|
| Draw calls | 102–105 (tunnel + room; +8–11) | ≤ 120 | ✅ |
| Triangles | ~11.9k | ≤ 60k | ✅ |
| Context losses | 0 | 0 | ✅ |

**What causes the 1080p walk regression:**
- **Without photos** (placeholders only), the gallery cost about +0.6 ms p95 against no gallery on the same build.
- **With photos**, an isolation run showed the full gallery at 27.5 ms, photos off 22.8, washes off 25.3, captions off 24.3. That's a single round; the run stopped early because of a test-script error.
- **The cost is spikes, not a slower average:** the median doesn't move, and the quality governor steps down to "low" in every gallery run. That points to **streaming photos to the GPU while walking**.
- **Mitigations already in place:**
  - photos decoded and downsized off the main thread (1024 px centrepieces, 768 px others)
  - at most one upload per frame
  - load within 22 m, release beyond 34 m
  - these reduced the regression from +8.2 to +6.1 ms but didn't remove it

**Options (owner decision):**
1. **Compressed GPU textures (KTX2/Basis)** (recommended): no decode, small fast uploads, ~4× less GPU memory. Costs a lazily loaded transcoder (~200 KB) and a one-off conversion step for the 15 files.
2. **Preload all photos behind the loader and keep them resident:** no uploads while walking, but up to ~43 MB of GPU memory, above the proposal's ~25 MB estimate.
3. **Smaller photo textures (≤ 512 px):** cheaper, but visibly softer at 1080p.

## Memory-growth investigation (separate from the gallery)

**Method:** forced garbage collection, then the JS heap, DOM counters, event listeners and GPU object counts every 5 cycles. Then a heap-snapshot comparison by object type.

| Probe | JS heap | DOM nodes / listeners / GPU objects |
|---|---|---|
| Baseline, full journey × 40 (tunnel → room → match → back → back) | 9.65 → 11.78 MB (+22%) | flat |
| Gallery, full journey × 40 | 10.44 → 12.55 MB (+20%) | flat |
| Baseline, **tunnel only, no navigation** × 80 | 8.81 → 10.66 MB | flat |
| Gallery, tunnel only × 40 / rooms only × 40 | 9.71 → 11.17 / 10.06 → 11.73 MB | flat |

**Heap-snapshot comparison** (baseline, after 10 and after 70 tunnel walks): the heap grew 1.05 MB in total.
- **89% (934 KB) is V8 compiled code**, generated as the JavaScript engine optimises code.
- **~65 KB** is V8 internal bookkeeping (`WeakArrayList`).
- **~50 KB** is browser performance-timing entries, which the browser caps.
- **GOAT's own objects** (arrays, objects, strings) grew by **under 1 KB**.

**Findings:**
- The growth **exists before the gallery and without any navigation**, so it isn't the router keeping pages (the earlier hypothesis was wrong). The router keeps one hidden copy of the previous page, but that's a constant amount.
- **No leak was found** in GOAT objects, DOM nodes, event listeners or GPU objects.
- The growth is engine-level: compiled code and the browser's own buffers.
- The gallery adds a constant ~0.8 MB and doesn't change the growth rate.
- **Not resolved:** the "< 10% heap growth" criterion still fails as written.
- **Suggested change (owner decision):** measure the criterion on application-retained objects (heap-snapshot diff, excluding compiled code), or after a longer warm-up.

## Compromises and open points

1. **1080p walk p95 regression of +6 ms with photos** (above). This needs an owner decision on the options.
2. No hairline shadow under frames: it would have been a seventh draw call.
3. Captions are hidden in the 3D view at the owner's request; they appear only on keyboard focus.
4. Keyboard focus on a hidden caption walks the camera to its frame first, so for keyboard users Esc restores that spot. For mouse and touch users, Esc restores the position from before the click.
5. G9 and G17 are weak photos; replacements are suggested later.
6. The heap criterion's measurement method needs an owner decision (above).

## Follow-up: compressed photo textures (KTX2 / Basis Universal), 2026-11-16

**Status: implemented, performance not measured.** The owner chose to skip further performance work and commit.

- **Format:** UASTC (quality level 2, RDO 1.0, Zstandard), with mipmaps and sRGB. Measured quality against the source on the Intel HD 520 (transcoded to BC7): 39.2–41.9 dB PSNR on three representative photos, indistinguishable at 2× zoom. ETC1S was rejected: 31–36 dB, with visible smoothing.
- **Assets:** 15 display copies in `public/gallery/ktx2/` (~7.9 MB, against ~4.6 MB of JPEGs). The licensed originals (`public/gallery/*.jpg`) and their licence records are unchanged; the JPEGs still serve the information panels and act as the fallback.
- **Transcoder:** three.js's `basis_transcoder` (vendored, byte-identical) in `public/basis/`: ~217 KB with brotli, ~260 KB with gzip. It's fetched only when the first photo is needed.
- **Runtime:**
  - progressive loading by chapter (load within 22 m, release beyond 34 m)
  - transcoding in a worker to the GPU's own format (BC7 on the HD 520; ASTC or ETC2 on phones)
  - at most one upload per frame
  - per-photo fallback to the JPEG path if KTX2 fails
- **GPU memory:** ~1 byte per pixel, against 4 with RGBA. That's ~9.3 MB if all 15 photos were resident; 7 resident photos measured 5.2 MB.
- **Performance validation was not completed.** The three-build comparison (no gallery / JPEG / KTX2) was stopped by the system for low memory after one 1080p run per build, which is too few to conclude anything. **The 1 ms walking target is therefore unverified for KTX2**, and the JPEG build's +6 ms regression above remains the last measured result.
- **Tests:** the complete suite passed on a fresh production build. Two of three full runs had 2–3 intermittent load-related failures, each in a different test, and each passes repeatedly in isolation.
