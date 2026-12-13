# Shared circulation datum — Task 55

## Objective

Reconcile the north lane-2 radial passage floor with the generated cavea stair pitch and the three annular praecinctio landings. The prior Task 51 measurements showed that the passage ramp and stair/gallery systems used incompatible radial parameter ranges.

## Source geometry

- Passage station interval: inner radii 49 × 33 m to outer radii 82 × 66 m.
- Cavea tread interval: inner radii 46 × 30 m to outer radii 86 × 70 m.
- Cavea: 48 rows at 0.58 m rise per row.
- Annular gallery elevations: rows 12, 24 and 36, each at the generated tread datum plus 0.04 m.
- The passage's earlier independent linear ramp did not meet those gallery elevations.

## Shared profile

Map each passage station parameter onto the cavea radial interval before deriving elevation:

`t_cavea = (passage_start - cavea_start + t_passage × passage_span) / cavea_span`

`floor_z = 1.8 + t_cavea × (48 × 0.58) + 0.04`

The X- and Y-radius mappings must agree; the builder raises an error if they diverge. This profile uses the same procedural rise as the cavea and lands exactly on the three generated gallery elevations. It is a coordinated reconstruction datum, not an archaeological survey elevation.

## Geometry changes

- Apply the shared profile to the 24 transverse passage arch rings, all 48 side-wall segments and all three continuous barrel-vault webs.
- Preserve passage width, wall orientation, vault rise, shell thickness, gallery openings, stair geometry and southern collapse.
- Extend validation to compare each transformed wall base with the shared profile and to check gallery landing elevations at rows 12, 24 and 36.
- Retain the world-space stair-to-intrados sampling as a clearance check.

## Acceptance

Task 55 remains pending until the full Blender build passes, the updated bay-21 longitudinal section and passage 3D view are inspected, the new stair-to-intrados clearance is checked against the generated geometry, and Pages deployment succeeds. Do not describe this procedural profile as an archaeological measurement.
