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

**Current visual QA:** The first generated model has the expected elliptical massing and repeated four-level façade. Inspection found that the presentation lighting is too dark and the initial cutaway image is not a true sectional view; both are being corrected in the next development build. Geometry checks alone do not complete this milestone.
- [ ] Elliptical footprint and arena proportions.
- [ ] Three superimposed arcade levels and attic storey.
- [ ] Repeated piers, arches, entablatures, cornices and attic openings.
- [ ] Validate silhouette from ground-level and elevated views.

## Milestone 3 — Interior and circulation
- [ ] Cavea seating registers and praecinctiones.
- [ ] Radial vomitoria and circumferential ambulacra.
- [ ] Arena deck with removable sections.
- [ ] Hypogeum service corridors, chambers and lift positions.
- [ ] Cutaway view demonstrates connected spatial logic.

## Milestone 4 — Detail and presentation
- [ ] Improve physically legible daylight, material response and render contrast.
- [ ] Produce a genuine sectional/cutaway render exposing the cavea and hypogeum.
- [ ] Stone material variation, block joints and weathering.
- [ ] Exterior, interior, section and cutaway cameras.
- [ ] Optimize repeated geometry without losing editability.
- [ ] Save final .blend, renders and a concise build report.

## Hosting and release policy
- `/development/` always serves the latest successful development build.
- `/previews/<commit-sha>/` identifies the build source commit; Actions retains downloadable build artifacts for 90 days.
- `/final/` is reserved for the accepted model built from `main`; it must never silently point to an unreviewed development build.
- Each browser build includes a GLB; the editable BLEND, renders and build report are downloadable from the same Pages route.

## Acceptance gate
The project is complete when the editable Blender file opens, the Colosseum reads as a coherent ellipse with all four façade levels, the interior and hypogeum are inspectable, and the required renders can be regenerated from the committed script.

## Modelling discipline
Dimensions not directly established by reliable references remain explicit reconstruction parameters. Geometry generation success is not archaeological validation. Prefer connected structure and believable circulation over decorative detail.
