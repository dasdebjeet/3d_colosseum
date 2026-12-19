# Two-wall reconstruction — geometry register and phase plan

Status: Phase 2 Wall A implementation — first row-derived receiving-wall pass committed; visual acceptance pending.

## Coordinate and dimension contract

- Three.js plan coordinates are X/Z; Y is elevation.
- Ellipse points use x = rx cos(a), z = ry sin(a).
- Positive Z is the intact northern sector; negative Z is the southern archaeological gap.
- Shared scene envelope: outer reference ellipse 99 × 83 m; arena reference ellipse 43 × 27 m; 80 angular bays; 48 radial cavea rows.
- Existing radial masonry interpolates from (46, 30) m to (91, 75) m. Its four radial partition registers are built separately, each covering its own row interval and following the seat-soffit profile.
- Existing annular bearing courses are registered at rows 12, 24 and 36, with established radial offsets (-1.25, 0, +1.25 m).
- Southern loss sector is 195°–345°. The two outer ambulatory rings and outer perimeter fabric remain absent there; surviving inner structure and archaeological forecourt evidence remain visible.

## Existing component ownership (do not duplicate)

| Component | Current owner | Role |
|---|---|---|
| Three concentric arcade/ring systems and radial vault tiers | threejs/src/inner-structure.js | Existing internal annular structure; retain |
| Four-register radial cavea partitions | threejs/src/radial-supports.js / buildCaveaRadialMasonry | Radial webs with row-dependent endpoints |
| Four cardinal stair-support lanes | threejs/src/radial-supports.js | Paired piers, capstones, cross-heads and foundation shoes; not the full radial partition network |
| Northern and southern annular bearing fragments | threejs/src/southern-interior.js | 80-bay bearing fragments, piers and footings at rows 12/24/36 |
| Main outer façade | threejs/src/primary-facade.js | Currently disabled and no longer generated |
| Arena and hypogeum | threejs/src/arena-system.js | Frozen during the two-wall rebuild |

## Geometry findings

1. Former outer-façade reference envelope: 99 × 83 m. Cavea/radial masonry outer boundary: 91 × 75 m. The 8 m difference is a reference envelope, not proof that a new wall belongs exactly on either ellipse.
2. Radial partitions do not all terminate on one identical ellipse. Each of four registers uses row-derived start/end radii; the outermost approaches (91, 75) m, while inner registers end progressively inward.
3. Three bearing courses are independent annular systems. Their passage cuts include four cardinal routes and secondary vomitoria. New wall geometry must preserve those openings.
4. Four cardinal stair-support lanes are offset laterally by 8.2 m from stair axes. They are not a proxy for the endpoints of the 80-bay radial partitions.
5. Southern bearing fragments share the northern bearing radii/elevations. The southern outer ambulatory loss remains open, but Wall A is a distinct inner receiving enclosure and continues through the southern sector.
6. The former façade module remains in the repository as inactive source. Do not re-enable it during the inner-wall phase.

## Two-wall ownership and construction sequence

### Wall A — inner receiving/perimeter wall (first)

A distinct continuous receiving structure at the outer side of the radial substructure, not a replacement for the three existing internal annular rings. It spans the full circumference, including the southern sector, and is registered against the radial partition end faces.

Implemented in the current Wall A pass:
- shared endpoint calculations in `threejs/src/wall-geometry-register.js`, mirroring the row-depth and seat-soffit equations in `radial-supports.js`;
- outer receiving datum derived from register 4, rows 36–47, ending at the exact (91, 75) m envelope;
- receiving wall base and top elevations derived from the register 4 partition profile, rather than the old ground-level -0.2 to 6.4 m range;
- repeated open arched spans between radial-partition-aligned end piers, with matching footings; the arch openings are genuine through-voids rather than decorative recesses;
- repeated see-through radial-bay arches, plus 8.4 m cardinal stair openings and 3.8 m secondary passage openings;
- continuous Wall A spans all 80 bays, including the southern 195°–345° sector; the outer ambulatory loss remains separate and is not filled by Wall A.

Still required before acceptance:
- inspect the new build from all capture angles and verify the radial web-to-pier overlap in section;
- check the stair throat, repeated arch openings and secondary passage clearances against the actual circulation meshes;
- refine footing and portal-head elevations if the screenshots show gaps, collisions or unsupported geometry;
- verify the curved spans and end piers do not create z-fighting or doubled wall thickness.

Build order: foundations/footings → piers → masonry spans/panels → openings → bearing/head courses → radial partition and vault connections. No member may terminate in free space.

### Wall B — main outer façade (second)

A separate façade system outside Wall A. Reuse the 80-bay angular register and source-backed arcade levels, but do not copy the old generator blindly. The north follows the reference rhythm; the south preserves the two lost outer ambulatory rings and irregular buttress/forecourt condition.

## Phase gates

- Phase 1 — inventory and dimension/ownership register. Completed.
- Phase 2 — implement Wall A as a separate module/group; first row-derived pass committed, visual acceptance pending. Do not alter existing ring systems, arena, hypogeum or seating.
- Phase 3 — connect radial partition end faces, vaults and bearing piers to Wall A; verify top-down and section views.
- Phase 4 — implement Wall B as a separate module/group; verify northern elevations and southern ruin views.
- Phase 5 — manual visual acceptance from top-down, elevated oblique, north exterior, south exterior and sectional views.

## Acceptance checks

- No floating or merely near-touching masonry; junctions overlap/key into receiving supports.
- No duplicate ownership of existing ring walls or radial partitions.
- Passage and stair clear widths remain open.
- Southern missing outer rings remain missing; do not fake symmetry.
- Arena and hypogeum geometry and controls remain unchanged.
- Automated capture is diagnostic; final acceptance requires manual screenshot inspection.
