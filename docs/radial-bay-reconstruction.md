# Radial-bay reconstruction: evidence and geometry contract

## Purpose

The current Blender asset is a provisional three-dimensional structural-bay study. It now includes an outer arcade opening at each storey, with arch rings and boundary-aligned piers tied into the radial partitions; plan registration, dimensions and circulation remain incomplete. The next model must represent one bounded wedge-shaped cell in plan and section, including the relationship between radial partitions, concentric walls, inclined vaults, spectator circulation and the cavea above.

This document separates documented architectural facts from dimensions that still require measurement. The model must not present inferred values as archaeological survey data.

## Evidence that constrains the model

1. **Overall envelope and construction.** The Colosseum's major and minor axes are approximately 188 m and 156 m. Its load-bearing system uses travertine block pillars, tufa masonry partitions and tufa-concrete vaults. The official architecture guide also distinguishes the five interior seating sectors. Source: [Parco archeologico del Colosseo — Architecture](https://colosseo-roma.it/en/explore/coliseum/architecture/).
2. **Structural topology.** The monument's structural system is described as radial masonry walls tied by concentric annular walls and inclined concrete vaults, forming concentric wedge-shaped cells. This is the governing topology for the radial-bay model, not a set of unrelated boxes. Source: [The Colosseum — Dynamic Behaviour and Monitoring of the Monument](https://www.ilasl.org/Scienze/article/download/872/884).
3. **Plan geometry.** The Soane Museum's Ashby ground-level plan describes radial walls running from the arena toward the eighty-bay exterior. It explains that the plan is constructed from four sets of concentric circles with different radii, rather than a simple mathematical ellipse. The companion one-bay plan is catalogued at approximately 1:190 and explicitly identifies the wedge as one of the eighty peripheral bays. These are unusually useful primary graphic references for constructing the bay boundary and wall layout. Sources: [Ashby 2, ground-level plan](https://collections.soane.org/ARC10192) and [Ashby 3, one-bay segment](https://collections.soane.org/ARC18330).
4. **Level-by-level circulation.** Ashby 4 is a second-level plan showing the substructures and a notably irregular sequence of open passages, stairs ascending toward the arena, stairs ascending toward the exterior, and transverse stairs. Ashby 5 records the third level and the upper seating/access pattern. The catalogue also warns that the famous Ashby 39 sectional drawing is composite: it combines staircases from three adjacent wedges. Sources: [Ashby 4, second-level plan](https://collections.soane.org/ARC18331), [Ashby 5, third-level plan](https://collections.soane.org/ARC18332), and [Ashby 39, composite section](https://collections.soane.org/OBJECT5505).
5. **Circulation hierarchy.** The official guide documents five cavea sectors and their praecinctiones. The exact route, stair type and direction must be taken from the relevant level plan for the selected bay; it must not be assumed that every wedge contains the same staircase or that three flights form one continuous passage.

## Coordinate and modelling contract

The first bay is a local structural cell, not a claim that every bay is identical.

- u: local radial direction, from arena toward the exterior.
- v: local tangential direction, between adjacent radial partitions.
- z: vertical elevation.
- The inner and outer bay widths are allowed to differ. The bounding radial partitions must follow the measured/polycentric plan construction, not be assumed parallel.
- Concentric walls and radial partitions must intersect as connected masonry volumes. The outer arcade piers must overlap the radial boundary partitions, and each arch ring and spandrel must bear continuously onto those piers.
- Inclined vaults must bear on the walls/pier zones that support them. No free-floating vault shells or unsupported gallery slabs.
- A vomitorium is a continuous circulation route through the relevant structural levels. Its stair/ramp pitch, landings, clear width and headroom must be consistent at every intersection.
- Stair topology is bay-specific and level-specific. The historical plans show an irregular mix of open passages, inward-ascending stairs, outward-ascending stairs and transverse stairs. Do not repeat one stair arrangement in every wedge.
- Do not interpret the current three-flight radial section as a historically verified single staircase. The Ashby 39 section is a composite of three adjacent wedges; the reconstruction must separate those routes in plan before modelling them in 3D.
- Seating rows, praecinctiones and vomitoria must share common datums. A stair must not terminate against a solid seating riser or a gallery wall.
- The viewer must support plan, radial section and three-quarter inspection. A single perspective view is insufficient for acceptance.

## Confidence and dimension policy

| Parameter | Current status | Modelling policy |
|---|---|---|
| Outer envelope: 188 × 156 m | Published architectural dimension | Use as global envelope constraint |
| Eighty-bay exterior rhythm | Documented by the historical plan; one-bay plan at approx. 1:190 | Use as an exterior bay-count constraint, not proof of uniform bay width |
| Radial + concentric structural topology | Supported by structural study | Required in the bay topology |
| Polycentric plan construction | Described by the Soane Museum plan | Do not substitute a plain ellipse without recording the approximation |
| Individual radial-wall thicknesses | Not established by the sources above | Measure from scaled plans/sections; mark provisional until then |
| Gallery widths, vault rises and pier sizes | Vary by level and location | Derive from measured sections; do not propagate one generic size everywhere |
| Current prototype stair rise/run and gallery levels | Reconstruction parameters | Retain as provisional until checked against a measured section |
| Exact stair sequence for each wedge and level | Shown as an irregular sequence in Ashby 4 and Ashby 5 | Trace the selected bay across level plans before generating access geometry |

## Acceptance gates for the first complete bay

1. Plan view shows two bounding radial partitions, the connecting concentric walls, and the correct change in bay width from inner to outer.
2. Radial section shows the cavea support profile, annular galleries, stair/vomitorium route and exterior structural zone on common elevation datums.
3. Every vault has a continuous bearing path into its supports; intersections are modelled as solids rather than intersecting decorative shells.
4. Stair endpoints meet the correct gallery floors, landings and openings. Clear headroom is checked along the complete route, not only at one sample point.
5. No geometry is labelled “measured” unless its value can be traced to a dimensioned source or survey.
6. Blender renders plan, section and three-quarter QA views, exports a GLB, and writes a machine-readable geometry audit. CI fails on broken datum relationships or missing structural components.

## Connected outer arcade status\n\nThe outermost annular wall is no longer represented as a solid continuous strip in the bay asset. Three open arcade bays are generated, one at each storey, with closed arch rings, curved spandrel infill and six piers aligned to the radial partition axes. The pier/partition overlap is a provisional geometric continuity check; it does not replace plan registration or measured section verification.\n\n## Current milestone status

The existing build_cavea_prototype.py remains a provisional radial-section baseline. Its stair flights, gallery datums and landings now share one parameter set, and the build checks their endpoint continuity. Both retaining cheeks are present on each sloping vomitorium. This verifies internal consistency only; it does not prove that the three flights represent one historical route. The level plans must determine which stair configuration belongs in the selected bay. This improves the section baseline but does **not** complete the radial bay.

The next implementation stage is the bounded three-dimensional cell described above. It should be built as a separate Blender asset first, then integrated into the larger elliptical structure only after its plan and section views pass review.
