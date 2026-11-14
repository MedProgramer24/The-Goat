# M3 Art Direction Proposal — "The Tunnel"

**Status:** Proposal for owner review (2026-11-14). Nothing is implemented yet.
**Workstream:** 2 (M3 art direction, brought forward and run in parallel with M1). Kept separate from M1 research.
**Boundaries:** local only. No final 3D scene. No changes to the M1 schema, data or specifications.

---

## 1. The idea in one line

> **The walk from the dressing room to the pitch, taken once per chapter of a career.**

The players' tunnel is a real, specific place that every footballer knows. GOAT turns it into a timeline:

- **The floor runs forward in time**, from 2002 at the entrance to the present.
- **Each club is a dressing-room door** along the wall, placed at the year it begins.
- **Light builds toward the far end**, where the floodlit pitch waits.

The tunnel is *architecture*, not decoration. It frames real records and never competes with them.

## 2. Design pillars

| Pillar | Meaning | Test |
|---|---|---|
| **Reverent, not loud** | Quiet materials, restrained motion, no neon or particle storms | Would it still feel premium as a still photo? |
| **Evidence is the hero** | Typography and data treatment borrow from match reports and scoreboards. Uncertainty ("disputed", "not recorded") is designed to look intentional, not hidden. | Can a fan read a match page faster than on a stats site? |
| **Earned light** | Brightness and warmth grow along the timeline and toward the pitch. Darkness is calm, never gloomy. | Does the light tell you where you are in time? |
| **Usable first** | Every effect has a plain-HTML equivalent. Motion never blocks reading. | Can you reach any match in 3 actions, without the 3D? |

## 3. Originality safeguards

- **Grounded in real places**: stadium service tunnels, players' tunnels, dressing rooms, concrete stands, floodlight rigs, printed matchday programmes, analogue scoreboards. It is **not** a stylised hallway of glowing doors.
- **No reference** to ITomDev's site while designing. No assets, geometry, camera paths, layouts or colour schemes are taken from it.
- **Our own distinctive elements**:
  - a timeline inlaid in the floor
  - dressing-room doors with era plates
  - the scoreboard and programme typography
  - light that grows with the career
- **Club identity without trademarks.** Each club gets its own door finish, light tint and typography. **No crests, kit patterns or club logos.** Club colours appear only as **light and tint**, never as full kit colour schemes (trade-dress caution, carried over from V2 §8).
- **No Ronaldo likeness**: no photos, silhouettes or figure models. His presence comes through records, dates and text alone.

## 4. Architecture of the Tunnel

- **Cross-section.** A rectangular service tunnel with a slightly lowered, ribbed concrete ceiling. It has cable trays, recessed strip lights, rubber matting at the edges, and a painted kerb line. It's human-scaled, about 4 m wide and 3 m high.
- **The floor timeline.** Brass-coloured inlaid year markers (2002, 2003, onward), with a thin continuous line between them. It's readable from the camera's height, and it's also a navigation aid.
- **Segments by era.** A subtle change of materials marks the passage of time. Early years use worn concrete and older fittings; later years use cleaner surfaces and brighter fixtures.
- **The doors** (§7) sit on the side walls at their start year:
  1. Sporting CP
  2. Manchester United (one door, two era plates)
  3. Real Madrid
  4. Juventus
  5. Al Nassr
- **The end portal.** The tunnel mouth opens onto a floodlit pitch, as a bright, slightly overexposed glow. It **reserves space** for the future Portugal door, but nothing is built for it.
- **Camera.** On a rail at eye height, moving forward along the timeline. There is no free roaming.

## 5. Typography

All typefaces are open-licensed (SIL OFL), self-hosted, subset per locale, and cover Latin plus Arabic (for the planned `ar` locale).

| Role | Latin | Arabic | Why |
|---|---|---|---|
| **Display** (club names, years, door stencils) | *Big Shoulders Display* (condensed, scoreboard-like) | *Noto Kufi Arabic* (geometric, a matching voice) | The condensed grotesque recalls stadium signage and scoreboards |
| **Text / UI** | *IBM Plex Sans* | *IBM Plex Sans Arabic* | One family designed across both scripts: readable, neutral, serious |
| **Data** (scores, minutes, dates, tables) | *IBM Plex Mono* (tabular figures) | Arabic text in Plex Sans Arabic; figures in mono | Aligned numbers, a "match report" feel |

**Rules:**
- **Display face only at large sizes** (≥ 28 px), never for body text.
- **Body text** at 16–18 px with a line height of 1.5–1.6.
- **Tabular figures** for every score, minute and table column.
- **Letter-spacing** is never applied to Arabic.
- **Font licences are checked before adoption.** Each family's OFL is recorded in the repository.

## 6. Colour and lighting

### 6.1 Base palette (two modes)

**Tunnel mode** (dark; the default for the experience):

| Token | Hex | Use | Measured contrast |
|---|---|---|---|
| `tunnel` | `#0B0C0D` | Page background | — |
| `surface` | `#131517` | Panels | — |
| `raised` | `#1C1F22` | Cards, sheets | — |
| `floodlight` | `#F2EFE8` | Primary text | 17.05:1 on `tunnel`, 15.94:1 on `surface` |
| `chalk` | `#9BA1A9` | Secondary text | 7.52:1 on `tunnel`, 7.03:1 on `surface`, 6.36:1 on `raised` |
| `sodium` | `#E2A23A` | The single accent: focus, active, links | 8.82:1 on `tunnel`, 8.25:1 on `surface` |
| `seam` | `#3A3F45` | Decorative dividers only | 1.84:1 (not for meaningful UI) |
| `seam-strong` | `#5C636B` | Interactive boundaries | 3.22:1 on `tunnel` (meets the 3:1 rule for UI components) |

**Programme mode** (light; for list mode and printing, styled like a printed matchday programme):

| Token | Hex | Use | Measured contrast |
|---|---|---|---|
| `paper` | `#F6F4EF` | Background | — |
| `ink` | `#15171A` | Primary text | 16.34:1 |
| `graphite` | `#50565E` | Secondary text | 6.74:1 |
| `sodium-deep` | `#8A5300` | Accent, links, focus | 5.76:1 |
| `rule` | `#767C84` | Interactive boundaries | 3.83:1 |

All text pairs exceed WCAG AA (4.5:1), and most exceed AAA (7:1). The ratios were computed with the WCAG 2.x formula on 2026-11-14.

**Why sodium amber and not gold:** "GOAT gold" is a cliché. Sodium amber comes straight from the real light of old stadium tunnels and floodlight warm-up, so it carries the setting rather than a trophy idea.

### 6.2 Evidence states

Colour is never the only signal. Each state also has an **icon and a text label**.

| State | Treatment |
|---|---|
| Verified | Solid mark plus "Verified" |
| Corroborated | Outlined mark plus "Corroborated" |
| Single source | Half mark plus "Single source" |
| Disputed | Split mark plus "Disputed", with both versions visible |
| Not recorded | A thin dash plus "not recorded". Neutral, never alarming. |

### 6.3 Club tints (light only)

Each club gets a **door-light tint** with a low-saturation version of the club's associated colour. It spills from the door's edge on hover or focus, and it tints the club room's ambient light. Text never sits on a club colour; panels stay in the base palette. The exact tints are part of the M3 deliverables and will be checked for contrast.

### 6.4 Lighting principles

- **Pre-baked lightmaps** for the tunnel. No real-time shadows.
- **Practical lights**: ceiling strips get denser and warmer along the timeline, and the end portal glows brightest.
- **Doors** stay mostly dark until you approach. Then a thin line of light appears under the door, and the club tint shows at its edge.
- **Low tier**: the same composition with bloom and grain removed. It should look nearly as good.

## 7. Door design

An **original dressing-room door**: a flush painted steel door with a steel kick plate, a small wired-glass vision panel and a push plate. Each club's door differs by:

| Element | Varies by club |
|---|---|
| **Finish** | Paint colour from a muted palette (not kit colours); wear level by era |
| **Stencil** | The club name in the display face, painted on the door |
| **Era plate** | A small brass plate with the years. Manchester United has **two plates** (2003–2009 and 2021–2022). |
| **Light** | The club tint, spilling through the vision panel and from under the door |

**Interaction (concept only, to be built later):**
1. **Hover or focus:** the light under the door brightens and the era plate catches the light.
2. **Open:** the door swings inward and light floods the floor, then the camera steps through.
3. **Every door is also a real link** in the HTML layer.

## 8. Motion principles

| Principle | Rule |
|---|---|
| **The user leads** | No motion except in response to the user, apart from the intro, which can be skipped at any time. Nothing loops in the corners. |
| **The camera moves like a person walking** | Gentle acceleration and deceleration, no rotation over 30° at once, no bounce |
| **Durations** | Small UI changes: 150–250 ms. Door open plus entering: at most 1.2 s, and interruptible. Corridor travel follows the user's scroll or drag directly. |
| **Never while reading** | Content panels don't move, parallax or animate while someone is reading |
| **Reduced motion** | `prefers-reduced-motion` gives crossfades of 200 ms or less instead of camera moves, no intro, and no parallax |
| **Sound** | Optional: a soft crowd murmur that grows toward the pitch, and a door latch. **Muted by default**, and never needed to understand anything. |

## 9. Platform and accessibility from day one

- **Mobile.**
  - **Portrait:** vertical swipe moves along the tunnel, doors are large tap targets, and club and match content opens as bottom sheets.
  - **Landscape:** the same layout as desktop.
- **Low-end hardware.** Quality tiers as in V2 §4, with the low tier designed to look intentional rather than degraded.
- **No 3D at all.** *Programme mode* is a fully designed list view that looks like a printed matchday programme. It's a first-class design, not a fallback.
- **Accessibility.**
  - Every interactive element has visible focus (a `sodium` ring at least 2 px wide).
  - Touch targets are at least 44 px.
  - Contrast is as measured in §6.1.
  - Focus moves sensibly on every transition.
  - The design for right-to-left layouts is checked with the `ar` direction, and logical CSS only is enforced as before.

## 10. M3 deliverables (if approved)

All local, in the repository, and **separate from M1 changes**:

1. **Reference board** (`docs/m3/`): real-world references described in words with links (architecture, signage, programmes, lighting). No copied images are committed.
2. **Style tiles**: a local-only page at `/en/style-lab`, marked `noindex` and blocked by `robots.txt`. It shows:
   - the palette in both modes, with live contrast values
   - the typography specimens (Latin and Arabic)
   - the evidence-state badges
   - the button and focus states
   - a 2D concept of the door
3. **Door concepts**: 2D SVG elevations for all five doors, plus the reserved Portugal portal, in the base palette and tints.
4. **Motion spec**: the principles in §8 turned into concrete easing curves and timings, with a reduced-motion variant. It's a document with small CSS demonstrations in the style lab, not 3D.
5. **Programme mode mock-up**: a static layout of a club list and a match page using **placeholder text only**. No real match data, and nothing that looks like data.

**Not in M3:** the final 3D scene, the greybox camera rail (that's M2), real match data, and any deployment.

## 11. Decisions for you

1. Approve the **concept and pillars** (§1–§3)?
2. Approve the **palette direction** (concrete, floodlight, sodium amber) and the **two modes**?
3. Approve the **typefaces** (Big Shoulders Display, IBM Plex Sans / Sans Arabic / Mono, Noto Kufi Arabic), subject to licence checks?
4. Approve the **door concept** and the **motion principles**?
5. Approve the **deliverables list** (§10), including a local-only `/en/style-lab` page?
