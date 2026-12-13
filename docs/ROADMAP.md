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

## Active structural verification track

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

**Active structural QA — Task 47:** The first mesh review found that radial rib intrados widths stopped short of the gallery bearing ellipses and the vault webs were inset by 3% at both corridor ends. The build now extends rib springings to the two gallery datums and carries each web across the full radial span; generated-mesh checks measure the rib endpoints and web reach. Await the full Blender build, then inspect the cutaway and bearing views before accepting the vault assembly.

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
- **Status:** In progress; reference review started.
- Published architectural analysis describes the Colosseum as annular galleries intersected by radial passages for stairs and access; the vaults over radial passages are ramped rather than simply horizontal. The official Parco archeologico overview identifies radial brick partitions and concrete roofing vaults in the load-bearing system.
- The Task 49 section's diagonal profile therefore represents a ramped radial assembly; its 0.20 m intrados rise is the shallow transverse rib arch, not the longitudinal passage rise.
- **Next:** map the existing vault bay, radial supports, stairs and adjacent galleries against the circulation routes/sections in reference 12/14 and the published circulation study. Identify which mesh defines the passage floor, if any, without inferring it from the gallery datum. If no reliable floor geometry exists, keep the floor explicitly unmodelled and document the missing dimension.
- **Acceptance:** orientation is consistent with the radial circulation system; actual support and vault meshes are shown in plan and section; floor datum is sourced or explicitly unresolved; no speculative vault dimension changes.
