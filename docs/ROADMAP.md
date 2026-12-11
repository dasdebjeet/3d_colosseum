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
