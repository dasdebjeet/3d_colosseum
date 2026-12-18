# Structural audit — rings, cavea, bearing and upper levels

**Branch reviewed:** `feature/threejs-colosseum`  
**Baseline commit:** `bd53b4800dee24d2ed7e359571e32e528a1f1060`  
**Reference basis:** `references/colosseum/README.md`, especially plates 12–15, 20–22, the 1888 cavea section, the official archaeological-park cavea description, and the 2026 lost-southern-ambulatories restoration.

## Changes in this audit

- The southern collapse sector is now consistently excluded from the two outer ring systems (Ring 2 and Ring 3) at every generated storey: annular bearing floors, walking corridors, bearing walls, arcade piers and arches, buttresses, parapet edges and the outer ambulatory relieving arches.
- Radial-vault ribs, web panels and their annular springing courses are omitted through the same southern sector, avoiding unsupported vault fragments across the lost ambulatory zone.
- The innermost ring remains continuous; this preserves the surviving inner structural system rather than deleting all southern substructure.
- Upper wooden cavea seating and Level 5 portico exclusions use the same shared angular definition. Existing cardinal/secondary vomitoria cuts remain additional independent exclusions.
- The radial cavea masonry webs now use the same 195°–345° southern exclusion as the seating and upper-ring model.

## Visual audit findings retained as open engineering checks

1. **Cavea row-count documentation is stale.** The current Three.js builder generates 48 stone seating rows in four 12-row registers with three 3 m praecinctiones. The older `cavea-seating-elevation.md` describes a 24-row active band and an 11.25 m footprint. These are not the same configuration; do not use the old 37° assertion as proof of the current 48-row geometry.
2. **Seating load path needs mesh-derived verification.** The 40 radial masonry webs are authored over an 11.25 m radial span. The current seating builder distributes 48 stone rows over a 45 m radial envelope, while the radial vault tiers and ring walls support other radial zones. A mesh-to-mesh bearing audit is still needed to prove which seat courses are carried by the radial webs, annular walls and radial-vault decks. The timber sleepers beneath the upper wooden courses also need a continuous bearing-contact check; their existence alone does not prove a complete load path.
3. **Upper ring floor/wall junctions need a focused section.** The Level 4 and Level 5 annular floors, arcade arches, bearing walls, parapets and upper portico should be checked at the ends of the new southern cut, at all six vomitoria axes, and at representative intact bays. The cut edge is intentionally open and must not be capped by a later floor or façade mesh.
4. **Level 5 portico beam continuity needs visual acceptance.** The short tangent-aligned voussoirs follow the ellipse, but their end overlaps and bearing contact with the column capitals must be checked in the new preview.
5. **Southern damage is a present-day condition overlay.** The missing outer ambulatory arcs and exposed masonry are modelled as a ruin-state sector; do not fill it with a continuous ring floor, parapet, vault, seat course or portico beam.

## Acceptance checklist for the generated preview

- Inspect top plan and south oblique: the two outer ring systems and their floors must be absent through the collapse sector; the inner ring may remain.
- Inspect north/east/west sections: continuous ring floors, walls, piers, arches and vault springings must still meet.
- Inspect seating-only and structure-only views: no southern wooden seats, cross-aisle treads, radial vault panels or unsupported outer-ring pieces.
- Inspect seating substructure: seat treads, risers, radial webs, ring-wall bearings and timber sleepers must visibly meet without unexplained floating elements.
- Inspect Level 5: columns must sit over existing bearing points; segmented architrave must meet capitals without straight chords or bridging the southern void.
- CI success is not visual acceptance. Retain this audit as open until the generated screenshots are inspected.

## Sources

- Parco archeologico del Colosseo, [The lost ambulatories from Arch 18 to 60](https://colosseo.it/en/southern-ambulatories/) and the [2026 technical sheet](https://colosseo.it/sito/wp-content/uploads/2026/03/SCHEDA-TECNICA-STEFANO-BOERI-INTERIORS-ENGLISH.pdf).
- Parco archeologico del Colosseo, [The Cavea of the Colosseum and the Belvedere Terrace](https://colosseo.it/en/marvels/the-cavea-of-the-colosseum-and-the-belvedere-terrace/).
- Rosengarten, *A Handbook of Architectural Styles* (1888), Fig. 225, [historical cross-section](https://commons.wikimedia.org/wiki/File:Fig_225_Cross_section_of_Colosseum,_Rome.jpg).
- Gutiérrez et al., *AI and virtual crowds: Populating the Colosseum* (2007), [structural and circulation study](https://graphics.unizar.es/papers/colosseum.pdf).
- Coccia et al., *Historical Static Analysis of the Coliseum*, [radial arches and structural system](https://the-colosseum.net/docs/Coccia%20Como%20Conforto%20-%20Statical%20analysis.pdf).

## Register-by-register seating bearing trace — 2026-12-18

The current source geometry was checked using the actual 48-row radial mapping in `threejs/src/main.js`, the three radial-vault tiers in `threejs/src/inner-structure.js`, and the 40 radial masonry webs in `threejs/src/radial-supports.js`. This is a source-geometry audit, not a finite-element or archaeological engineering certification.

| Stone seating register | Rows | Approx. radial parameter range | Existing adjacent support geometry | Finding |
|---|---:|---:|---|---|
| 1 | 1–12 | 0.000–0.200 | Inner ambulatory at the arena edge; first annular bearing wall and the first radial-vault tier begin at the next register boundary | No continuous under-seat backing/deck is identified by the current source. The ambulatory is a circulation slab, not proof of support beneath the whole register. |
| 2 | 13–24 | 0.267–0.467 | 40 radial masonry webs span parameter 0.250–0.500; radial-vault tier T1 spans the same ring interval | This is the only register intersected by the dedicated radial webs. Their authored top rises from 7.75 m to 15.87 m, while the stone-seat soffit rises from about 7.60 m to 12.88 m across rows 13–24. The top profile therefore does not match the seat soffit and extends materially above it toward the outer end. Contact/overlap must be resolved before treating these webs as a verified bearing surface. |
| 3 | 25–36 | 0.533–0.733 | Radial-vault tier T2 spans the ring interval from row 24 to row 36; annular bearing walls bound the tier | The vault crown is authored around 13.86 m, while the seat soffit rises from about 13.36 m to 18.64 m. The vault is a real structural element, but the source does not demonstrate continuous contact with the full register underside. |
| 4 | 37–48 | 0.800–1.000 | Radial-vault tier T3 spans the ring interval from row 36 to row 48; outer bearing wall/arcade bounds the tier | The vault crown is authored around 19.62 m, while the seat soffit rises from about 19.12 m to 24.40 m. Again, the source does not demonstrate continuous contact with the full register underside. The southern portion is intentionally absent. |

### What this establishes

- The stone seats are 48 thin tread-course meshes, each 0.26 m thick, with their underside elevations increasing from approximately 1.84 m to 24.40 m.
- The three radial-vault tiers are not full-height solid infill. Their intrados spring at the register datum and their crowns rise by roughly 1.6 m; their webs and annular springing courses tie adjacent bearing rings together.
- The dedicated radial masonry webs are not a complete substructure for all four stone registers. They occupy only the second register's radial zone, and their current raked top profile does not coincide with that register's seat soffit.
- The existing annular walls, radial vaults, and webs are plausible parts of a load path, but source names and proximity do not establish bearing contact. No additional pillars, diagonal braces, or speculative supports should be added to conceal this gap.

### Required next geometry pass

1. Establish the intended historical substructure for each register from the section references before changing the model.
2. In a section cut, measure the actual seat soffit against the top surfaces of the existing radial webs, vault extrados, and annular wall heads at representative bays.
3. Correct only verified contact/elevation mismatches. Preserve all cardinal and secondary vomitoria, praecinctiones, and the 195°–345° southern collapse opening.
4. Capture structure-only and seating-plus-structure views for manual inspection. Do not mark the load path accepted from a successful build alone.


## Ground-storey arcade piers continued into foundation — 2026-12-18

The earlier lower-foundation attempt was reverted because it extended a generic annular floor and unrelated radial stair piers, which did not express the actual load-bearing arcade system.

The corrected approach retains the existing open arcade construction:

- Each existing Level 1 full-depth bearing pier is continued vertically from its existing springing/head to the site datum at Y = -0.2 m.
- The existing pier positions, tangent/normal alignment, width, depth, arch bays, keyed spandrels, annular bearing wall, vomitoria cuts and southern collapse exclusions remain unchanged.
- The arcade remains open between its existing piers and arches. No continuous solid wall, extra columns, diagonal braces or new unsupported beams are added.
- Upper ring-storey piers are not dropped straight through the radial-vault passages; their loads remain routed through the existing annular bearing walls, radial vaults and lower arcade system.

This is a geometry continuity correction, not an archaeological foundation reconstruction. Inspect a ground-level section and underside oblique capture to verify the pier feet meet the terrain without closing passages.


## Radial stair support feet grounded — 2026-12-18

A further low-oblique review identified a separate floating support assembly not addressed by the annular arcade pier correction: the existing radial stair-support piers still began at Y=1.8 m, and their existing continuous foundation shoes were also elevated at Y=1.8–2.3 m, while the site plane is Y=-0.2 m.

Correction:

- Extend the same existing radial stair-support piers vertically to Y=-0.2 m, preserving their plan positions, cross-sections, lane alignment, upper heads and relieving arches.
- Lower the same existing narrow connecting foundation shoes to span Y=-0.2 to Y=0.3 m, tying the existing pier feet together at ground level.
- Keep all four principal stair routes and their clear widths; no new piers, solid wall infill or diagonal braces.
- Retain the existing annular arcade piers' earlier vertical continuation to the same site datum.
- Preserve the southern collapse and all upper radial-vault geometry.

This targets the visible radial support frame rather than adding a generic retaining wall. A new underside/low-oblique preview is required to verify that the existing posts and shoes visibly meet grade.
