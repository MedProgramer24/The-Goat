# Portugal: "The Captain's Room"

Status: **built, 19 Nov 2026, for owner review** (design and visual studies approved on 19 Nov 2026; not committed). The research behind the content is `docs/research/08-portugal-research.md`.

## Build notes (19 Nov 2026)
- **Code:** `src/components/world/room-portugal.ts` (architecture and light rig), `textures-portugal.ts` (calçada, lioz, lacquer, cork, leather, dome, silver, shirt), and the stations in `layout.ts` (`PORTUGAL_ROTUNDA`, `bayPoint`, `bayFace`).
- **New for a round room:** a station can carry its own facing angle (`StationSpec.angle`). The boards, the ticket wall and the video overlay on the match screen all follow it.
- **New station:** "honours" (the vitrine's brass plate). Its panel lists the three finals with his part in each, from UEFA's match data.
- **Changes from the proposal:**
  - The station bays are 1.5 m wide, and the screen is 1.28 × 0.72 m to fit its arched bay.
  - The tickets on the match wall are drawn at 78 % size.
  - The exit sign sits above the arch to the vestibule.
- **Brightness:** the mean luminance of the arrival view is 157 for Portugal and 24 for Manchester United, on a 0–255 scale. Both were measured from 1280 × 720 screenshots of the same framing. The target was "at least as bright".
- **Videos:** all 22 goals of the 12 featured matches have a video seen by eye (`docs/research/videos/portugal-featured.md`, integrated 20 Nov 2026 after owner approval).

## 1. Intent
This is the last door of the tunnel and the last chapter of the career. It should feel like arriving somewhere, not entering one more dressing room. The idea is **compression, then release**:
- you pass through a low, narrow vestibule
- the space opens into a tall, daylit rotunda under a coffered dome
- the honours sit in the pool of light at its centre

It keeps what makes the United room work: the horseshoe of cubbies around a bench, warm wood, a strong central focus and generous light. But it is a different building: round, domed and made of stone, while United is a long room with a flat ceiling. Every material comes from Portugal.

## 2. Plan and section
```
            tunnel (z ≈ −84, right-hand side, the reserved frame)
   ════════════════════════╡ door ╞══════════════════════════
                           │      │   VESTIBULE  2.4 m deep, 2.4 m wide, 2.7 m high
                           │  ▒▒  │   lioz stone walls, green lacquer doors, low coffered ceiling
                    .─────'        '─────.
               .-'   niche  niche  niche   '-.          ROTUNDA  Ø 9.0 m
            .'  niche                  niche  '.        wall height 4.2 m to the cornice
          /  STATS                         MATCH \      saucer dome, rise 2.6 m → crown 6.8 m
         |   bay        ( calçada wave )     WALL  |    oculus Ø 2.2 m, glazed, daylight
         |  niche     (    ┌──────┐    )    bay   |
         |            (    │VITRINE│    )   niche  |    curved red leather bench along the
          \  niche     (   └──────┘   )   niche  /     inner ring of the niches
            '.  niche    ( calçada )   niche  .'
               '-.      CAPTAIN'S NICHE    .-'           CHAPTER BOARD in the tall niche
                    '─────.  (axis) .─────'              on the entry axis
```
- **Footprint:** about 12 m deep (from the door wall) by 10 m wide. It sits on the right side at the reserved frame. Before building, I'll confirm that it doesn't clash with the pitch portal geometry beyond the tunnel mouth. If it does, the rotunda shrinks to Ø 8.4 m; the proportions are kept.
- **Entry axis:** from the door, the line of sight passes through the vestibule, the vitrine and the captain's niche. The first view is the honours lit from above, in front of the chapter board.
- **Proportions:** the wall height (4.2 m) is close to half the diameter, and the dome rise is about 0.6 of the wall height. That is calm and classical, not cathedral-like. It won't compete with Real Madrid's vault.

## 3. Architecture
| Element | Design | Why |
|---|---|---|
| Vestibule | Lioz limestone walls; a low green-lacquered coffered ceiling (2.7 m); a brass threshold strip | The compression before the release; it frames the first view |
| Rotunda wall | 14 round-arched niches in a ring, separated by lioz pilasters with a simple base and capital; a deep green lacquer dado up to 1.1 m with a thin brushed-gold fillet | Gives the horseshoe of cubbies a monumental rhythm |
| Niches | 9 shirt cubbies, with cork backs, a warm strip light and red-and-green shirts with blank backs (no numbers, crests or sponsors); 4 station bays; 1 vestibule opening | The dressing-room idea, raised to architecture |
| Cornice | A lioz cornice at 4.2 m with a concealed warm cove light that washes the dome | Makes the dome glow evenly without lamps in view |
| **Dome (the highlight)** | A saucer dome with 5 rings of diminishing coffers in warm-white plaster. The coffer edges carry a hair-thin gold line on the lowest ring only. The oculus has a slim brushed-gold ring and glazing, with a bright daylight sky above. | Cove light plus daylight gives a soft gradient from the warm cornice to the cool oculus. The detail reads up close, and from a distance it's one calm shape. |
| Floor | **Calçada portuguesa**: hand-laid white limestone and black basalt setts. A "mar largo" wave band rings the vitrine, the outer field is plain white, and a black border runs at the wall. | The most recognisable Portuguese surface, and unique in the project |
| Bench | A continuous curved bench in oxblood-red leather, buttoned, on a dark green plinth, following the niche ring and broken at the bays | The United bench, made circular |

### Materials and colours (procedural textures, as in the other rooms)
| Material | Colour | Finish |
|---|---|---|
| Deep green lacquer | `#14402f` | Satin, with faint grain under the lacquer |
| Oxblood leather | `#8a1c24` | Low sheen, button dimples |
| Lioz limestone | `#e6dac2` | Matte, faint fossil specks and veining |
| Cork | `#b4864f` | Granular, matte |
| Brushed gold | `#b8913f` | Low gloss, never mirror-bright; used only as thin lines (fillet, oculus ring, vitrine frame, threshold) |
| Calçada white / black | `#ece6d8` / `#2a2a2a` | Irregular setts with mortar joints and slight tone variation |
| Dome plaster | `#f1ebe0` | Matte |

**Restraint rules:**
- Gold appears only as thin lines.
- Red is used only on the bench and the shirts.
- Green covers no more than the dado, the vestibule ceiling and the plinths.
- No gradients painted on the walls.

## 4. Lighting (baked, like every room)
- **Key: daylight through the oculus.** A soft, slightly cool pool falls on the vitrine and the calçada wave, and fades towards the walls.
- **Fill: the cornice cove,** a warm 2700 K light washing the dome. This is the main reason the room reads bright.
- **Accents:** strip lights in the niches, a light inside the vitrine, and a gentle wash on the chapter board.
- **Brightness target:** the mean screen luminance must be at least that of the United room, measured from matching screenshots. This is the lesson from the first Juventus version.
- **No effects:** no god rays, lens flares, particles, bloom haze or animated light. The quality comes from proportion, materials and baked light only.

## 5. The honours vitrine (the focal point)
- **Plinth:** a round lioz drum, Ø 1.6 m and 0.9 m high, set on a green lacquer base. A brushed-gold band runs at the top edge.
- **Vitrine:** a cylinder of low-iron glass, 1.1 m tall, with a slim gold top ring. It is lit from inside and from the oculus above.
- **Inside, three titles on stepped lioz pedestals:**
  - UEFA EURO 2016, raised in the centre
  - Nations League 2019
  - Nations League 2025

  Each title has a small engraved brass plate with the year, the final, the result and the venue.
- **The trophies are generic, unbranded silver cup forms,** not replicas of the real trophies. That keeps them clear of design and trademark issues, as with the no-crest rule. The real story is told by the plates and the honours station.
- **Station:** the honours panel (real HTML, as everywhere) lists each final with his part in it and the sources: started and was off injured at 25' in 2016; played the whole 2019 final; scored the 61' equaliser in 2025.

## 6. Stations (real HTML on 3D surfaces, as in the other rooms)
| Station | Place | Content |
|---|---|---|
| Chapter | The captain's niche on the axis, a taller arch with a small red armband detail above the board | Final chapter: Portugal 2003–2026, from debut to retirement |
| Honours | The vitrine; the camera stops in front of it | Three finals, as above |
| Stats | Left bay | 234 caps and 146 goals, competitive and friendly separately, goals by competition, and method (penalties, free kicks) |
| Match wall | Right bay, two niches wide | 12 featured matches with verified videos, plus the complete archive of all 96 scoring matches; friendlies labelled "Friendly" |
| Exit | Beside the vestibule | Back to the tunnel |

## 7. How it surpasses the United room, concretely
1. **A real sequence of spaces:** compression in the vestibule, then the rotunda's release. Every other room is a single space.
2. **A light source you can see:** the oculus explains the light, while the other rooms have hidden fixtures.
3. **A floor that is a feature:** the calçada wave draws you towards the vitrine.
4. **Stone, not just wood:** lioz and calçada bring weight, quiet and permanence.
5. **A centre, not a far wall:** the honours stand in the middle and you walk around them.

## 8. Technical budget
- **Geometry:**
  - dome coffers built once and merged into one mesh
  - niches and pilasters as merged ring geometry
  - target ≤ 1.4× the United room's triangles and ≤ 1.2× its draw calls
- **Textures:** procedural canvases at the existing sizes, at most 4 new ones (calçada, lioz, cork, lacquer); no image downloads.
- **Lighting:** baked vertex lighting through `lightRig`; no real-time shadows.
- **Mobile:** the same quality tiers as the other rooms; the coffer rings can drop from 5 to 3 on the low tier.
- **Before and after:** frame time and memory measured in the tunnel and in the room, and compared with the United room.

## 9. Process after approval
1. **Visual studies** (stills, like Juventus and Al Nassr): the entrance view through the vestibule, the view up into the dome, and the vitrine close-up. Your approval comes before the full build.
2. **The data:** the Portugal dataset and the 96-match archive, built from the approved research decisions.
3. **The video batch** for the 12 featured matches, with the usual verification and a report to you.
4. **Build, unit and e2e tests, and the performance comparison.** Then a report to you; no commit without approval.
