# Change Log

## 2026-11-26

### Descending vomitoria and cavea access passages
- Reworked the two principal radial vomitoria so their floor elevations descend inward from the elliptical praecinctiones toward the lower seating aisles, rather than continuing as level passages.
- Added eight individually modelled stone treads per passage, stepped cheek walls, aligned portal thresholds and end voussoirs. The sloping barrel-vault soffits now track the stair-flight gradient while maintaining consistent headroom.
- Repositioned the vomitoria portals to the actual annular-walk floor datums and aligned their spring heights to the sloping vault geometry. This ties the entrances to the circulation walks and makes the downward route legible in the open section.
- Architectural basis: the supplied Colosseum section diagram shows the cavea rising away from the arena with radial access passages and vaulted annular circulation beneath; the official Colosseum architecture guide documents the five seating sectors, elliptical praecinctiones and vomitoria connecting the sectors.
- References: https://www.architecturecourses.org/architecture/colosseum-architecture ; https://colosseo-roma.it/en/explore/coliseum/architecture/
- Validation status: development production build and Chromium runtime smoke test pending; visual review of the descending passage-to-seating junction remains required.

This file records notable project, application, and deployment changes in reverse chronological order.

## 2026-11-26

### Interior pier foundation continuity fix
- Extended the 72-bay inner cavea arcade's load-bearing masonry piers down from the upper arcade springing datum to the same lower structural datum as the Colosseum podium/substructure. Added wider travertine bearing blocks at the foot of each pier.
- Extended both ends of every radial gallery bay pier down to that same datum and added matching bearing blocks. The former radial piers began at y=5.5, leaving their lower portions visually unsupported in the cutaway.
- Kept the upper arcade, arches and radial bay geometry on their existing shared angular grids; the new lower masonry overlaps the existing pier feet to avoid hairline seams.
- Validation status: development production build and Chromium runtime smoke test pending.


### Crepidine foundation and interior circulation refinement
- Replaced the three hollow, open-ended podium cylinder skins and narrow tread rings with a continuous elliptical annular masonry core. The two-tier crepidine now overlaps the first arcade's pier footprint and provides a continuous bearing course from the foundation slab to the facade, addressing the visible gap between the base and the outer structure.
- Added finished travertine ledges at the inner and outer edges of the plinth and staggered ashlar relief courses around its exposed outer face.
- Added radial barrel-vaulted entrance tunnels at the two main cavea circulation levels, with voussoir ribs at their intersections with the annular galleries. These passages align with the existing radial bay and stair grid.
- Added white-marble parapets, copings and balusters at the vomitoria mouths to make spectator circulation safer and architecturally legible.
- Added a small set of interpretive hypogeum holding/service bays at selected corridor termini, with barred gates, plastered wall panels, red dado bands and stone troughs. These are illustrative spaces, not a claim of exact surviving room locations.
- Architectural basis: the official Colosseum architecture guide documents the two-tier travertine crepidine, five cavea sectors, white-plastered upper galleries with red wall bases, and marble-clad privileged routes. The Archaeological Park's southern ambulatory report describes the foundation slab, travertine pillar bases and ambulatory paving; its balustrade record documents white-marble parapets and handrails at vomitoria. The Archaeological Park's stucco restoration notes white and red painted internal passage finishes and marble cavea surfaces.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://colosseo.it/en/southern-ambulatories/ ; https://colosseo.it/en/opere/barriers-and-balustrades/ ; https://colosseo.it/en/event/the-colosseums-stucco-decorations-live-restoration/
- Validation status: development production build and Chromium runtime smoke test pending; visual inspection of the plinth-to-facade junction, radial vault intersections and holding-bay clearances remains required.


### Interior galleries, radial stairs and circulation geometry
- Replaced the former single-slab aisle markers with individually modelled stone stair treads and risers, bounded by low cheek walls. The seating-riser meshes now have real openings at the radial aisle positions, so the stairs connect through the cavea rather than sitting on top of uninterrupted circular risers.
- Added elliptical annular gallery floors at the two major seating breaks and custom curved barrel-vault soffits that follow the Colosseum's elliptical plan. Repeated transverse ribs articulate the vaults and connect visually to the radial structural bays.
- Removed a duplicate arch-batch emission pass that had added every voussoir mesh to the scene twice, increasing overdraw and shadow work without adding detail.
- Architectural basis: the official Colosseum architecture guide documents five cavea sectors and elliptical praecinctiones; Open Yale Courses describes the annular vaulted corridors, radial barrel-vaulted ramps/passages and upper groin/ribbed vaults; the structural study describes radial masonry walls tied by concentric annular walls and inclined concrete vaults.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://oyc.yale.edu/history-art/hsar-252/lecture-12 ; https://www.ilasl.org/Scienze/article/download/872/884 ; https://colosseo.it/en/opere/barriers-and-balustrades/
- Validation status: development production build and Chromium runtime smoke test pending; visual review of gallery intersections and stair-to-riser alignment remains required.


### Interior cavea, circulation and attic aperture refinement
- Rebuilt the attic window bays as actual openings through the wall, rather than dark rectangles placed on a solid panel. The 40 openings are now small, rectangular apertures in alternating bays, with deep reveals, jambs, lintels and sills.
- Added four shallow marble podium tiers and a low balteus separating the privileged seating zone from the wider cavea.
- Added two elliptical praecinctiones as circulation walks between the seating sectors.
- Added radial vomitoria entrance surrounds at the existing stair-aisle positions, including voussoir arches, jambs and recessed passage throats so the routes read as connected access points.
- Differentiated the highest seating register with timber benches and added an inner upper colonnade to represent the maenianum summum in ligneis.
- Architectural basis: the official Colosseum architecture guide describes the four marble podium tiers, maenianum primum, divided maenianum secundum, upper wooden seating and elliptical praecinctiones; the archaeological park documents the vomitoria and the 28 Flavian windlasses/20 mobile platforms in the hypogeum. The attic has 40 small windows, one every two bays, with velarium consoles above.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://colosseo.it/en/marvels/the-cavea-of-the-colosseum-and-the-belvedere-terrace/ ; https://colosseo.it/en/marvels/the-underground-levels-of-the-colosseum/ ; https://colosseo.it/en/opere/elevators-and-platforms-or-the-machinery-behind-the-show/ ; https://ancientromelive.org/colosseum-flavian-amphitheatre/
- Validation status: development production build and Chromium runtime smoke test pending; visual inspection still required.


### Exterior facade alignment and structural bay reconstruction
- Rebuilt the outer arcade around a shared 80-bay elliptical grid. Arch openings are centred in each bay; structural piers and their engaged columns are centred on the boundaries between bays, correcting the previous geometry where both were placed at the same angular positions.
- Split facade construction into coordinated pier and arch passes so each pier is shared by adjacent openings and columns sit directly on their supporting travertine mass.
- Reworked spandrel infill so it begins at each arch crown and closes cleanly to the continuous storey entablature; increased voussoir segmentation and depth for more substantial arch rings.
- Aligned attic pilasters to the same pier grid, with forty windows occupying alternating bays and three velarium consoles distributed within each bay.
- Preserved the three open arcade storeys, solid attic register, and deliberate collapsed sector.
- Architectural basis: the official archaeological architecture guide documents 80 arches in each of the first three orders, engaged half-columns on load-bearing piers, and a solid attic with pilasters and alternating windows. Art of Making documents the irregular travertine blocks in spandrels and voussoir construction.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://artofmaking.ac.uk/explore/sources/413/ ; https://artofmaking.ac.uk/explore/sources/414/ ; https://colosseo.it/en/southern-ambulatories/
- Validation status: development build and Chromium runtime smoke test pending; visual browser review required before moving on.


### Runtime error fix and browser smoke testing
- Fixed the hypogeum corridor wall-height scope bug: `wallHeight` was declared inside the side-wall loop but reused afterward when constructing corridor end returns, causing `ReferenceError: wallHeight is not defined` during scene creation. The value is now scoped to the corridor, where both wall-building operations can safely use it.
- Added a project favicon and declared it in the document head using Vite's deployment base path, eliminating the `/favicon.ico` 404 on GitHub Pages.
- Added a Chromium production-preview smoke test. CI now builds the production bundle, serves that exact bundle with `vite preview`, launches Chromium, checks that the 3D canvas is created and has a non-zero size, captures uncaught page exceptions and browser console errors, and verifies that the favicon responds successfully.
- Added the smoke-test command to `package.json`. Playwright and Chromium are installed only in CI, keeping browser automation out of the deployed application bundle.
- This test catches runtime initialization failures that `vite build` alone cannot detect. It is a smoke test, not a substitute for visual review or full cross-device testing.
- Validation status: awaiting development build and browser smoke-test workflow.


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

### Blender-authored architectural section prototype
- Added a reproducible Blender Python pipeline that builds a metric representative radial section instead of independently positioning another set of stair and corridor primitives in Three.js.
- The study bay contains five named cavea registers, level praecinctiones, 180 mm stair rises, 420 mm goings, an open cutaway stair vault, three connected vomitorium flights, thick sloping barrel vaults with transverse ribs, three supported ambulacra with voussoir ribs, springing imposts, ground-to-springing piers, a continuous sloping tufa seating core with ashlar joints and an upper stone colonnade.
- Added a separate Three.js architectural-study page to orbit and inspect the generated GLB without disturbing the current live scene while geometry is being validated.
- Added the coordinate convention, modelling assumptions, historical references and visual acceptance gates in docs/architecture-reconstruction.md.
- Updated build and Pages deployment workflows to generate the Blender asset deterministically. CI preserves the Blender render, browser screenshot and GLB as review artifacts.
- This is one representative prototype bay, not the finished full Colosseum interior. CI checks generation and browser loading; architectural acceptance still requires inspecting the saved renders against the supplied reference.



### Architectural visual QA — section elevation
- Added a true orthographic section-elevation render alongside the three-quarter Blender render. The elevation removes perspective distortion so stair pitch, landings, gallery headroom, vault springings and support continuity can be judged against the supplied section reference.
- Preserved both rendered views and the browser preview with the generated GLB as the development workflow artifact. A passing build remains a technical gate only; architectural acceptance requires reviewing these views.
- Validation status: awaiting the updated development workflow and visual review of the elevation render.


### Blender section prototype — restore cavea support and colonnade visibility
- Corrected the prototype assembly sequence so the continuous sloping tufa backing core and upper colonnade are actually instantiated in the exported scene; both builders existed but were not called by the main build.
- Moved the backing core behind the seating register instead of allowing it to overlap and visually bury the benches in the orthographic section.
- Added a camera-side area fill light so the orthographic QA render exposes the stair, vault and support junctions more clearly.
- Validation status: awaiting the development production build, Blender generation and Chromium smoke test; the new render still requires architectural review.

### Superseded PR #19 draft — historical record
### Cavea section reconstruction — five seating maeniana and stacked vault system (superseded)
- Replaced the former shallow 18-row continuous seating bowl with five separately modelled seating sectors: the four-tier podium, maenianum primum, maenianum secundum imum, maenianum secundum summum, and the upper maenianum summum in ligneis.
- Built 55 individual stepped seating rows with a steeper, continuous rise away from the arena. Each row now has a real annular tread and vertical riser; the radial cuneus aisles are cut through the seating geometry rather than painted over it. Marble and timber seating are differentiated by sector.
- Added four broad elliptical praecinctiones with raised baltei, and aligned the radial stair flights and three descending vomitoria levels to those circulation breaks.
- Rebuilt the internal support profile around three concentric arcaded ambulacra with elliptical barrel-vault soffits and transverse voussoir ribs. Re-spaced four radial vaulted bay systems so their springings and piers form a stacked load-bearing section beneath the seating tiers.
- Moved the upper timber colonnade behind the highest seating sector, rather than leaving it halfway down the cavea.
- Research basis: the official Colosseum architecture guide identifies the podium, primum, divided secundum, upper timber seating and elliptical praecinctiones; Stanford's Forma Urbis project documents the podium, divided seating sectors, radial access and concentric praecinctiones; the structural study's section identifies five seating levels and the supporting vault network.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://formaurbis.stanford.edu/fragment_13de.html ; https://graphics.unizar.es/papers/colosseum.pdf ; https://www.architecturecourses.org/architecture/colosseum-architecture
- Model note: row counts and elevations are reconstruction parameters chosen to reproduce the supplied section's visual hierarchy, not claims of exact archaeological survey dimensions.
- Validation status: development production build and Chromium runtime smoke test pending; browser visual review of the section profile, gallery clearances and seat-to-vomitorium connections remains required.

### Revert of superseded PR #19 draft
- Closed PR #19 without merging it.
- Restored `src/colosseum/build.js` on `development` to the stable `main` implementation; the earlier primitive-based cavea rewrite is no longer active.
- The Blender-authored section workflow is the active reconstruction path.
