# Colosseum rebuild roadmap

**Branch:** development  
**Approach:** Blender-first, procedural, metric, inspectable.  
**Rule:** update this file after each accepted milestone. Do not spend time on a web viewer until the Blender asset passes visual review.

## Milestone 1 — Clean foundation
- [x] Retire the old Three.js implementation and disconnected prototype builders from the active development branch.
- [x] Preserve the sourced reference gallery.
- [x] Establish a single Blender build entry point and shared parameter block.
- [x] Run the first headless Blender build and inspect the generated .blend, GLB and renders.
- [x] Establish GitHub Pages routes for the final release, latest development build and commit-linked preview snapshots.
- [x] Verify the first successful Blender build and Pages deployment through the successful Actions run and generated artifacts.

## Milestone 2 — Monument massing and façade

**Current visual QA (development commit `bb158e1`, Actions run `48751424892`):** The current four renders and GLB were downloaded from the successful build and inspected directly. The southern collapse and two end buttresses are legible, but the overall result is still a schematic architectural study rather than a reference-comparable reconstruction. The exterior is too uniformly beige, the façade and cavea read as repetitive thin bands, the southern buttresses are overly clean wedge-shaped masses, the cutaway still has floating-looking gallery edges, and the hypogeum reads as a regular grid rather than a deep underground space. The previous flat grey world is being replaced with a Nishita clear-afternoon sky in the next development build. Do not mark modelling milestones complete based on geometry assertions or a green workflow alone.

**Next visual priorities (in order):**
1. Establish believable outdoor lighting and stronger, controlled stone colour separation without reintroducing non-GLB-safe procedural shaders.
2. Rework façade depth: thicker piers, legible voussoirs, capitals/abaci, entablature profiles, attic articulation and local damage.
3. Make the present-day southern ruin less clean and symmetrical: irregular broken shell ends, fractured masonry courses and debris transitions around the Stern and Valadier buttresses.
4. Give the cavea real sectional depth with vomitoria, praecinctiones and supporting radial/annular structure visible as connected architecture.
5. Rebuild the hypogeum presentation as a spatial section with walls, doorways, lift shafts, timber machinery and believable shadow depth—not only an isolated plan-like grid.
- [ ] Elliptical footprint and arena proportions.
- [ ] Three superimposed arcade levels and attic storey.
- [ ] Repeated piers, arches, entablatures, cornices and attic openings.
- [ ] Validate silhouette from ground-level and elevated views.
- [ ] Match the reference set's architectural richness and proportions, while distinguishing documented ancient reconstruction from present-day remains.

## Cavea seating elevation — reference-led revision

- **Target:** approximately 37° overall rake, based on *The Monuments of Rome* guide (p. 26), cross-checked against the Colosseum-specific seating and support descriptions in Platner & Ashby and the official Parco archeologico del Colosseo.
- **Geometry retained:** 24 active rows, 11.25 m radial footprint, common north/south seating profile, and the 0.45 m clearance above the Ring Wall 1 arch crown.
- **Ring-wall decision:** Ring Wall 1 remains unchanged. Ring Wall 2's crown also remains unchanged because the wall supports the stacked upper arcade and the upper Ring 2-to-Ring 3 radial-vault course. Lowering that crown to preserve the old 0.35 m seating gap would break the current pier-to-wall bearing relationship unless the complete upper arcade stack and its vault course were redesigned together.
- **Resulting interface:** the 37° seating profile ends at approximately 16.13 m; the unchanged Ring Wall 2 crown remains at 17.21 m, leaving approximately 1.08 m clearance. This is an intentional clearance increase, not an unmodelled wall-height error.
- **Acceptance:** check the north/south seating elevation, radial-vault-to-seat haunches, Ring Wall 2 crown, and upper arcade pier bearing in the next Quick Build. Geometry assertions and a green CI run do not replace visual inspection.
- **Detailed record:** [Cavea seating elevation and ring-wall interface](structural-qa/cavea-seating-elevation.md).

## Active structural verification track

**Radial vault correction (14 Dec 2026):** The inner ambulacrum arcades are continuous through 360 degrees, but the radial-vault builder had explicitly skipped bays 195°–345° and used a north-only upper bearing course. That contradicted the required Ring 1 → Ring 2 → Ring 3 connection on the southern side. The development correction now generates all 80 ribs and 80 web panels per tier and a full annular upper bearing course; the outer southern façade collapse remains separate. Visual acceptance is still pending the new top-plan and bearing renders.

**Current task:** Task 41 — include bearing plan and elevation in full QA. Task 40 passed Blender validation and Pages deployment. Its isolated close-up confirms the middle-tier piers now reach the arch spring line, and the top/south views retain the overall oval and outer southern collapse. Full bearing acceptance remains open because the full profile omitted the dedicated isolated plan and elevation renders. Task 41 adds both passes to the full artifact; inspect them with the close-up before accepting wall/arch alignment.

### Milestone 2A — Inner arcade and load-bearing geometry
- [x] Inspect the dedicated close-up render: arch crowns, 0.30 m wall/arch overlap, full 1.6 m bearing depth, spandrels and shared pier heads.
- [x] Verify all three concentric inner wall rings sit directly over their corresponding arch-bearing lines.
- [x] Verify inner arches, piers and wall rings align in plan and elevation; resolve any floating, offset or intersecting geometry.
- [ ] Check the inner-to-outer arcade level alignment and the relationship between arcade walls, gallery decks and cavea.
- [x] Validate the six major radial stair/support walls and their intersections with the annular galleries.
- [ ] Validate radial vault ribs, vault crowns, corridors and gallery connections as continuous, believable structure.
- [ ] Preserve the integrated southern collapse while confirming the surviving inner annular structure remains continuous.
- [ ] Accept this milestone only after close-up, plan, elevation, interior and cutaway renders have been inspected—not from CI assertions alone.

#**Active structural QA — Task 44:** Full-build validation now measures generated arch-mesh depth and crown height, plus annular-wall vertex offsets along the true ellipse normals. This replaces reliance on design metadata alone for the 1.6 m bearing depth and complements the 0.30 m overlap assertions. Await the full build and inspect all bearing diagnostics before acceptance.

**Active structural QA — Task 46:** Task 45's geometry checks and Pages deployment passed (run `49062297685`), but its wide support render is inconclusive at the individual bearing contacts. A focused render now isolates one paired support lane with the three annular wall bodies; inspect it before accepting the six radial supports. The new diagnostic is included in the full render validator and Pages gallery.

**Active structural QA — Task 47:** Run 402 confirms 92 radial ribs and 92 webs, full-span web reach and 0.015 m rib springing-coordinate checks. However, the inspected bearing/section renders do not yet prove a continuous contact path into the annular gallery structure. The radial-vault spring line is 1.10 m below the gallery datum and the annular wall-body bottom is 0.30 m below it. The web's 0.32 m lower shell extends to 1.42 m below the datum, potentially overlapping the visible bearing floor (underside at -0.80 m) by 0.62 m; its plan footprint crosses that annular floor. This is the likely bearing path, but transformed-mesh intersection is not yet validated. Keep the 0.20 m rise and floor geometry unchanged until web/floor contact is measured across both tiers. QA: `docs/structural-qa/radial-vault-bearing-task47.md`.

## Milestone 2B — Monument proportions and architectural coherence
- [ ] Compare the elliptical footprint, arena and outer-shell proportions with the reference gallery.
- [ ] Verify the three storeys and attic heights, arcade rhythm and overall façade silhouette.
- [ ] Review cavea height, slope, seating depth and its connection to the arena and circulation.
- [ ] Verify hypogeum depth, chambers, lift positions and connections to the arena.
- [ ] Review surviving façade, buttresses, end conditions and southern ruin profile against the reference images.

### Milestone 3 — Interior and circulation
- [ ] Complete cavea seating registers and praecinctiones.
- [ ] Complete radial vomitoria and circumferential ambulacra.
- [ ] Complete arena deck and removable/sectioned areas.
- [ ] Complete hypogeum service corridors, chambers and lift positions.
- [ ] Demonstrate connected spatial logic in sectional and cutaway views.
- [ ] Verify entrances, vomitoria, annular circulation and structural transitions.

### Milestone 4 — Historical architectural detail
- [ ] Add historically appropriate columns and classical orders to the correct storeys.
- [ ] Refine capitals, abaci, entablatures, cornices and attic articulation.
- [ ] Refine arch profiles, voussoirs, masonry courses and façade openings.
- [ ] Add historically grounded stair, entrance and circulation details.
- [ ] Add irregular broken masonry and archaeological transitions around the southern collapse and buttresses.
- [ ] Keep uncertain reconstructions distinguishable from documented surviving fabric.

### Milestone 5 — Materials, realism and presentation
- [ ] Differentiate travertine, tufa, brick and concrete with coherent stone colour separation.
- [ ] Add restrained block joints, surface variation, weathering and broken-stone treatment.
- [ ] Refine daylight, shadows, ambient occlusion and render contrast.
- [ ] Produce accepted exterior, interior, top, sectional, cutaway and hypogeum presentation views.
- [ ] Inspect the final GLB in the browser viewer and confirm material and geometry fidelity against the Blender scene.

### Milestone 6 — Final validation and release
- [ ] Regenerate the complete Blender build from the committed script.
- [ ] Inspect the editable .blend, browser .glb, all required renders and build report.
- [ ] Verify all published preview images and downloadable assets.
- [ ] Complete the visual acceptance checklist against the reference gallery.
- [ ] Update documentation and publish the accepted release from main only after explicit review.

## Hosting and release policy
- `/development/` always serves the latest successful development build.
- `/previews/<commit-sha>/` identifies the build source commit; Actions retains downloadable build artifacts for 90 days.
- `/final/` is reserved for the accepted model built from `main`; it must never silently point to an unreviewed development build.
- Each browser build includes a GLB; the editable BLEND, renders and build report are downloadable from the same Pages route.

## Acceptance gate
The project is complete only when (1) the editable Blender file opens and the GLB renders correctly; (2) exterior massing/façade, arena/cavea, radial circulation, sectional structure and hypogeum are visually compared against the reference gallery; (3) those views are architecturally coherent and reference-comparable, not merely procedurally generated; (4) all published reference-gallery images load or have a clearly identified replacement/source link; and (5) the required renders can be regenerated from the committed script. A successful CI run is necessary but is not visual acceptance.

## Reference asset integrity
- The 18-entry gallery currently embeds remote image URLs; the image binaries are not stored in the repository. Remote hotlinking can fail because of publisher changes, hotlink protection or removed assets.
- Audit all 18 entries. Prefer stable, rights-cleared local assets (e.g. public-domain/appropriately licensed sources) where redistribution is permitted; otherwise retain a source-page link and provide a robust thumbnail/placeholder rather than a broken image.
- The original prototype previews shown earlier in chat were not available as recoverable files in the project context. Do not describe the reconstructed gallery as byte-for-byte copies of those originals.

## Modelling discipline
Dimensions not directly established by reliable references remain explicit reconstruction parameters. Geometry generation success is not archaeological validation. Prefer connected structure and believable circulation over decorative detail.


### Task 54 — inner arcade crown-to-wall bearing continuity
- Run 396 passed the three-level pier-footprint, arch-springing and annular-floor checks and deployed Pages, but the inspected close-up still showed fragmented-looking spandrel blocks at the wall interface.
- Increased the generated spandrel radial depth from 1.28 m to 1.90 m so each panel overlaps both faces of the 1.60 m annular wall by 0.15 m; its vertical extent crosses the wall's lower bearing plane.
- Added generated-mesh validation for every bay's actual spandrel depth and vertical overlap. Await the full build and inspect the close-up and elevation before acceptance.

### Task 48 — isolate radial vault bearing interfaces
- **Status:** Complete as a diagnostic; Task 47 remains unaccepted.
- The focused render now isolates one northern bay across both vault tiers without the annular ring sectors obscuring the springing faces.
- Run `49076142017` passed Blender validation and development Pages deployment.
- Visual inspection shows the selected vault assembly reads as an almost-flat strip rather than a legible vaulted corridor. The diagnostic therefore exposed a deeper geometry/headroom question; it does not prove the current vault form is architecturally acceptable.

### Task 49 — verify radial-vault section, orientation and usable clearance
- **Status:** In progress; mesh-section diagnostic implemented and visually inspected, structural decision pending.
- Runs `49090547359`, `49091618899`, `49093590299` passed Blender build/output validation and development Pages deployment.
- `colosseum-radial-vault-section.png` now uses polygon-edge intersections from actual vault rib/web, cavea tread/riser and gallery meshes in surviving bay 16. The camera-anchored legend is fully visible in the final inspected render.
- The section still reads as a shallow diagonal strip. It does not establish complete three-dimensional bearing contact or a full load path.
- Source audit remains unchanged: the validator's `row datum - 0.18 m` is a synthetic soffit envelope, not an actual continuous cavea soffit mesh. No verified corridor finished-floor datum exists, so usable headroom is unknown.
- Next: compare the intended radial-vault/circulation orientation against the reference gallery (especially references 12 and 14) and authoritative architectural evidence; then establish the corridor walking-surface datum. Do not change rise or spring elevation yet. See `docs/structural-qa/radial-vault-section-task49.md`.

### Task 50 — resolve radial passage orientation and floor datum
- **Status:** In progress; procedural floor datum identified and validated, archaeological datum still unverified.
- The covered radial passage builder encodes a procedural ramp datum in the passage-wall bases: `floor_z = 1.8 + t * 27.84 m`. No floor slab is built. The passage and cavea use different radial extents, so their normalized `t` values do not identify the same world-space station; gallery alignment must be measured at matching world coordinates.
- Added wall metadata and a mesh-vertex validator for all 48 surviving passage-wall segments. This verifies the generated geometry against its own profile, not against a measured archaeological survey.
- **Alignment correction:** Task 49's cavea section is bay 16 (69.75°). The north cardinal vomitorium is lane 2 (90°), corresponding to bay 21 (92.25°), which lies in the reserved cavea opening. The bay-16 section cannot establish headroom for the lane-2 passage.
- Historical circulation studies and Soane Museum drawings support radial access routes, stair flights and their relationship to annular corridors; the official archaeological excavation account documents original pavement levels but does not give the upper passage floor elevation for this bay.
- **Latest inspected build (run `49135083254`, commit `4369d1c5`):** Blender geometry validation and development Pages deployment passed. A coordinate audit corrected the lane frame: stations advance radially, so side walls now offset along the circumferential tangent and their long axes follow the radial passage. Actual mesh centres and transformed axes are checked for all 48 wall segments.
- **Gallery crossing correction:** each of the three north praecinctio walks is split into two returns around a 4.90 m nominal lane-2 opening. The validator checks two returns per level and the opening metadata. The inspected bay-21 section now shows the gallery surface interrupted at the passage; the focused 3D view shows longitudinal side walls, the continuous barrel web and transverse arch ribs meeting the gallery openings.
- **Task 51 measurement (run `49145520403`, commit `c2a9d887`):** 35 stair treads were matched to passage stations by world-space Y. Stair top minus wall-base datum ranges from -2.642 m to +1.541 m. Actual stair-to-intrados clearance sampled over the tread width ranges from 1.952 m to 6.302 m. At gallery rows 12/24/36, gallery surface minus passage datum is +1.095 m, -0.382 m and -1.858 m respectively. These are real parametric inconsistencies between separate generated systems, not archaeological measurements. The previous normalized-`t` assertion was invalid and has been removed.
- **Remaining uncertainty:** the wall bases still encode only a procedural ramp datum; no measured archaeological floor elevation or finished walking surface is established. The bay-16 radial-vault section still reads as a shallow strip and does not prove the separate cavea/radial-vault load path.
- **Next:** inspect the passage floor/stair relationship against the historical circulation references and determine a defensible walking-surface treatment. Do not infer a surveyed floor elevation or alter radial-vault rise from the current procedural geometry.
- **Acceptance:** a mesh-derived section and 3D view must demonstrate continuous supported passage construction, gallery connections, and a clearly labelled walking-surface datum with its evidence status. Task 47 remains open; Task 50 remains in progress.


## Inner ambulacrum bearing contact — Task 53
- **Status: Accepted for procedural geometry and current preview evidence (Run 402, commit 87a4d19).**
- The validator now uses world-space polygon containment for every complete pier footprint on its visible annular floor, plus actual springing vertices from both adjacent arches and vertical pier/arch overlap.
- Run 395's 0.0242 m overrun was caused by the small frame divergence between tangent-laid bay arches and ellipse-normal piers; its earlier endpoint selection was also reversed and has been corrected.
- The actual pier radial bearing depth is 1.74 m and the visible annular floor width is 3.10 m; arch bearing depth, bay spacing, span and spring elevations remain unchanged.
- Run 402 passed Blender build, geometry validation, preview generation and development Pages deployment. Inspected close-up/elevation show the piers seated on the visible floor and the arches meeting their shared pier heads.
- This is evidence for the procedural reconstruction, not an archaeological measured survey. Keep the separate circulation/radial-vault load-path reconciliation (Tasks 47/55) open.


### Task 55 — unify the radial passage, stair and gallery datum
- Task 51 exposed incompatible generated elevations: gallery-minus-passage offsets were +1.095 m, -0.382 m and -1.858 m at rows 12, 24 and 36.
- The passage spans a shorter radial interval than the cavea. Its station parameter is now mapped onto the cavea's actual radial interval before deriving floor elevation from the 48-row, 0.58 m tread rise.
- The shared profile is applied to passage wall bases, transverse arch rings and continuous barrel-vault webs; it is designed to meet all three generated annular gallery elevations exactly.
- New validation checks transformed wall-base heights against the shared profile and checks gallery landing alignment. Existing world-space stair-to-intrados sampling remains the clearance gate.
- Run 402's mesh-derived report confirms all three gallery-to-passage offsets are 0.000 m; actual stair-to-intrados clearance is 3.562–3.899 m. The inspected bay-21 section and 3D passage view show the vault, transverse ribs, sidewalls and open gallery returns. Run 402 passed full Blender validation, previews and development Pages deployment.
- Accepted as a coordinated procedural datum only. No walkable floor slab is modeled and this is not an archaeological survey elevation; Task 47 remains open for radial-vault bearing and corridor integration.
- QA details: `docs/structural-qa/circulation-datum-task55.md`.


### Task 56 — repair the lane-2 longitudinal section diagnostic
- Run 399's lane-2 longitudinal section rendered only its annotation text; the geometry curves were encoded as (Y, 0, Z) while the camera viewed the X=0 YZ plane.
- Corrected passage-vault, stair-tread and wall-base curve coordinates to (0, Y, Z). Run 400 showed that the camera center was then incorrectly derived from X (constant zero); it now uses the actual Y-axis bounds, with plane and extent assertions.
- This is a diagnostic/rendering correction only; it does not alter the Colosseum mesh geometry or the Task 55 shared elevation profile.
- Run 402 passed the full Blender build, geometry validation, preview generation and development Pages deployment. The inspected longitudinal section visibly plots the actual passage-vault mesh intersections, stair-tread edges and generated wall-base datum on the correctly framed YZ plane.
- Accepted as a diagnostic repair only. It changes no monument geometry and does not imply a surveyed floor slab.


### Task 57 — expose and measure the three-ring radial-vault junction (in progress)
- The existing bearing QA measured radial web-to-floor overlap, but did not compare each radial rib end with the corresponding arcade arch on Ring 1, Ring 2 and Ring 3.
- Added mesh-vertex measurements between both ends of every surviving radial rib and the actual crown vertices of its corresponding ring-wall arch. This reports the junction gap independently of the existing web/floor check.
- Reworked the focused bearing-interface preview to show both radial-vault tiers and the matching bay-16 arcade arches on all three ring levels together.
- The next geometry change must close the measured rib-to-ring-arch gaps without violating cavea clearance or altering the southern collapse. The preview and measured values must be inspected before accepting continuity.
- Status: diagnostic instrumentation committed as `af27c2c`; awaiting full Blender build and visual inspection. Task 47 remains open.


### Task 59 — double-curved radial-vault intrados (in progress)
- Replace near-planar web infill with a double-curved surface: radial arching between annular rings plus cross-bay arching between neighbouring radial ribs.
- Blend the added radial crown to zero at rib edges and increase mesh sampling for a smoother intrados.
- Reuse the radial-vault bearing render as an underside acceptance view across two northern bays and both tiers.
- Preserve full 360-degree coverage; apply heavier southern damage only after the intact vault is visually accepted.
- Status: implementation committed; pending CI and underside-render inspection.


### Task 60 — repair vault inspection render syntax
- Run 432 failed before geometry generation because the Task 59 visibility-restore loop contained a duplicated `for` clause.
- Removed the malformed duplicate while retaining the single visibility restoration pass.
- Status: syntax repair committed; await Blender validation, generated underside render and Pages deployment. Task 59 remains open.


### Task 61 — correct the radial-vault bearing sampler
- Run 433 exposed a stale Task 47 validator: it still sampled a 12×4 web grid after Task 59 changed the generated mesh to 24 radial × 16 angular steps.
- Its supposed upper bearing sample was radial row 12, which is now the vault crown; this produced a false 5.80107 m bearing overlap.
- Updated the sampler to inspect radial rows 0 and 24 and all 17 angular vertices, matching the generated 24×16 web mesh.
- Kept the physical overlap acceptance range (0.02–0.10 m) unchanged; this corrects the measurement, not the geometry or the standard.
- Status: validator correction committed; await full Blender validation, underside render inspection and development Pages deployment. Task 59 remains open.


### Task 62 — correct the web-to-rib seam sampler
- Run 434 passed radial-vault generation and reached geometry validation, then Task 58 failed with a reported 0.53218 m seam gap.
- The validator still assumed a 12×4 web grid: angular edge 8, 13 radial samples and a 13-vertex row stride.
- Updated it to match the actual 24×16 grid: angular edges 0 and 16, 25 radial samples and a 25-vertex row stride.
- Kept the 0.015 m seam tolerance unchanged; only the sampling coordinates and indexing were corrected.
- Status: validator correction committed; await full Blender validation, underside render inspection and Pages deployment. Task 59 remains open.


### Task 63 — separate northern seating elevation from radial-vault bearing levels
- Raise only the surviving northern seat treads and risers by 3.0 m; preserve the existing southern collapse.
- Keep radial ribs, double-curved webs, ring arches, ambulacrum floors and vault bearing elevations unchanged.
- Raise the north retaining-wall crown to meet the revised seat soffit.
- Add transformed-mesh clearance validation from northern vault-web vertices to the raised seating underside.
- Status: implementation committed; pending Blender validation, section render inspection and development Pages deployment.

- [ ] Task 64: verify northern cavea masonry haunches visibly and structurally connect the fixed radial-vault extrados to the raised seating soffit; inspect the focused section before acceptance.


### Task 65 — make the inner ring walls visible above the seating
- Raise the top of all three continuous inner annular ring walls by 1.40 m, around both the northern and southern arcs.
- Extend their sixteen radial masonry returns per level to the same new crown elevation so the raised wall remains structurally tied into its arcade.
- Keep radial-vault ribs, double-curved webs, ring arches, springings and bearing elevations unchanged; do not alter the southern collapse profile.
- Validate each wall crown and all 48 radial returns against transformed mesh vertices, and report the unchanged vault geometry.
- Status: implementation committed; pending full Blender validation, render inspection and development Pages deployment.


### Task 66 — stack the inner ring arcades and radial vaults
- Build a stepped structural stack: Ring 1 has one arcade story, Ring 2 has two, and Ring 3 has three.
- Extend the Ring 2-to-Ring 3 radial-vault system to a second vertically stacked story, including every radial rib, closed web and upper bearing ring.
- Duplicate the full arcade components at each upper story: piers, arches, spandrels, annular wall bodies, bearing floors and radial returns.
- Raise all three inner wall crowns to a total 2.00 m above their original crown datum; retain the original radial-vault geometry and southern collapse.
- Validate actual transformed mesh offsets and upper-pier overlap with the wall below; pending full build and visual acceptance.


### Task 67 — rebuild the inner rings from a common ground-up datum
- Lower the complete Ring 2 assembly by one 6.96 m story and Ring 3 by two stories so all three lowest bearing floors begin together at the podium.
- Keep both radial-vault tiers at their generated shared first-storey bearing datum; only lower the complete Ring 2 and Ring 3 arcade assemblies.
- Rebuild the upper courses from these corrected bases: Ring 1 one storey, Ring 2 two storeys and Ring 3 three storeys.
- Add mesh-derived checks proving the three lowest annular bearing floors share one elevation before accepting the stack.
- Status: implementation committed; pending full Blender validation, section/render inspection and development Pages deployment.


### Active structural QA — ground-up inner ring stack (Task 68)

The latest full build (run `49261171390`, commit `3308c157`) completed ring-base normalization and story duplication, then failed in Task 47 because an exact floor-top lookup missed the normalized annular floor and fell back to a bearing ring at the old elevation. The web-to-bearing overlap assertion itself remains strict. The validator now selects the nearest transformed annular floor within a bounded datum tolerance and checks the fallback bearing ring elevation before using it. This is still pending a fresh full build and visual inspection. Keep `main` untouched and preserve the southern collapse.


### Task 69 — Shared-datum radial vault alignment
- [x] Generate both radial-vault tiers between the three inner rings at the common first-storey bearing datum.
- [x] Remove the incorrect one-storey downward translation that disconnected vault webs from Ring 1.
- [ ] Full Blender build, geometry validation, and visual inspection of the stacked arcade/vault section.


### Task 70 — Match web endpoints to normalized bearing floors
- Validate both web endpoints against the transformed radial-vault bearing ring at the shared gallery elevation; podium foundation floors are not vault bearing surfaces.
- Retain the strict 0.02–0.10 m measured web-shell overlap assertion; do not relax the structural contact requirement.
- Require the bearing ring's transformed top elevation to match the common gallery datum.
- Run the complete Blender build and inspect top, cutaway and radial-vault section renders before accepting the ground-up 1/2/3-story stack.
- Status: validator correction committed; pending full build and visual proof. Keep `main` untouched.


### Task 71 — Distinct radial spans at a shared vertical datum
- Restore the original distinct ring radii for the two vault tiers: Ring 1–2 and Ring 2–3.
- Set both tiers' springing elevation to the normalized first-storey gallery height, independently of their radial coordinates.
- Retain the 0.74 m radial bearing-ring depth; a full build measured 0.188 m with an over-deepened course, so the original depth is restored to bring contact back inside the 0.02–0.10 m acceptance range.
- Validate web endpoints against the actual radial-vault bearing course, not the annular podium floors.
- Status: radial geometry and validator correction committed; bearing depth recalibrated from measured mesh overlap; pending fresh full build, section/top/cutaway inspection and Pages deployment. Keep `main` untouched.


### Task 72 — Common ground-up bearing-floor datum
- Set Ring 1's lowest annular bearing floor to 1.84 m, matching Ring 2 and Ring 3 after their ground-up normalization.
- Record the common scene datum as 1.84 m and retain the strict less-than-0.015 m floor-spread validation.
- Do not alter radial-vault springings, ring radii, stacked stories or the southern collapse.
- Run the complete Blender build and inspect top, section and cutaway renders before accepting the reconstruction.
- Status: datum correction committed; pending full build and visual review. Keep `main` untouched.


### Task 73 — Complete inner-ring elevation proof
- Include duplicated upper arcade meshes in the isolated inner-bearing elevation render, not just the original first-storey meshes.
- Preserve the plan view and all model geometry; this is a diagnostic visibility correction only.
- Inspect the resulting elevation for the one-, two- and three-storey rings sharing one base datum.
- Inspect the radial-vault bearing interface in the same build to verify the vault-to-ring junction remains connected.
- Status: render visibility fix committed; pending full build and visual review. Keep `main` untouched.


### Task 74 — Clear arch openings and add radial bearing landings
- The deployed Task 74 render (run 49316498080) exposed a real obstruction missed by the wall-body check: each tangential-arch spandrel block descended 0.59 m below the arch crown and filled the upper part of the doorway.
- Correct each spandrel mesh so its lower face is only 0.04 m below the measured arch crown, while its upper face overlaps the annular wall by 0.12 m; validate the transformed mesh vertices, not only metadata.
- Retain the three flat annular gallery landings (Ring 1–2 lower, Ring 2–3 lower, Ring 2–3 upper) and the widened radial gaps from the original Task 74 implementation.
- Inspect the next elevation and close-up renders; do not accept based on CI alone. The doorway must read as a complete open arch with no wall/spandrel slab intruding into the opening.
- Status: spandrel mesh correction and explicit intrusion validator committed on development; awaiting full Blender build and visual inspection. Keep main untouched and preserve the southern collapse.


### Task 75 — Stack complete arcade courses on the previous wall crown
- The Task 74 elevation revealed a fundamental pitch mismatch: 6.96 m was used both to normalize the original row-spaced source rings and to stack complete stories, but a complete arcade course is 10.81 m high from the 1.84 m floor datum to the 12.65 m wall crown.
- Keep the 6.96 m normalization shift for moving original Ring 2 and Ring 3 geometry down to the shared ground-up datum; do not reuse it as the upper-story pitch.
- Use the measured 10.81 m course pitch for upper arcade copies, the second Ring 2–3 radial-vault course, and the upper Ring 2–3 annular landing.
- Validate shallow pier-to-wall crown bearing (0.10–0.50 m) and require upper arch springings to clear the lower wall crown by more than 2.0 m; do not allow the lower wall to occupy the upper arch doorway.
- Status: geometry and mesh-space validation changes committed on development; pending full Blender build and visual inspection of elevation, vault interface and close-up. Keep main untouched and preserve the southern collapse.


### Task 76 — Focused stacked arcade bearing proof
- Replace the unhelpful middle-tier crop with a focused Ring 2 bay-20 view containing the lower annular wall and the matching upper-story pier, arch and spandrel.
- Derive the camera target and radial viewing direction from the selected mesh bounds so the bearing crown and upper arch springing fill the frame.
- Keep the focused close-up in the required full-preview render manifest; fail if the lower/upper bay geometry is missing.
- Inspect the new close-up together with the full elevation and radial-vault bearing interface; do not accept on CI success alone.
- Status: focused render committed on development; awaiting full Blender build and visual inspection. Keep main untouched and preserve the southern collapse.


### Task 77 — Reduce the cavea seating slope
- Reduce the 48-row seating rise from 0.58 m to 0.42 m per row while preserving the existing oval footprint and radial tread run; this brings the nominal seating slope down from roughly 35° to 27°.
- Recalculate the shared 12-row gallery normalization and complete inner-ring arcade stack pitch from the revised rise so the seating, galleries, vaults and stacked ring walls remain coordinated.
- Keep the 48 rows, arena dimensions, outer shell, radial stair lanes, northern vault supports and southern collapse; do not scale the entire historic footprint merely to solve the seating angle.
- Validate the true generated mesh and inspect the seating profile in cross-section and in the overall three-quarter/top renders; inspect the inner-ring elevation and radial-vault bearing interface for knock-on changes.
- Status: revised rise and derived stack pitch committed on development; full Blender validation and visual review pending. Keep main untouched.


### Task 78 — Decouple cavea slope from arcade story pitch
- Keep the cavea row rise at 0.42 m (20.16 m total over 48 rows) to achieve the gentler seating profile.
- Keep the source-ring normalization interval at 5.04 m for the revised 12-row geometry, but restore the complete arcade-course stack pitch to 10.81 m; these are different geometric quantities.
- Preserve the upper arch springing clearance validator (>2.0 m above the lower annular wall crown) and shallow pier bearing checks; do not weaken them to force a green build.
- Rebuild and inspect the seating cross-section, overall views, inner-ring elevation, focused bearing junction and radial-vault interfaces before visual acceptance.
- Status: pitch correction committed on development; awaiting full Blender validation and visual review. Keep main untouched and preserve the southern collapse.


### Task 79 — Repair active arcade pitch configuration
- Correct the malformed Python comment in the parameter block: literal escaped newline sequences had commented out the inner_ring_stack_pitch_m assignment, causing a KeyError during stacked-story construction.
- Keep the 0.42 m cavea row rise, 5.04 m normalization interval and 10.81 m independent complete arcade-course pitch.
- Retain all geometry validators, including upper arch clearance and shallow pier bearing; do not bypass validation.
- Re-run the full Blender build and inspect seating cross-section, overall renders, inner-ring elevation, bearing close-up and radial-vault interfaces.
- Status: source correction committed on development; awaiting CI and visual review. Keep main untouched and preserve the southern collapse.


### Task 80 — Align stacked arcade piers to the wall crown
- Derive the stack pitch from the actual lower annular wall crown and normalized upper pier base, not from the previous 0.58 m seating profile: (1.8 + 12×0.42 + 0.04 + 1.85 + 2.0) − 1.54 = 9.19 m.
- Keep the 0.42 m cavea rise and 5.04 m source normalization. Expected upper pier base is at the 10.73 m wall crown; expected upper arch springing clearance is about 2.09 m.
- Retain strict mesh-space checks for 0.10–0.50 m pier overlap and more than 2.0 m arch clearance; do not relax validators.
- Rebuild and inspect the seating cross-section, full model, stacked inner-ring elevation, focused bearing close-up, and northern/southern radial-vault interfaces.
- Status: geometry correction committed on development; awaiting full CI and visual inspection. Keep main untouched and preserve the southern collapse.


### Task 81 — Seat upper arcade courses without blocking the arches
- Use an 8.89 m course pitch so the upper pier base overlaps the lower annular wall crown by 0.30 m; keep the 0.42 m cavea rise and 5.04 m base normalization.
- Raise arcade spring lines by 0.25 m and raise the wall soffit by the same amount, preserving the 0.16 m arch-to-wall clearance while lifting the upper springing to approximately 2.04 m above the lower wall crown.
- Retain strict mesh-space checks for shallow pier bearing and doorway clearance; do not relax validators.
- Rebuild and visually inspect overall seating, inner-ring elevation, bearing close-up, and both northern and southern radial-vault connections.
- Status: source correction committed on development; Blender CI and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 82 — Soften seating pitch without changing the historic footprint
- Reduce each cavea row rise from 0.42 m to 0.34 m while retaining all 48 rows and the existing approximately 40 m radial seating run; target a nominal slope near 22°.
- Keep the 0.42 m inner-gallery/vault elevation interval separate from the seating pitch so the ring bearing levels and radial-vault geometry do not descend with the seats.
- Preserve the 8.89 m complete arcade-course pitch, 5.04 m source-ring normalization, arena dimensions, outer façade dimensions, entrances, historic buttresses and southern collapse.
- Keep mesh-space bearing and doorway validators active; inspect the true seating section, top/three-quarter views, stacked arcade elevation, focused bearing junction and both radial-vault interfaces.
- Status: geometry change committed on development; full Blender validation and visual inspection pending. Keep main untouched.


### Task 83 — Align arcade piers to independent gallery floors
- Keep cavea seats, stairs and seating retaining profiles on the 0.34 m seating rise.
- Derive arcade gallery elevations, pier base datums, stair-to-gallery alignment checks and shared gallery reference levels from the independent 0.42 m inner-gallery rise.
- Retain the strict visible bearing-floor overlap and full footprint-on-annular-floor checks; do not relax validation.
- Rebuild and inspect seating section, overall views, stacked arcade elevation, focused bearing junction and both radial-vault interfaces.
- Status: structural datum correction committed on development; full Blender validation and visual inspection pending. Keep main untouched and preserve the southern collapse.


### Task 83 — Align access passages with gallery landings
- Keep the cavea seating tread rise at 0.34 m, while the independent inner-gallery/vault elevation interval remains 0.42 m.
- Derive vomitorium passage floor elevations from the gallery profile so passage floors meet the row-12 annular landing exactly; do not force the gallery down to the seating datum.
- Retain all passage, stair, pier/floor bearing, arcade-clearance and radial-vault validators.
- Rebuild and inspect the passage-to-gallery junction alongside seating section, overall views, stacked arcade elevation, focused bearing close-up and both vault tiers.
- Status: passage datum correction committed on development; full Blender validation and visual review pending. Keep main untouched.


### Task 84 — Embed first-storey arcade piers into the podium bearing floor
- Set each ambulacrum pier base to its own visible bearing-floor top minus 0.30 m; level 1 now embeds to 1.54 m in the 1.84 m podium floor, matching the upper levels' floor-relative bearing rule.
- Keep the cavea rise at 0.34 m per row and gallery/vault rise at 0.42 m; do not move the seating or weaken the bearing validator.
- Retain the full footprint-on-annular-floor and minimum 0.24 m embedment checks.
- Re-run the complete Blender build and inspect the seating section, overall model, arcade elevation, focused bearing junction and both radial-vault tiers.
- Status: source and documentation correction committed on development; full Blender validation and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 85 — Restore retaining-web contact at gallery cross-heads
- Increase radial stair-support gallery cross-head depth from 1.0 m to 1.4 m so the lower face reaches into the sloping retaining web beneath the fixed gallery datum.
- Keep seating rise at 0.34 m per row and the independent gallery/vault rise at 0.42 m; do not move the ring galleries to follow the seat slope.
- Retain the strict cross-head/retaining-web overlap and annular bearing-line checks.
- Re-run full Blender validation; inspect the seating section, support junctions, stacked arcade elevation, bearing close-up and both radial-vault tiers.
- Status: source and documentation correction committed on development; CI and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 86 — Fit gallery cross-heads to the retaining-web profile
- Derive each gallery cross-head underside from the sloping retaining-web crown at its exact gallery row, then extend the masonry 0.20 m below the crown.
- Keep the upper bearing face at gallery_z + 0.25 m so the block still reaches the annular gallery bearing line.
- Allow the cross-head depth to vary by row and apply the northern seating lift only to the north lane; retain the full-height web geometry.
- Keep strict mesh-space web overlap and plan-view annular bearing validators unchanged.
- Status: geometry and documentation correction committed on development; full Blender CI and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 87 — Remove the arbitrary cross-head depth cutoff
- Keep the cross-head underside tied to the actual retaining-web crown at each gallery row and the upper face at gallery_z + 0.25 m.
- Reject only inverted or zero-height cross-head geometry; do not impose an arbitrary minimum block depth.
- Retain the strict generated-mesh retaining-web overlap and annular bearing-line validators without changes.
- Re-run the complete Blender build and visually inspect support junctions, stacked arcade elevation, seating section and both radial-vault tiers.
- Status: correction committed on development; full Blender CI and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 88 — Align northern gallery and retaining-web datums
- Apply the northern seating lift to both the northern retaining-web crown and its gallery bearing datum before computing cross-head depth.
- Keep the other lanes unchanged; retain the positive-extent guard and all strict web-overlap and annular-bearing validators.
- Re-run the full Blender build and inspect support junctions, seating section, stacked arcade elevation and both radial-vault tiers.
- Status: source correction committed on development; full CI and visual review pending. Keep main untouched and preserve the southern collapse.


### Task 89 — Measure northern gallery cross-head engagement
- Validate the expected lane-specific gallery elevation on all eighteen cross-heads and explicitly require all six northern lane-2 heads to include the 3.0 m lift.
- Record the maximum gallery-datum error and minimum mesh-space vertical overlap from each cross-head to its retaining web and annular wall.
- Keep the existing footprint-on-bearing-band and strict contact assertions; do not weaken geometry validation.
- Re-run full Blender CI and inspect the new build-report metrics plus the support and vault renders.
- Status: validation instrumentation committed on development; full Blender CI and visual review pending. Keep main untouched, do not scale the overall structure, and preserve the southern collapse.


### Task 90 — Expand the radial footprint to accommodate the cavea
- Extend the outer elliptical footprint by 5 m on each radial axis while retaining the arena dimensions and 48-row seating count.
- Increase the cavea radial run from 40 m to 45 m; with 16.32 m total rise this targets a nominal 19.93° seating slope and 0.9375 m tread run per row.
- Derive the second outer-style arcade, southern inner wall and northern connector bearing ellipses from the expanded outer datum instead of retaining stale fixed radii.
- Preserve the three concentric inner-ring story counts, radial-vault bearing logic, podium relationships, historic buttresses and southern collapse; do not uniformly scale vertical dimensions.
- Validate the actual generated geometry and inspect full, top, seating-section, arcade-elevation and radial-vault renders before visual acceptance.
- Status: source and documentation committed on development; full Blender validation, visual inspection and Pages deployment pending.


### Task 91 — Correct cavea tread boundaries and validate every seating row
- Replace the oversized 1.018 radial tread multiplier with the exact next-row ellipse boundary so adjacent seat bands occupy one row pitch rather than overlapping.
- Record the inner/outer ellipse radii and row index on every generated tread fragment.
- Validate all 48 seating rows, every tread boundary and the radial depth on both ellipse axes; expose fragment count, pitch range, maximum boundary error and designed adjacent-row overlap in the build report.
- Preserve the 48-row count, 0.34 m rise, 45 m radial run, approximately 19.93° slope, northern vault supports, inner-ring geometry, historic buttresses and southern collapse.
- Run the full Blender build, inspect seating profile/top/three-quarter/support renders, and verify development Pages before visual acceptance. Keep main untouched.
- Status: first CI run failed in the new tread selector (riser-name substring mismatch); selector corrected to use explicit tread metadata and committed on development. Full Blender validation and visual inspection pending.


### Task 92 — Render the actual cavea masonry profile
- Add a dedicated north-side orthographic profile using only the generated cavea tread and riser meshes so the complete 48-row seating silhouette remains visible.
- Keep the profile diagnostic-only: do not alter the 48-row seating geometry, 0.34 m rise, 45 m run, inner-ring stack, radial-vault elevations, southern collapse or historic buttresses.
- Keep retaining webs, gallery cross-heads and gallery masses out of this profile because they occlude the seating silhouette; inspect their engagement in the separate stair-support connection render.
- Record all 48 tread rows and generated risers in the build report; retain the profile in the full preview manifest and inspect it with top, three-quarter, cutaway and support views.
- Status: Blender validation and Pages deployment passed after the +X camera correction, but actual artifact review showed the retaining web still obscured the tread/riser profile. The profile selection is now isolated to seating masonry and the orthographic frame tightened; fresh Blender CI, artifact inspection and Pages verification pending. Keep main untouched.


### Task 93 — Isolate and enlarge the cavea seating profile
- Render only the generated north-east quadrant (sector 1) so mirrored north seating surfaces cannot overlap in the +X orthographic projection.
- Keep actual tread and riser meshes; retain the separate support-connection render for retaining-web and gallery engagement.
- Tighten the profile orthographic scale to 52 m so the 0.34 m rise of each of the 48 rows is easier to inspect.
- Do not change the cavea dimensions, row count, arena, outer footprint, inner-ring stacks, radial vaults, buttresses or southern collapse while diagnosing the section.
- **Status: visually accepted after run #485 (49405388605).** Blender validation and development Pages both passed; the actual artifact shows the complete rising 48-row profile and the review set preserves the concentric massing and southern collapse. Keep the current 99 × 83 m outer footprint and 45 m cavea radial run; do not expand further without a specific geometric defect. Next task should inspect the complete seating-to-retaining-web, radial-vault and gallery load path using a clear section/cutaway. Keep main untouched.


### Task 94 — Verify the complete cavea structural load path
- Add one combined north-east diagnostic render using the actual cavea tread/riser meshes, both lane-2 retaining webs, all six integrated gallery cross-heads, both radial-vault tiers at bays 20–21, matching inner-ring arches and gallery returns.
- Derive the orthographic framing from the selected generated-mesh bounds; keep this render-only and do not cut, move, or resize model geometry.
- Fail validation if any of the 48 tread rows, paired retaining webs, six cross-heads, radial-vault meshes, ring arches or gallery returns are missing; record exact selected counts in the build report.
- Add the image to the full preview render manifest and development gallery; preserve the existing profile, support, vault, top, three-quarter and cutaway renders.
- Status: diagnostic source and CI/gallery updates committed on development. A setup-stage retry failure was traced to the checksum fallback redirecting to an unreachable mirror; the workflow now removes that fallback and applies bounded connect/total timeouts with retry-all-errors to the official download/checksum endpoints. Fresh full Blender build, Pages deployment and visual inspection pending. Accept only after the actual combined render proves the cavea-to-web-to-gallery/vault-to-ring load path. Keep main untouched and preserve the southern collapse.


### Task 95 — Correct the cavea base bearing datum
- Set the first seating tread soffit to the shared 1.84 m podium floor top; retain the 0.26 m tread thickness and 0.34 m row rise.
- Start the first riser at the podium datum, while subsequent risers begin at the previous tread top with the existing overlap.
- Carry the corrected seating register into vomitorium steps, praecinctio landings, northern seating haunches, and vault-to-seat clearance validation.
- Preserve the 48 rows, 45 m radial run, 0.9375 m tread run, 19.934° nominal slope, 3 m north seating lift, radial-vault elevations, inner-ring stack, southern collapse and historic buttresses.
- Record first-course bearing errors in the build report; write the report after all diagnostic metrics are populated.
- The first full build exposed missing north-lift metadata on riser objects; the strict check correctly caught a 3 m comparison mismatch.
- Added the same sector-derived `north_seating_lift_m` metadata to every riser as its matching tread. Keep the strict 1 mm bearing tolerance; do not weaken the check.
- Run #493 passed Blender validation and development Pages. Artifact report: 4 first-row tread meshes, 4 first-row riser meshes, 0.000 m maximum bearing error for each, 0.26 m tread thickness, 0.34 m rise, 0.9375 m run, 19.934° nominal slope, and 3 m north lift. All 48 tread rows, 2 retaining webs, 6 cross-heads, 8 vault meshes, 6 ring arches and 6 gallery returns were found.
- Actual profile and combined load-path renders remain too dark/flattened to prove the seating-to-support junction clearly. **Status: numerical bearing correction passed; Task 95 remains visually unaccepted.** Next improve diagnostic lighting/framing and inspect the junction before changing structural geometry. Preserve the southern collapse and buttresses; keep main untouched.

### Task 96 — Improve cavea diagnostic lighting and junction framing
- Render-only lighting and camera adjustments were applied; model geometry and global presentation settings were preserved.
- Run #494 passed Blender validation and Pages deployment. The build report confirms 48 cavea tread rows/risers, 2 retaining webs, 6 gallery cross-heads, 8 radial-vault meshes, 6 ring arches and 6 gallery returns.
- Task 95 podium bearing checks remain at 0.000 m error; 48 rows, 0.34 m rise, 0.9375 m tread run, 45 m radial run, 19.934° nominal slope, 1.84 m podium datum and 3 m north lift are unchanged.
- Actual artifact review: profile is still a noisy, nearly flat silhouette; combined load-path view still hides the structural junctions; separate support image does not prove seating-to-support bearing.
- **Status:** Task 96 visual acceptance failed. Next pass must redesign diagnostic cutaway/visibility and camera framing around the actual interface. Do not change structural geometry or footprint without evidence of a real defect. Preserve historic buttresses and southern collapse; keep main untouched.

### Task 97 — Expose the cavea bearing junction in a structural cutaway
- Keep architectural geometry and all seating/ring/vault datums fixed; this is a render-visibility task, not another footprint expansion.
- Limit the diagnostic seating meshes to the first 16 actual north-east courses; retain both full-height lane-2 retaining webs, all six gallery cross-heads, both radial-vault tiers at bays 20–21, matching ring arches and gallery returns.
- Run #495 failed on a one-based/zero-based row-index assumption. Run #496 passed Blender and Pages, but its actual cutaway remained unreadable and its report showed 16 tread rows with 0 riser meshes selected.
- Root cause: riser meshes did not carry the same `cavea_row_index` metadata as their matching treads. Added the metadata to generated risers and a strict validator requiring rows 0–15 for both treads and risers. Source commit: `d573a4295a4db65caebff09dab6abe2d0d75807f`; fresh build pending.
- Use the actual artifact—not mesh counts alone—to judge legibility. If the combined plate remains cluttered, split out a tighter bearing-interface close-up. Do not move, cut, resize or delete architectural geometry.
- Preserve 48 total cavea rows, 0.34 m rise, 0.9375 m tread run, 45 m radial run, 99 × 83 m footprint, 1.84 m podium datum, 3 m north lift, historic buttresses and southern collapse.
- **Status:** Task 97 remains visually unaccepted pending the new render with matching tread/riser courses. Keep main untouched.
