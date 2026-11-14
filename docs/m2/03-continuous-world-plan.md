# M2 Revised Plan — GOAT as One Continuous 3D World

**Status:** Proposal for owner review (2026-11-14). Supersedes the page-based parts of `01-implementation-plan.md`. The M2 slice (`604d5c1`) is the starting point: its corridor, doors, lighting, measurements and tests carry over.
**Goal:** visiting GOAT feels like entering an interactive world dedicated to Cristiano Ronaldo's career, not like browsing a website.
**Unchanged constraints:** local-only; placeholder content (no years or statistics until audited); original art (ITomDev is only an interaction reference); Intel HD 520 and mobile performance.

---

## 1. The core idea: the HTML *is* the in-world interface

The tension was this: "no visible 2D website" versus "real semantic HTML, with no hidden SEO text". It resolves like this:

- **Every panel you see inside the 3D world is real, server-rendered HTML:** the season board, the statistics display, the match wall, a match's details, the info panel. These panels are drawn *over* the 3D scene and anchored to 3D objects. They're visible, readable, selectable, and reachable by keyboard and screen reader. **The 3D world is the stage; the HTML is the content on it.**
- **Nothing is hidden.** Search engines and screen readers read exactly what sighted users read.
- **Where WebGL is unavailable** (or the graphics context is lost and can't be restored), the same panels lay themselves out as a normal readable page in the Programme Mode style, automatically. There is **no 2D button**, because this is a safety net, not a mode.
- **Direct links work** because each address renders its own panel content on the server, and the 3D world places the camera to match.

## 2. Architecture

```
app/[locale]/(world)/layout.tsx      ← persistent: <WorldStage> (one R3F canvas) + HUD + {children}
  page.tsx                            /en                         → tunnel
  clubs/[club]/page.tsx               /en/clubs/sporting-cp       → that club's room
  matches/[slug]/page.tsx             /en/matches/<slug>          → room + match display open
  about/page.tsx                      /en/about                   → info panel over the tunnel
app/[locale]/style-lab/               (internal, unchanged; outside the world)
```

- **One persistent canvas.** It lives in the `(world)` layout, so navigating between the tunnel, rooms and matches **never unmounts it**. This is option A from V2 §3, now justified by the continuous-world requirement. Its costs (memory growth, a single point of failure) are managed by §7.
- **The URL is the source of truth.** `WorldStage` reads the current route (tunnel, room, or match) and moves the camera there. Client-side navigation keeps the world alive; a direct link or reload rebuilds the scene at that location.
- **The world's state** is a tiny store (it extends the existing `tunnel` store): current location, tunnel progress, camera orientation, focused station, sound and tier.
- **Removed from the world routes:** the website header, the footer, the hero page and the door-card list. **The disclaimer stays visible:** on the loading screen and in the info panel, as required.

## 3. One connected world: geometry

**The rooms physically exist behind their doors** in the same world coordinates. The camera literally walks through the doorway. There's no cut to another scene.

```
          Sporting room (left of tunnel)              United room (right of tunnel)
                 ┌───────────┐                              ┌───────────┐
 dressing  ══════╡ door 1    ╞══════════════════════════════╡ door 2·5  ╞════ … doors 3, 4, 6 … ═══ pitch
 room end        └───────────┘                              └───────────┘
```

- **The complete tunnel:** all five club doors in chapter order (Sporting 1, United 2·5, Real Madrid 3, Juventus 4, Al Nassr 6), the "return" light trace for chapter 5, the reserved unlit frame for the future Portugal chapter, and the floodlit pitch portal at the end.
- **Rooms are lazy-loaded.** Each room is its own code chunk, plus generated textures. It starts loading when you approach its door, and it's disposed when you're far away. At most the tunnel and one room are in memory.

## 4. Movement and controls (the whole world is full-screen, so nothing competes with page scrolling)

| Input | Tunnel | Inside a room |
|---|---|---|
| Wheel / trackpad | Walk forward / back along the rail | Move between stations (previous / next) |
| Touch: vertical swipe | Walk | Move between stations |
| Touch: tap | Tap a door to enter | Tap a station to open it |
| Mouse drag | Walk | Look around (limited yaw) |
| Mouse move | Subtle head movement | Subtle head movement |
| ↑ / W, ↓ / S | Walk | Next / previous station |
| ← / → | Previous / next door | Previous / next station |
| Enter / Space | Open the focused door | Open the focused station |
| Esc / Backspace | Close the info panel | Close the panel, then exit to the tunnel |
| Tab | Moves through the HUD and labelled hotspots (doors or stations), which are real buttons | Same |
| Gyroscope (phones, **optional**) | Look around | Look around |

- **Gyroscope:** off by default. A **"Look with phone"** button in the HUD triggers the permission request (required on iOS). Nothing ever *needs* it.
- **Reduced motion:** cuts instead of camera flights, no head movement, no intro.

## 5. Club rooms with a purpose

### Sporting CP room (full)
A dressing room of about 7 × 5 m, lit in the club tint, with benches, lockers and a tunnel exit door. **Six interactive stations,** each with a 3D object, a camera pose, a hover/proximity label and an HTML panel:

| # | Station (3D object) | Panel content (placeholder until audited) |
|---|---|---|
| 1 | **Chapter board** (entrance wall) | "Chapter 1 · Sporting CP", the era plate, "Years pending verification", evidence badge |
| 2 | **Season board** (painted fixtures board) | The season list. Rows show "Season · pending verification". |
| 3 | **Statistics display** (scoreboard-style unit) | Appearances and goals per competition, all marked **Pending verification** with evidence badges. Never invented numbers. |
| 4 | **Match wall** (a wall of hanging match tickets) | An interactive list of matches with a goal: placeholder tickets 1–n. Selecting one opens station 5. |
| 5 | **Match display** (a tactics screen) | **The complete match interaction:** scoreboard, goal timeline for both teams, the featured-goal card, evidence states, video state, sources. URL `/en/matches/<slug>`. |
| 6 | **Exit door** | Back to the tunnel, at the same position and orientation |

### Manchester United room (simpler)
Chapter board with an **era switch** (Era 1 · Chapter 2 / Era 2 · Chapter 5), a statistics display (pending), and an exit door.

### Real Madrid, Juventus, Al Nassr (this slice)
Doors present, with proximity labels. Entering shows **"Room in preparation"** on the door. Built after your review.

## 6. Navigation and URLs

| Action | URL | History |
|---|---|---|
| Walk the tunnel | `/en` | The tunnel position and orientation are saved continuously into the current history entry (`replaceState`, throttled) |
| Enter a room | `/en/clubs/<club>` | `pushState`: **Back** returns to the exact tunnel position and orientation |
| Open a match | `/en/matches/<slug>` | `pushState`: **Back** closes the match display, back to the match wall |
| Exit door | Back to the tunnel | Uses history Back when the previous entry is the tunnel (keeping its saved position); otherwise goes to the tunnel at that club's door |
| Direct link / reload | Any of the above | The world loads straight into that location. The loader skips the "Enter" step. |

**Forward** works the same way, because every location is a URL.

## 7. Loading, HUD, sound

- **Loading screen** (first visit to `/en`): the GOAT title, a progress bar, the disclaimer, then **"Enter the tunnel"**. That click is the user gesture that makes audio and gyroscope possible later. Direct links show the loader only.
- **The HUD** (real HTML, minimal):
  - the GOAT mark, which opens the info panel (`/en/about`)
  - the location ("Tunnel" / "Sporting CP room")
  - a **Menu** button: a semantic nav listing every chapter and room, so any location is two keypresses away
  - **sound** (`aria-pressed`, off by default)
  - **help** (controls)
  - **"Look with phone"** (phones only)
- **Sound: off by default, never autoplays.** All audio is **synthesised in the browser** (Web Audio): a filtered-noise crowd murmur that rises toward the pitch, a soft door latch, a low room tone. That means no audio files, no licensing questions and nothing to download.

## 8. Performance, memory, context loss

- **Kept from the slice:** baked lighting, no shadows, instancing, `frameloop="demand"`, the quality governor, and DPR caps.
- **Scene budget,** tunnel plus one room: ≤ 120 draw calls on desktop, ≤ 70 on mobile; ≤ 60k triangles; ≤ 64 MB GPU texture memory. Room textures are generated, and none exceed 512 px.
- **Bundle:**
  - the world core (three, R3F, GSAP, tunnel) ≤ 300 KB compressed, as now
  - **each room** an extra ≤ 40 KB, lazy-loaded
- **Memory:** a scripted test does tunnel → room → match → back × 20. Pass if JS heap and GPU geometry/texture counts grow < 10% after the first cycle.
- **Context loss:** try to restore (`webglcontextrestored`, rebuild the generated textures). If restoration fails, the panels switch to the readable page layout (§1) and a short note explains it.
- **Re-measured on the HD 520:** 1080p and 720p median and p95 frame times, during walking, door transitions and room stations, plus the memory cycle and bundle sizes. Mobile is measured by emulation; a real phone needs your LAN decision.

## 9. Accessibility (no visible 2D site, still fully accessible)

- **Every interactive 3D object has a real HTML control** (hotspot button) with a text name, reachable by Tab.
- **Panels** are dialogs or regions with headings, focus management, and Esc to close.
- **A live region** announces location changes: "Entered Sporting CP room".
- **The canvas is `aria-hidden`.** All meaning lives in the HTML.
- **Unchanged:** contrast, focus rings, 44 px targets, logical CSS and reduced motion.

## 10. Vertical slice (what I'll build after approval)

1. **The complete tunnel:** all five doors, the return trace, the reserved Portugal frame, and the pitch portal.
2. **The Sporting CP room,** fully interactive: stations 1–6.
3. **The Manchester United room** (simpler): chapter board with the era switch, the statistics display, and the exit.
4. **One complete match interaction:** a match ticket → match display → close, with URL and history.
5. **Navigation** between all of them, including direct links, Back/Forward, and returning to the exact tunnel pose.
6. **Loading screen, HUD, menu, synthesised sound** (off by default), and the optional gyroscope.
7. **Automatic readable layout** when WebGL is unavailable.

**Acceptance criteria:**
- **Journeys:** every navigation path in §6 works, with direct links and Back/Forward. Playwright tests verify the URL, location state and camera pose.
- **The panels:** they're real HTML that axe checks with 0 serious or critical issues. Keyboard-only use reaches every station and match. Reduced motion is honoured.
- **Content:** no invented facts. The existing "no 4-digit years" guard applies to every world route.
- **Performance on the HD 520 (production):**
  - 1080p median ≤ 20 ms and p95 ≤ 33 ms, in the tunnel *and* in rooms
  - the memory cycle grows < 10%
  - 0 context losses during the runs
- **Bundles:** world core ≤ 300 KB and each room ≤ 40 KB compressed, measured and recorded.
- **Sound:** never plays before you switch it on.
- **CI:** all of it green.

**Estimated effort:** about 10–14 focused sessions. The main risks are the persistent-canvas routing with history restoration, and making the room stations feel substantial within budget.

## 11. What happens to the current work

- **Kept and extended:** the corridor, doors, lighting, the opening animation, the quality governor, perf instrumentation, the capability check, the tests, and the site design tokens and fonts.
- **Replaced:**
  - the scroll runway (the world is full-screen, so walking uses its own controls)
  - the home-page website sections
  - the visible 2D toggle
  - the site header and footer on world routes
- **The club and match page *content*** moves into room panels. The same content components are reused, so nothing is thrown away.
