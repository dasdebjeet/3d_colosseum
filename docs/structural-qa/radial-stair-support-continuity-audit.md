# Radial stair-support continuity audit

## Scope

Audit the active `buildRadialSupports()` builder in `threejs/src/radial-supports.js`. This is a geometry-contact and datum regression pass only; no radial-support geometry was changed.

The audit covers the four cardinal support lanes and their paired sides:
- 32 radial masonry piers (four per lane/side).
- 32 discrete capstones.
- 8 continuous foundation shoes.
- 24 gallery cross-heads at rows 12, 24 and 36.
- 18 relieving arches across the three non-southern lanes.

The southern lane intentionally has no separate relieving-arch bridges; the southern collapse fabric remains owned by `southern-interior.js`.

## Regression check

Added `threejs/scripts/test-radial-support-continuity.mjs` and included it in `npm test`.

The test builds the actual active radial-support builder and uses transformed world-space `Box3` bounds to check:
- Every capstone overlaps the head of its corresponding pier.
- Every pier overlaps its lane/side foundation shoe at footing level.
- Each gallery cross-head's world-space lower and upper elevations match the active radial-web and gallery datum formulas at rows 12, 24 and 36. Cross-heads are not required to intersect the radial piers: their row datums fall between the four discrete pier positions.
- Each relieving arch intersects both adjacent pier heads.

It also checks the expected member counts so a missing lane, side, cross-head or bridge cannot silently reduce the coverage.

## Status and limits

**Automated regression passed** in [workflow run #80](https://github.com/dasdebjeet/3d_colosseum/actions/runs/50498929895), commit `2c3fce7f770d82535d1bc242f31a984c4088f89f`. The complete structural preview build, 41-view capture, production verification, artifact uploads and isolated GitHub Pages deployment all succeeded.

This is automated geometry validation, not visual acceptance. The test uses transformed axis-aligned bounding boxes as a practical intersection guard. It does not prove exact face-to-face contact, masonry stress transfer, load capacity or historical construction accuracy. A manual north/east/west/south transition review remains necessary.

No edits were made to `primary-facade.js`, arena/hypogeum geometry, seating, cardinal stair routing, vomitoria or the southern-interior builder.
