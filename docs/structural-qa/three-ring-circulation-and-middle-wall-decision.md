# Three-ring circulation and middle-wall structural decision

## Reference review

The project reference gallery has been checked against the current Three.js source:

- **Reference 12 — Crowd circulation and vomitoria connections:** small vomitoria branch from the main stair and annular-corridor network through supporting masonry into the seating. These are distinct from the larger radial stairways and galleries.
- **Reference 13 — Architectural section through façade, cavea and hypogeum:** the cavea is carried by successive masonry supports and galleries; it is not a single flat deck.
- **Reference 15 — Radial vaults and circulation:** repeated radial vault modules, piers and annular corridors form one structural system.
- **Reference 20 — 1888 section:** successive masonry supports carry the rising seating profile above internal galleries.
- **Reference 21 — 1805 plan/elevation:** use for broad plan and elevation arrangement, not detailed dimensions.
- **Reference 23 — Chauvet/Seure 1910 composite plans:** shows radial structural bays crossing concentric/annular circulation bands, with stair and corridor connections. Register its page orientation to the project coordinate contract; do not infer north from the sheet.

These plates are architectural evidence, not a measured survey. Do not derive unsupported dimensions from explanatory diagrams.

## Decision: retain the middle-wall structural piers

Do **not** remove the middle-wall pier cores at this stage.

The middle wall is a separate annular arcade and corridor boundary. Its piers carry its own first-storey arches and continuous crown-bearing course. The radial vaults and passage webs meet annular bearing lines; they do not make the middle wall structurally redundant. A radial connection to the inner and outer walls does not replace the middle wall's local vertical support or the bearing line between the two adjacent annular vault tiers.

Keep the middle-wall pier cores and their first-storey arch/jamb geometry. The two-sided engaged columns are architectural face treatments; they can be reconsidered separately after the core, arch and vault-bearing geometry is validated. Do not remove structural cores merely to make the corridor look less crowded.

The middle-wall builder must remain free of duplicate radial partition panels, coping bars and duplicate vault ribs. Those belong to the cavea/radial-support system, not to the independent annular arcade.

## Circulation: both directions are required

The circulation network is not horizontal-only:

1. **Annular (circumferential) corridors** run around the arena between concentric wall systems. They provide level circulation around the building.
2. **Radial (cross-building) passages** cross the annular bands and connect adjacent rings. Their longitudinal profile can rise or fall with the seating levels; they include stair/ramp flights and landings.
3. **Vomitoria** are branches from the radial/annular network through the supporting masonry into the seating. They are not interchangeable with the larger radial stair passages.
4. **Hypogeum/service passages** are a separate lower-level network and must not be conflated with the spectator circulation above.

The route network therefore forms intersecting annular and radial paths. Where a radial route meets a ring wall, provide an actual opening/landing and a structurally supported arch or vault return. Do not model a radial route as a solid partition across a walkable annular corridor.

## Source-code ownership audit

- `intermediate-arcade.js` builds the separate middle annular arcade, its two corridor floors and the continuous footing. It intentionally keeps the corridors open and declares radial passages as owned by `inner-structure.js` and `radial-supports.js`.
- `inner-structure.js` builds the annular gallery levels and radial-vault web tiers. `buildVaultTier()` spans adjacent gallery bearing ellipses and omits entire bay panels where the main radial routes and secondary vomitoria need clear throats.
- `radial-supports.js` builds cavea radial masonry and its route openings. It is a separate system from the middle arcade piers.
- `main.js` assembles the inner receiving wall, middle arcade, outer façade and cavea/radial structural system as separate groups.

## Required validation before changing pier geometry

1. Capture the middle wall alone with the exact UI state: middle wall on; inner wall, outer wall, seating, structural system and ground off.
2. Capture the three annular wall systems and radial-vault structure together, with seating hidden, from a side/oblique view.
3. Capture a top-down plan showing both annular corridors and the radial route openings crossing them.
4. Check that each radial-vault tier meets its lower and upper annular bearing courses and corresponding arcade wall; Task 47 and Task 57 remain open until transformed mesh contact is measured and inspected.
5. Check that radial routes remain open through each wall junction and that no wall/floor/web mesh closes a stair or vomitorium throat.
6. Only after these checks should we decide whether to simplify the middle wall's engaged column face treatment. Keep its structural pier cores unless a revised load path is demonstrated.

## Current status

This is an architectural/source audit and a decision record, not acceptance of the three-ring vault system. Storey 1 remains the active wall scope. Do not start Storey 2. Do not change the middle-wall pier geometry until the combined three-ring junction captures and mesh-contact QA have been inspected.
