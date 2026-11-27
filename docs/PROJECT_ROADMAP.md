# 3D Colosseum — Project Roadmap to v1.0

**Status:** Active development  
**Last reviewed:** 2026-11-27  
**Release goal:** One complete, integrated, historically grounded 3D Colosseum with a reliable interactive viewer.

This is the source-of-truth delivery plan. A milestone is complete only after implementation, automated validation, visual acceptance and integration are all verified. Passing CI alone is not architectural acceptance.

## Product definition — Fun Edition

This is a personal/fun project, not a portfolio deliverable or archaeological research publication. Optimize for a recognizable, attractive, interactive Colosseum that is enjoyable to explore. Do not pursue exhaustive historical reconstruction, perfect measured accuracy, elaborate research, or photorealistic asset production for v1.

Keep known facts separate from visual approximations, but prefer a working coherent scene over prolonged analysis. Use sensible, clearly provisional dimensions where source measurements are unavailable.

## One-day finish target

**Target:** a shippable Fun Edition in one focused day of work. This is a timebox, not a promise that external CI/deployment queues are under our control. If a blocker cannot be fixed quickly, use the simplest safe workaround and record the limitation rather than expanding the scope.

### D1 — Finish the recognizable Colosseum

- [ ] Get PR #50's radial-bay build stable and merge it into `development` after its latest CI passes. Inspect the regenerated full-bay plan, facade close-up, section and three-quarter images; limit visual iteration to obvious defects.
- [ ] Assemble one coherent, recognizable Colosseum scene using the existing Three.js/Blender assets: elliptical footprint, arena, tiered seating, outer façade and representative arches.
- [ ] Prioritize continuity and silhouette: no major holes, floating pieces, broken levels or obviously disconnected components.
- [ ] Keep Ashby 39 as an optional circulation study/model toggle; do not fully integrate every stair route for this release.
- [ ] Apply a simple attractive stone material, daylight, shadows and ground plane. No bespoke PBR texture campaign or detailed Roman city environment.
- [ ] Ensure the browser viewer loads, orbit/zoom works, model selection works where already supported, and the scene is usable on desktop.
- [ ] Run the existing build, geometry and browser checks; fix only release-blocking failures.
- [ ] Verify the development preview, then promote through PR #45 to `main` only after checks pass and the user authorizes it.
- [ ] Update this roadmap and `change_log.md`; remove merged feature branches and close obsolete PRs after verifying integration.

**Fun Edition acceptance:** the site opens; a recognizable Colosseum is visible; the arena, seating and outer façade read as one building; camera controls work; no major visual breakage; checks pass; deployed URL is verified.

## Explicitly deferred (not v1 blockers)

- Archaeologically exact reconstruction and measured dimension registration.
- Full 80-bay structural modelling and every vault/annular corridor.
- Complete Ashby 39 route integration and all vomitoria.
- Detailed masonry variation, cracks, erosion and custom texture atlases.
- Full Roman urban context, cinematic atmosphere and photorealistic renders.
- Deep section/annotation tools, extensive mobile optimization and performance profiling beyond basic usability.

These can become optional fun upgrades after the first release. Do not pull them into the one-day target unless they are already nearly complete.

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

- Scope reset by user: this is a fun personal project, not a portfolio project. One-day Fun Edition is now the release target.
- Focus on a recognizable integrated Colosseum scene and reliable viewer; exhaustive historical accuracy, full circulation reconstruction and photorealism are explicitly deferred.
- PR #50 now validates curvature using generated arch-ring coordinates (sagitta and polar-radius error) and emits a dedicated facade close-up plan render. Latest CI and visual review of regenerated renders are still required before merging into `development`.
- PR #45 (`development` → `main`) stays open. Do not merge until the Fun Edition acceptance checklist passes and the user explicitly authorizes promotion.
