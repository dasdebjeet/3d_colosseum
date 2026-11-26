# Change Log

This file records notable project, application, and deployment changes in reverse chronological order.

## 2026-11-26

### Interior reconstruction — hypogeum and arena engineering
- Replaced the previous shallow rectangular service pit with an expanded cutaway beneath the arena deck.
- Built a central axial service corridor and fourteen parallel lateral corridors, with continuous semicylindrical barrel-vault soffits, repeated transverse stone ribs, corridor floors, piers and connected cross-passages.
- Added twenty-eight timber freight-lift stations with guide frames, slatted cages, capstan axles and winding wheels. These are an interpretive 3D reconstruction of the documented lift system, not a claim that every station occupied this exact position in every historical phase.
- Reworked the arena opening and timber deck bearers so the underground plan can be inspected from the existing cutaway view.
- Historical basis: the official Parco archeologico del Colosseo describes the large central passage, fourteen lateral corridors, control rooms and freight lifts; its lift exhibit documents 28 Flavian-period windlasses and 20 mobile platforms. The engineering study describes the monument's radial and concentric masonry walls and inclined concrete vaults.
- References: https://colosseo.it/en/marvels/the-underground-levels-of-the-colosseum/ ; https://colosseo.it/en/opere/elevators-and-platforms-or-the-machinery-behind-the-show/ ; https://www.ilasl.org/Scienze/article/download/872/884 ; https://www.asce.org/publications-and-news/civil-engineering-source/civil-engineering-magazine/article/2021/09/colosseum-floor-reborn-with-monumental-engineering-solution/
- Validation status: awaiting development production build and visual inspection.


### Architectural research and facade reconstruction
- Researched the Colosseum's Flavian-period architectural system using the Oxford Classical Dictionary entry by Heinz-Jürgen Beste, the official Colosseum archaeological site's architecture guide, Open Yale Courses (Diana E. E. Kleiner, HSAR 252 Lecture 12), and the King's College London Art of Making monument record.
- Grounded the reconstruction in the documented elliptical plan (approximately 188 × 156 m), three superimposed arcades of 80 bays, a fourth attic register, and the Tuscan/Doric → Ionic → Corinthian → Corinthian pilaster hierarchy.
- Reworked the model scale to match the documented outer ellipse ratio and 48.5 m facade height.
- Replaced plain cylindrical facade supports with fluted shafts and distinct moulded Doric, Ionic and Corinthian capital profiles; added Ionic volute scrolls and a stylised Corinthian acanthus crown.
- Added individual raised arch keystones, finer voussoir segmentation, moulded horizontal cornice bands, and a pilastered attic with alternating square windows and projecting velarium consoles.
- Batched the repeating order details with instanced meshes to avoid a separate draw call for each column component.
- References: https://academic.oup.com/edited-volume/61673/chapter-abstract/548064030 ; https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://oyc.yale.edu/history-art/hsar-252/lecture-12 ; https://aofm-os.kdl.kcl.ac.uk/explore/monuments/113/
- Validation status: awaiting development production build and runtime visual inspection.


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
