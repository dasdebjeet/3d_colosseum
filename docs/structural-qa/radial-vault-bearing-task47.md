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
The radial-vault spring line is authored at `gallery_z - 1.10 m`; the annular wall-body bottom is at `gallery_z - 0.30 m`, an 0.80 m difference. The spring endpoint itself sits 0.30 m below the underside of the visible ambulacrum bearing floor (floor thickness 0.80 m). However, the radial web has a 0.32 m lower shell offset, so its endpoint lower face reaches `gallery_z - 1.42 m` and overlaps the floor's vertical interval by 0.62 m. In plan, the floor annulus spans across the vault's gallery ellipse. This makes the web-to-floor interface a plausible bearing connection; the spring-point offset alone was misleading.

The separate upper bearing ring starts at `gallery_z - 0.82 m`, 0.28 m above the spring endpoint. Spandrels and radial wall returns also begin above the spring line. The likely immediate bearing candidate is therefore the lower web shell intersecting the visible annular floor, not the wall body or upper bearing ring. The current validator checks web span and spring coordinates but does not yet prove that this candidate overlap occurs in the transformed generated meshes across representative bays and both tiers.

## Decision
Task 47 remains open, but do not treat the 0.80 m wall offset or 0.30 m spring-to-floor gap as proof of a floating vault: the web's 0.32 m lower shell may bridge the floor underside with 0.62 m of vertical overlap. Next, verify the actual transformed web/floor mesh intersection in representative bays at both tiers, including plan footprint and angular boundaries, and produce a focused 3D bearing preview. Do not change vault dimensions or add another floor until that test resolves the interface.
