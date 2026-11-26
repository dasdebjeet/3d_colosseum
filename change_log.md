# Change Log

This file records notable project, application, and deployment changes in reverse chronological order.

## 2026-11-26

### Photorealism phase — Colosseum masonry geometry
- Began the architectural rebuild by replacing sharp-edged structural box instances with subtly bevelled rounded-box geometry, adding small edge highlights at realistic grazing angles.
- Added individually instanced ashlar masonry courses to the exterior piers, arch spandrels, and attic wall surfaces. The courses create actual shallow 3D stone blocks and recessed joints instead of relying on a flat texture to imply masonry.
- Preserved the existing arch openings, elliptical shell, cutaway, seating bowl, and shared instancing strategy; no image or background substitution was introduced.
- Validation status: awaiting the development build workflow and runtime visual inspection.


### Deployment reliability
- Diagnosed GitHub Pages deployment failures: the production build and artifact upload succeeded, but the deploy action could not consistently discover the uploaded artifact. Earlier retries also exposed duplicate artifacts when a workflow run was re-run.
- Updated `.github/workflows/deploy-pages.yml` to retain a unique Pages artifact name per workflow attempt and wait until exactly one matching artifact is visible through the GitHub Actions API before invoking the deploy action.
- Added the minimum `actions: read` workflow permission required for the artifact-visibility check.
- Validation status: development CI is pending; the deployment fix is not considered verified until the workflow checks complete successfully.

### Application fixes and architecture
- Split the original scene implementation into focused modules for environment, materials, Colosseum geometry, city, entities, UI, and animation.
- Fixed the city builder's missing shared geometry-helper dependency.
- Fixed the missing `stoneMap` import in the Colosseum builder, which caused scene initialization to stop at runtime.
- Adjusted the mobile credit overlay position to avoid overlapping the weather panel.

### Photorealism phase — material foundation
- Replaced the coarse stone atlas with deterministic, higher-resolution procedural travertine maps: warm block-to-block colour variation, recessed mortar joints, mineral streaks, small chips, weathering deposits, and fine grain.
- Added matching relief and roughness maps so directional lighting responds to surface variation instead of relying on colour alone.
- Kept textures generated locally at runtime; no external assets or network downloads were introduced. Shared materials and existing instanced geometry remain in place to protect draw-call and loading performance.
- Validation: development production-build workflow passed for the material and changelog commits, and the final development head before this merge (run 45776612439). Runtime visual verification in a browser is still outstanding.
