# Colosseum Build Changelog

Each task stays open until its local preview visibly matches the reference. A completed code change is not the same as visual acceptance.

## Task 1 — Make the broken side look like the real Colosseum

1. **Goal:**
   - Make the outside shape look like an ancient building that has partly collapsed over time—not a complete stadium with a few broken pieces added.
   - Make the two large brick supports at the broken ends look like real, layered structures rather than smooth slabs.

2. **Reference preview:**

   **Overall southern side — full-width reference image**

   ![Colosseum viewed from the south](https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Colosseum_from_the_south.jpg/1280px-Colosseum_from_the_south.jpg)

   **Brick buttress detail — full-width reference image**

   ![Colosseum outer ring and Pius VII brick buttress](https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg/1280px-Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg)

   - The finished preview should show tall surviving rows of arches on one side.
   - The opposite side should have a genuinely uneven, broken outline.
   - Thick brick supports should show individual brick courses on their exposed faces.
   - Sources: [South view (CC0)](https://commons.wikimedia.org/wiki/File:Colosseum_from_the_south.jpg) · [Brick buttress detail (CC0)](https://commons.wikimedia.org/wiki/File:Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg).

3. **What I'll change:**
   - Build the two southern supports around a darker recessed mortar core.
   - Lay individual red and faded bricks over the broad faces and both narrow ends.
   - Reshape the entire southern skyline:
     - Replace the mechanical every-2/4/8/16-bay pattern with deliberately irregular surviving bay groups.
     - Keep the groups nested across all four storeys so every upper pier has a real lower support.
     - Reduce the surviving groups from 19 lower bays to 8, then 4, then 2 at the top.
     - Keep the broken remains at varied heights instead of ending every fragment on a neat line.
   - Rebuild selected southern arches as two separated surviving limbs:
     - Keep the springing ends attached to the paired piers.
     - Remove the crown so each arch reads as genuinely broken.
     - Use 14 paired arch remnants, with fewer at each higher storey.
   - Keep upper fragments aligned above surviving lower supports so they read as a damaged building, not floating decoration.
   - Fix the support-height calculation:
     - The first support fix aligned the surviving bays, but the user confirmed that floating pieces remained.
     - The cause was that continuing piers stopped at 96% of the lower storey, leaving a 42 cm gap before the next floor.
     - Continuing piers now reach the next floor and overlap it by 24 cm.
   - Point the main southern review camera directly at the missing southern arc so both buttresses and the broken structure are visible together.
   - Add geometry checks that verify nested support groups and all 28 broken-arch limbs.
   - Expand the fallen masonry along the collapsed seating edge from 24 small pieces to 42 larger, varied blocks.
   - Keep the central forecourt open.
   - Strengthen the geometry checks for the four brick end faces, multi-storey fractured crowns, and the debris field.
   - Keep the local preview supervisor from treating generated `dist/` and `node_modules/` folders as source edits, while still stopping for actual source edits.
   - Relevant commits:
     - `e16742c` — recessed mortar and brick facing.
     - `808e16e` — stepped multi-storey southern collapse.
     - `e31e6af` — larger fallen masonry.
     - `bb0eef4` — first attempt to align upper and lower surviving piers.
     - `2c41f34` — correct support height and overlap.
     - `3f0e762` — replace regular southern survivors with nested supports and broken arch limbs.
     - `5a9dfa7` — validate support continuity and face the southern review camera directly.
     - `2eaa9c1` — ignore generated local folders.
     - `7a23ef8` — harden the live-preview generated-folder check.

4. **Result:**
   - The latest geometry pass replaces the evenly spaced southern columns with an irregular, nested survival pattern:
     - 19 surviving bays at the lowest level.
     - 8 at the next level.
     - 4 at the third level.
     - 2 at the top.
   - Every upper survivor is included in the support group below it; validation now checks this relationship.
   - Fourteen selected arches retain only their two lower limbs, leaving the crowns visibly missing while keeping both springings attached to continuing piers.
   - The principal southern review camera now faces the missing southern arc directly, showing both historic buttresses and the broken structure together.
   - The fallen-masonry field contains 42 larger blocks along the ruin edge, without intentionally filling the forecourt.
   - Geometry validation requires:
     - At least 120 fractured crown pieces.
     - Exactly 42 fallen masonry blocks.
   - The first support-height correction did not remove the visible gap.
   - The user checked the preview and confirmed that floating structures were still present.
   - The second correction now makes continuing piers reach the next floor and overlap it by 24 cm; non-continuing piers remain irregular broken stumps.
   - The new geometry and validation rules are committed, but the latest local Blender build has not yet been run.
   - The actual rebuilt render has not yet been visually verified.
   - The preview images are generated locally at:
     - `output/colosseum-south.png`
     - `output/colosseum-exterior.png`
     - `output/colosseum-three-quarter.png`
   - These three project previews still need visual review and must then be embedded here.

5. **Decision:**
   - **Visual recheck passed on 12 December 2026** using the latest five-image CI preview (south, exterior, three-quarter, interior-wall and cutaway views).
   - The south and three-quarter renders show an uneven multi-storey collapse, surviving upper arcade on the opposite side, two brick-faced end supports and a varied debris field. The southern silhouette no longer reads as a complete stadium with a few isolated broken props.
   - The broken remains still have a deliberately simplified, block-built appearance; this is a procedural reconstruction, not a photorealistic match. No critical Task 1 requirement is visibly missing in these review angles.
   - Preserve the accepted geometry. Do not reopen Task 1 for cosmetic changes while Task 2 and Task 3 are under review.

## Task 2 — Make the interior read as a layered Roman structure

1. **Goal:**
   - Make the interior feel like a real, connected Colosseum rather than a seating bowl with separate decorative systems.
   - Make the inner wall, seating structure, passageways, arena and underground hypogeum clearly readable together.
   - Give the southern opening enough depth that viewers can see the inner structure behind the collapsed exterior.

2. **Reference preview:**

   **Interior overview — full-width reference image**

   ![Colosseum interior showing arena, hypogeum and surrounding tiers](https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Arena_floor_and_hypogeum_of_the_Colosseum%2C_wide_view.jpg/1280px-Arena_floor_and_hypogeum_of_the_Colosseum%2C_wide_view.jpg)

   **Hypogeum corridors and masonry — full-width reference image**

   ![Colosseum hypogeum corridors and brick structural walls](https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Corridors_of_the_Colosseum_hypogeum.jpg/1920px-Corridors_of_the_Colosseum_hypogeum.jpg)

   - The interior should show a substantial inner structural wall behind the outer façade.
   - Seating tiers should visibly rest on connected masonry, galleries and vaults.
   - The arena opening should reveal a coherent network of underground corridors, chambers and lift structures.
   - Broken southern sections should expose believable wall thickness, brickwork and connections instead of ending as thin cut edges.
   - Sources: [Arena and hypogeum overview (CC0)](https://commons.wikimedia.org/wiki/File:Arena_floor_and_hypogeum_of_the_Colosseum,_wide_view.jpg) · [Hypogeum corridors (CC0)](https://commons.wikimedia.org/wiki/File:Corridors_of_the_Colosseum_hypogeum.jpg).

3. **What I'll change:**
   - Reduce preview build overhead without changing the generated architecture:
     - Skip per-mesh Blender validation for preview-only builds; retain full mesh validation for final builds.
     - Replace operator-driven primitive cylinder creation with direct mesh construction for the hypogeum hoists, ropes, axles, hubs and spokes.
     - Keep the same object names, dimensions, materials, transforms and geometry QA requirements.
   - Keep the existing Eevee preview renderer; the build script explicitly selects Eevee, so a UI-only switch to Cycles is overwritten when the preview scene is generated.
   - Inspect the existing inner retaining ring, cavea, ambulacrum arcades, radial vaults and hypogeum as one connected structure.
   - Add a second structural arcade behind the collapsed southern façade, positioned just outside the cavea's outer seating edge and inside the exterior shell.
   - Build 13 load-bearing piers with individual feet and irregular broken caps.
   - Give the inner wall 12 bays:
     - 4 surviving arched openings.
     - 4 arches with both springing limbs retained and their crowns missing.
     - 4 fully open bays where the arch and upper wall have collapsed.
   - Add uneven upper spandrel panels above surviving openings and two short shoulder returns to connect the wall into the cavea edges.
   - Add geometry checks for the 13 piers, 4 complete arches, 8 broken arch limbs, upper panels and both shoulder returns.
   - Add a fourth preview render looking north through the southern collapse so the inner wall, cavea and arena can be reviewed together.
   - Update the local preview supervisor to require all four review images before declaring the preview ready.
   - Keep the task record in bullet points and embed the actual project preview images after the next local build.

4. **Result:**
   - The inner southern arcade has now been added to the procedural Blender build:
     - 13 structural piers with separate feet and battered caps.
     - 4 surviving arch openings.
     - 4 fractured openings represented by 8 separate arch limbs.
     - 4 completely open bays.
     - Uneven spandrel panels and two shoulder returns.
   - The wall sits between the outer façade and the cavea, rather than cutting through the seating rows.
   - A dedicated output/colosseum-interior-wall.png camera/render pass has been added after the three exterior review views.
   - Geometry validation now checks the new wall components.
   - The preview build now allows four renders, and tools/live_preview.py requires all four before marking the build ready.
   - Changes are committed on development:
     - c0ca10b — add the broken inner southern arcade and interior review camera.
     - e7bca2a — require the fourth interior render in local preview QA.
   - The first local attempt at commit 8d313d144b produced only the three earlier exterior records in output/preview-renders.json; the dedicated interior image was not recorded.
   - The stale-report safeguard was added, but it was not the underlying Blender build failure.
   - The user's 12 December log exposed the actual first failure: geometry validation searched for object-name fragments in the wrong order. The builder creates names such as "Inner south wall | bay 01 | surviving arch", while validation searched for "Inner south wall | surviving arch". The same mismatch affected broken arch limbs and spandrel panels.
   - Corrected all three validation predicates to match the names actually created by build_southern_inner_wall().
   - The subsequent log excerpt for commit 8bc028c ends during "arena and hypogeum"; it does not include a completion line, so that run is not treated as successful or as evidence that the wall reached the saved .blend.
   - The stale-report safeguard remains useful: it deletes the previous report before each build, passes the source commit into Blender, and rejects reports that do not match that commit.
   - Blender now checks for exactly these four files before writing a successful preview report:
     - colosseum-south.png
     - colosseum-exterior.png
     - colosseum-three-quarter.png
     - colosseum-interior-wall.png
   - The supervisor also checks the exact filenames and minimum file sizes, not just the number of report entries.
   - Follow-up commits:
     - c805602 — prevent stale preview reports from passing local QA.
     - 4c0b22e — stamp preview reports with the commit and enforce the exact four-image set.
   - The 12 December 03:13 local build completed geometry generation but failed validation at the two inner-wall shoulder returns. The objects are named `Inner south wall | west shoulder return` and `Inner south wall | east shoulder return`; validation incorrectly expected the words `shoulder return` immediately after the wall prefix.
   - Corrected the shoulder-return check to match both actual object names by their shared prefix and suffix. This is a validation-name mismatch, not a missing geometry feature.
   - The corrected source is committed on `development`; a fresh local build is still required to confirm the remaining geometry checks, save the `.blend`, and generate all four review renders.
   - Added a preview-only performance pass on 12 December:
     - An initial preview-only validation skip reduced the geometry stage dramatically, but Blender crashed at the first render inside `tbbmalloc.dll`.
     - Re-enabled `Mesh.validate()` for both preview and final builds as a safety measure; the speedup from skipping validation is not retained.
     - Direct cylinder mesh construction remains in place; a fresh build must confirm it is stable with validation restored.
     - Cylinder geometry is now created directly as mesh data instead of invoking Blender's primitive-cylinder operator for every hoist component.
     - The optimisation preserves the same geometry parameters and scene-level validation checks; its speedup and visual equivalence are pending a fresh local run.
     - Commit: 74cd879 — speed up local preview mesh generation.

5. **Decision:**
   - The user previously confirmed that the inner-structure progress was visible. A fresh independent visual recheck of the latest CI renders on 12 December 2026 shows the arena, seating bowl, hypogeum opening and southern inner-arcade piers/arch remnants together.
   - **Reopened for visual refinement, not because the geometry checks failed.** In the dedicated interior-wall render, the new arcade reads mainly as isolated piers and broken arch fragments; the wall's continuity, thickness and connection into the cavea are not yet convincing at a glance. The hypogeum is visible, but its corridors and lift structure are too dark/small to read clearly.
   - Improve the interior review camera, lighting/contrast and visible wall connections before calling Task 2 visually complete again. Preserve the existing geometry unless the next review proves a structural correction is needed.
   - Keep Task 3's connected radial-vault galleries as a separate milestone; do not use its scope to conceal unresolved Task 2 visibility issues.


## Task 3 — Turn the radial vault ribs into connected masonry galleries

1. **Goal:**
   - Make the cavea read as a supported Roman building rather than seating tiers above isolated arch ribs.
   - Connect the radial vaults into continuous, load-bearing masonry galleries between the circumferential ambulacra.
   - Make the structural relationship visible in a dedicated cutaway render.

2. **Reference preview:**

   **Radial vaults and circulation — full-width reference image**

   ![Colosseum radial vaults, piers and circulation structure](https://www.architecturecourses.org/sites/default/files/2026-07/colosseum-vaults-structure-diagram.png)

   **Interior seating and structural depth — full-width reference image**

   ![Colosseum interior overview with seating and surviving structure](https://thumb.wikimedia.org/wikipedia/commons/thumb/7/78/Rome_-_Colosseum%2C_interior_overview.jpg/960px-Rome_-_Colosseum%2C_interior_overview.jpg)

   - The vaults should read as continuous curved soffits between adjacent radial ribs.
   - Their spring lines should land on the annular gallery levels and remain below the seating structure.
   - The southern collapsed sector must remain open; do not bridge the archaeological void with reconstructed vaults.
   - Sources: [Radial vault and circulation diagram](https://www.architecturecourses.org/architecture/colosseum-architecture) · [Interior overview photograph](https://commons.wikimedia.org/wiki/File:Rome_-_Colosseum,_interior_overview.jpg).

3. **What I'll change:**
   - Keep the existing radial arch ribs and three annular ambulacrum levels.
   - Add closed masonry web panels between adjacent surviving radial ribs.
   - Match each web panel to the sloping spring line and circular arch profile of its neighbouring ribs.
   - Preserve the two-tier radial-vault arrangement and leave the southern collapse sector unbuilt.
   - Add geometry validation for every expected surviving vault web.
   - Include the existing sectional cutaway as a fifth local preview render so the new underside and its connection to the galleries can be inspected.
   - Require all five review images before the live-preview supervisor reloads Blender.
   - Keep the work procedural and editable; do not merge the new panels into opaque scene-wide meshes.

4. **Result:**
   - Added closed concrete web panels between the surviving radial-vault ribs on both tiers.
   - Each panel follows the sloping gallery spring line and curved arch profile, with a closed underside and perimeter.
   - Added an exact geometry check for the expected surviving web-panel count and included the count in the build report.
   - Expanded local preview QA to require a fifth render, output/colosseum-cutaway.png, alongside the three exterior views and the southern interior-wall view.
   - The next local Blender build must confirm that the vault webs render cleanly, the cutaway remains structurally legible, and all five preview files are fresh.

5. **Decision:**
   - **Still pending visual acceptance.** The latest five-image CI artifact was inspected on 12 December 2026.
   - The build report confirms 92 radial-vault web panels, but the cutaway image does not make the continuous masonry webs sufficiently legible; the ribs and dark surfaces dominate the view.
   - Revisit the cutaway camera, lighting and material contrast before asking the user to accept this milestone. Do not mark it complete based on geometry counts alone.


## Task 4 — Make GitHub Actions a reliable CI-only Blender build

1. **Goal:**
   - Make GitHub Actions validate the same Blender version used by the local project.
   - Ensure failed Blender Python scripts fail the workflow instead of allowing stale or missing outputs to pass.
   - Keep routine development automation separate from visual acceptance and publishing.

2. **Reference preview:**
   - Not applicable to architectural geometry; this is a build and release-engineering task.
   - Source of truth: the local Blender 5.3.1 preview workflow and its five-image QA contract.

3. **What I'll change:**
   - Replace the old Pages deployment workflow with a CI-only workflow for pushes and pull requests targeting `development`.
   - Install the official Blender 5.3.1 Linux binary and verify its published SHA-256 checksum.
   - Run the builder in preview mode with Blender's Python error exit code enabled.
   - Validate the saved editable scene, exact five-render set, PNG signatures and dimensions, commit identity, and the 92 radial-vault web panels.
   - Upload the complete preview output as a 30-day Actions artifact.
   - Remove main-branch checkouts, final-release builds, Pages assembly, and deployment permissions.
   - Update the README so the automation and manual publishing boundary are explicit.

4. **Result:**
   - The previous workflow failure was traced to Ubuntu's Blender 4.0.2 package: the project builder expects Blender 5.3-era material node defaults, and the older package returned a `None` material node tree.
   - The old workflow also attempted GLB and hypogeum validation during preview mode, even though preview mode intentionally skips GLB export and the fifth render cap excludes the hypogeum pass.
   - The old workflow automatically deployed GitHub Pages on development pushes; this is removed from the CI workflow.
   - CI implementation is committed on `development`; the first run must confirm the official binary download, headless EEVEE rendering, all five preview images, and artifact upload.

5. **Decision:**
   - The official Blender 5.3.1 build, five-image output validation, geometry report and artifact upload succeeded in run `48902576015`.
   - The workflow now also assembles and deploys the development Pages site after validation, as recorded in Task 6; it is no longer CI-only.
   - A green run confirms build integrity only. It does not replace visual review or approve a release.


## Task 5 — Reduce GitHub Actions preview build to approximately five minutes

1. **Goal:**
   - Reduce routine GitHub Actions CI duration from roughly 10–20 minutes toward a five-minute target.
   - Preserve the editable Blender scene, all five review angles, geometry validation, and artifact upload.
   - Keep local preview quality unchanged.

2. **Reference preview:**
   - Not applicable to architectural geometry; this is a CI performance task.
   - Baseline: successful run `48890469176` on Blender 5.3.1.

3. **What I'll change:**
   - Keep the existing Blender archive cache.
   - Make preview render resolution configurable through `COLOSSEUM_PREVIEW_RESOLUTION`.
   - Apply the configured preview resolution inside every camera setup so later camera creation cannot reset it.
   - Preserve the local preview default at 50%.
   - Keep all five preview renders and the existing minimum output-dimension, geometry, commit, and artifact checks.

4. **Result:**
   - Baseline run took about 10 minutes 45 seconds from workflow creation to completion.
   - Geometry generation and validation took about 31 seconds.
   - The five renders took approximately 94–129 seconds each, totalling about 9 minutes 4 seconds.
   - The first optimization attempt did not change actual output resolution: `setup_camera()` reset the scene to 100% after the workflow's 25% setting was applied.
   - Run `48893347867` therefore still rendered at 1800 × 1400; its five render passes took about 8 minutes 5 seconds, and the full job completed in about 9 minutes 12 seconds.
   - Corrected `setup_camera()` to apply `COLOSSEUM_PREVIEW_RESOLUTION` whenever a camera is created.
   - CI now requests 50%, producing 900 × 700 renders and satisfying the existing 800 × 600 minimum. This is one quarter of the previous pixel count.
   - Run `48902576015` rendered all five images at 900 × 700. The five render passes took approximately 7 minutes 49 seconds; the full build-and-deploy run took about 9 minutes 36 seconds.
   - The resolution correction worked, but the five-minute target was not reached. Local preview keeps its 50% default.

5. **Decision:**
   - Pending the next successful GitHub Actions run.
   - Accept the optimization only after checking the measured runtime, confirming all five 900 × 700 images, and verifying the saved scene and geometry report.
   - The original performance attempt did not meet the target; keep this milestone open until the corrected run is measured.


## Task 6 — Publish the validated development preview to GitHub Pages

1. **Goal:**
   - Refresh the public `/development/` route from the latest successful development build.
   - Keep the final-release route unpublished and do not modify or build from `main`.
   - Publish only after Blender build and output validation succeed.

2. **Reference preview:**
   - Not applicable to architectural geometry; this is a development-site publishing task.
   - Existing project routes: `/`, `/development/`, `/final/`, and `/previews/`.

3. **What I'll change:**
   - Correct the preview-resolution override inside `setup_camera()`; use 50% (900 × 700) so it cannot be reset by camera creation.
   - Assemble a static development gallery from the five validated PNGs, editable `.blend`, and JSON reports.
   - Preserve the root project landing page and the final-release placeholder.
   - Upload a GitHub Pages artifact and deploy it only from the `development` ref after the build job succeeds.
   - Keep the deployment isolated from `main`; do not export or present a missing GLB as available.

4. **Result:**
   - Added the resolution correction to the Blender camera setup.
   - Added a development-only Pages assembly and deployment job to the CI workflow.
   - The development gallery contains all five review views, the editable Blender download, and the geometry/preview reports.
   - The root landing page and final-release placeholder are recreated in the Pages artifact; the final model is not built or published.
   - Updated the README to describe the development-only automatic publishing policy.
   - Changes are committed on `development`; the next Actions run must verify the actual 900 × 700 output dimensions, complete validation, and successful Pages deployment.

5. **Decision:**
   - The Blender build, five-image validation, Pages artifact assembly and `Publish development Pages site` job all succeeded in run `48902576015`.
   - The published artifact contains the five PNGs, editable `.blend`, reports and browser GLB under `/development/`; `/final/` remains the placeholder.
   - The page artifact itself was inspected. Live browser loading and interaction still need desktop/mobile verification.
   - Pages deployment is not visual acceptance of the architectural model.


## Task 7 — Add an interactive browser-based 3D preview

1. **Goal:**
   - Make the development Pages route an actual interactive 3D preview rather than a page containing only rendered photographs.
   - Allow visitors to orbit, zoom and pan around the current procedural Colosseum model.
   - Retain the five review renders as supporting architectural views.

2. **Reference preview:**
   - The Blender scene is the source of truth: `output/colosseum.blend`.
   - Browser delivery format: glTF Binary (`.glb`), using the same export settings as the established final-build exporter.

3. **What I'll change:**
   - Export `output/colosseum.glb` during preview builds as well as final builds.
   - Exclude the render-only `Section |` helper meshes from the browser model.
   - Validate the GLB file and binary header in GitHub Actions before publishing.
   - Add an interactive browser viewer with orbit, zoom, pan and optional auto-rotation to the development Pages page.
   - Keep the render gallery, editable Blender download, geometry report and separate final-release placeholder.

4. **Result:**
   - Preview builds export a browser-viewable GLB alongside the editable Blender scene and five PNG review renders.
   - The exporter excludes both render-only `Section |` helpers and the oversized `Site ground` object from the browser model; both remain available in the editable Blender scene and rendered previews.
   - CI parses the GLB v2 JSON chunk and fails if a `Site ground` node is present, in addition to checking the binary header, declared file length and minimum size.
   - The development page includes an interactive `<model-viewer>` above the five supporting renders, with orbit, zoom, pan and auto-rotation controls.
   - README documents the GLB preview and Pages experience.

5. **Decision:**
   - GLB export, framing validation and GitHub Pages deployment succeeded in run `48905397109`; the browser GLB is approximately 14.4 MB.
   - The CI check confirms the exported model contains no `Site ground` node, preventing the 820 × 820 m plane from dominating automatic viewer framing.
   - The deployed artifact includes the interactive viewer, GLB, editable `.blend`, five renders and reports. The final-release route remains a placeholder.
   - The page source and deployment succeeded, but actual orbit/zoom/pan interaction still needs a real desktop/mobile browser check. Do not mark browser interaction or architectural visual acceptance complete until that check is performed.


## Task 8 — Make the radial-vault webs legible in the structural cutaway

1. **Goal:**
   - Make the cutaway communicate the connected masonry webs between the radial ribs, rather than allowing the cavea seating and vomitoria stairs to dominate the image.
   - Preserve the exterior and interior review renders as unchanged architectural context.

2. **Reference preview:**
   - Current five-image artifact from run `48902576015`, especially `colosseum-cutaway.png`.
   - Structural source: the 92 procedural radial-vault web panels and their paired radial ribs.

3. **What I'll change:**
   - Hide the cavea seating rows and vomitoria stair runs only during the dedicated cutaway render.
   - Lower the cutaway camera to inspect the vault structure from beneath/along the gallery level.
   - Keep these objects visible in the editable Blender scene and all other review views.
   - Inspect the new cutaway image before accepting the visual change.

4. **Result:**
   - The cutaway hides all `Cavea | row` and `Vomitorium | lane` objects for that render only; the editable scene and other renders retain them.
   - First test build `48909181470` showed the camera was too low and flattened the structure.
   - Second test build `48910202878` raised the camera to `(130, -225, 70)`, aimed at `(0, -1, 12)`, and tightened orthographic scale to 205.
   - Visual inspection of the second artifact shows both radial-vault tiers as connected curved masonry panels between the ribs, with the annular gallery context retained.
   - The second build, five-image validation and development Pages deployment succeeded.

5. **Decision:**
   - **Technical cutaway review passed.** The webs are now substantially more legible than in the original cutaway and the first low-angle experiment.
   - Task 3 remains subject to the user's final visual acceptance; geometry counts alone are not treated as approval.


## Task 9 — Bring the CI preview build closer to five minutes

1. **Goal:**
   - Reduce the current 8–10 minute GitHub Actions preview build toward the requested five-minute target.
   - Keep all five 900 × 700 review renders, the editable Blender scene, GLB export, geometry checks and Pages deployment.
   - Avoid reducing the local preview's render quality.

2. **Reference preview:**
   - Successful Blender 5.3.1 run `48910202878`: five renders at 900 × 700, with the render passes taking approximately 8 minutes 56 seconds in total.
   - EEVEE's render anti-aliasing sample count is configurable through `scene.eevee.taa_render_samples`.

3. **What I'll change:**
   - Set a lower EEVEE sample count only for GitHub Actions preview builds.
   - Keep the local preview and final render sample settings unchanged.
   - Preserve output resolution, all five review views, geometry validation and artifact publishing.
   - Compare measured run time and inspect the five resulting images for visible quality loss.

4. **Result:**
   - Added a CI-only `COLOSSEUM_PREVIEW_SAMPLES` setting; the builder records the actual EEVEE sample count in `preview-renders.json`, and CI validates it.
   - Local preview defaults to 64 samples unless explicitly overridden; final rendering remains unchanged.
   - Added a fallback to Blender's official mirror for the checksum file after the official endpoint returned HTTP 403; SHA-256 verification of the cached official archive remains mandatory.
   - Run `48911653181` passed with 32 samples in 5 minutes 40 seconds; the five images showed no meaningful quality loss.
   - Run `48912427862` passed with 24 samples in 5 minutes 30 seconds. Pixel differences from the 32-sample images were negligible, but render time did not improve; 24 samples is not retained.
   - Run `48913135333` passed at 45% (810 × 630) with 32 samples and two threads in 5 minutes 22 seconds; all five images remained usable.
   - Run `48913953720` passed at 42% (756 × 588) in 5 minutes 32 seconds; the smaller resolution did not improve runtime and is not retained.
   - Run `48914633676` passed at 45% and 32 samples with four threads in 5 minutes 35 seconds; four threads did not improve runtime.
   - Restored the two-thread setting and confirmed it again in run `48915290213`; the full build/deploy completed successfully in 5 minutes 29 seconds.

5. **Decision:**
   - **Accept the approximate five-minute target.** The best measured configuration is 45% resolution (810 × 630), 32 EEVEE samples and two threads, completing the full build/deploy workflow in 5 minutes 22 seconds.
   - Keep local preview at 50% and 64 samples; final rendering remains unchanged.
   - Further reductions in samples, resolution or increased thread count did not improve the measured runtime enough to justify the quality or stability trade-off.


## Task 10 — Replace the flat preview environment with physical daylight

1. **Goal:**
   - Improve the current muted, flat blue-grey background and help the travertine, red-brick buttresses and recessed interiors separate more clearly.
   - Use a physically based daylight environment while keeping the GLB's simple Principled material palette unchanged.
   - Preserve all five review cameras and the CI preview quality/performance settings.

2. **Reference preview:**
   - Latest deployed five-view artifact from run `48915290213`.
   - Visual issue: the background is a uniform blue-grey field, and the broad fill lighting reduces depth in the exterior and cutaway plates.
   - Reference context: clear outdoor daylight and the distinct warm travertine / darker Roman brick material families in `references/colosseum/README.md`.

3. **What I'll change:**
   - Replace the constant world colour with Blender's Blender 5.3-compatible Hosek/Wilkie sky texture.
   - Use the supported Hosek/Wilkie sky model with Blender 5.3's default socket configuration; retain the separate directional Sun light.
   - Retain the existing area key/fill lights, AgX contrast and GLB-compatible material nodes.
   - Compare all five renders against the current deployed set before accepting the change.

4. **Result:**
   - The first CI attempt exposed an API mismatch: Blender 5.3.1 does not provide the Nishita sky enum. Replaced it with the supported Hosek/Wilkie sky model. A second CI run showed that the expected Turbidity socket is not exposed in this Blender build, so the sky node now uses its native defaults rather than assuming version-specific sockets.
   - Kept the separate Sun and area lights, with the sky strength at 0.32.
   - The Blender 5.3.1 compatibility correction passed the full preview build and development Pages deployment in run `48956752184`; all five images and the browser GLB were generated.

5. **Decision:**
   - **Pending visual review.** Keep the change only if the sky gradient and daylight improve depth without washing out the travertine, losing the red-brick distinction, or obscuring the interior/cutaway.
   - Do not treat a successful render or GLB export as architectural visual acceptance.


## Task 11 — Make the concentric structural rings and stair supports legible

1. **Goal:**
   - Make the Colosseum read as a connected load-bearing system rather than one outer shell with isolated interior arches.
   - Show substantial radial masonry walls flanking the surviving stair/vomitoria lanes and carrying their loads into the annular galleries.
   - Preserve the southern collapse and keep the five-view review set and interactive GLB in sync.

2. **Reference preview:**
   - Current development preview from run `48956752184`.
   - Existing three ambulacrum arcade levels and two radial-vault tiers form the concentric gallery framework; the missing visual link is the substantial stair-side wall structure and its gallery bearing points.
   - Structural intent: paired radial wall runs along the east, north and west surviving access lanes; no reconstructed southern lane.

3. **What I'll change:**
   - Add paired, stepped masonry wall runs beside each of the three surviving radial stair lanes.
   - Build the walls as overlapping segments whose bases rise with the cavea, rather than flat uninterrupted screens.
   - Add larger bearing piers at the gallery crossings to make the load path visible.
   - Validate exact wall and pier counts and include them in the geometry report.
   - Inspect all five review renders and the browser GLB before accepting the architectural change.

4. **Result:**
   - First pass added 60 short wall blocks and 24 piers. CI passed, but visual inspection of the cutaway and interior plates showed that the supports still read as disconnected fragments rather than a continuous structural system.
   - Replaced those blocks with six watertight continuous radial wall meshes: paired walls along the three surviving stair lanes. Each wall follows the rising stair profile from the inner gallery zone to the outer gallery zone.
   - Added 18 enlarged buttresses, one on each side of every surviving stair lane at all three annular gallery crossings.
   - Updated geometry assertions and build-report fields to require exactly six continuous walls and 18 gallery buttresses.
   - First continuous-wall build passed CI and deployed, but inspection of the cutaway/interior renders showed the walls remain too visually recessive against the seating and surrounding masonry.
   - Increased wall thickness from 1.15 m to 1.55 m, raised wall height from 5.0 m to 7.0 m, widened the stair-side offset, switched the wall faces to the lighter cut-travertine material, and enlarged the gallery buttresses.
   - Reduced CI preview samples from 32 to 16 as a measured speed experiment; the full 810×630 five-view set and GLB validation remain enabled. Compare the render quality and measured run time before keeping this trade-off.
   - The current geometry/performance revision is committed on `development` and requires a fresh Blender 5.3.1 build and visual review.

5. **Decision:**
   - **Pending CI and visual review.** The fragmented first pass was rejected after inspecting the actual renders. The first continuous-wall pass is also not yet accepted: the walls are present but visually recessive. Accept the taller/lighter revision only if it visibly ties the stair flights into all three gallery levels without obstructing the arena or overbuilding the interior.
   - Keep the southern collapsed lane open.

## Task 12 — Complete the southern inner wall

1. **Goal:**
   - Reconnect the southern inner wall visually so it reads as a continuous surviving masonry structure rather than isolated piers and arch fragments.
   - Preserve the irregular upper collapse and keep the southern opening archaeologically legible.

2. **Reference preview:**
   - Development preview from run `48960943479`, especially `colosseum-south.png` and `colosseum-interior-wall.png`.
   - Visual inspection showed separated piers, too many completely open bays and no continuous lower wall course tying the structure together.

3. **What I'll change:**
   - Add a continuous, low battered masonry plinth along the southern inner arc.
   - Add a cut-stone coping course to clarify the top of the lower wall.
   - Increase the arcade rhythm to 16 bays and retain a mix of intact and fractured arch limbs.
   - Close the oversized open-bay gaps with spandrel infill while preserving the broken upper silhouette and two historic shoulder returns.

4. **Result:**
   - Added the lower plinth and coping as visible masonry meshes.
   - Reworked the southern arcade from 12 to 16 bays; all bays now retain either an intact arch or fractured arch limbs, with spandrel infill where the surviving pier heights allow it.
   - Committed on `development`; Blender build and visual review are pending.

5. **Decision:**
   - **Pending CI and visual review.** Accept only if the south view reads as a connected inner wall with a broken upper profile, without closing the archaeological collapse into a complete modern ring.
