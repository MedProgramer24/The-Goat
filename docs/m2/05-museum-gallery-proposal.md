# M2 — The Ronaldo Museum Gallery (proposal)

## Owner decisions (2026-11-15) — direction approved, build not yet started

| # | Decision | Effect on this proposal |
|---|---|---|
| D1 | Each chapter's photographs **lead up to its club door** (chronological walk). | §2 layout as written. |
| D2 | Opening a photograph **must not change the URL or browser history**. Its info panel opens inside the 3D world; **Esc closes it and restores the previous camera orientation**. | Panel state only. The camera's pose (rail position and look direction) is saved when a frame opens and restored on close. Back/Forward ignore the gallery entirely. |
| D3 | **No unverified years.** Use the existing pending-verification approach. | Captions show chapter and club. The year slot uses the existing "Years pending verification" treatment until the M1 evidence process verifies it. (§4's "omit" is replaced by "pending".) |
| D4 | Prepare a **shortlist of freely licensed candidates** with full rights documentation; **download, integrate and display nothing yet**. | See `06-gallery-photo-shortlist.md`. Placeholders stay. |

**Additional conditions:**
- Preserve the tunnel, rooms, navigation, URLs and camera path.
- Stay within the draw-call, memory and bundle budgets in §6.
- **Test the lighting on the Intel HD 520.**
- The **p95 frame-time regression must not exceed 1 ms.** Because run-to-run variance on this laptop was large (see `04-…results.md`), it is measured as an A/B comparison in one session: baseline build vs gallery build, alternating, 3 runs each, at 1080p and 720p. The median of each set's p95 is compared, and the same comparison is run for the room scenario.
- **The existing JS-heap growth (+14.8% over 20 cycles) stays an open issue.** It isn't considered resolved because the gallery itself never unloads. The memory cycle is rerun with the gallery in place, and any change is reported.
- The build starts only after you have reviewed this proposal and the shortlist.

**Status:** direction approved by the owner (2026-11-15, decisions above). Implementation waits for review of this proposal and the photograph shortlist. Nothing implemented.
**Scope:** the tunnel walls only. Doors, rooms, camera, URLs, history and the loader stay as they are.

## 1. What the tunnel is today (the constraints)

| Fact | Value | What it means for the gallery |
|---|---|---|
| Corridor | 4.2 m wide, 3.0 m high, z = +3 → −96; camera rail z = 0 → −82, eye 1.65 m | Frames hang flush on both walls; the camera never comes closer than ~2 m, so frames can't obstruct movement. |
| Doors (z) | Sporting −14 (left), United −29 (right), Real Madrid −44 (L), Juventus −58 (R), Al Nassr −72 (L) | Doors are the climax of each stretch; frames keep clear of them. |
| Other wall features | Return marker −65 (floor trace on the right), reserved frame −84 (right), cable tray at 2.68 m, skirting to 0.18 m | Frames sit between 0.9 m and 2.3 m height; nothing near −84. |
| Labels | Door labels appear within 12 m; tunnel title floats mid-corridor at −7 | Frame captions must be quieter and appear closer (≤ 5 m). |
| Budget used (measured) | ~94 draw calls (tunnel + one room loaded) of 120; ~11k of 60k triangles; HD 520 1080p median 16.7 ms | **About 25 draw calls of headroom.** One mesh per frame part (~6 × 28 frames ≈ 170 calls) is impossible; the gallery must be instanced or merged. |

## 2. Gallery layout: each chapter's gallery leads up to its door

Walking the tunnel becomes reading the career in order: you pass a chapter's photographs, then reach its door. The gallery starts at the very first step, so the museum is felt immediately.

```
z:  0 ─────────── −14 ─────────── −29 ─────────── −44 ─────────── −58 ────── −65 ────── −72 ─────── −82
     Ch 1 Sporting  │door 1   Ch 2 United    │door 2·5  Ch 3 Real     │door 3   Ch 4 Juve  │door 4  Ch 5   ●  Ch 6 │door 6  Ch 6 finale │pitch
     (entrance)     L         2003–09*        R         Madrid        L                    R      United  return  L       (centrepiece)
                                                                                                 2021–22*
```
\* Years appear on screen only when verified (see §4). Your brief gives them, but under the project's evidence rules a brief isn't a source yet (decision D3).

| Chapter | Wall stretch (z) | Frames | Arrangement |
|---|---|---|---|
| 1 · Sporting CP | −1.5 → −11.5 | 6 | Centrepiece on the right wall (door wall is left); a salon cluster of 3 small frames + 2 standard on the left. |
| 2 · Manchester United (first era) | −16 → −27 | 6 | Centrepiece on the left (door is right); supporting frames on the right, ending 1.8 m before the door. |
| 3 · Real Madrid | −31 → −42 | 6 | Centrepiece right; supporting left. |
| 4 · Juventus | −46 → −56 | 5 | Centrepiece left; supporting right. |
| 5 · Manchester United (return) | −60 → −64.5 | 3 | Small collection on the right, beside the return trace that leads back to the United door. |
| 6 · Al Nassr | −66.5 → −70, then −74 → −80 | 2 + 1 | Two supporting frames before the door; one final centrepiece after it, lit against the pitch glow. |

**Total: 29 frames.** Three size classes, varied orientation:

| Class | Size (outer, m) | Hung at (centre) | Role |
|---|---|---|---|
| Centrepiece | 1.30 × 0.90 landscape or 0.90 × 1.15 portrait | 1.60 m | One per chapter, on the wall **opposite** its door, so the two never compete. |
| Standard | 0.62 × 0.48 / 0.48 × 0.62 | 1.55 m | Supporting rhythm, 1.2–1.6 m apart. |
| Small | 0.36 × 0.46 | grouped 2–3, 0.18 m gaps | "Supporting collections" (salon hang). |

**Keeping the doors in charge:**
- No frame within 1.8 m of a door's centre on its own wall, nor within 1.0 m opposite it.
- Gallery light is neutral warm and dimmer than door light. Doors keep their club tint, floor glow and 12 m labels.
- Captions appear only within ~5 m.

**Museum treatment:**
- A dark satin metal frame with a slight depth (0.04 m) and a pale mat (passe-partout).
- A small ceiling track spot above each frame, with a soft baked light wash on the wall.
- A hairline shadow line under each frame. A thin brass rail under centrepieces.

All of it uses the existing baked/unlit approach: no real-time lights or shadows.

## 3. Interactions

- **Approach:** the nearest frame's spot and wash rise slightly as you pass, from 70% to 100% over ~3 m. No motion, just light. It works the same way as the door proximity glow today.
- **Caption:** a small, real-HTML caption below the frame. It's anchored like the door labels, fades in within ~5 m, and contains only verified fields (§4).
- **Select:** click or tap the frame, or Tab to its caption and press Enter. A clean info panel opens, docked beside the scene like the room stations:
  - the photograph
  - chapter and club
  - verified year, if any
  - description, if verified
  - the credit and licence line

  The camera eases on the rail to face the frame (a small turn, no leaving the rail). Esc closes it. Reduced motion means no camera turn.
- **History:** opening a frame never changes the URL or browser history (decision D2). Esc closes the panel and restores the camera orientation from before it opened. Back, Forward, the tunnel position and room navigation are untouched.
- **Keyboard:** captions are buttons, so the gallery is reachable by Tab. Arrow keys still jump door to door.

## 4. Authenticity and content rules (built into the data, not just the art)

A new content file, `src/content/gallery.ts`, holds the exhibit list. It's view content, like `placeholder.ts`, and it does not freeze the M1 schema. Each entry has:

- position: chapter, wall, z and size class
- `image`: `null` for a placeholder, or a licensed image with `src`, `credit`, `licence`, `sourceUrl` and `permissionNote`
- `caption.year`: `null` until it's verified through the M1 evidence process, with a source reference

The rules:
- **Placeholders are clearly identified.** Each one is a neutral, tinted card at the frame's real proportions, reading "Photograph pending licence" with the chapter number and club. There are no silhouettes, players or anything that could pass for a depiction. They're drawn in the browser, so nothing is downloaded.
- **Captions show only what's known.** The chapter number and club (structural facts you gave us) always show. A year shows only when `caption.year` is verified; until then the caption uses the existing "Years pending verification" treatment (decision D3).
- **No image without a licence record.** A test fails the build if any exhibit has an `image` but no `credit` or `licence`.
- **No AI images and no copied web images**, in code review and in the data rule above.

**Possible image sources, for later and your decision (D4):**
- Wikimedia Commons (some CC BY / CC BY-SA photos of Ronaldo exist; credit required, per-image check)
- licensed editorial photos from agencies (paid; terms for a non-commercial fan site must be confirmed)
- the clubs' media departments (permission)
- your own photographs

Image rights *and* personality rights are both considerations. The fan-project disclaimer stays visible.

## 5. Image-loading strategy

**Phase 1 (this change): placeholders.**
- All placeholder faces are drawn once into one 2048 × 1024 canvas atlas while the loader is showing, before "Enter the tunnel". This costs ~20–40 ms of main-thread work with no network.
- Low tier (phones, and Intel GPUs under stress) uses a 1024 × 512 atlas.

**Phase 2 (when licensed images exist):**
- One small image per exhibit in `public/gallery/`, encoded as WebP/AVIF, 1024 px on the long edge (centrepieces) or 640 px (others). That's roughly 60–150 KB each.
- Images are loaded by proximity: the current chapter and the next one, decoded off the main thread with `createImageBitmap`, then uploaded.
- At most two chapters stay resident on the GPU; others go back to their placeholder.
- The atlas keeps working as the fallback, and a failed load shows the placeholder.
- If GPU memory gets tight on phones, add KTX2/Basis compressed textures (~200 KB one-off transcoder). That isn't needed for placeholders.

## 6. Expected performance cost

| Item | Cost | Budget after |
|---|---|---|
| Draw calls | **+6** (all frames share instanced meshes: frames, mats, photos (one merged mesh on the atlas), spot fixtures, light washes, brass rails) | ~100 of 120 |
| Triangles | +~1.5k | ~12.5k of 60k |
| GPU memory, phase 1 | +8 MB (2048 × 1024 atlas with mipmaps ≈ 11 MB); low tier +3 MB | within 64 MB |
| GPU memory, phase 2 | up to ~25 MB resident (two chapters of photos) | within 64 MB; KTX2 if needed |
| JavaScript | +5–7 KB compressed (gallery geometry, proximity, panel). Part of the world core (now 147 KB of 300 KB). | ~155 KB |
| CPU per frame | +29 caption projections (as for door labels); proximity check on the nearest frame only | < 0.3 ms expected |
| Fill rate | 29 small additive wall washes (overdraw kept low by keeping them small and soft) | main risk on the HD 520; measured before/after |
| Memory cycle | Gallery is permanent (never mounted or unmounted), so no growth | unchanged |

**Acceptance (measured on the HD 520 in production, as before):**
- 1080p walk median ≤ 20 ms and p95 ≤ 33 ms, with **no more than +1 ms p95** versus today's run
- ≤ 120 draw calls
- 0 context losses
- e2e: captions and the panel are reachable by keyboard; axe passes; the no-years guard still passes; Back/Forward and room journeys unchanged

## 7. What does not change

- Doors, rooms, stations, URLs and history behaviour
- the loader, HUD, sound, readable layout and camera rail
- the tunnel geometry, except the new wall items and their baked light

In the readable layout (no WebGL or no JavaScript), the gallery appears as a simple "Gallery" list per chapter: the placeholder notice, chapter and club captions, and no images.

## 8. Decisions needed

- **D1 Layout:** does each chapter's gallery **lead up to its door** (recommended, as above), or **follow** it (photos after you pass the door)?
- **D2 Exhibit URL:** should opening a frame stay **panel-only, with no URL** (recommended for placeholders; zero history changes)? The alternative is a shareable address such as `/en/gallery/<id>` (Back closes it), better added once real photographs exist.
- **D3 Years in captions:** do the years in your brief count as verified, or should they wait for M1 evidence (recommended: wait, consistent with "years pending verification" everywhere else)?
- **D4 Image source:** should I prepare a shortlist of Wikimedia Commons candidates with their licences for your approval, or will you supply or license the photographs yourself? Nothing is fetched until you choose.
