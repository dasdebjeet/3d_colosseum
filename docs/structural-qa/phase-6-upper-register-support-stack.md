# Phase 6 — Upper-register portico support stack

## Scope

Verify the Level 5 colonnaded portico's support chain without changing the existing arcade, radial-vault, seating or perimeter-wall geometry.

## Existing construction audited

The active builder is `buildLevel5Portico()` in `threejs/src/inner-structure.js`. The portico is built over the upper Level 3 annular bearing wall, using the same sixteen radial-buttress axes. The southern collapse sector and passage openings remain excluded.

The surviving portico stack uses:
- Level 5 bearing-wall head / plinth underside: **34.08 m**.
- Column plinth: **0.38 m** high.
- Colonnade shaft: **2.85 m** high.
- Capital: **0.42 m** high.
- Curved architrave voussoirs: **0.56 m** deep vertically.

The portico datum is derived from the active code expression:
`1.8 + 36 × 0.48 + 0.04 + 14.10 + 0.86 = 34.08 m`.

## Regression proof

Added `threejs/scripts/test-upper-register-supports.mjs` to the shared `npm test` command. It builds the actual inner structure and checks transformed world-space mesh bounds. The test verifies:
- All six surviving Level 5 plinths have a matching Level 3 radial buttress at the same plan position and exact head elevation.
- Every plinth top meets its shaft base.
- Every shaft top meets its capital underside.
- A nearby curved architrave voussoir spans each capital and its underside meets the capital top.
- Every portico support position maps to a distinct buttress.

The first draft only matched plan positions and was rejected as insufficient because stacked Level 3 arcade stories share those plan coordinates. The final test filters by the transformed buttress-head elevation before accepting the support match.

## Validation

Workflow **50468609168**, commit `c00ae911`, passed:
- Cavea datum checks.
- Arena service-route and threshold checks.
- Radial-vault bearing checks: 192 web edges and 2,688 transformed shell vertices.
- Upper-register portico stack checks: six complete plinth-to-shaft-to-capital-to-architrave chains with distinct, vertically coincident buttress heads.
- Production build, 41-view visual capture, production verification, artifact upload and isolated GitHub Pages deployment.

Broad section and seating-substructure screenshots were inspected from the preceding identical-geometry preview. They show the upper arcade/portico in context, but they are not dedicated close-ups of every column-capital contact.

## Status and limitations

**Automated geometric support-chain check complete.** No upper-register geometry was changed in this phase; this was a verification and regression-test addition.

This is a mesh-contact check, not an engineering assessment of masonry stresses, material capacity or historical construction technique. Dedicated close-up visual review of the six portico support chains and complete north/south transition acceptance remain open. The southern collapse sector is intentionally incomplete.

