# M2 Implementation Plan — The Interactive 3D Tunnel

**Status:** Proposal for owner review (2026-11-14). Nothing installed or built.
**Goal:** the visitor feels they physically enter and walk through a football players' tunnel, one chapter of the career at a time, and step through a door into a club.
**Fixed constraints:**
- Local-only.
- The HTML pages remain the content and navigation foundation.
- 3D is an enhancement, never a requirement.
- Target hardware: Intel HD 520 / 8 GB RAM, and mid-range phones.
- Placeholder content only. No years or statistics until audited data exists.
- ITomDev is an *interaction* reference only. None of its artwork, geometry, textures, shaders, layout or animation is used or studied for reuse.

---

## 1. Scene and camera architecture

```
/en (home)
├─ HTML layer (always rendered, server-side): hero, door list, timeline links ← the real controls
└─ Tunnel stage (client-only, loaded after first paint, only on capable devices)
   ├─ <Canvas> (React Three Fiber), fixed to the viewport inside a sticky "stage"
   │   ├─ Corridor (procedural geometry, instanced ribs/lights)
   │   ├─ Doors ×5 (procedural meshes; stencils drawn to canvas textures)
   │   ├─ Floor timeline (brass inlay, chapter markers)
   │   ├─ End portal (floodlit pitch glow)
   │   └─ CameraRig (rail + look offset + door focus)
   └─ HTML overlay (on top of the canvas): door labels, "Enter" buttons, motion/2D toggle, progress
```

- **One `<Canvas>` on the home page only** (V2 option C, "persistent only where the 3D lives"). Club pages stay pure HTML in this milestone. A 3D club room, which may need the canvas to persist across routes, is a later step with its own measurement spike (V2 §3).
- **State.** A tiny store holds the scene state: `progress` (0–1 along the corridor), `focusedDoor`, `openingDoor`, `tier` and `motion` (full or reduced). React state would re-render the canvas on every scroll tick, so the store lives outside it. Proposed dependency: `zustand` (about 1 KB), already listed in V1.
- **Loading.**
  - The stage is a client component loaded with `next/dynamic` (`ssr: false`) **after** the HTML has painted.
  - It loads only if the capability check (§6) passes.
  - Until then, and whenever the 3D can't run, visitors see today's HTML home page unchanged.
- **The URL stays the source of truth.** A door is a real link to `/en/clubs/<slug>`. Returning uses `/en#door-<slug>`, so the camera starts at that door. The browser Back button works naturally.

## 2. Corridor geometry and visual approach (original)

**Everything is procedural, built in code, with no downloaded 3D models or image textures.** That keeps the payload tiny and the design fully ours.

| Element | Construction | Visual intent |
|---|---|---|
| Tunnel shell | Floor, walls and a lowered ceiling as long box/plane segments, about 4 m wide and 3 m high | Concrete service tunnel |
| Concrete surface | A 256 px noise texture **generated at runtime** on a canvas (no image download), tiled | Subtle, cool concrete grain |
| Ceiling ribs | One `InstancedMesh` (a single draw call), spaced every 2 m | Rhythm and sense of depth |
| Strip lights | Emissive instanced quads that get **denser and warmer** toward the far end | "Earned light": time moves forward |
| Floor timeline | A thin brass inlay strip, with a marker plate at each chapter. Chapter numbers are drawn on canvas textures; **no years** while they're unverified. | Navigation aid in the floor |
| Doors | Steel slab, frame, kick plate, vision panel and **brass era plates** (Manchester United has two). The stencilled club name and chapter numeral are drawn with our own **Big Shoulders** font onto a canvas texture. | The approved door concept from M3, in 3D |
| Light under each door | An additive gradient quad on the floor in the club tint. Its intensity follows proximity. | Club identity as *light only*, with no crests |
| End portal | A bright, overexposed quad plus fog toward the pitch. A reserved, unlit frame for the future Portugal chapter. | The pitch waiting at the end |
| Atmosphere | Exponential fog in a warm dark tone, and a vignette done with CSS over the canvas | Cinematic depth at almost no GPU cost |

**Lighting without real-time cost:** no shadows and no expensive post-processing.
- Light is mostly **emissive materials plus fog plus pre-computed brightness per vertex** along the tunnel. Brightness is calculated in code from the distance to the end portal.
- **One** hemisphere light, and at most one directional light.
- Materials are `MeshLambertMaterial` or `MeshBasicMaterial`, which are cheap on integrated GPUs.

**Rough scene budget:** under 30k triangles, about 25–40 draw calls (thanks to instancing), and 3–6 small generated textures.

## 3. Camera movement and navigation controls

**The camera runs on a rail.** It never roams freely, because free roaming disorients people and costs more.
- The rail is a gentle curve down the middle of the corridor at eye height (1.65 m).
- The camera's position on the rail is `progress` (0 = the dressing-room end, 1 = the pitch).
- The camera always follows **smoothly**: each frame it moves part of the way toward the target, so it's never jerky.

| Input | Behaviour |
|---|---|
| **Scroll** (wheel, trackpad, scrollbar, Page Down, Space) | The page has a tall "runway" section with the canvas pinned in it (`position: sticky`). **Native scroll position maps to `progress`.** Scrolling is never hijacked: it's ordinary browser scrolling, so the browser's behaviour, scroll restoration and assistive technology all keep working. |
| **Touch swipe** | Native scrolling, the same as above |
| **Mouse drag** | Drag forward or back scrolls the runway. A light inertia effect is optional. |
| **Mouse move** | A subtle "look around" offset: the head turns at most ±4° sideways and ±2° up and down. **Disabled under reduced motion.** |
| **Keyboard** | Tab moves through the doors in the HTML overlay. Each focused door glides the camera to it. ← / → jump to the previous or next door. Enter opens a door. Esc goes back or cancels. |
| **Soft snapping** | After scrolling stops, the camera eases toward the nearest door if one is within about 1.5 m. It never fights the user. |
| **Reduced motion** | No look-around offset and no gliding. The camera **cuts** between doors with a 200 ms crossfade. |

## 4. Door interaction and opening animation

**Proximity:** as the camera approaches a door (within about 6 m):
- the light under the door brightens
- the era plates catch the light
- the vision panel glows in the club tint
- an HTML label fades in beside it, showing the club name, chapter number(s), "Years pending verification" and an **Enter** button

**Hover** (desktop, with a raycast against the door's simple outline) gives the same highlight, plus a pointer cursor.

**Opening sequence** (one GSAP timeline, ≤ 1.2 s in total, interruptible until the navigation step):

| Time | Action |
|---|---|
| 0–0.45 s | The camera turns to face the door and steps up to it (`power2.inOut`) |
| 0.35–0.85 s | The door swings inward on its hinge, 0° → 100° (`power3.out`). A latch click plays only if sound is enabled (off by default). |
| 0.55–1.0 s | Light floods out: the floor light and an additive glow plane ramp up in the club tint |
| 0.85–1.2 s | A full-screen overlay fades to the club tint and dark tones, then navigation to `/en/clubs/<slug>` (prefetched in advance) |

- **Esc or Back** during the first 0.85 s reverses the timeline.
- **Reduced motion:** the door opens instantly, followed by a 200 ms fade, then navigation.
- **No JavaScript or no WebGL:** the door is simply a link.

**Manchester United:** one door with two era plates. **Enter** leads to the club page, and the overlay offers "Era 1 · Chapter 2" and "Era 2 · Chapter 5 (return)" as direct links (`#era-2`, `#era-5`). When the camera passes chapter 5's floor marker, a light trace runs back along the inlay to the United door. That's the "return" moment.

## 5. Transition between the corridor and the club pages

- **Into a club:** after the fade, the club page loads with a short **"room" entrance**:
  - a CSS radial glow in the club tint fades from bright to calm
  - the door artwork and heading rise by 8 px
  - total under 400 ms; none at all under reduced motion

  Visually the visitor steps out of the light into the room. The club page is the existing HTML page, unchanged in structure.
- **Back to the corridor:** "Back to the tunnel" links to `/en#door-<slug>`. The home page reads the hash, sets the scroll runway to that door, and starts with the camera facing the door **as it swings shut**. The browser Back button gives the same result, through scroll restoration and the hash.
- **Later, not in this milestone:** a real 3D club room behind the HTML content would need the canvas to persist across routes. That will be decided by measurement (V2 §3, option A vs C) before it's built.

## 6. Performance strategy and fallback

**Capability check before loading any 3D code.** The 3D stage loads only if all of these are true:
- WebGL2 context creation succeeds
- `navigator.connection.saveData` is not true
- `deviceMemory` is 4 GB or more when reported (8 GB passes)
- the user hasn't chosen "2D mode" (stored locally, reversible at any time)

`prefers-reduced-motion` doesn't block the 3D. It switches the experience to reduced-motion behaviour.

**Quality tiers** (chosen at start, then adjusted by a frame-time monitor):

| Tier | Device pixel ratio | Ribs and lights | Extras |
|---|---|---|---|
| High | ≤ 1.5 | Full | Dust motes in the light (one instanced points draw call) |
| **Medium (HD 520 target)** | 1.0 | Full | None |
| Low (weak phones) | 0.75 | Half | None, and shorter fog distance |

**Runtime rules:**
- Render only when something changes (`frameloop="demand"`): scroll, pointer, animation, or a resize.
- Pause entirely when the stage is off-screen or the tab is hidden.
- A ~2 s rolling frame-time monitor: if p95 is above 33 ms, drop one tier.
- If **WebGL context is lost**, or the stage throws an error, an error boundary removes the stage and the HTML home remains.

**Budgets:**

| Budget | Target |
|---|---|
| 3D JavaScript (three + R3F + GSAP + our code) | ≤ 300 KB gzipped, loaded after first paint, home page only |
| Downloaded 3D assets | **0 KB.** Everything is procedural; fonts are already self-hosted. |
| HD 520 at 1080p, medium tier | Median frame time ≤ 20 ms (≈ 50 fps), p95 ≤ 33 ms, during scrolling and door opening |
| Mid-range phone, low tier | Median ≤ 22 ms, p95 ≤ 33 ms, after a 3-minute run (to include thermal throttling) |
| GPU memory | ≤ 64 MB |
| Time to interactive tunnel on this machine | ≤ 2.5 s after page load, with the HTML usable immediately |

**How I'll measure it:**
- a development-only frame-time recorder that exports p50/p95
- Chrome performance traces
- a Playwright check that JavaScript on non-home pages hasn't grown

Real measurements on your HD 520 are part of the acceptance criteria.

**Fallback is the current HTML home page:** door cards, timeline links and the "Walk the tunnel" button. It's always rendered and fully usable. A visible **"2D mode / 3D mode"** toggle lets anyone switch.

## 7. Dependencies (exact versions pinned at install)

| Package | Why | Notes |
|---|---|---|
| `three` | The renderer | Required |
| `@react-three/fiber` | React integration for Three.js | Required. Its React 19 compatibility will be checked at install. |
| `gsap` | The door and camera timelines | Required. Free licence for this use, to be confirmed at install. |
| `zustand` | The scene store, outside React state | Small |
| `@react-three/drei` | **Not planned.** The few helpers needed (frame-time monitor, text-to-canvas) are about 50 lines of our own code. | Avoids pulling in a large dependency tree |

No post-processing libraries, no physics, no model loaders.

## 8. First vertical slice (proves the experience)

**Scope:** the **first stretch of the tunnel**, with the Sporting CP door and the Manchester United door (two era plates), then fog leading to a glimpse of the next stretch.

**What it must prove, end to end:**
1. **Entering:** the home page opens into the tunnel. The camera sits at the dressing-room end, with a short (≤ 3 s), **skippable** settle: lights flicker on in sequence, starting near you. There's no intro under reduced motion or on return visits.
2. **Exploring:** scroll, swipe, drag or the arrow keys move the camera along the rail. Mouse movement gives a subtle look-around.
3. **Proximity:** both doors light up as you approach, and their HTML labels with Enter buttons appear.
4. **Entering a door:** the full opening sequence on Sporting CP, a fade, then the Sporting CP club page with its "room" entrance.
5. **Returning:** "Back to the tunnel" returns you facing the Sporting CP door as it closes. The browser Back button also works.
6. **The return moment:** United's door shows two plates, and its overlay offers both era links.
7. **Accessibility:** a keyboard-only run-through; reduced motion; the 2D toggle; forcing "no WebGL", which falls back to today's HTML home.
8. **Performance:** frame times measured on your HD 520 against §6.

**Acceptance criteria:**
- **Functional:** criteria 1–7 pass, each with an automated Playwright check where possible. The canvas itself is tested through store state and DOM; the visuals are reviewed by you.
- **No regression:** all existing CI checks pass (lint, types, CSS direction, fonts, unit and e2e tests). The HTML home is unchanged when 3D is off.
- **Performance:** the medium tier on the HD 520 meets ≤ 20 ms median and ≤ 33 ms p95, measured and recorded. The 3D JavaScript is ≤ 300 KB gzipped, with 0 KB of downloaded assets.
- **Accessibility:** axe shows 0 serious or critical issues with 3D on. Every 3D action has an HTML control. The canvas is hidden from assistive technology.
- **Originality:** all geometry, textures and animation are produced in this repository. A short "originality notes" section in the PR lists what each element is based on: real tunnel architecture and the approved M3 concepts.

**Estimated effort:** about 6–8 focused working sessions for the slice. The rest of the corridor (the other three doors, the end portal, a polish pass) is about 4–6 more sessions after you review the slice.

## 9. After the slice (for planning only)

1. The remaining doors (Real Madrid, Juventus, Al Nassr), the end portal, and the full lighting progression.
2. Mobile tuning on a real phone.
3. Optional ambient sound, off by default.
4. Spike: a 3D club room behind the HTML club page (canvas persistence, A vs C, measured).
5. Floor timeline years appear only when audited data provides them.
