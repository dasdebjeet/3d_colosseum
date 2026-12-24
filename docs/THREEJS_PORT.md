# Native Three.js Colosseum port

The implementation lives on `feature/threejs-colosseum`. It is deliberately isolated from `development`; the Blender reconstruction remains the reference baseline while the browser-native implementation is developed.

## Permanent experience principles

These principles are the product contract for every Three.js milestone. They are not optional polish items to be considered only at the end. Every architecture, rendering, interaction and performance decision must preserve them.

### 1. Recognizable, convincing architecture

- Make the Colosseum immediately recognizable through its correct overall shape, proportions, scale relationships and characteristic architectural rhythm.
- Preserve the defining architectural details: elliptical plan, arcades, arches, piers, attic, cavea, galleries, vaults, passages, stairways, arena and the distinctive southern collapse.
- Prioritize structural and visual fidelity to the Blender reference over shortcuts that merely look plausible from one camera angle.
- Keep the model convincing from distant establishing views and close-up inspection. Avoid flat facades, paper-thin geometry, fake depth or details that disappear when the visitor moves around it.

### 2. Convincing materials, lighting and setting

- Use materials that communicate the different architectural fabrics: travertine, tufa, Roman concrete, brick, timber and weathered surfaces where appropriate.
- Build real color and material depth through physically based shading, surface variation, roughness, subtle wear, texture detail and believable light response.
- Use deliberate naturalistic lighting, shadows and ambient/environmental context to make the architecture legible and impressive.
- Give the monument a fitting setting. Keep modern ground/landscape elements visually distinct from ancient fabric and respect the present-day archaeological condition.

### 3. A living scene

- The experience should feel inhabited and alive rather than like a static CAD preview.
- Add meaningful environmental and human-scale motion when it supports the scene: for example, water cascading down terraces, subtle vegetation movement, visitors moving through appropriate areas, and gardeners at work.
- Animation must be integrated into the environment, spatially believable and visually restrained. It must not obscure the architecture or undermine historical/archaeological credibility.
- Design animated systems so they can be paused, reduced or disabled when needed for performance, accessibility or reduced-motion preferences.

### 4. Full-window presentation

- The 3D scene is the primary experience and must fill the browser viewport on desktop and mobile.
- Avoid unnecessary page margins, cards, headers or framing that shrink the actual scene. Any interface controls should be unobtrusive overlays and must not compete with the monument.
- Resize the renderer and camera correctly when the viewport changes, including device orientation changes.

### 5. Free, intuitive exploration

- Visitors must be able to inspect the monument from any angle and move close enough to appreciate architectural detail.
- Desktop: drag to orbit and use the scroll wheel to zoom.
- Touch devices: one-finger drag to orbit and pinch to zoom; controls must work naturally on phones and tablets.
- Use sensible orbit limits, zoom limits and camera targets so visitors can explore the exterior, interior and upper structure without getting lost, clipping through the model constantly or being forced into one presentation angle.
- Start with a strong, immediately readable camera composition, but never lock visitors into it. Provide an obvious way to reset/recenter the view.

### 6. Performance without sacrificing the experience

- Optimize geometry, draw calls, textures, shadows and animation with instancing, batching, level of detail and sensible loading strategies where useful.
- Performance optimizations must not flatten the architecture, remove important close-up detail or compromise the required exploration controls.
- Keep a usable experience on modern phones as well as desktop GPUs. Provide graceful quality adjustments rather than silently dropping essential scene content.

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
5. **Southern collapse** — reproduce the existing damage boundary and irregular ruin rather than completing the missing facade.
6. **Materials and detail** — physically based travertine, tufa, concrete, brick and timber; UVs, procedural/baked surface variation, weathering, roughness and normal detail.
7. **Living environment** — environmental animation, water, vegetation and human-scale activity, implemented in a historically appropriate and performance-conscious way.
8. **Full-window visitor experience** — responsive desktop/mobile layout, orbit and zoom controls, touch gestures, sensible limits and view reset.
9. **Parity and performance** — compare orthographic elevations, top view, sections and camera-matched screenshots against the Blender reference; batch geometry and use instancing where appropriate without flattening structural inspection.

## Acceptance gates

- No Blender runtime or Blender-generated GLB is required to render the Three.js model.
- All major geometry systems remain separate, named and toggleable for inspection.
- Match the reference dimensions and architectural relationships before adding decorative texture.
- Compare the same camera positions and framing as the Blender review renders.
- Keep a clear list of deviations; do not describe the port as exact until visual and structural checks pass.
- The full-window canvas, desktop orbit/scroll zoom, mobile drag/pinch controls and view reset are treated as core functionality, not optional enhancements.
- Material, lighting, setting and animation work must improve the scene without compromising architectural readability or exploration.
- GitHub Pages preview is isolated at `/threejs/` and must preserve the existing project, development and final routes.

## Current status

The first native Three.js scaffold and initial massing implementation are in place. This is not yet a geometry-parity build. The next iterations must replace the provisional massing functions with faithful ports of the Blender builder's arcade, annular gallery, vault, passage, stair-support, cavea and southern-ruin systems.
