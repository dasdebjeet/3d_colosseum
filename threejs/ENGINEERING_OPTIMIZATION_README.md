# Full Codebase Optimization, Cross-Device Responsiveness & Hidden Glitch Elimination

> Engineering roadmap and verification record for the existing Three.js Colosseum application. This is an optimization and reliability programme, **not a redesign**.

## Scope

Work directly in `threejs/` on `feature/threejs-colosseum`. Preserve the monument's architectural richness, visual quality, existing controls, GitHub Pages route, and intended experience while addressing measurable defects in runtime performance, responsiveness, stability, and code quality.

The work is implementation-led: inspect dependencies and call sites, fix root causes, run the production build and browser checks, inspect fresh captures, and commit focused changes. A source-code review or a successful build alone is not proof that a visual or interaction defect is fixed.

## Non-negotiable preservation rules

- Do not redesign, simplify, or remove architectural geometry to improve performance.
- Do not reduce texture, shadow, material, lighting, or rendering quality as a shortcut.
- Preserve all existing features and the GitHub Pages deployment structure.
- Avoid new dependencies unless a demonstrated requirement cannot be met with the current stack.
- Inspect existing work before editing; do not overwrite unrelated or uncommitted work.
- Keep changes focused and logically separated; never force-push or rewrite history.
- Work only on `feature/threejs-colosseum`; do not merge into `dev` or `main` without explicit permission.
- Preserve the natural grey, light blue-grey, white, and off-white/cream material direction with appropriate architectural variation.
- Maintain the architectural orientation: **north (+Z) is the substantially complete side**, with seating, circulation, vomitoria, radial vaults, and supporting arches; **south (-Z) is the unfinished/damaged side**. Never repair southern remnants by altering completed northern architecture.
- Preserve authentic surviving and broken geometry.

## 1. Comprehensive codebase audit

Inspect the full application rather than isolated symptoms:

- JavaScript modules, imports, module boundaries, and dependency versions.
- HTML structure, CSS layout rules, responsive breakpoints, and overlays.
- Scene construction, geometry generation, transforms, normals, bounds, materials, and wall/vault interfaces.
- Lighting, shadow configuration, environment effects, and animation/time-lapse logic.
- Orbit, pan, zoom, compass, directional controls, fullscreen, layer visibility, and information/loading UI.
- Asset and texture loading, decoding, caching, disposal, and failure handling.

Identify and resolve duplicated or obsolete code, unreachable paths, conflicting state, race conditions, stale references, duplicate listeners, resource leaks, unnecessary recalculation, and rendering bottlenecks. Trace dependencies and callers before changing shared helpers.

## 2. Performance and resource management

Profile before optimizing. Investigate:

- Scene traversal, draw calls, geometry/material duplication, and safe reuse.
- Object creation, disposal, texture lifetime, and GPU memory pressure.
- Animation-loop ownership, `requestAnimationFrame` scheduling, and idle rendering.
- Repeated transforms and expensive calculations.
- Shadow-map invalidation and lighting updates.
- Texture loading and image decoding.
- Frustum culling, batching, instancing, caching, and LOD only where they preserve the monument's appearance.

Keep camera movement, time-lapse, auto-rotation, and interactive controls smooth. Avoid unnecessary rendering while idle, but do not introduce stale frames or missed updates.

## 3. Cross-device responsiveness

Validate the complete page at representative sizes for:

- Large desktop monitors, standard desktops/laptops, and small laptops.
- Tablets in landscape and portrait.
- Large and small smartphones.

Check canvas dimensions and pixel ratio, camera framing, touch orbit/pinch/rotation, dock placement, touch-target sizes, text readability, overflow, panels/overlays, fullscreen transitions, orientation changes, and browser resizing. The interface should adapt to available space rather than simply scale down the desktop layout. No clipped controls, overlapping UI, inaccessible actions, or unintended horizontal scrolling.

## 4. Visual and structural glitch elimination

Inspect multiple camera orientations, elevations, and distances. Look for:

- Holes, gaps, floating/disconnected elements, intersections, and z-fighting.
- Incorrect wall alignment, arch/vault joins, masonry placement, normals, and clipping.
- Shadow acne, flicker, lighting discontinuities, texture stretching, and material mismatch.
- Geometry that appears/disappears unexpectedly or changes incorrectly with camera position.
- UI flicker and inconsistent animation transitions.

Give particular attention to outer/middle/inner wall interfaces, radial vaults, terminal structures, and the unfinished southern side. Validate both close-up and distant views. A fix must not damage the completed northern side.

## 5. UI and interaction reliability

Verify all existing features and their state transitions:

- Day/night time-lapse and evening/night lighting. **Time-of-day playback must start enabled by default** once the scene is ready; the control must therefore initially expose the active/“Pause time of day” state. Manual time-slider input may pause playback, and camera interaction may pause it temporarily, but playback resumes after the camera settles if it was active before the gesture.
- Automatic camera rotation, its default state, speed, and toggle.
- Orbit, pan, zoom, touch gestures, and damping.
- Compass and cardinal-direction controls.
- Fullscreen entry/exit and resize recovery.
- Architectural-layer visibility toggles.
- Loading overlay and model-ready state.
- Information panel and mobile navigation.

Check for duplicate handlers, conflicting controls, unexpected resets, animation interruption, and incorrect pause/resume behaviour. Camera tests must exercise the **real runtime controls and damping**, not a screenshot-only mode that disables normal interaction.

## 6. Loading and rendering stability

Ensure scene initialization is complete before dismissing the loading overlay. Avoid unnecessary synchronous main-thread work. Handle resize/orientation/fullscreen transitions without invalid dimensions or stale drawing buffers. Where practical, recover gracefully from temporary resource or WebGL context problems. Ensure render scheduling has one clear owner and that camera settling does not advance damping twice.

## 7. Testing and verification

Do not rely solely on source inspection.

### Required checks

1. Run the production build from `threejs/`:
   ```sh
   npm ci
   npm run build
   ```
2. Run the existing browser-based visual-capture workflow using the **`reference-views`** target.
3. Replace `threejs/visual-previews/` with only the newly generated captures; do not accumulate stale screenshots.
4. Inspect the generated images rather than treating successful capture as visual approval.
5. Exercise real orbit, pan, zoom, damping, auto-rotate/time-lapse pause/resume, and camera-settling behaviour.
6. Check representative desktop, tablet, and phone viewports in portrait and landscape.
7. Check fullscreen and normal viewing, all major architectural orientations, close and distant views, and day/sunset/evening/night.
8. Re-run relevant checks after each fix and inspect for regressions.

### Acceptance criteria

- Production build succeeds without new warnings/errors attributable to the changes.
- Browser checks complete and fresh reference captures are reviewed.
- Real camera interaction tests verify movement and the expected pause/settle/resume lifecycle, including preservation of the default-on time-of-day playback state.
- Responsive checks show no clipped/overlapping controls or unusable touch targets at tested sizes.
- No unintended changes to northern/southern architectural orientation or geometry.
- Existing UI features and GitHub Pages packaging/deployment remain operational.
- Each implementation stage has a focused commit and recorded verification evidence.

## 8. Continuous improvement workflow

Repeat this cycle until the major issues are addressed:

1. Inspect current branch, working-tree state, latest commits, relevant modules, and callers.
2. Reproduce or measure the defect.
3. Implement the smallest root-cause fix that preserves project constraints.
4. Reinspect the modified code and its interactions.
5. Run the production build and targeted automated/browser checks.
6. Capture and inspect fresh visual evidence where applicable.
7. Fix regressions before moving on.
8. Commit the focused change with a clear message and record the test result.

Prioritize reproducible defects and measured bottlenecks over arbitrary refactoring.

## 9. Current implementation and verification log

This section records evidence, not aspirations. Update it as work progresses; do not mark a task complete without the corresponding check.

### Camera stability work already present on the branch

- Camera auto-motion resumes only after a frame-based settling check observes stable camera position and controls target for consecutive frames; a new gesture cancels the pending settle.
- The settle observer measures state without calling `controls.update()`, avoiding double advancement of OrbitControls damping.
- Camera-stability capture mode keeps real damping and the regular interaction lifecycle enabled instead of relying on static screenshot mode.
- The capture script initializes camera-only mode before using it and adds the `camera-stability=1` query parameter for that target.

### Latest implementation stage — 3 January 2027

- Branch: `feature/threejs-colosseum`.
- [`5f940251`](https://github.com/dasdebjeet/3d_colosseum/commit/5f940251) changes preview concurrency to `cancel-in-progress: false`. An active run is no longer killed by a newer push; GitHub still retains only one pending run per concurrency group, so a newer pending run may replace an older pending run.
- [`f3fc33ce`](https://github.com/dasdebjeet/3d_colosseum/commit/f3fc33ce) exposes the simulated clock value in the dedicated camera-stability diagnostic.
- [`5c6a441b`](https://github.com/dasdebjeet/3d_colosseum/commit/5c6a441b) adds a browser assertion that the clock advances after startup, rather than checking only the playback-active flag.
- [`b4d305ea`](https://github.com/dasdebjeet/3d_colosseum/commit/b4d305ea) routes camera/time-lapse lifecycle changes to `camera-stability` plus reference views.
- [`427f4e20`](https://github.com/dasdebjeet/3d_colosseum/commit/427f4e20) preserves responsive viewport checks when the camera-stability mode is combined with reference captures.
- The production build passed in workflow #2122. Its capture step remained in progress at last inspection; the dedicated new assertions have **not** yet been reported as passing.
- The latest camera-stability capture is queued behind the active workflow. No claim is made that the full application audit or responsive/visual acceptance criteria are complete.

### Remaining priority work

- [ ] Complete the active reference capture and inspect the fresh screenshots; verify the preview folder contains only the new captures.
- [ ] Run and inspect the dedicated camera-stability browser test, including measured time progression and pause/settle/resume.
- [ ] Audit camera/animation/render scheduling for further race conditions and camera-dependent visual defects.
- [ ] Audit responsive CSS and controls across desktop/tablet/phone, portrait/landscape, and fullscreen.
- [ ] Audit geometry/material/texture/resource ownership across application modules.
- [ ] Run broader interaction, visual, loading, and deployment checks; record evidence and focused commits.

---

**Final objective:** a stable, performant, visually faithful and fully usable Three.js Colosseum across modern desktop and mobile devices, retaining all architectural detail and existing functionality while eliminating verified defects at their source.
