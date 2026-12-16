# Cavea seating elevation and ring-wall interface

**Branch:** development  
**Status:** reference-led geometry update; pending Quick Build and visual acceptance.

## Reference basis

1. [*The Monuments of Rome* — The Colosseum, p. 26](https://www.portofrome.it/wp-content/uploads/2012/11/02-The_Monuments_of_Rome-2.pdf#page=26) describes the seating rows as plotted on radial walls inclined at about 37°. This is the direct rake reference used for the current parametric target. It is a published guidebook description, not a measured archaeological survey.
2. [Platner & Ashby, *A Topographical Dictionary of Ancient Rome* (1929), “Amphitheatrum Flavium”](https://penelope.uchicago.edu/Thayer/E/Gazetteer/Places/Europe/Italy/Lazio/Roma/Rome/_Texts/PLATOP%2A/Amphitheatrum_Flavium.html) describes the cavea rising from the podium to the innermost of three walls, with radial walls supporting the sloping seating floor. It also records the maenianum divisions, praecinctiones and cunei.
3. [Parco archeologico del Colosseo — The Cavea of the Colosseum and the Belvedere Terrace](https://colosseo.it/en/marvels/the-cavea-of-the-colosseum-and-the-belvedere-terrace/) documents the hierarchy of seating sectors and the upper wooden seating in the colonnaded portico.
4. [Parco archeologico del Colosseo — Architecture](https://colosseo-roma.it/en/explore/coliseum/architecture/) provides the official overview of podium and upper cavea divisions. The source is already recorded in [the reference gallery](../../references/colosseum/README.md); it is intentionally not duplicated in the gallery.

## Visual reference plates

### Historic interior photograph — late 19th century

![Library of Congress photochrom of the Colosseum interior, showing the surviving cavea structure, radial masonry supports and arena substructure](https://upload.wikimedia.org/wikipedia/commons/0/09/Interior_of_Coliseum%2C_Rome%2C_Italy_LOC_4755211742.jpg)

**What to study:** the surviving radial masonry supports, the relationship between the cavea and the inner galleries, and the exposed substructure. This is a late-19th-century view of the monument's then-current condition, not a reconstruction of the complete ancient seating.

Source: Library of Congress, Prints and Photographs Division, *Interior of Coliseum, Rome, Italy*, photochrom print, ca. 1890–1900, Detroit Publishing Company catalogue no. 8575. [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Interior_of_Coliseum,_Rome,_Italy_LOC_4755211742.jpg). The Commons record states “No known restrictions on reproduction”; see the file page for provenance and rights notes.

### Historical seating cross-section — Rosengarten, 1888

![Historical Colosseum cross-section showing the rising seating tiers and masonry substructure](https://upload.wikimedia.org/wikipedia/commons/8/88/Fig_225_Cross_section_of_Colosseum%2C_Rome.jpg)

**What to study:** the stepped cavea profile and the masonry substructure supporting it. This is a historical architectural illustration, not a modern measured survey and not the source of the exact 37° value.

Source: A. Rosengarten, *A Handbook of Architectural Styles*, Fig. 225 (1888). [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Fig_225_Cross_section_of_Colosseum,_Rome.jpg). Public Domain Mark 1.0.

A broader collection of exterior, interior, structural and historical plates is maintained in the [Colosseum visual reference gallery](../../references/colosseum/README.md).

## Adopted seating profile

| Parameter | Adopted value |
|---|---:|
| Active seating rows | 24 (row indices 12–35) |
| Radial footprint | 11.25 m |
| Effective horizontal run between first and last tread levels | 10.781 m |
| First tread top | 8.01 m |
| First tread soffit | 7.75 m |
| Ring Wall 1 arch crown | 7.30 m |
| Lower clearance | 0.45 m |
| Final tread top | 16.13 m |
| Ring Wall 2 crown/head | 17.21 m |
| Upper clearance | 1.08 m |
| Overall rake | approximately 37° |

The slope is calculated between the first and last tread levels, using the effective horizontal distance between their centres (23 equal intervals across the 24-row seating band). Individual treads remain horizontal with discrete risers; the 37° value describes the overall seating rake, not the angle of each tread.

## Ring-wall adjustments: decision and structural constraint

- **Ring Wall 1:** no height or geometry change. Its arch crown remains at 7.30 m and the seating soffit starts at 7.75 m.
- **Ring Wall 2:** no crown lowering. Its existing 17.21 m crown is the bearing datum for the stacked Ring 2 arcade story and the stacked Ring 2-to-Ring 3 radial-vault course. The validator explicitly checks that upper-story piers meet the lower wall crown and that upper arch openings clear it.
- Reducing the Ring Wall 2 crown to approximately 16.48 m solely to preserve a 0.35 m seat-to-wall gap would interrupt the current pier bearing and upper arcade stack. That would require a coordinated redesign of the Ring 2 upper arcade, radial-vault course, platforms and bearing checks—not a local wall-height edit.
- The reference-led seat endpoint is therefore lowered to approximately 16.13 m while Ring Wall 2 remains structurally continuous. The larger 1.08 m upper clearance is intentional and keeps the seat profile below the wall crown without compromising the stacked masonry.

## Validation requirements

- Assert the active seating count remains 24 and the radial footprint remains 11.25 m.
- Assert the lower clearance remains 0.45 m and the upper clearance is approximately 1.08 m.
- Assert the overall rake is 37° ± 0.15°.
- Confirm all four seating quadrants share the same profile and the southern collapse remains preserved.
- Inspect the Quick Build's north/south seating elevation, cutaway, and radial-vault-to-seat support haunches.
- Inspect Ring Wall 2's crown and the stacked upper pier contacts; do not accept on CI success alone.

## Scope

This revision changes the seating elevation only. It does not change Ring Wall 1, Ring Wall 2, Ring Wall 3, their radial positions, the upper arcade stack, or the radial-vault bearing geometry.
