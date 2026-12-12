# Colosseum Build Changelog

**Format:** Every task has five concise points: Goal, Reference preview, What I'll change, Result, and Decision. A successful build is not visual acceptance. All development work stays on `development`; `main` is not modified.

## Task 1 — Rebuild the southern collapse

1. **Goal:** Create an irregular multi-storey southern ruin with two substantial brick-faced end buttresses; retain the intact northern arcade.
2. **Reference preview:** [Southern Colosseum view](https://commons.wikimedia.org/wiki/File:Colosseum_from_the_south.jpg) · [Pius VII brick buttress](https://commons.wikimedia.org/wiki/File:Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg).
3. **What I'll change:** Use nested surviving pier groups (19/8/4/2), fractured arch limbs, recessed mortar, individual brick courses and a 42-block debris field.
4. **Result:** Added the stepped collapse, brick-faced buttresses, attached upper supports, varied broken crowns and a south-facing review camera; geometry checks cover the principal counts.
5. **Decision:** **Visual review passed, 12 Dec 2026.** Preserve this accepted silhouette; do not reopen it for cosmetic changes during other tasks.

## Task 2 — Connect the interior structure

1. **Goal:** Make the inner wall, cavea, galleries, passages, arena and hypogeum read as one connected building.
2. **Reference preview:** [Arena and hypogeum](https://commons.wikimedia.org/wiki/File:Arena_floor_and_hypogeum_of_the_Colosseum,_wide_view.jpg) · [Hypogeum corridors](https://commons.wikimedia.org/wiki/File:Corridors_of_the_Colosseum_hypogeum.jpg).
3. **What I'll change:** Build a second southern arcade with piers, feet, broken caps, arches, spandrels and shoulder returns; retain the open southern collapse.
4. **Result:** Added the inner arcade and a dedicated interior-wall render; corrected geometry checks to match actual object names and added stale-preview protection.
5. **Decision:** **Reopened for visual refinement.** The current interior view still reads as separated piers and arch fragments; improve wall continuity and visibility before acceptance.

## Task 3 — Connect the radial vaults

1. **Goal:** Make the radial ribs and annular galleries read as a continuous load-bearing masonry system beneath the seating.
2. **Reference preview:** [Colosseum vault structure](https://www.architecturecourses.org/architecture/colosseum-architecture) · [Interior overview](https://commons.wikimedia.org/wiki/File:Rome_-_Colosseum,_interior_overview.jpg).
3. **What I'll change:** Add closed curved web panels between surviving radial ribs, preserve the two vault tiers and leave the southern collapse open.
4. **Result:** Added and validated 92 radial-vault web panels; the cutaway render is included in the five-view review set.
5. **Decision:** **Pending user visual acceptance.** The cutaway geometry is present, but the webs must remain clearly legible in the final review.

## Task 4 — Stabilise the Blender CI build

1. **Goal:** Make automated builds use the project's Blender version and fail reliably when the builder or output validation fails.
2. **Reference preview:** Blender 5.3.1 headless preview workflow; five required review images.
3. **What I'll change:** Verify the official Blender archive checksum, run the builder with Python errors enabled, validate outputs and upload a dated Actions artifact.
4. **Result:** CI now uses Blender 5.3.1 and validates the scene, five images, dimensions, commit identity and geometry report; development Pages publishing is handled by Task 6.
5. **Decision:** **Build pipeline operational.** A green workflow proves build integrity only; it does not approve the model visually.

## Task 5 — Reduce preview build time

1. **Goal:** Bring the full five-view GitHub Actions build close to the requested five-minute target without reducing local preview quality.
2. **Reference preview:** Successful five-view CI runs around 8–10 minutes before optimisation.
3. **What I'll change:** Cache the Blender archive and tune CI-only render resolution, EEVEE samples and thread count while retaining all five images and the GLB.
4. **Result:** Best measured full build/deploy time was about 5 min 22 sec at 45% resolution, 32 samples and two threads; lower samples, smaller resolution and more threads did not improve it.
5. **Decision:** **Five-minute target approximately achieved.** Keep the measured stable settings; the newer two-minute target remains open and needs a separate optimisation plan.

## Task 6 — Publish the development preview

1. **Goal:** Publish the validated development build at `/development/` without changing `main` or publishing a final release.
2. **Reference preview:** Project routes: `/`, `/development/` and the final-release placeholder.
3. **What I'll change:** Assemble the five review images, editable Blender file, GLB and reports; deploy only from the `development` branch after validation.
4. **Result:** The development Pages workflow assembles and deploys the validated preview; the final-release route remains a placeholder.
5. **Decision:** **Deployment pipeline passed.** Verify live page loading and mobile/desktop behaviour separately from architectural acceptance.

## Task 7 — Add an interactive 3D preview

1. **Goal:** Show the actual Colosseum model in the browser, not only a gallery of rendered photographs.
2. **Reference preview:** `output/colosseum.blend` exported as a browser-viewable GLB.
3. **What I'll change:** Export the GLB, exclude render-only section helpers and add orbit, zoom, pan and auto-rotation controls above the five review images.
4. **Result:** The development page includes a `model-viewer` GLB preview; CI checks the GLB header, declared length, size and absence of the site-ground node.
5. **Decision:** **Deployment succeeded; interaction check pending.** Confirm orbit, zoom and pan on desktop and phone before accepting the viewer.

## Task 8 — Improve radial-vault cutaway visibility

1. **Goal:** Make the curved masonry webs visible in the structural cutaway without changing the other review views.
2. **Reference preview:** Five-image artifact from run `48902576015`, especially `colosseum-cutaway.png`.
3. **What I'll change:** Hide cavea rows and vomitoria stairs only for the cutaway render; adjust the camera to expose the underside of the vaults.
4. **Result:** The revised camera and render show both vault tiers and their connected web panels; the five-view build and Pages deployment passed.
5. **Decision:** **Technical cutaway review passed.** Task 3 still requires the user's final visual acceptance.

## Task 9 — Measure further CI speed improvements

1. **Goal:** Reduce the five-view build below the best measured time while preserving image dimensions, model export and validation.
2. **Reference preview:** Run `48910202878`; five renders at 900 × 700 took about 8 min 56 sec.
3. **What I'll change:** Test CI-only EEVEE sample counts, resolution and thread settings; compare full workflow duration and image quality.
4. **Result:** Runs tested 32/24 samples, 45%/42% resolution and two/four threads; the best stable result remained about 5 min 22 sec.
5. **Decision:** **No further speed setting accepted.** Keep the 45%, 32-sample, two-thread configuration until a better measured method is available.

## Task 10 — Add physical daylight

1. **Goal:** Replace the flat blue-grey world background and improve separation between travertine, brick and interior shadows.
2. **Reference preview:** Five-view artifact from run `48915290213`; material guidance in `references/colosseum/README.md`.
3. **What I'll change:** Use Blender 5.3-compatible Hosek/Wilkie sky lighting with the existing Sun, area lights and GLB-compatible materials.
4. **Result:** Replaced the unsupported Nishita sky setting and completed the Blender 5.3.1 build; a brighter revision now raises sky fill, key/fill lights and exposure for clearer stone and interior detail.
5. **Decision:** **Visual review pending.** Compare the brighter render against the previous plates; retain it only if stone texture and interior depth remain readable.

## Task 11 — Strengthen radial stair support walls

1. **Goal:** Show substantial masonry walls beside the three surviving stair lanes, connected to the annular galleries.
2. **Reference preview:** Development preview from run `48956752184`; retain the southern collapsed lane.
3. **What I'll change:** Build six continuous radial walls and 18 gallery buttresses; increase thickness, height and visual contrast if the first pass remains too subtle.
4. **Result:** Replaced 60 short blocks with six continuous wall meshes and 18 buttresses; the latest revision increases wall thickness to 1.55 m and height to 7 m.
5. **Decision:** **Pending fresh CI and visual review.** The earlier walls were too recessive; accept the revision only when the interior and cutaway renders show clear stair-side supports.

## Task 12 — Complete the southern inner wall

1. **Goal:** Join the southern inner arcade into a continuous lower wall while retaining an irregular, damaged upper profile.
2. **Reference preview:** Run `48960943479`; inspect `colosseum-south.png` and `colosseum-interior-wall.png`.
3. **What I'll change:** Add a continuous lower plinth and coping, expand the arcade to 16 bays, and infill surviving spandrels without closing the archaeological opening.
4. **Result:** Added the plinth, coping and 16-bay arcade. Fixed the 17-pier indexing and validation (17 piers, 7 intact arches, 18 fractured limbs); run `48962410593` passed and generated all five renders plus the GLB. A lighter plinth revision is now in CI.
5. **Decision:** **Build passed; visual acceptance pending.** Run `48962410593` passed, but the south/interior images still need clearer lower-wall definition. Review the brighter revision from run `48963692572` before acceptance.
