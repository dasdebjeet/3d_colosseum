# 3D Colosseum — Project Roadmap to v1.0

**Status:** Active development  
**Last reviewed:** 2026-11-27  
**Release goal:** One complete, integrated, historically grounded 3D Colosseum with a reliable interactive viewer.

This is the source-of-truth delivery plan. A milestone is complete only after implementation, automated validation, visual acceptance and integration are all verified. Passing CI alone is not architectural acceptance.

## Product definition

Colosseum v1.0 must be one coherent building reconstruction, not a collection of disconnected geometry studies. It combines the elliptical arena and perimeter, connected structural system, cavea, arena, circulation, historically informed materials and environment, and an interactive browser viewer.

Keep measured dimensions, source-derived information, inferred geometry and provisional assumptions distinct. Never present unregistered estimates as archaeological measurements.

## Milestones

### M1 — Structural foundation
**Status: IN PROGRESS**

- [ ] Complete a curved radial bay with the outer arcade integrated into radial partitions.
- [ ] Connect arches, bearing piers, foundations, annular walls and vaults into continuous structural assemblies.
- [ ] Audit dimensions, intersections, support alignment and structural continuity.
- [ ] Generate and inspect Blender plan, section and three-quarter views; fix gaps, floating parts, overlaps and disconnected supports. **Current review blocker:** plan/perspective do not yet read clearly as a radial wedge.
- [ ] Export optimized GLBs and verify the development preview loads the actual Blender-generated assets.
- [ ] Document historical evidence and provisional dimensions separately.

**Acceptance:** The bay reads as one connected assembly in plan, section and perspective; geometry audit, Blender build, production build and browser smoke tests pass; a human reviewer approves the renders and deployed preview.

### M2 — Complete Colosseum architecture
**Status: NOT STARTED**

- [ ] Establish the complete elliptical arena and perimeter.
- [ ] Build the continuous outer façade and its architectural levels/orders.
- [ ] Connect radial walls, annular corridors, piers, arches, vaults and foundations throughout the building.
- [ ] Reconstruct cavea seating tiers and their supporting structure.
- [ ] Integrate the arena floor and relevant substructure.
- [ ] Resolve entrances, vomitoria and transitions between seating, corridors and circulation.
- [ ] Inspect the whole model for gaps, floating components, intersections and inconsistent level heights.

**Acceptance:** The whole building is present as an integrated model; major architectural systems connect correctly and plan/section/perspective review finds no blocking structural discontinuities.

### M3 — Historical circulation
**Status: NOT STARTED**

- [ ] Integrate the Ashby 39 stair-route study into the building.
- [ ] Connect stair flights, landings and direction changes to the correct annular corridors and levels.
- [ ] Reconstruct principal access routes, entrances and vomitoria.
- [ ] Validate routes against available historical plans, sections and architectural references.
- [ ] Label documented routes separately from inferred/provisional connections.

**Acceptance:** Major routes form continuous, inspectable paths through the building; connections are reviewable in plan and section and their evidence/uncertainty is documented.

### M4 — Materials, lighting and environment
**Status: NOT STARTED**

- [ ] Create historically informed masonry and stone materials, including travertine variation, mortar joints and surface relief.
- [ ] Add restrained weathering, erosion, cracks and age variation.
- [ ] Set up plausible daylight, shadows, ambient occlusion and atmospheric depth.
- [ ] Build an appropriate ground plane and historically informed Roman context where supported by scope and references.
- [ ] Produce consistent Blender QA renders from agreed camera views.
- [ ] Optimize materials, textures, geometry and GLB sizes for browser delivery.

**Acceptance:** Visual quality is coherent and convincing across agreed views, while browser performance remains acceptable; both Blender renders and browser appearance are reviewed.

### M5 — Viewer, verification and release
**Status: NOT STARTED**

- [ ] Provide reliable model loading, camera controls and inspection modes.
- [ ] Add model/level selection, section/cutaway views and useful annotations.
- [ ] Ensure responsive layout, accessible controls and graceful loading/error states.
- [ ] Run geometry audits, production builds, browser smoke tests and asset-size/performance checks.
- [ ] Verify production deployment and essential model assets from the public site.
- [ ] Update documentation, changelog and release notes.
- [ ] Promote approved `development` to `main` through the release PR.
- [ ] Remove merged feature branches and close obsolete PRs after confirming integration.

**Acceptance:** Production is verified end-to-end, all release checks pass, essential assets/features work, documentation is current and the release PR is reviewed before merging.

## Execution rules

1. One active implementation milestone at a time; avoid unrelated parallel work.
2. One focused feature PR at a time into `development`, except independent blocker fixes.
3. Inspect existing builders, geometry contracts, historical references and tests before changing architecture.
4. Build integrated assemblies. Every new component must connect to its intended supports, levels and circulation.
5. CI is necessary but not sufficient. Inspect actual Blender renders and the browser preview.
6. Diagnose the first failing CI step and fix its root cause; no blind repeated reruns.
7. Keep historical evidence and uncertainty explicit.
8. Update `change_log.md` for meaningful implementation and process changes.
9. Mandatory branch flow: feature → PR to `development` → verify development preview → release PR from `development` to `main`.
10. Never merge to `main` until the release gate passes and the user authorizes promotion.

## Progress review protocol

Review this document at every meaningful checkpoint:

- Before each milestone: confirm scope, dependencies, evidence and acceptance gate.
- When a PR opens: map its changes to roadmap items and identify remaining work.
- When CI finishes: record exact outcomes; CI does not imply visual approval.
- After Blender generation: inspect plan, section and perspective renders and record defects or approval.
- After merging into `development`: update statuses and verify the deployed development preview.
- Before moving milestones: classify unfinished items as blockers, deferred work or accepted limitations.
- Before release: review all M1–M5 criteria and verify production end-to-end.

At each review, update the **Last reviewed** date, milestone statuses and checkboxes, and add a concise `change_log.md` entry. Only check items whose acceptance criteria are actually met.

## Current checkpoint — 2026-11-27

- M1 is active. PR #50 implements the first connected outer-arcade structural change on `feature/connected-radial-facade-bay`.
- Latest CI run for PR #50 passed Blender geometry build, documentation validation, workflow validation, browser smoke test and production build.
- **Visual acceptance review: REVISIONS REQUIRED (2026-11-27).** The radial walls and concentric rings are genuinely sector-based, but the outer arcade itself was generated in a flat tangential plane at constant X. This understated the annular curvature in plan. Ashby 39 is intentionally a separate route-topology study at this stage; integration belongs to M3, not this M1 gate.
- Corrected the outer arcade builder to place arch rings and spandrels along a polar arc and rotate the boundary piers to their local radial/tangential axes. Added an explicit audit check and CI assertion for the polar-plan geometry.
- The deployed development preview is still based on the previous `development` commit (`eefd618c961ba168ede72e01bf9f3f7b4a291219`); it does not contain PR #50. Do not describe PR #50 as deployed.
- PR #50 remains open and unmerged while the updated Blender renders and new CI run are reviewed.
- PR #45 (`development` → `main`) remains a separate release-promotion PR. Keep it unmerged until the v1.0 release gate passes and the user explicitly authorizes promotion.
