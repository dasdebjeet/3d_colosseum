# Phase 5 — hypogeum foundation and service-passage continuity

**Status: passage-opening correction implemented and preview-validated; broader arena/podium acceptance remains open.**

## Reference basis

- **Reference 13 — Hypogeum service network:** supports the arrangement of the central service spine, lateral branches and lift-aligned routes. It does not prescribe the dimensions used by this procedural model.
- **Reference 12 — Architectural section through façade, cavea and hypogeum:** supports checking the underground circulation in section with the arena and seating structure above it.
- **Reference 14 — Radial vaults and circulation:** supports the requirement that the lower service routes and upper circulation systems remain legible as connected passage networks.

The references establish spatial relationships, not a verified engineering specification or exact dimensions for this reconstruction.

## Confirmed issue

The active builder is `threejs/src/arena-system.js` / `buildArenaSystem()`. Eight lift-aligned lateral passages run north and south from the central spine toward the radial cavea support boundary, for sixteen passage crossings.

The routes use the x coordinates `[-28, -20, -12, -4, 4, 12, 20, 28]` and a clear passage width of 1.92 m, with cheek walls bringing the outer masonry width to approximately 2.40 m.

Two horizontal annular elements were continuous solid meshes across those routes:

1. The arena foundation collar: outer ellipse 45.5 × 29.5 m, inner ellipse 39.8 × 23.8 m, at y = -5.72 m with 0.82 m depth.
2. The perimeter service ambulatory floor: outer ellipse 39.6 × 23.6 m, inner ellipse 36.6 × 20.6 m, at y = -5.18 m with 0.16 m depth.

The lateral passage floors and cheek walls therefore crossed solid geometry at both ring interfaces. The concentric hypogeum wall arcs already had portal gaps; these two horizontal rings did not.

## Implementation

Replaced the two solid annular meshes with segmented annular geometry in `arena-system.js`.

- Each ring retains its original inner/outer ellipse, elevation and thickness.
- The geometry is divided into upper/lower annular strips at the eight lift-aligned x bands.
- Each of the sixteen north/south openings is 2.56 m wide (1.28 m half-width), leaving a small clearance around the 2.40 m outer passage masonry.
- The gaps pass through the complete annular band rather than stopping short of either elliptical boundary.
- The bearing/floor segments remain continuous between passage openings.

No changes were made to the arena deck, lift shafts or machinery, central spine, concentric wall elevations, radial cavea supports, perimeter façade or user controls.

## Regression checks

Extended `threejs/scripts/test-cavea-datums.mjs` to build the active arena system and inspect the generated meshes for both rings.

The test verifies:
- Both active ring groups exist.
- Each group declares sixteen north/south passage openings.
- Every generated segment's x bounds stay outside every 2.56 m passage band.
- The generated segment count matches the group's metadata.

The existing 48-row cavea datum, aisle-gap and register-boundary checks remain in the same test.

## Preview validation

- Workflow **50464904753** completed successfully.
- Cavea and arena passage regression tests passed.
- Production build and production-build verification passed.
- The visual capture report has `capture_complete: true` and no browser errors.
- Manually inspected:
  - `27-hypogeum-plan.png` — plan relationship of the service spine, lift positions, lateral routes and annular bands.
  - `28-hypogeum-side-section.png` — side-section exits through the two horizontal annular layers.
  - `30-arena-hypogeum-section.png` — combined arena, support and hypogeum section; the lateral routes remain visibly open at the ring crossings.

This is visual and mesh-bounds validation of the openings, not a structural engineering calculation. The interrupted bearing collar's load transfer around each passage has not been modelled as a dedicated arch or lintel system; that remains a separate structural-design question if the references or later full-model review show it is needed.

## Arena-to-ambulatory threshold correction

The same Phase 5 pass checked the four axial ramps between the arena deck and the podium ambulatory.

- The deck walking surface is at 1.80 m; the annular ambulatory walking surface is at 2.10 m.
- Each ramp is a 0.22 m-thick box on a 3.0 m run. Its upper face sits 0.11 m above the mesh origin.
- The previous origin height of 1.95 m therefore placed the ramp's upper face above both target walking datums, despite the ramp centre being at the midpoint elevation.
- Moved only the ramp origin to 1.84 m. The ramp plan positions, widths, lengths and slopes are unchanged.
- Extended the arena regression test to inspect the four upward-facing top-face corners of every ramp after applying its transform. Each ramp now meets the 1.80 m and 2.10 m datums within a 2 mm tolerance.
- Workflow **50465444553** passed the expanded tests, production build, full visual capture and Pages deployment. The visual report had no browser errors and `capture_complete: true`.

## Remaining Phase 5 work

Continue with the arena/podium threshold, inner ambulatory and radial-support interfaces. Do not treat this passage-opening correction as full acceptance of the entire arena/hypogeum assembly.
