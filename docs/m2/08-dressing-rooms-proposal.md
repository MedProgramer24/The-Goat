# M2 — Dressing rooms redesign (Sporting CP and Manchester United)

**Status:** Approved by the owner, 2026-11-16, with the decisions in §8.
**Order:** Sporting CP is built first and reviewed by the owner before Manchester United starts.

---

## 1. Current state (before the redesign)

| | Before |
|---|---|
| **Shape** | One shared box, 7 m deep × 5 m wide × 3 m high (`ROOM` in `layout.ts`), for every club |
| **Surfaces** | The tunnel's concrete texture on the walls, ceiling and floor |
| **Furniture** | Two plain bench strips, one hook rail, two box "lockers", a floor stripe, one ceiling lamp |
| **Club identity** | Only the club `tint`, mixed into the light and the lockers. The rooms read as recoloured copies. |
| **Light** | One warm lamp precomputed into walls and floor (`roomLight`). Furniture has one flat colour per box. |
| **Displays** | Flat boards (`paper`, `chalk`, `led`, `screen`, `sign`) at the same positions in both rooms |
| **Sporting stations** | chapter, seasons, stats, matches (tickets), match display, exit |
| **United stations** | chapter (with the era switch for chapters 2 and 5), stats, exit |

The structure is kept: every station is a 3D object with its own real HTML panel; anchors follow the camera; rooms load lazily; links and `#station-…` addresses work without JavaScript.

## 2. What stays exactly as it is

- Door positions, the tunnel, the gallery and the photo delivery system.
- Station ids, URLs (`/clubs/<slug>`, `#station-<id>`, `/matches/<slug>`) and the exit behaviour.
- Back and Forward, and United's era switch.
- All HTML panel content (`room-content.tsx`, `station.tsx`, `era-switch.tsx`), the readable layout, the no-JS version and accessibility.
- Room loading: `RoomSlots` mounts at most the tunnel plus one room.
- Precomputed (baked) lighting and unlit materials. No real-time lights. Performance work stays the final stage.
- Evidence rules: every figure stays "pending" until it passes the research gate.

## 3. Shared rules

- **Identity from colour, material and architecture only.** No crests, emblems, sponsor names or kit-maker marks.
- **Shirts:** simplified kits in each club's colours, **backs blank**. A shirt number is a historical fact and appears only once verified.
- **Evocative, not replicas.** There is no licensed reference for either real dressing room in 2002–03, so neither room claims to reproduce one.
- **Each display is a real object.** The object shows a short title and the pending status; the full content stays in the anchored HTML panel. When verified data arrives, one source of text feeds both.

## 4. Sporting CP — "The Academy Room"

**Character:** young, bright, clean, Lisbon. Cool daylight, glazed tiles, painted wood.
**Size:** 7.5 m deep × 6 m wide × 3 m high, rectangular.

```
                 BACK WALL (glass-block clerestory strip above)
   ┌──────────────────────────────────────────────────────┐
   │ ▒ lockers ▒▒▒▒ [ CHAPTER: tile-framed board ] ▒▒▒▒ ▒ │
   │ ▒                                                   ▒│
   │ ▒ [MATCH: CRT on bracket]       [MATCHES: cork      ▒│
   │ ▒                                board + tickets]   ▒│
   │ ▒ bench                                     bench   ▒│
   │ ▒ [SEASONS: chalk-                  [STATS: flip-   ▒│
   │ ▒  board]                            plate board]   ▒│
   │ ▒ ★ open locker, hooped shirt (blank back), boots   ▒│
   │ ▒  shower arch (tiled, not enterable)               ▒│
   └───────────────────────[ EXIT ]───────────────────────┘
                          tunnel door
```

| Element | Treatment |
|---|---|
| Walls | White glazed tile with grout lines to locker height, a green-and-white azulejo-style band (geometric, not an emblem), painted plaster above |
| Floor | Pale terrazzo; a drain channel to the shower arch |
| Lockers | Green-painted timber lockers with vented doors and blank number plates; kit bags on top |
| Benches | Slatted pale wood on painted steel legs; boots and folded shirts on some |
| Featured locker | One open locker on the back wall: a green-and-white hooped shirt on a hanger, blank back, boots below |
| Ceiling | Two rows of fluorescent fittings; one exposed painted pipe |
| Light | Cool, even daylight from the clerestory plus the tubes; a soft green bounce near the floor; darker corners and under the benches |

| Station | Object |
|---|---|
| chapter | Large board in a tile frame on the back wall |
| seasons | Chalkboard with a timber frame and chalk tray |
| stats | Manual flip-plate scoreboard in a timber case (plates read "PENDING") |
| matches | Cork board with the existing clickable ticket stubs pinned on it |
| match | CRT television on a wall bracket (2002–03 period) |
| exit | Enamel sign above the door |

## 5. Manchester United — "The Home Room"

**Character:** an established institution. Warm, darker, theatrical: red brick, dark timber, pools of tungsten light. Built around the **two eras** (chapters 2 and 5).
**Size:** 9 m deep × 7 m wide × 3.2 m high, with a curved back wall (horseshoe plan).

```
                    CURVED BACK WALL (apse)
               ╭───────[ CHAPTER: timber & brass ]───────╮
             ╭─╯  ┌cubby┐┌cubby┐   brass   ┌cubby┐┌cubby┐  ╰─╮
            │ ┌cubby┐          ring light            ┌cubby┐ │
            │ │ era 2  │       ◯ plain floor      │ era 5  │ │
            │ │ wing   │         inlay            │ wing   │ │
            │ └cubby┘  red leather bench  ...     └cubby┘ │
            │  [STATS: honours-style board]   (reserved   │
            │                                   wall bay)  │
            │ exposed brick ── steel beam overhead ── brick │
            └───────────────────[ EXIT ]───────────────────┘
                              tunnel door
```

| Element | Treatment |
|---|---|
| Walls | Red brick by the door, changing to dark oak panelling around the horseshoe |
| Floor | Deep red carpet, charcoal border, plain circular inlay (no crest) |
| Lockers | Open timber cubbies (hook, shelf, blank nameplate) following the curve; a red shirt with a blank back in each |
| Bench | One continuous red leather padded bench following the horseshoe |
| Ceiling | Dark timber coffers, warm recessed downlights, one painted steel beam |
| Light | Warm tungsten pools over each cubby, a ring light over the inlay, darker corners |
| Eras | Left arm = Chapter 2 wing, right arm = Chapter 5 wing, each with a brass plaque using the existing era labels. The era switch works as now and also turns the camera to that wing and raises its light. |

| Station | Object |
|---|---|
| chapter | Timber-and-brass board at the apex; still swaps its face per era |
| stats | Honours-board style panel, gold-leaf lettering, one column per era; values pending |
| exit | Brass push plate and sign by the door |
| *(reserved)* | One wall bay kept free for a possible future matches / match display |

## 6. Why the rooms differ

| | Sporting CP | Manchester United |
|---|---|---|
| Plan | Long rectangle | Horseshoe with a curved apse |
| Light | Cool, even daylight and tubes | Warm tungsten pools and a ring light |
| Main material | Glazed tile and terrazzo | Brick, dark oak and carpet |
| Lockers | Painted timber with doors | Open timber cubbies |
| Bench | Slatted wood | Red leather padded |
| Display language | Chalk, flip plates, cork, CRT | Brass, gold leaf, timber |
| Story | Arrival: one open locker | Two eras: two wings |

## 7. Implementation

- **Reused:** `Board`, `Tickets`, `boardTexture` (chalk, screen, sign), `ticketTexture`, `bake`, `metreUVs`, `disposeAll`, anchors and projection, `RoomSlots`, `doorwayPath`, and the whole HTML side.
- **Restructured:** `layout.ts` gets per-room dimensions, anchors, camera poses and idle pose. Room geometry is built by a shared kit plus one module per club. The room light becomes a multi-light precomputed rig with corner and under-bench darkening.
- **New:** locker, bench, shirt-on-hanger, CRT, flip board; generated textures (tile, azulejo, terrazzo, brick, oak, carpet, honours board). No image files.
- **Tests:** `world-layout` for the new dimensions, anchors and poses; e2e room tests follow the new poses from `ROOMS`.

## 8. Owner decisions (2026-11-16)

1. **Room sizes approved:** Sporting CP 7.5 × 6 × 3 m; Manchester United 9 × 7 × 3.2 m with the curved horseshoe layout.
2. **Identity approved:** no crests, logos, sponsors or kit-maker branding. Shirt backs blank; numbers hidden until historically verified.
3. **United stations:** keep the existing three (chapter, stats, exit). No placeholder match stations. Keep the reserved wall bay.
4. **Order:** Sporting CP first; the owner inspects and approves it before Manchester United starts.

Further instructions: keep the precomputed lighting approach; no real-time lighting; no performance optimisation; do not modify the tunnel, gallery, photos or unrelated systems; no commit or push until asked.
