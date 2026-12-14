# Task 47 — radial vault bearing and circulation interface audit

## Scope
Source-level and generated-preview audit of the two radial-vault tiers between the three annular gallery datums. No geometry dimensions were changed in this audit.

## Evidence inspected
- Full Run 402 preview artifact: `colosseum-radial-vault-bearing.png`, `colosseum-radial-vault-section.png`, `colosseum-bay21-passage-section.png`, `colosseum-passage-bay-interface-3d.png`, and `colosseum-lane2-longitudinal-section.png`.
- Run 402 build report: 92 radial-vault arch ribs and 92 web panels; 21 exported GLB mesh/material batches; full Blender validation and development Pages deployment passed.
- Builder source: `build_radial_vaults()`, `build_ambulacrum_arcades()`, and radial-vault validation in `validate()`.

## Verified geometry
- Two radial-vault tiers span gallery rows 12–24 and 24–36.
- Surviving bays contain one 1.35 m-deep arch rib and one closed web panel per bay/tier; the web mesh reaches both radial gallery ellipses (`t=0.0..1.0`).
- Rib intrados endpoints are checked against the exact bearing-to-bearing chord to 0.015 m; the analytic cavea-soffit clearance check samples the actual extrados profile against the seating envelope.
- The current model retains a 0.20 m intrados rise and a 0.55 m outer-ring overhang. Those values were not changed.

## Interface question requiring resolution
The radial-vault spring line is authored at `gallery_z - 1.10 m`. The annular wall body's lower bearing plane is authored at `gallery_z - 0.30 m`. This leaves a 0.80 m vertical offset between the radial-vault spring endpoint and the wall-body bottom at each gallery datum.

That offset alone does not prove a free-floating vault: a separate bearing course, spandrel, pier shoulder, or floor edge could bridge it. However, the current radial-vault validator proves endpoint coordinates and web span; it does not yet prove a continuous, transformed-mesh contact path from each vault end into the annular gallery structure. The section render also shows the vault and gallery limits as distinct contours rather than a clearly legible bearing seat.

## Decision
Task 47 remains open. Do not raise the vault spring line or add a floor slab based on this offset alone: the current cavea-soffit clearance is tight in the authored envelope, and changing the spring line would alter that clearance. Next, identify the actual intermediate bearing geometry in the generated meshes, then add a mesh-derived contact/overlap check and a focused 3D bearing preview before changing dimensions.
