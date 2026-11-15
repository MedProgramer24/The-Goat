# M2 — Continuous-World Vertical Slice: Results

**Status:** built, ready for owner review (2026-11-15). Implements `03-continuous-world-plan.md` §10.
**Branch:** `m1` (local only, not pushed, not merged).

## What was built

| Area | Delivered |
|---|---|
| Routes | `(world)` group with one persistent canvas in its layout; `/en`, `/en/about`, `/en/clubs/<club>`, `/en/matches/<slug>`. Style lab moved to `(site)` with the old header/footer. |
| Tunnel | All five doors in career order, the chapter-5 return trace to the United door, the reserved unlit frame, and the floodlit pitch beyond the tunnel mouth. |
| Sporting CP room | Real 3D room behind its door (same world coordinates; the camera walks through the doorway). Stations: chapter board, season board (chalk), statistics (LED unit), match wall (tickets), match display (screen), exit sign. |
| Manchester United room | Chapter board with era switch (Era 1 · Chapter 2 / Era 2 · Chapter 5), statistics, exit. |
| Real Madrid, Juventus, Al Nassr | Door, label and "Room in preparation"; the door rattles instead of opening. Their addresses return 404 until the rooms are built. |
| Match interaction | Ticket → `/en/matches/<slug>` → match display panel (Programme Mode card). Back closes it, Forward reopens it. |
| Panels | Server-rendered HTML anchored to 3D objects (labels follow the objects each frame; off-screen stations wait at the screen edge with an arrow). Open panels dock beside the scene (bottom sheet on phones) and the camera re-centres the scene next to them. |
| Navigation | URL is the source of truth. Push for entering rooms and matches; Back/Forward and "Back to the tunnel" use the real history entry; the tunnel position is restored. Direct links place the camera directly (no Enter step). |
| Loader / HUD | Loader with title, progress, disclaimer and "Enter the tunnel" (first tunnel visit per session). HUD: GOAT mark (info panel), location, Menu (every chapter, controls help, optional "Look with phone"), Sound toggle (`aria-pressed`, off by default). |
| Sound | Synthesised in the browser (crowd murmur rising toward the pitch, room tone, door latch). No audio files. The audio context is only created by the Sound button. |
| Readable layout | Automatic when WebGL2 is unavailable, on Save-Data/very low memory, or when the graphics context is lost and not restored within 3 s. Same HTML, laid out as a page. No 2D button. |

## Measurements (production build, Intel HD 520, ANGLE/D3D11)

Two runs; the laptop's dev server was also running, and run-to-run variance is significant. Headless Chromium starts at the **low** quality tier, so these are the cheapest settings, not the default desktop tier.

| Scenario | Run 1 p50 / p95 (ms) | Run 2 p50 / p95 (ms) | Target |
|---|---|---|---|
| 1080p walk | 16.7 / 20.3 | 16.8 / 31.2 | ≤ 20 / ≤ 33 |
| 1080p door transition | 16.7 / 18.7 | 16.6 / 19.1 | |
| 1080p room stations | 16.7 / 18.8 | 16.8 / 23.2 | |
| 720p walk | 16.7 / 19.6 | 16.7 / 38.3 | |
| 720p room stations | 16.7 / 18.2 | 16.7 / 22.1 | |
| Mobile emulation (CPU 4× slower), room | 16.6 / 20.2 | 17.3 / 48.5 | |

- Draw calls in a room: 43 (desktop), 37 (phone). Tunnel with a room mounted: 94. Triangles about 10–11k. Budget: ≤ 120 / ≤ 60k.
- Context losses during all runs: **0**.
- **Memory cycle** (tunnel → room → match → back → back): GPU geometries and textures **flat** (0% growth). JS heap 11.7 → 13.4 MB after 20 cycles (**+14.8%, above the < 10% target**), 13.8 MB after 40. The growth is slowing (+1.2, +0.5, +0.2, +0.2 MB per 10 cycles), which fits the router keeping visited pages for instant Back/Forward rather than a leak. Not yet proven; flagged for review.
- **JS transferred (compressed):** readable layout 286 KB; full world 436 KB; 3D-only delta 147 KB (target ≤ 300 KB); room chunk 3 KB (target ≤ 40 KB). The world shell, including GSAP, also loads in the readable layout. Splitting it out is a possible follow-up.

## Tests

- Unit (Vitest): 76 passing, including the world map, rooms, anchors and URL → location.
- E2E (Playwright, production build): 82 passing, 32 skipped (3D and axe checks under no-JS). New `world.spec.ts` covers the persistent canvas, keyboard journey with camera pose, Back/Forward pose restore, match Back/Forward, direct links, rooms in preparation, the menu, sound not playing before the toggle, reduced motion, context loss → readable layout, and `?3d=off`. `world-pages.spec.ts` covers the panels, 404s, the no-years guard, the disclaimer and axe on every world address.
- Playwright now runs with 2 workers: more parallel software-WebGL browsers starved each other and caused timing failures.

## Known gaps and decisions for review

1. Heap growth is above the target (see above).
2. Frame-time variance: run 2 exceeded p95 targets in the tunnel walk at 720p and in mobile emulation. Real-phone measurement still needs the LAN decision.
3. Controls help and "Look with phone" sit inside the Menu panel (the HUD was too crowded on phones), not as separate HUD buttons.
4. One lazy `room` chunk serves both rooms (it is 3 KB; per-room chunks add nothing yet).
5. Panels dock beside the scene rather than being projected onto the boards in perspective; the camera re-centres the board next to the panel.
6. Room art is deliberately simple (baked light, boxes, generated boards); polish is a later step.
