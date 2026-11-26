# Radial-bay reconstruction: evidence and geometry contract

## Purpose

The current Blender asset is a radial section study. It is not yet a complete three-dimensional structural bay. The next model must represent one bounded wedge-shaped cell in plan and section, including the relationship between radial partitions, concentric walls, inclined vaults, spectator circulation and the cavea above.

This document separates documented architectural facts from dimensions that still require measurement. The model must not present inferred values as archaeological survey data.

## Evidence that constrains the model

1. **Overall envelope and construction.** The Colosseum's major and minor axes are approximately 188 m and 156 m. Its load-bearing system uses travertine block pillars, tufa masonry partitions and tufa-concrete vaults. The official architecture guide also distinguishes the five interior seating sectors. Source: [Parco archeologico del Colosseo — Architecture](https://colosseo-roma.it/en/explore/coliseum/architecture/).
2. **Structural topology.** The monument's structural system is described as radial masonry walls tied by concentric annular walls and inclined concrete vaults, forming concentric wedge-shaped cells. This is the governing topology for the radial-bay model, not a set of unrelated boxes. Source: [The Colosseum — Dynamic Behaviour and Monitoring of the Monument](https://www.ilasl.org/Scienze/article/download/872/884).
3. **Plan geometry.** The Soane Museum's Ashby plan describes radial walls running from the arena toward the eighty-bay exterior. It also explains that the plan is constructed from four sets of concentric circles with different radii, rather than a simple mathematical ellipse. This is a critical warning against generating all structural walls from uniform angular spokes on a plain ellipse. Source: [Sir William Gell / Thomas Ashby, Colosseum ground-level plan, Soane Museum](https://collections.soane.org/ARC10192).
4. **Circulation hierarchy.** The official guide documents five cavea sectors and their praecinctiones; radial access passages connect the circulation levels. The exact dimensions and local geometry of each passage must be checked against measured plans and sections before being treated as fixed.

## Coordinate and modelling contract

The first bay is a local structural cell, not a claim that every bay is identical.

- u: local radial direction, from arena toward the exterior.
- v: local tangential direction, between adjacent radial partitions.
- z: vertical elevation.
- The inner and outer bay widths are allowed to differ. The bounding radial partitions must follow the measured/polycentric plan construction, not be assumed parallel.
- Concentric walls and radial partitions must intersect as connected masonry volumes.
- Inclined vaults must bear on the walls/pier zones that support them. No free-floating vault shells or unsupported gallery slabs.
- A vomitorium is a continuous circulation route through the relevant structural levels. Its stair/ramp pitch, landings, clear width and headroom must be consistent at every intersection.
- Seating rows, praecinctiones and vomitoria must share common datums. A stair must not terminate against a solid seating riser or a gallery wall.
- The viewer must support plan, radial section and three-quarter inspection. A single perspective view is insufficient for acceptance.

## Confidence and dimension policy

| Parameter | Current status | Modelling policy |
|---|---|---|
| Outer envelope: 188 × 156 m | Published architectural dimension | Use as global envelope constraint |
| Eighty-bay exterior rhythm | Documented by the historical plan | Use as an exterior bay-count constraint, not proof of uniform bay width |
| Radial + concentric structural topology | Supported by structural study | Required in the bay topology |
| Polycentric plan construction | Described by the Soane Museum plan | Do not substitute a plain ellipse without recording the approximation |
| Individual radial-wall thicknesses | Not established by the sources above | Measure from scaled plans/sections; mark provisional until then |
| Gallery widths, vault rises and pier sizes | Vary by level and location | Derive from measured sections; do not propagate one generic size everywhere |
| Current prototype stair rise/run and gallery levels | Reconstruction parameters | Retain as provisional until checked against a measured section |

## Acceptance gates for the first complete bay

1. Plan view shows two bounding radial partitions, the connecting concentric walls, and the correct change in bay width from inner to outer.
2. Radial section shows the cavea support profile, annular galleries, stair/vomitorium route and exterior structural zone on common elevation datums.
3. Every vault has a continuous bearing path into its supports; intersections are modelled as solids rather than intersecting decorative shells.
4. Stair endpoints meet the correct gallery floors, landings and openings. Clear headroom is checked along the complete route, not only at one sample point.
5. No geometry is labelled “measured” unless its value can be traced to a dimensioned source or survey.
6. Blender renders plan, section and three-quarter QA views, exports a GLB, and writes a machine-readable geometry audit. CI fails on broken datum relationships or missing structural components.

## Current milestone status

The existing build_cavea_prototype.py remains the radial-section baseline. Its stair flights, gallery datums and landings now share one parameter set, and the build checks their endpoint continuity. Both retaining cheeks are present on each sloping vomitorium. This improves the section baseline but does **not** complete the radial bay.

The next implementation stage is the bounded three-dimensional cell described above. It should be built as a separate Blender asset first, then integrated into the larger elliptical structure only after its plan and section views pass review.
