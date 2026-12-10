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

**Current visual QA (build `583607b`, Actions run `48473604308`):** The exterior, cutaway and hypogeum PNGs are generated and open correctly. They are still early structural previews, not reference-equivalent final imagery. The exterior is too plain; the cutaway has abrupt exposed edges and visually disconnected fragments; the hypogeum view reads as a flat top-down grid rather than a convincing underground architectural scene. Do not mark the modelling milestones complete based on geometry assertions or a green workflow alone.
- [ ] Elliptical footprint and arena proportions.
- [ ] Three superimposed arcade levels and attic storey.
- [ ] Repeated piers, arches, entablatures, cornices and attic openings.
- [ ] Validate silhouette from ground-level and elevated views.
- [ ] Match the reference set's architectural richness and proportions, while distinguishing documented ancient reconstruction from present-day remains.

## Milestone 3 — Interior and circulation
- [ ] Cavea seating registers and praecinctiones.
- [ ] Radial vomitoria and circumferential ambulacra.
- [ ] Arena deck with removable sections.
- [ ] Hypogeum service corridors, chambers and lift positions.
- [ ] Cutaway view demonstrates connected spatial logic.
- [ ] Add believable entrances, vomitoria, annular circulation and structural transitions; exposed cut edges must read as deliberate architectural sections.

## Milestone 4 — Detail and presentation
- [ ] Improve physically legible daylight, material response and render contrast.
- [ ] Produce a genuine sectional/cutaway render exposing the cavea and hypogeum.
- [ ] Stone material variation, block joints and weathering.
- [ ] Exterior, interior, section and cutaway cameras.
- [ ] Optimize repeated geometry without losing editability.
- [ ] Save final .blend, renders and a concise build report.
- [ ] Produce reference-comparable exterior, interior, sectional and hypogeum views with coherent materials, lighting and framing.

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
