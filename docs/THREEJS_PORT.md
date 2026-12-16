# Native Three.js Colosseum port

The implementation lives on `feature/threejs-colosseum`. It is deliberately isolated from `development`; the Blender reconstruction remains the reference baseline while the browser-native implementation is developed.

## Objective

Rebuild the existing architectural model directly with Three.js geometry. The Three.js application must not depend on Blender at build time, must not load the Blender-exported GLB as its model source, and must not lose architectural depth or inspectable structure.

## Reference dimensions carried into the port

- Elliptical outer plan: 99 m × 83 m radii.
- Arena plan: 43 m × 27 m radii.
- 80 facade bays.
- Three arcade registers plus the upper attic.
- 48-row structural grid; active cavea seating rows 12–35 (24 rows).
- 11.25 m radial seating footprint.
- North cavea first tread top: 8.01 m.
- North cavea final tread top: 16.13 m.
- Target cavea rake: approximately 37 degrees.
- Ring Wall 1 crown: 7.30 m.
- Ring Wall 2 head: 17.21 m.
- Six paired radial stair-support wall sets.
- Preserve the southern collapse and its irregular ruin profile.

These values are sourced from the current Blender builder and its structural QA notes. They are a starting contract, not a claim that the initial Three.js scaffold already matches the full model.

## Port phases

1. **Scene and scale contract** — coordinate system, dimensions, camera, lighting, named architectural groups and viewer controls.
2. **Primary architecture** — elliptical outer envelope, 80-bay arcade rhythm, three inner ring walls, arena and podium.
3. **Structural systems** — radial vaults and webs, radial cross-walls, stair supports, galleries, passages and bearing connections.
4. **Cavea** — exact 24-row seating band, risers, treads, retaining webs and 37-degree profile.
5. **Southern collapse** — reproduce the existing damage boundary and irregular masonry rather than completing the missing facade.
6. **Materials and detail** — physically based travertine, tufa, concrete, brick and timber; UVs, procedural/baked surface variation, weathering, roughness and normal detail.
7. **Parity and performance** — compare orthographic elevations, top view, sections and camera-matched screenshots against the Blender reference; batch geometry and use instancing where appropriate without flattening structural inspection.

## Acceptance gates

- No Blender runtime or Blender-generated GLB is required to render the Three.js model.
- All major geometry systems remain separate, named and toggleable for inspection.
- Match the reference dimensions and architectural relationships before adding decorative texture.
- Compare the same camera positions and framing as the Blender review renders.
- Keep a clear list of deviations; do not describe the port as exact until visual and structural checks pass.
- GitHub Pages preview is isolated at `/threejs/` and must preserve the existing project, development and final routes.

## Current status

The first native Three.js scaffold and initial massing implementation are in place. This is not yet a geometry-parity build. The next iterations must replace the provisional massing functions with faithful ports of the Blender builder's arcade, annular gallery, vault, passage, stair-support, cavea and southern-ruin systems.
