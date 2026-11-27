# 3D Colosseum — Fun Edition Roadmap

**Status:** Release candidate on `development`; visual acceptance and promotion decision remain open.
**Last reviewed:** 2026-11-27

## Product definition

A personal project. The target is a recognizable, coherent, interactive Colosseum that is fun to explore—not an exhaustive archaeological reconstruction or portfolio deliverable. Keep measured evidence distinct from provisional modelling assumptions.

## Scope

**Fun Edition includes**
- Existing interactive Three.js Colosseum experience with orbit/zoom controls.
- Elliptical footprint, arena, cavea/seating and representative outer façade.
- Existing stone materials, lighting, shadows and ground.
- Separate Blender-authored architectural studies for the radial structural bay and Ashby 39 circulation.
- Basic build, geometry validation and Chromium smoke checks.

**Deferred**
- Full 80-bay structural reconstruction and every vault/corridor.
- Complete Ashby 39 route integration into the main building.
- Survey-grade dimensions, exhaustive archaeology, custom PBR texture campaign and Roman urban context.
- Deep mobile optimization and extensive interpretive/section tooling.

## Acceptance gates

- [x] PR #50 radial structural-bay study merged into `development`.
- [x] Blender geometry generation and audits pass on current development head.
- [x] Production build and Chromium smoke test pass on current development head.
- [x] GitHub Pages deployment workflow completes and publishes the development study previews.
- [x] Both Blender models (radial bay and Ashby 39 circulation) are present in the published preview artifact.
- [ ] Visually inspect the complete Colosseum experience in a real browser and confirm the building reads as one coherent scene.
- [ ] Visually inspect the deployed development preview and confirm model selection/camera controls on the live URL.
- [ ] Review and approve the release diff.
- [ ] Promote `development` to `main` through PR #45 only after explicit user authorization.
- [ ] Verify the production URL after promotion.
- [ ] Remove merged feature branches and close obsolete PRs after verifying they are no longer needed.

## Current checkpoint — 2026-11-27

- PR #50 is merged into `development` at `d99e6f193cfba570fb8a826633af762d951bf9d8`.
- Development CI run 45980553552 passed: documentation/workflow validation, Blender geometry build, production build and Chromium smoke test.
- PR-triggered validation run 45980562263 also passed all jobs.
- Pages deployment run 45980553593 completed successfully. Its `github-pages` artifact contains the production root built from `main`, plus the development Blender study pages under `/dev/` and `/previews/development/`.
- Preview artifact screenshot confirms the radial bay GLB loads and inspection controls render. It does not establish visual acceptance of the complete Colosseum.
- PR #45 (`development` → `main`) remains open and mergeable. Do not merge until the complete-scene visual gate is reviewed and the user explicitly authorizes promotion.
- Feature branches still listed: `feature/connected-radial-facade-bay` (merged via PR #50) and `fix/pages-publish-dual-blender-previews` (merged via PR #49). Delete only after confirming no open work depends on them.

## Execution rules

1. One focused milestone at a time; no scope expansion.
2. Feature → PR to `development` → CI → preview verification → release PR to `main`.
3. Passing CI is necessary, not visual acceptance.
4. Never push directly to `main`; never merge to `main` without explicit user authorization.
5. Update this roadmap and `change_log.md` at each meaningful checkpoint.
