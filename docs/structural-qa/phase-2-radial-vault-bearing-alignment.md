# Phase 2 — radial partition and vault-bearing datum alignment

## Scope

Align the active Three.js annular arcade/vault geometry and surviving southern fragments to the radial register boundaries used by the cavea seating and radial masonry partitions. This phase does not redesign the vault profile, add radial ribs, change the corridor floor, or touch either perimeter wall.

## Source audit

The active scene builds:
- Cavea seating register boundaries in `threejs/src/main.js`.
- Radial masonry partitions in `threejs/src/radial-supports.js`.
- Annular arcade walls, vault webs and springing courses in `threejs/src/inner-structure.js`.
- Southern surviving annular fragments in `threejs/src/southern-interior.js`.

The cavea and radial-support builders use a 45 m radial envelope with three 3 m praecinctiones. The remaining 36 m is divided into 48 seat-row depths of 0.75 m. At the four register boundaries (rows 0, 12, 24 and 36), the normalized radial positions are 0, 12/45, 24/45 and 36/45.

Before this correction, both annular builders instead used `row / 48` and added a separate ±1.25 m offset at rows 12 and 36. Comparing the resulting ellipse radii with the radial-partition builder showed the following centreline mismatch:

| Register boundary | Previous radial position | Cavea/partition position | Radial mismatch |
|---|---:|---:|---:|
| Row 12 | 56.00 m X / 40.00 m Z | 58.00 m X / 42.00 m Z | 2.00 m |
| Row 24 | 68.50 m X / 52.50 m Z | 70.00 m X / 54.00 m Z | 1.50 m |
| Row 36 | 81.00 m X / 65.00 m Z | 82.00 m X / 66.00 m Z | 1.00 m |

These offsets placed the annular springing boundaries and radial vault web ends away from the radial partition register boundaries. This is a source-coordinate mismatch, not a visual inference.

## Implementation

- Updated `ringRadii()` in `inner-structure.js` to use the same 0.75 m seat-row depth and 3 m aisle/register formula as `main.js` and `radial-supports.js`.
- Updated `ringRadii()` in `southern-interior.js` to use the same formula, so the broken southern annular fragments continue the same radial register.
- Preserved the continuous double-curved vault webs and annular springing courses.
- Did not reintroduce exposed radial arch ribs or edge projections.
- Did not alter the outer façade, either deferred perimeter wall, arena, seating courses, circulation openings or UI controls.

## Shared datum implementation

The repeated register formula has now been centralized in `threejs/src/cavea-datums.js`. Seating rows in `main.js`, radial masonry in `radial-supports.js`, annular/vault boundaries in `inner-structure.js`, and southern fragments in `southern-interior.js` all consume the same helpers. `threejs/scripts/test-cavea-datums.mjs` checks the 48 row widths, three 3 m aisle gaps, all four register boundaries and invalid row inputs. The preview workflow runs `npm test` before the production build.

## Transformed-mesh bearing validation

Added `threejs/scripts/test-radial-vault-bearing.mjs` to the shared `npm test` command. The test builds the active inner structure, traverses the actual double-curved vault meshes, transforms their shell vertices into world space (including the upper-tier parent transform), and checks both inner and outer springing edges against their matching annular courses.

The test verifies that:
- The upper and lower shell surfaces straddle the annular course's lower bearing plane, proving a positive shell/course intersection rather than merely coincident source coordinates.
- Sampled shell vertices lie within the corresponding elliptical annular course footprint. The footprint check uses normalized elliptical coordinates; a polar-radius test was rejected because the ellipse parameter is not the world polar angle.
- Both springing edges are checked across the generated vault panels.

**Latest validation result (19 December 2026):** `Radial vault bearing checks passed: 192 web edges and 2688 transformed shell vertices intersect their inner/outer annular springing courses.` The same workflow also passed the 48-row cavea datum checks, all 16 north/south foundation-collar service-route checks, all four arena threshold checks, production build, visual capture (41 screenshots, no capture errors), production-build verification and GitHub Pages deployment. Workflow run: `50467664355`, commit `43b916d9`.

## Visual review and remaining limits

The latest capture report is complete (`capture_complete: true`, `errors: []`). I manually inspected the radial-vault circulation and seating-substructure overview screenshots. They show the intended annular galleries and stepped support fabric without an obvious floating vault edge or reintroduced radial rib. These are broad overview views, not a close-up of every springing contact. The automated test validates shell/course intersection at the sampled vertices; it does not prove every transformed mesh contact, every radial partition connection, or the complete historical load path.

A dedicated close-up view of each springing interface and final visual acceptance remain open. Do not treat this phase as proof that all vault-to-partition interfaces are visually accepted.

## Status

**Source alignment and sampled transformed-mesh bearing validation complete** on `fix/structural-reference-alignment`. Broad preview inspection is complete; exhaustive interface review and final visual acceptance remain open.
