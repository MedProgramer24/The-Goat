# M2 Vertical Slice — Results (for owner review)

**Date:** 2026-11-14. **Scope:** the first stretch of the tunnel, with the Sporting CP and Manchester United doors (owner-approved). Local-only. Placeholder content only (no years or statistics).

## What was built

- **3D stage on `/en`.** Loaded after the HTML, and only if the capability check passes (WebGL2, no Save-Data, memory ≥ 4 GB when reported, no 2D preference). The HTML home is always rendered underneath.
- **Procedural corridor.** No downloaded assets.
  - Concrete with runtime-generated grain.
  - "Baked" vertex lighting: pools under fixtures, getting warmer toward the pitch.
  - Instanced ceiling ribs and light fixtures.
  - Skirting, cable trays and kerb lines, plus a brass timeline inlay with chapter markers.
  - Fog, and a floodlit end glow.
- **Doors.** Steel slab, frame and kick plate; stencilled numeral and club name in Big Shoulders (drawn on canvas); brass era plates (Manchester United has two: "2 · 5"); a wired-glass vision panel; club-tinted light under the door and on the floor. A real opening in the wall leads to a lit room recess.
- **Interaction.**
  - Proximity glow and an HTML callout, placed opposite the door: chapter, name, "Years pending verification", **Enter**, plus the two era links for Manchester United.
  - Hover and click on the 3D door.
  - The opening sequence (≤ 1.2 s): face the door, swing it open, flood with light, fade, navigate. **Esc** cancels before the point of no return.
- **Club page.** A short "room" entrance in the club tint, with none under reduced motion. **"Back to the tunnel"** → `/en?door=<slug>`: the camera starts facing the open door, which then closes, at the same position.
- **First-visit intro.** Lights switch on near to far, ≤ 2.4 s, skippable. None under reduced motion or when returning.

## Controls (no conflicts)

| Input | Effect |
|---|---|
| Scroll (wheel, trackpad, scrollbar, Page Down, Space) | Native scrolling of the runway moves the camera. Never hijacked. |
| Touch swipe | Native scrolling (`touch-action: pan-y`). No custom touch gestures. |
| Mouse drag (left button) | Scrolls the runway: drag up walks forward. A drag never counts as a door click. |
| Mouse move (no button) | Head movement only (±4° / ±2°). Off under reduced motion. |
| ← / → | Previous / next door. Repeated presses chain correctly. |
| Enter | Opens the focused door control |
| Esc | Cancels an opening before the point of no return |

## Measurements: Intel HD 520 (ANGLE/D3D11), production build

| Run | Median frame | p95 | p99 | JS heap | Context lost |
|---|---|---|---|---|---|
| 1080p desktop | 16.7 ms | **18.6 ms** | 21.7 ms | 12 MB | 0 |
| 720p desktop | 16.7 ms | 20.2 ms | 56.8 ms (rare spikes) | 14 MB | 0 |
| Mobile *emulation* (390×844 @3×, touch, CPU 4× slower, desktop GPU) | 16.7 ms | 21.7 ms | 45.4 ms | 14 MB | 0 |

- **Targets:** median ≤ 20 ms ✅, p95 ≤ 33 ms ✅. 60 fps is the screen's refresh limit.
- **Scene:** 45 draw calls, about 8.8k triangles, 14 generated textures, **0 KB downloaded 3D assets**.
- **3D JavaScript:** **242 KB** compressed, extra on `/en` only (budget ≤ 300 KB ✅). Other pages load no 3D code.
- **Open issue (not M2):** content pages transfer **181 KB** of JavaScript against the earlier 130 KB target. This predates the 3D work; it comes from the next-intl client provider added with the site pages. To be addressed separately.
- **Not measured here:** a **real phone**. Local servers are bound to 127.0.0.1 by design, so a phone can't reach them. Measuring on a phone would need your decision to bind temporarily to the LAN. `?perf=1` exposes the frame-time data.

## Tests

- 68 unit tests, including the rail maths.
- End-to-end on the production build:
  - 3D activation, with an aria-hidden canvas
  - keyboard approach
  - the full Sporting journey, returning to the exact door position
  - United's two eras
  - Esc cancel
  - "Walk the tunnel" starting the walk
  - the `?3d=off` fallback, and returning to the door card in 2D
  - the 2D toggle persisting across reloads
  - reduced motion (no intro)
  - axe accessibility on every page

## Originality notes

Every element is produced in this repository: procedural geometry, runtime-generated textures, and our own timelines. Its sources are real stadium service tunnels and the approved M3 door and timeline concepts. ITomDev was used only as a reference for the interaction idea. None of its artwork, geometry, textures, shaders, layouts or animations was used or studied for reuse.

## Known limitations / next decisions

1. **Visual polish:** door materials are flat-shaded, and there are no wall details beyond trays and skirting. Possible additions, each within budget: ceiling-light glow on the walls, dust in the light beams (high tier only), a more detailed room interior.
2. **The rest of the corridor** (Real Madrid, Juventus, Al Nassr, the end portal) waits for your review, as agreed.
3. **A real-phone measurement** needs a LAN-binding decision from you.
