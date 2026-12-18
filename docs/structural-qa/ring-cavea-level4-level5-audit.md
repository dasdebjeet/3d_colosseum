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
