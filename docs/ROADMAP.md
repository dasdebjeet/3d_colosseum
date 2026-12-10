# Colosseum rebuild roadmap

**Branch:** development  
**Approach:** Blender-first, procedural, metric, inspectable.  
**Rule:** update this file after each accepted milestone. Do not spend time on a web viewer until the Blender asset passes visual review.

## Milestone 1 — Clean foundation
- [x] Retire the old Three.js implementation and disconnected prototype builders from the active development branch.
- [x] Preserve the sourced reference gallery.
- [x] Establish a single Blender build entry point and shared parameter block.
- [ ] Run the first headless Blender build and inspect the generated .blend and renders.

## Milestone 2 — Monument massing and façade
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
- [ ] Stone material variation, block joints and weathering.
- [ ] Exterior, interior, section and cutaway cameras.
- [ ] Optimize repeated geometry without losing editability.
- [ ] Save final .blend, renders and a concise build report.

## Acceptance gate
The project is complete when the editable Blender file opens, the Colosseum reads as a coherent ellipse with all four façade levels, the interior and hypogeum are inspectable, and the required renders can be regenerated from the committed script.

## Modelling discipline
Dimensions not directly established by reliable references remain explicit reconstruction parameters. Geometry generation success is not archaeological validation. Prefer connected structure and believable circulation over decorative detail.
