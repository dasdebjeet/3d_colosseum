# Radial stair-support continuity audit

## Scope

Audit the active `buildRadialSupports()` builder in `threejs/src/radial-supports.js`. This is a geometry-contact regression pass only; no radial-support geometry was changed.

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
- Every gallery cross-head intersects at least one pier on the same lane/side support line.
- Each relieving arch intersects both adjacent pier heads.

It also checks the expected member counts so a missing lane, side, cross-head or bridge cannot silently reduce the coverage.

## Status and limits

**Regression added; execution in the branch preview workflow is pending.** The test has not yet been accepted as passing, and no visual acceptance is claimed from this source-level audit.

The test uses transformed axis-aligned bounding boxes as a practical intersection guard. It does not prove exact face-to-face contact, masonry stress transfer, load capacity or historical construction accuracy. A fresh preview and manual north/east/west/south transition review remain necessary.

No edits were made to `primary-facade.js`, arena/hypogeum geometry, seating, cardinal stair routing, vomitoria or the southern-interior builder.
