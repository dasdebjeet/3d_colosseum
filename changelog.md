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
4. **Result:** Added the 16-bay inner arcade and dedicated review render; the latest revision adds a continuous lower masonry wall, footing course and upper coping behind the piers.
5. **Decision:** **Reopened for visual refinement.** Run `48964265703` still reads as separated fragments; the new continuous lower wall must be inspected before acceptance.

## Task 3 — Connect the radial vaults

1. **Goal:** Connect Ring 1 to Ring 2 and Ring 2 to Ring 3 around the complete 360-degree inner ambulacrum, including the southern side.
2. **Reference preview:** [Colosseum vault structure](https://www.architecturecourses.org/architecture/colosseum-architecture) · [Interior overview](https://commons.wikimedia.org/wiki/File:Rome_-_Colosseum,_interior_overview.jpg).
3. **What I'll change:** Build one radial rib per bay and a closed web between every adjacent rib pair in both tiers; keep the outer southern ruin collapsed without deleting the inner annular vault connections.
4. **Result:** Replaced the previous north-only 92-rib/90-web arrangement with 160 ribs and 160 web panels across both complete tiers; validators and the isolated top-plan review now cover the southern sector too.
5. **Decision:** **Pending visual acceptance.** CI must pass, then inspect the top and bearing renders to confirm both southern ring-to-ring connections are physically present and legible.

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
4. **Result:** Run `48963692572` completed in 4 min 56 sec at 45% resolution, 16 samples and two threads. Its five renders totalled 183.5 sec; the remaining build, validation, export and deploy time is still substantial.
5. **Decision:** **Five-minute target achieved on run `48963692572`; two-minute target still open.** Next optimise render scheduling and repeated build work without dropping required review images or GLB validation.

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
4. **Result:** Run `48963692572` measured 4 min 56 sec at 16 samples, 45% resolution and two threads; five render passes consumed 183.5 sec combined.
5. **Decision:** **Two-minute target remains open.** Test lower-overhead rendering or safe selective rerendering; retain all five review images and GLB checks.

## Task 10 — Add physical daylight

1. **Goal:** Replace the flat blue-grey world background and improve separation between travertine, brick and interior shadows.
2. **Reference preview:** Five-view artifact from run `48915290213`; material guidance in `references/colosseum/README.md`.
3. **What I'll change:** Use Blender 5.3-compatible Hosek/Wilkie sky lighting with the existing Sun, area lights and GLB-compatible materials.
4. **Result:** Hosek/Wilkie lighting builds successfully, but run `48963692572` remains visibly underlit; the next revision raises exposure to 0.8, sky fill to 0.55 and key/fill illumination.
5. **Decision:** **Not accepted yet.** Run `48963692572` still looks too dark; inspect the next brighter render before approving the daylight setup.

## Task 11 — Strengthen radial stair support walls

1. **Goal:** Show substantial masonry walls beside the three surviving stair lanes, connected to the annular galleries.
2. **Reference preview:** Development preview from run `48956752184`; retain the southern collapsed lane.
3. **What I'll change:** Build six continuous radial walls and 18 gallery buttresses; increase thickness, height and visual contrast if the first pass remains too subtle.
4. **Result:** Six continuous walls and 18 gallery buttresses now have 2.8 m wall thickness, 10.2 m height, 4.8 m lane offset, plus 18 broad footings and 18 projecting capitals.
5. **Decision:** **Pending CI and visual review.** Accept only when all paired walls and their gallery connections read clearly in the interior and cutaway renders.

## Task 12 — Complete the southern inner wall

1. **Goal:** Build a tall, continuous southern load-bearing wall with multiple supports tied into the inner stair structure.
2. **Reference preview:** Run `48974598074`; inspect `colosseum-south.png` and `colosseum-interior-wall.png`.
3. **What I'll change:** Raise the continuous wall to 4.72 m, lift the damaged upper arcade and add three deep radial stair-support webs while preserving the southern collapse.
4. **Result:** Geometry revision committed; CI build and GLB export passed. The previous render still shows an under-height wall, so this revision requires fresh visual validation.
5. **Decision:** **Not accepted yet.** Approve only when the next south and interior renders show a substantial connected wall, multiple stair supports and readable surviving arches.


## Task 13 — Complete the inner annular walls and image previewer

1. **Goal:** Make the three inner gallery levels read as substantial, continuous 360-degree masonry walls and improve image inspection.
2. **Reference preview:** Run `48980732030`; the three arcades exist, but the inner structure still reads primarily as arches and piers.
3. **What I'll change:** Add continuous masonry crowns above all three arcades; retain the 240 arches and radial supports; add a full-screen image viewer with navigation, zoom and keyboard controls.
4. **Result:** Geometry and gallery updates committed; fresh Blender validation and Pages deployment are pending.
5. **Decision:** **Not accepted yet.** Inspect the new 3D cutaway, interior render and image viewer before approval.

## Task 14 — Rebuild the monument's vertical massing

1. **Goal:** Correct the under-height façade and shallow seating bowl while preserving the accepted elliptical footprint and southern ruin.
2. **Reference preview:** [Official Colosseum architecture](https://colosseo-roma.it/en/explore/coliseum/architecture/) · [Oxford Classical Dictionary dimensions](https://academic.oup.com/edited-volume/61673/chapter-abstract/548064030).
3. **What I'll change:** Raise the four façade registers to a 48.5 m top elevation and reprofile all 48 cavea rows to a consistent 0.58 m rise; carry the new datum through galleries, stairs, vaults and structural checks.
4. **Result:** Updated the procedural geometry and added explicit validation/report fields for the 48.5 m façade and 27.84 m seating rise; fresh Blender build and 3D preview are running.
5. **Decision:** **Pending fresh GLB and visual review.** Accept only after the exterior silhouette, seating bowl and interior connections are inspected together.

## Task 15 — Integrate radial supports with the cavea

1. **Goal:** Make the six radial stair-support walls read as continuous retaining structure beneath the seating, not detached oversized pylons.
2. **Reference preview:** Task 14 three-quarter, interior-wall, stair-support and cutaway renders from run `48999524767`.
3. **What I'll change:** Replace 16 m-high support walls with 5.6 m inclined retaining walls; replace full-height gallery blocks, footings and capitals with short engaged bearing thickenings at all three gallery levels.
4. **Result:** Reprofiled the six walls along the rising cavea datum and added geometry checks for wall count, thickness, height and removal of detached footing/capital blocks; fresh Blender renders and GLB are pending.
5. **Decision:** **Pending fresh visual review.** Accept only when the walls visibly merge into the annular galleries and remain subordinate to the cavea rather than appearing as isolated towers.


## Task 16 — Rebuild the cavea retaining frame

1. **Goal:** Make the seating bowl visibly bear on a continuous radial masonry frame tied to the inner gallery system.
2. **Reference preview:** Task 15 three-quarter, interior-wall, stair-support and cutaway renders from run `49002842429`.
3. **What I'll change:** Align six paired retaining walls to the exact cavea ellipse, increase them to 4 m thick and 7 m high, and replace isolated buttresses with 18 integrated gallery-bearing shoulders.
4. **Result:** Updated the wall geometry and validation to check the new dimensions and all 18 shoulders; fresh Blender build, GLB and renders are pending.
5. **Decision:** **Pending visual review.** Accept only when the retaining frame reads as a connected load path beneath the seating and into the galleries.


## Task 17 — Refine retaining-wall proportions and gallery junctions

1. **Goal:** Keep the cavea retaining frame structurally continuous while reducing the visual bulk of the inner ring and stair-side walls.
2. **Reference preview:** Task 16 cutaway and stair-support renders, followed by Task 16's accepted slimmer-wall build in run `49005902294`.
3. **What I'll change:** Keep the slimmer 1.35 m ring and stair walls, but align all rectangular arcade piers, spandrels and radial returns to the true ellipse normal; retain the shared bearing datum, single 1.54 m inset and 1.2 × 4.9 m return section.
4. **Result:** Visual inspection of run `49008154524` showed the return centres were corrected but their long axes still followed the perpendicular to the ellipse tangent, which is not the ellipse normal. Rotated the masonry blocks to the true normal; the first run then exposed a misplaced indentation at line 414. Corrected the indentation and applied the same bearing rotation to piers, pilasters, bases and capitals; the next run exposed a missing per-bay bearing variable in the ambulacrum loops. Defined it after each loop's ellipse normal calculation and aligned arcade piers and spandrels; the next run exposed an unintended replacement in the separate monumental entrance builder. Restored that entrance pier's own local ellipse bearing; commit `047d641`. Fresh renders pending.
5. **Decision:** **Not accepted yet.** Accept only after the new interior-wall and cutaway renders show continuous contact between annular wall, radial returns, arcade piers and arches.


## Task 18 — Add the second concentric outer-style arcade

1. **Goal:** Add a substantial second oval arcade immediately outside the principal outer façade, echoing its four-storey architectural language.
2. **Reference preview:** Latest successful structural-alignment build, run `49009570923`, plus the current four-level outer façade.
3. **What I'll change:** Add a four-register, 80-bay concentric arcade at 101 × 85 m (7 m beyond the principal 94 × 78 m façade), with paired piers, bases, capitals, three tiers of voussoir arches, keystones and a solid attic register.
4. **Result:** Added the second arcaded shell as a separate Blender build stage on `development`; build validation and fresh renders are pending.
5. **Decision:** **Pending visual review.** Accept only if the new ring is clearly visible between the principal outer structure and the inner retaining wall, with arches and supports aligned and no floating intersections.


## Task 19 — Seat the inner wall directly above the second arcade arches

1. **Goal:** Make the second concentric arcade read as a real load-bearing structure, with its continuous inner wall course resting on the arches.
2. **Reference preview:** Task 18 second-arcade geometry at 72 × 56 m, between the principal outer façade and the inner retaining ring.
3. **What I'll change:** Lower each of the four annular spandrel-course bearing faces to overlap its corresponding arch crown by 0.16 m; preserve the four-storey shell and three arched registers.
4. **Result:** Corrected the bearing datum to the actual outer voussoir crown (including the arch ring's 0.55 m outer-profile rise), moved each keystone so its top meets that crown, and retained the 0.16 m wall overlap. Build and visual review pending.
5. **Decision:** **Pending visual review.** Accept only when the continuous wall course visibly bears on both the arch crowns and keystones in the interior and cutaway renders.


## Task 20 — Move the second arcade outside the principal façade

1. **Goal:** Place the second outer-style arcade where requested: immediately outside and concentric with the main outer wall, not between the main façade and inner retaining ring.
2. **Reference preview:** Task 18 preview, run `49010351192`, where the 72 × 56 m arcade was incorrectly placed inward of the 94 × 78 m principal façade.
3. **What I'll change:** Move the complete four-register arcade closer, to a 99.5 × 83.5 m ellipse (5.5 m beyond the nominal 94 × 78 m façade); account for the main piers and capitals projecting beyond that ellipse so only a narrow physical gap remains. Preserve its 80 bays, three arched registers, attic register and wall-on-arch bearing geometry.
4. **Result:** Updated the geometry and validator assertions for the 99.5 × 83.5 m placement and 5.5 m nominal offset; fresh build and visual review pending.
5. **Decision:** **Pending visual review.** Accept only if the second arcade sits immediately beyond the main façade with a narrow, visible gap and no intersections.


## Task 21 — Place the second arcade just inside the principal façade

1. **Goal:** Follow the supplied Google Maps reference: one principal outer façade, with the next concentric arcade immediately inside it.
2. **Reference preview:** User-supplied Google Maps aerial/perspective reference; align the second arcade with the existing southern inner-wall structural line.
3. **What I'll change:** Move the four-register, 80-bay arcade from outside the façade to the 88 × 72 m ellipse, leaving a narrow 6.0 m nominal inward offset from the 94 × 78 m principal façade. Preserve the three arch registers, attic register and wall-on-arch bearing.
4. **Result:** Updated the build geometry and validator to enforce the inward 88 × 72 m placement; fresh Blender build and visual inspection pending.
5. **Decision:** **Pending visual review.** Accept only if the arcade reads as the immediate inner structural ring, follows the oval consistently, and connects cleanly without intersections or oversized gaps.


## Task 22 — open vaulted connector ambulatory

1. **Goal:** Connect the inner ambulacrum to the second arcade with a legible vaulted passage, not isolated ribs or full-height fins.
2. **Reference preview:** Supplied Google Maps aerial reference and the latest cutaway/interior renders; retain the second arcade at 88 × 72 m and the southern ruin.
3. **What I'll change:** Build the connector only across the surviving northern arc: eight radial ribs, seven continuous web bays at each of three tiers, compact spring bearings, and six northern bearing-course sectors.
4. **Result:** Replaced the full-circumference rib layout with a northern vaulted ceiling (24 ribs and 21 web panels); 48 compact bearing blocks land on the two structural rings. Fresh build and visual review pending.
5. **Decision:** Pending visual review. Accept only when the vault reads as a continuous roof over open passage bays, its springings meet both rings, and the southern collapse remains open.

## Task 23 — align second arcade collapse with outer shell

1. **Goal:** Remove the pristine duplicate oval silhouette and make the second arcade read as part of the same damaged Colosseum structure.
2. **Reference preview:** Supplied Google Maps aerial reference and the latest three-quarter/cutaway renders; retain the second ring at 88 × 72 m.
3. **What I'll change:** Apply the principal façade's stepped southern collapse to the second arcade, including nested surviving piers, fractured crowns, selected broken arch limbs, and shortened upper registers.
4. **Result:** Replaced four complete annular spandrels with surviving northern sectors and aligned the second arcade's southern survivors with the outer shell's collapse profile. Build and visual review pending.
5. **Decision:** Pending fresh render review; accept only when the second ring no longer reads as an intact duplicate oval and the southern ruin remains coherent.


## Task 24 — stabilize interactive model inspection

1. **Goal:** Stop the browser model from stuttering or appearing to jump while the user orbits and inspects it.
2. **Reference preview:** Task 23 development viewer and GLB; the previous export contained 7,698 separate mesh nodes and the viewer continuously auto-rotated during interaction.
3. **What I'll change:** Batch temporary export-only mesh copies by matching material slots, preserving the individually editable Blender scene; disable competing auto-rotation, increase camera interpolation smoothing, and pin the model-viewer runtime to a fixed version.
4. **Result:** Added export-time draw-call batching and smoother, deterministic viewer controls. The source Blender scene remains unmerged and editable. Fresh GLB node-count check and browser interaction review pending.
5. **Decision:** Pending validation. Accept only if the exported node count drops substantially, the GLB retains all geometry, and orbit/zoom/pan remain smooth without visible jumps.


## Task 25 — expose the northern vaulted ambulatory

1. **Goal:** Make the connector between the inner ambulacrum and second arcade read as open vaulted passage bays rather than a continuous solid ring.
2. **Reference preview:** Task 24 cutaway and three-quarter renders showed the connector's broad web skins and continuous bearing courses merging into horizontal bands.
3. **What I'll change:** Remove the web infill and annular bearing-course skins while retaining the 24 radial vault ribs and 48 discrete springing blocks across the surviving northern arc.
4. **Result:** The connector is now structurally represented by separated ribs and compact supports, with the passage bays left open. Fresh build and render review pending.
5. **Decision:** Pending visual review; accept only when the openings are clearly legible from exterior and cutaway views without rebuilding the southern collapse.


## Task 26 — apply a realistic weathered Roman material palette

1. **Goal:** Replace the muted, dark stone appearance with believable colour while keeping the reconstruction archaeological rather than stylised.
2. **Reference preview:** Latest exterior and cutaway renders; use the Colosseum's aged travertine, exposed brick, tufa/concrete cores and weathered timber as material references.
3. **What I'll change:** Use warm ivory and ochre travertine, pale cut-stone edges, grey-brown tufa, mineral concrete, restrained terracotta brick, aged oak and dusty earth; preserve subtle per-block stone variation.
4. **Result:** Updated the shared material palette and slightly lifted daylight/world exposure. The colours remain earthy and glTF-compatible. Fresh renders and GLB review pending.
5. **Decision:** Pending visual review; accept only if stone reads as aged limestone, exposed brick is distinct but restrained, and lighting retains natural shadows without a cartoon-like finish.


## Task 27 — correct cool daylight colour cast

1. **Goal:** Make the new travertine palette visibly warm and natural in the actual renders rather than blue-grey under cool ambient lighting.
2. **Reference preview:** Task 26 exterior, three-quarter and cutaway renders; the stone remained noticeably cyan-grey despite warmer material base colours.
3. **What I'll change:** Reduce the blue sky's ambient contribution, warm the key/fill/sun light colours, and modestly strengthen direct daylight while preserving directional shadows.
4. **Result:** Updated the world strength and all three light colour temperatures on development. Fresh renders pending.
5. **Decision:** Pending visual review; accept only if travertine reads as sun-aged cream/ochre, shadow areas remain neutral, and brick stays restrained terracotta.


## Task 28 — seat the inner annular walls directly on their arches

1. **Goal:** Make all three inner ambulacrum walls bear directly on the arches beneath them, with matching elliptical alignment and no visible radial or vertical separation.
2. **Reference preview:** Latest development interior-wall and cutaway renders; the continuous wall bodies were several metres inward from the arch bearing line and started below the arch crowns.
3. **What I'll change:** Move each wall body onto the shared arch-bearing ellipse, set its underside 0.16 m into the actual outer voussoir crown, and replace long misplaced radial returns with short engaged buttresses on that same bearing line.
4. **Result:** Updated all three wall courses and their bearing metadata; added explicit validation for the shared ellipse, crown datum and 0.16 m overlap. Fresh Blender renders and GLB validation pending.
5. **Decision:** Pending visual review. Accept only when every inner wall visibly sits directly over its arches in the interior and cutaway views, with continuous contact around the surviving structure.


## Task 29 — true top-down structural inspection
1. **Goal:** verify that the inner annular wall rings and their supporting arches share the same plan alignment around the full ellipse.
2. **Reference preview:** latest development interior-wall and cutaway renders; neither provides a true top-down view.
3. **Change:** add a distortion-free orthographic top render at 230 m framing and include it in the CI preview validation.
4. **Result:** development preview now requires seven review images, including `colosseum-top.png`; visual inspection pending.
5. **Decision:** pending top-view review; accept only after checking concentric spacing, arch continuity, and any offsets around the complete ring.


## Task 30 — faster development CI profiles
1. **Goal:** shorten routine geometry iterations without reducing structural validation or final review quality.
2. **Reference preview:** repeated full builds spend several minutes rendering; the new top-view addition also exposed an obsolete six-pass cutoff that skipped the cutaway.
3. **Change:** add quick/full preview profiles, render four high-value views on pushes, retain all seven views for manual full reviews, and cache the extracted Blender installation.
4. **Result:** quick builds retain geometry checks, Blender/GLB exports and preview artifacts; full manual runs additionally publish GitHub Pages.
5. **Decision:** pending CI timing and output verification; preserve full profile for architectural acceptance reviews.


## Task 31 — isolate the three inner bearing rings for plan review
1. **Goal:** verify the concentric position of all three inner wall-and-arch rings without seating, arena, façade or radial-vault clutter.
2. **Reference preview:** Task 30 top view; the complete monument obscures parts of the inner bearing lines.
3. **Change:** add an isolated orthographic plan render showing only ambulacrum arches, piers, spandrels, wall bodies and radial returns; include it in quick CI validation.
4. **Result:** quick previews now include a fifth structural diagnostic image while retaining all geometry, Blender and GLB checks.
5. **Decision:** pending visual inspection of the isolated ring plan and interior elevation; no geometry is accepted from metadata alone.


## Task 32 — isolate inner bearing elevation for vertical contact review

1. **Goal:** verify that each inner annular wall physically bears on its arch crowns and that the arches land on their piers.
2. **Reference preview:** Task 31 isolated plan confirms broad concentric alignment but cannot show vertical contact because it projects the structure from above.
3. **Change:** add an isolated south-elevation render containing only the three ambulacrum wall, arch, spandrel, pier and return assemblies; include it in quick CI validation.
4. **Result:** added `colosseum-inner-bearing-elevation.png` as the sixth quick-profile review image, alongside the plan, interior and cutaway views.
5. **Decision:** pending visual inspection; correct any visible gaps, floating walls or unsupported arch ends before accepting the inner bearing geometry.

## Task 33 — true-normal inner wall alignment
1. **Goal:** Make each inner annular wall follow the same true elliptical bearing line as its arches and piers.
2. **Reference preview:** Latest isolated bearing plan and elevation; the rings looked concentric, but the wall generator still used coordinate-wise radius offsets.
3. **Change:** Replace the inner arcade wall bodies with true ellipse-normal offsets, centred 0.72 m outward from the base ellipse and 1.6 m thick.
4. **Result:** All three wall courses now use the same geometric normal as the arch bearing line and radial returns; add validation for inner/outer face offsets and shared centreline.
5. **Decision:** Pending fresh CI and render inspection; accept only if the wall edges track the arch line consistently around the full ellipse.

## Task 34 — full-depth inner arcade bearing
1. **Goal:** Strengthen the physical seat between each inner arcade arch and its continuous annular wall.
2. **Reference preview:** Task 33 isolated elevation showed the wall bands aligned above the arches, but the bearing overlap was shallow.
3. **Change:** Increase arch depth from 1.2 m to 1.6 m to match the wall bearing thickness, and increase vertical crown overlap from 0.16 m to 0.30 m.
4. **Result:** The wall and arch now share the same full bearing footprint, with a deeper vertical masonry seat and a build-time overlap assertion.
5. **Decision:** Pending fresh Blender CI and visual inspection of the updated bearing geometry.

## Task 35 — synchronize bearing validation
1. **Goal:** Remove the stale CI checks that still enforced the previous 0.16 m wall/arch overlap.
2. **Reference preview:** Task 34 changed the intended bearing overlap and wall-bottom datum to 0.30 m.
3. **Change:** Update both geometry assertions to validate the 0.30 m overlap and matching wall-bottom datum.
4. **Result:** CI now checks the current bearing design instead of rejecting it against obsolete dimensions.
5. **Decision:** Pending a fresh Blender build, render inspection and Pages deployment.

## Task 36 — focused inner arcade bearing inspection
1. **Goal:** Make the wall-to-arch bearing contact legible at useful scale across adjacent bays.
2. **Reference preview:** Full-ellipse plan and elevation confirmed the three rings but were too distant to judge individual crown contacts.
3. **Change:** Add an isolated middle-tier close-up showing its arches, piers, spandrels and continuous annular wall, and include it in full preview builds.
4. **Result:** The full development build now produces a dedicated close-up bearing plate alongside the overall structural views.
5. **Decision:** Pending fresh Blender render inspection; do not accept the bearing geometry until the contact is visually clear.

## Task 37 — synchronize full-preview render validation
1. **Goal:** Allow the new focused inner-bearing render to pass the full-build validator.
2. **Reference preview:** Task 36 generated eight full-profile renders, including the new middle-tier bearing close-up.
3. **Change:** Add `colosseum-inner-bearing-closeup.png` to the full-profile required-render set; leave the six-render quick profile unchanged.
4. **Result:** The validator now expects the complete eight-image full review set produced by Blender.
5. **Decision:** Pending a fresh full build, visual inspection of the bearing close-up and successful Pages deployment.


## Task 38 — declutter the inner-bearing diagnostic view
1. **Goal:** Make the arch-crown and annular-wall bearing interface readable without changing the structural geometry.
2. **Reference preview:** Task 37 passed Blender validation and Pages deployment, but its close-up was obstructed by radial wall returns crossing the foreground.
3. **Change:** Exclude radial wall-return meshes from the focused middle-tier close-up while retaining the annular wall, arches, piers and spandrels; keep all structural meshes in the actual model and other renders.
4. **Result:** The next full build will produce a cleaner bearing diagnostic image without removing or modifying any load-bearing geometry.
5. **Decision:** Pending fresh full-build validation, Pages deployment and visual inspection of the revised close-up.


## Task 39 — fully isolate the bearing close-up
1. **Goal:** Remove unrelated monument geometry from the focused inner-bearing diagnostic render.
2. **Reference preview:** Task 38 excluded named radial returns, but the close-up still contained unrelated stair, gallery and surrounding meshes that obscured the bearing interface.
3. **Change:** Hide every mesh during the close-up pass except middle-tier ambulacrum arches, piers, spandrels and the continuous annular wall; restore each mesh's prior render visibility immediately afterward.
4. **Result:** The next full build will render the bearing assembly as an isolated structural study without changing the saved model geometry or other presentation views.
5. **Decision:** Pending fresh Blender validation, Pages deployment and inspection of the isolated close-up before accepting bearing alignment.


## Task 40 — restore continuous southern inner-arcade supports
1. **Goal:** Seat every inner ambulacrum arch on a full-height pier, including the southern sector.
2. **Reference preview:** Task 39 isolated the bearing assembly and exposed shortened southern piers beneath otherwise continuous arches.
3. **Change:** Keep the inner ambulacrum piers at 3.0 m throughout; confine southern collapse and shortened remnants to the outer shell.
4. **Result:** The inner arcade now has pier geometry intended to reach the arch spring line around the full ellipse; verify with a fresh close-up and elevation.
5. **Decision:** Pier continuity visually confirmed in the Task 40 isolated close-up; complete bearing acceptance remains pending precise plan/elevation inspection.

## Task 41 — include bearing plan and elevation in full QA
1. **Goal:** Make the complete development build prove the three inner bearing rings in plan and elevation, not only in the quick profile.
2. **Reference preview:** Task 40 passed Blender and Pages; its close-up showed continuous middle-tier piers, but the full profile omitted the dedicated plan and elevation images.
3. **Change:** Add render passes 9 and 10 to the full profile and require both bearing diagnostic images in the full preview artifact.
4. **Result:** The next full build will include close-up, plan and elevation evidence together with all monument review views; the quick profile remains unchanged.
5. **Decision:** Pending full Blender validation, Pages deployment and inspection of all three bearing diagnostics.

## Task 42 — synchronize full-profile bearing render validation
1. **Goal:** Ensure CI accepts the complete full-profile review set introduced by Task 41.
2. **Reference preview:** Blender generated all ten full-profile renders, including bearing plan and elevation, but CI still required only the previous eight-image set.
3. **Change:** Add the bearing plan and elevation filenames to the full-profile validator; keep the quick-profile requirements unchanged.
4. **Result:** The validator now matches the ten renders emitted by the full Blender build, removing the stale render-count failure.
5. **Decision:** Pending a fresh full build, visual review of all bearing diagnostics and automatic Pages deployment.

## Task 43 — enlarge the isolated bearing elevation
1. **Goal:** Make the vertical relationships across all three inner arcade tiers readable in the full bearing elevation.
2. **Reference preview:** Task 42 passed the ten-render validator and Pages deployment; the full-ellipse elevation included all tiers but compressed their bearing details into a narrow band.
3. **Change:** Reduce the orthographic elevation scale from 180 m to 105 m while keeping the full three-tier assembly centered in the diagnostic view.
4. **Result:** The next full preview will render a closer elevation intended to expose pier, arch-crown and annular-wall relationships more clearly.
5. **Decision:** Accepted as a diagnostic framing improvement: the revised elevation visibly separates all three arcade levels; full bearing acceptance remains pending dimensional and contact verification. Blender validation and Pages deployment passed in run `49060191347`.

## Task 44 — validate actual inner-bearing mesh dimensions
1. **Goal:** Prove the generated annular walls and arch rings share the intended 1.6 m bearing depth and 0.30 m vertical crown overlap.
2. **Reference preview:** Task 43 made the three-tier elevation readable, but the existing checks relied mainly on stored design parameters rather than measuring the generated mesh vertices.
3. **Change:** Store each arch's bearing frame, measure actual arch vertex depth and crown height, and project annular-wall vertices onto their true ellipse normals to verify the full 1.6 m wall thickness.
4. **Result:** Full-build validation now tests generated geometry dimensions directly across all three inner arcade tiers, in addition to the existing ring-count and overlap checks.
5. **Decision:** Actual mesh checks passed for all three tiers: 1.6 m arch depth, 1.6 m wall normal thickness, and 0.30 m crown overlap. Plan, elevation and close-up were visually inspected; the inner bearing geometry is accepted. The wider load-bearing milestone remains open.

## Task 45 — connect radial stair supports to annular galleries
1. **Goal:** Remove vertical gaps between the six radial cavea retaining webs, their eighteen gallery cross-heads and the three annular bearing walls.
2. **Reference preview:** Task 44's isolated support render showed the retaining webs and shoulders near the gallery rings, but their previous elevations left small vertical gaps at the bearing interfaces.
3. **Change:** Raise retaining-web crowns to 0.02 m below the cavea soffit, raise gallery cross-heads by 0.60 m, and validate generated mesh overlap vertically and against the annular wall footprint in plan.
4. **Result:** The full build now checks all six retaining webs and eighteen cross-heads for actual vertical intersections and plan overlap with their corresponding gallery bearing bands.
5. **Decision:** Generated-mesh overlap checks passed in Blender CI and Pages deployed successfully (run `49062297685`). The focused Task 46 view then confirmed both support walls meet the three annular bearing rings through their raised cross-heads.

## Task 46 — add a focused radial support connection view
1. **Goal:** Make the radial retaining-web and gallery cross-head connections visually inspectable at useful scale.
2. **Reference preview:** Task 45 passed mesh-overlap validation and Pages deployment, but the wide isolated support view did not make individual cross-head contacts legible.
3. **Change:** Add a dedicated render isolating one paired radial support lane with all three annular wall bodies; include it in full-profile renders, validation and the Pages preview gallery.
4. **Result:** The next full development build will publish a focused connection study without changing the quick render profile.
5. **Decision:** Accepted: the full Blender validator and Pages deployment passed in run `49063138510`; the focused render visibly confirms the paired support walls meet all three annular rings through the gallery cross-heads.


## Task 47 — close radial vault gallery bearing gaps
1. **Goal:** Ensure the two tiers of radial vault ribs and masonry webs meet the annular gallery bearing lines without unsupported corridor-end gaps.
2. **Reference preview:** The Task 46 cutaway showed the radial vault assembly, but the generated rib width stopped short of the gallery ellipses and each web panel was inset 3% from both ends.
3. **Change:** Extend each rib intrados to the full radial span, extend web panels from 0% to 100% of the gallery-to-gallery span, and add generated-mesh endpoint/reach checks for both vault tiers.
4. **Result:** Run 402 confirms 92 ribs and 92 webs, full radial reach, 0.015 m springing-coordinate checks and analytic cavea-soffit clearance. Source audit finds the web's 0.32 m lower shell may overlap the visible bearing floor by 0.62 m vertically and across its plan footprint; transformed-mesh contact is not yet proven. The spring endpoint itself is 0.30 m below the floor underside and 0.80 m below the wall-body bottom.
5. **Decision:** Not accepted. Do not change the 0.20 m rise or add a floor slab yet; identify the actual intermediate bearing geometry and prove contact with transformed mesh vertices first. QA: `docs/structural-qa/radial-vault-bearing-task47.md`.


## Task 48 — isolate radial vault bearing interfaces

1. **Goal:** Make the radial vault ribs and web panels visually inspectable at the gallery bearing lines.
2. **Reference preview:** The ring-inclusive close-up hid the springing faces; the first ring-free view exposed the selected bay but showed only a very shallow strip.
3. **Change:** Isolate one northern bay across both vault tiers, remove the obscuring bearing-ring sectors from this diagnostic only, and retain the real rib/web meshes.
4. **Result:** Run `49076142017` passed Blender validation and Pages deployment; the focused render was downloaded and inspected.
5. **Decision:** Accepted as a diagnostic. The image reveals a likely section/headroom problem, not proof of an acceptable vault. Task 47 remains open pending Task 49's structural section review.

## Task 49 — measure the radial-vault section and clearance envelope
1. **Goal:** Determine whether the radial vault assembly has a plausible section, real mesh intersections and a defensible corridor-clearance basis.
2. **Reference preview:** Task 48's ring-free render showed a nearly flat vault strip; the source uses a 10.00 m radial span and 0.20 m intrados rise.
3. **Change:** Replace the parameter-only profile with a single-bay mesh-derived section through actual vault, cavea and gallery geometry; correct the camera legend and framing.
4. **Result:** The final inspected section from run `49093590299` shows actual polygon-edge intersections, cavea treads/risers, vault rib/web contours and gallery limits. Labels are now fully visible. Added findings to `docs/structural-qa/radial-vault-section-task49.md`.
5. **Decision:** Not accepted. Runs `49090547359`, `49091618899` and `49093590299` passed Blender and Pages. The section does not establish full 3D bearing contact, a complete load path or usable headroom. The 0.20 m value is the transverse arch rise above an inclined spring line, not the longitudinal passage rise; the cavea soffit check remains a synthetic envelope, and the passage floor/ramp profile is missing. Resolve the circulation layout and walking-surface datum before changing dimensions or accepting Task 47.


## Task 50 — resolve radial passage orientation and floor datum
1. **Goal:** Identify the radial passage's generated walking-surface datum and distinguish it from the transverse vault section.
2. **Reference preview:** Task 49's bay-16 section shows the cavea/vault relationship; historical circulation studies and Soane Museum drawings show radial stair routes meeting annular corridors.
3. **Change:** Tag the 48 surviving radial passage wall segments with their encoded floor datum and source; validate actual wall-base vertices and gallery-level alignment; document the distinct bay-16 and bay-21 locations.
4. **Result:** The wall bases define a continuous parametric ramp profile rising 27.84 m across the cavea span, the earlier normalized-station check reported a 0.04 m offset, later invalidated by Task 51 world-space matching. No floor slab exists. Added the mesh-vertex validator and updated structural QA/roadmap evidence.
5. **Decision:** In progress, not accepted. The datum is a builder assumption, not a measured archaeological floor level. Bay 16 (69.75°) is not the north vomitorium; lane 2 at 90° aligns with bay 21 (92.25°), inside the reserved cavea opening. A separate bay-21 section is required; do not infer its headroom from the bay-16 section or change vault dimensions yet.


## Task 50 — inspect the bay-21 passage section

1. **Goal:** Inspect the actual north lane-2 passage, radial bay-21 vault and adjacent gallery intersections in one longitudinal section.
2. **Reference preview:** The prior run showed a blank plate; the camera was subsequently recentered on the extracted geometry.
3. **Change:** Correct the section projection and framing, then download the full-profile artifact and inspect the rendered mesh intersections.
4. **Result:** Run `49119713464` passed Blender and Pages. The image shows isolated passage-ring fragments, a shallow radial-vault strip, separate gallery intersections and the procedural wall-base datum.
5. **Decision:** Not accepted. Source inspection confirms eight discrete transverse arch rings per lane, each 0.52 m deep, with no continuous longitudinal vault web; the radial bay-21 intrados rise is 0.20 m. Resolve the intended 3D corridor typology and load path before adding a vault web/floor slab or changing dimensions. Task 47 remains open.


## Task 50 — correct radial passage walls and open annular gallery crossings

1. **Goal:** Make the north lane-2 covered passage continuous through the three surviving praecinctio walks.
2. **Reference preview:** Run `49119713464` exposed transverse barriers caused by a mistaken lane frame and annular gallery slabs crossing the passage.
3. **Change:** Align side walls with the radial lane, validate their actual mesh centres/axes, split each praecinctio walk into two returns around a 4.90 m opening, and validate all six gallery returns.
4. **Result:** Run `49135083254` passed Blender validation and Pages deployment. The inspected bay-21 section shows the gallery opening; the focused 3D view shows radial side walls, the continuous barrel web and transverse ribs.
5. **Decision:** Wall orientation and gallery crossings are corrected. Task 50 remains in progress because the floor datum is procedural and no finished walkable surface is established; Task 47 remains open because radial-vault clearance/load-path acceptance is pending.


## Task 51 — measure stair, passage ramp and gallery transitions

1. **Goal:** Compare the north lane-2 passage datum with actual stair treads, vault intrados and the three annular gallery landings at matching world-space positions.
2. **Reference preview:** Run `49145520403` produced the mesh-derived measurement file and the bay-21 section/3D interface renders; the section still showed separated passage, gallery and radial-vault contours.
3. **Change:** Match 35 stair treads by world-space Y, sample actual intrados vertices over each tread width, measure both neighboring treads at gallery transitions, remove the invalid shared-normalized-`t` gallery assertion, and expose the measured values in the build report.
4. **Result:** Stair top minus passage datum ranges from -2.642 m to +1.541 m; tread-to-intrados clearance ranges from 1.952 m to 6.302 m. Gallery-minus-passage offsets at rows 12/24/36 are +1.095 m, -0.382 m and -1.858 m. QA findings and roadmap updated.
5. **Decision:** Diagnostic only, not accepted. The passage ramp, stair flight and gallery elevations are not reconciled; the wall-base profile remains procedural and is not an archaeological floor survey. Do not move stairs or add a floor slab until a defensible shared circulation profile is established. Task 47 remains open.


## Task 53 — validate and seat inner arcade bearing contact
1. **Goal:** Prove each complete pier footprint is supported by its visible annular floor and both adjacent arch springing faces bear on the shared pier.
2. **Reference preview:** Run 395 exposed a 0.0242 m radial overrun at level 2, pier 01; the initial endpoint validator also selected the wrong arch-mesh endpoint.
3. **Change:** Correct the endpoint mapping, then widen actual pier radial bearing depth to 1.74 m and the visible annular floor to 3.10 m; retain arch span, 1.60 m arch depth, bay spacing and spring elevations.
4. **Result:** Run 402 passed the full Blender build, transformed mesh-footprint and springing-contact checks, preview generation and development Pages deployment. The inspected close-up shows the piers seated on the visible bearing floor and the arches landing on their shared pier heads. The exported GLB contains 21 meshes/primitives (18.59 MB); the source blend is 4.20 MB.
5. **Decision:** Accepted for the generated geometry and current render evidence. This verifies the procedural reconstruction, not an archaeological measured survey; keep the wider circulation/load-path reconciliation (Task 47/55) separate.

## Task 54 — close the inner arcade crown-to-wall bearing gaps
1. **Goal:** Make the inner ambulacrum arches visibly and physically read as masonry supporting the continuous annular wall, rather than isolated arches beneath it.
2. **Reference preview:** Run 396 passed all geometry checks and Pages deployment, but its inspected close-up still showed narrow, dark gaps around the shallow spandrel blocks at the wall interface.
3. **Change:** Increase each bay spandrel's actual radial depth from 1.28 m to 1.90 m, giving 0.15 m overlap beyond each face of the 1.60 m annular wall; add generated-mesh checks for depth and vertical crossing of the wall bearing plane.
4. **Result:** The first build exposed a validator coordinate-space bug: local cube vertex Z was compared with a world-space wall datum. The check now transforms spandrel vertices into world space before testing the real vertical overlap.
5. **Decision:** Pending visual proof that all three levels read as continuous supported arcades and successful Pages deployment. Preserve arch spans, pier positions, annular wall alignment and the southern collapse.


## Task 55 — unify radial passage, stair and gallery elevations
1. **Goal:** Remove the measured elevation mismatch between the north radial passage, cavea stair pitch and three annular gallery landings.
2. **Reference preview:** Task 51 measured gallery-to-passage offsets of +1.095 m, -0.382 m and -1.858 m at rows 12, 24 and 36.
3. **Change:** Map passage stations onto the cavea's actual radial interval and derive the passage floor from the shared 48-row, 0.58 m rise profile; apply it to walls, transverse rings and continuous vault webs.
4. **Result:** Added transformed wall-base and exact gallery-landing checks while preserving vault rise, passage width, stair geometry and southern collapse.
5. **Decision:** Accepted as a coordinated procedural circulation datum: all three gallery offsets are 0.000 m and measured stair-to-intrados clearance is 3.562–3.899 m. No walkable floor slab is implied; this is not a surveyed archaeological elevation.


## Task 56 — repair the lane-2 longitudinal section diagnostic
1. **Goal:** Make the generated passage/stair longitudinal section show the actual mesh intersections instead of an empty plate.
2. **Reference preview:** Run 399 produced the annotation text but no plotted geometry in `colosseum-lane2-longitudinal-section.png`.
3. **Change:** Correct passage-vault, stair-tread and wall-base curves onto the X=0 YZ cut plane, and derive camera centering from the actual Y-axis bounds rather than the now-constant X coordinate; add plane and extent assertions.
4. **Result:** Run 402 passed the full Blender build, geometry validation, preview generation and development Pages deployment. The inspected section now visibly plots the actual passage-vault intersections, stair-tread edges and generated wall-base datum with correct YZ framing.
5. **Decision:** Accepted as a diagnostic repair only. The section verifies the generated geometry profile; it does not establish an archaeological floor slab or alter monument geometry.


## Task 57 — expose the three-ring radial-vault junction

1. **Goal:** Verify that corresponding arches on all three annular ring walls physically join the radial-vault ribs.
2. **Reference preview:** Focused three-ring junction view, showing both radial-vault tiers and the matching bay-16 arcade arches at all three levels.
3. **What I'll change:** Measure actual transformed rib-end vertices against the corresponding ring-wall arch crowns; expose both tiers and all three ring levels in one diagnostic render.
4. **Result:** Added per-junction mesh measurements and expanded the bearing-interface preview. The existing web-to-floor overlap check remains separate and cannot stand in for arch continuity.
5. **Decision:** **Diagnostic only; not accepted.** Await Run 407 measurements and visual inspection before changing the radial-vault geometry. Preserve the southern collapse.


## Task 59 — form a double-curved radial-vault intrados

1. **Goal:** Replace roof-like web infill with a continuous vaulted underside between Ring 1, Ring 2 and Ring 3 throughout the full oval.
2. **Reference preview:** Northern underside inspection across two adjacent bays and both radial-vault tiers, viewed from inside the ambulatory.
3. **What changed:** Increased web sampling; added radial arching blended to the rib boundaries while retaining the cross-bay arch; redirected the bearing render to an underside inspection.
4. **Result:** Pending Blender build, geometry validation and visual inspection of the generated underside render.
5. **Decision:** **Not accepted yet.** Keep the complete 360-degree system; apply heavier southern damage only after the intact vault is visually verified.


## Task 60 — repair vault inspection render syntax

1. **Goal:** Restore the Blender build so the double-curved vault can be validated and inspected.
2. **Reference preview:** The Task 59 northern underside inspection across two bays and both radial-vault tiers.
3. **What changed:** Removed the duplicated `for` clause from the visibility-restore loop after the first inspection render.
4. **Result:** Python syntax is corrected; Blender geometry validation and Pages deployment are pending the new workflow run.
5. **Decision:** **Not accepted yet.** Inspect the generated underside render and structural checks before accepting the vault.


## Task 61 — align bearing validation with the double-curved web grid

1. **Goal:** Validate the actual lower and upper springing rows of the double-curved vault web.
2. **Reference preview:** Run 433 failed Task 47 with a false 5.80107 m overlap at tier 1, bay 01.
3. **What changed:** Updated the bearing sampler from the former 12×4 grid to the generated 24×16 grid and moved the upper-end sample from row 12 (the crown) to row 24 (the bearing).
4. **Result:** The validator now samples the actual generated endpoint rows and angular vertices; a new full Blender build and visual inspection are pending.
5. **Decision:** **Not accepted yet.** Keep the geometric overlap limits unchanged; accept only after Blender validation, underside inspection and Pages deployment.


## Task 62 — align web-to-rib seam validation with the 24 × 16 mesh

1. **Goal:** Measure every generated web boundary against its neighbouring radial-rib intrados.
2. **Reference preview:** Run 434 reached geometry validation, then reported a 0.53218 m seam gap because Task 58 still sampled the old 12 × 4 grid.
3. **What changed:** Updated Task 58 to sample angular boundaries 0 and 16, all 25 radial vertices, and the correct 25-vertex row stride.
4. **Result:** The seam validator now follows the generated 24 × 16 mesh layout; full Blender validation and visual inspection remain pending.
5. **Decision:** **Not accepted yet.** Keep the 0.015 m seam tolerance unchanged and require successful full-build validation plus underside render inspection.


## Task 63 — raise northern seating above the fixed radial vaults

1. **Goal:** Restore the correct vertical order: radial vaults below, surviving northern seating above.
2. **Reference preview:** Run 435 passed Blender validation and Pages deployment, but the northern seating still visually occupied the vault zone.
3. **What changed:** Raised northern seat treads and risers by 3.0 m, lifted the north retaining-wall crown to meet them, and left radial vaults, ring arches and gallery bearing datums unchanged.
4. **Result:** Added transformed-mesh clearance checks between sampled northern vault-web vertices and the seating soffit; awaiting CI and render inspection.
5. **Decision:** **Not accepted yet.** Accept only after the northern section visibly shows seating above intact vaults and both build validation and Pages deployment pass.

### Task 64 — connect northern seating to fixed radial-vault extrados
- Build mesh-conforming masonry haunches over the surviving northern radial-vault webs, with lower faces following the actual extrados and upper faces following the raised seating soffit.
- Keep the radial-vault geometry and elevations unchanged; overlap the web extrados and seating underside by 0.04 m to establish continuous physical contact.
- Leave southern collapsed sectors and the radial vomitorium openings clear; generate support only in surviving northern bays.
- Validate transformed support vertices against the source web extrados and seating soffit, and expose the panel/contact counts in the build report.
- Status: implementation committed; pending full Blender validation, focused northern section inspection and development Pages deployment.



## Task 65 — raise the inner ring wall crowns on both sides
1. **Goal:** Make the inner annular ring walls clearly visible above the seating on both the northern and southern sides.
2. **Reference preview:** The raised northern seating visually obscures the existing inner ring wall crowns, while the radial-vault arches must retain their current elevations.
3. **What changed:** Raised all three full-circumference inner ring wall crowns by 1.40 m and extended their 48 radial masonry returns to match.
4. **Result:** Added transformed-mesh checks for all three wall crowns and every radial return; radial-vault ribs, webs, arches and springings remain unchanged.
5. **Decision:** Pending full Blender validation, visual inspection and development Pages deployment.


## Task 66 — stack the inner ring arcades and radial vaults
1. **Goal:** Create a continuous stepped load-bearing structure with one storey at Ring 1, two at Ring 2 and three at Ring 3.
2. **Reference preview:** The Colosseum structural references show radial vaults tied into annular walls and piers; the current model arranged its three arcade levels along the seating slope without the requested vertical stacking.
3. **What changed:** Added complete upper arcade courses at Rings 2 and 3, a second Ring 2-to-Ring 3 radial-vault course, and raised all inner wall crowns to a 2.00 m total increase.
4. **Result:** Added transformed-mesh checks for every duplicated component and physical overlap checks between upper piers and the wall course below.
5. **Decision:** Pending full Blender build, render inspection and development Pages deployment.


## Task 67 — start the inner ring stack at the bottom
1. **Goal:** Make all three concentric ring walls rise from one common bottom datum instead of beginning at their former mid-slope elevations.
2. **Reference preview:** The previous stack duplicated the original Ring 2 and Ring 3 assemblies upward, leaving their lowest courses suspended above the podium.
3. **What changed:** Lowered Ring 2 by one story and Ring 3 by two stories; kept radial-vault geometry at its generated common first-storey bearing datum before rebuilding upper stories.
4. **Result:** Added transformed-mesh checks for the three lowest annular bearing floors and their shared base elevation.
5. **Decision:** Pending full Blender validation, section/render inspection and development Pages deployment.


## Task 68 — Validate ground-up arcade arch elevations in world space

1. **Goal:** Keep the three inner ring arcades on a common ground-up datum without weakening the actual arch-to-wall bearing check.
2. **Reference preview:** Failed full build run 49260655193; the ring normalization and story duplication completed, then the arch-crown validator failed.
3. **What changed:** Corrected the arch-crown validator to measure transformed world-space vertices, matching the world-space metadata shifted with each ring.
4. **Result:** Committed as a targeted validation correction; a fresh full Blender build must confirm the next structural checks and produce review renders.
5. **Decision:** **Not accepted yet.** Do not mark the ground-up stack complete until CI passes and the actual section/top renders show all three bases and their stacked radial vaults.


## Task 69 — Align radial vault tiers to the shared ground-up datum
1. **Goal:** Keep both radial-vault tiers structurally connected to the three inner rings after the common-base reconstruction.
2. **Reference preview:** The established radial-vault section and annular arcade references; both tiers must bear on the first-storey ring course.
3. **What changed:** Generated Ring 1–2 and Ring 2–3 vault spans at the same first-storey datum and removed the incorrect one-storey downward translation.
4. **Result:** Vault springings now align with the shared ground-up arcade datum instead of being displaced below Ring 1.
5. **Decision:** Rebuild and inspect the section and cutaway before accepting the stacked vault geometry.


## Task 70 — Match radial-vault web checks to normalized bearing floors
1. **Goal:** Validate the actual web-to-bearing overlap after lowering Ring 2 and Ring 3 to the shared ground-up datum.
2. **Reference preview:** Full build run 49261171390 completed normalization and story duplication, then the Task 47 endpoint check selected an unshifted fallback bearing ring because its floor lookup required an exact 0.015 m top-face match.
3. **What changed:** Select the nearest transformed annular bearing floor within a bounded 0.15 m datum tolerance; use the tier bearing ring only when its transformed elevation also matches the expected row.
4. **Result:** Preserves the strict 0.02–0.10 m physical overlap assertion while preventing a stale-elevation fallback from producing a false 6.86 m gap.
5. **Decision:** Pending a fresh full Blender build and visual inspection; do not accept the stack until both pass.


## Task 71 — Separate radial position from shared vault elevation
1. **Goal:** Connect Ring 1–2 and Ring 2–3 with real radial spans while keeping all three ring walls on the same ground-up base and common first-storey gallery elevation.
2. **Reference preview:** Run 49305348488 failed at vault construction because setting all radial row coordinates to 12 collapsed each inner-to-outer span to zero; the earlier row-based Z formula also incorrectly coupled radius and height.
3. **What changed:** Restored distinct radial rows (12, 24, 36), assigned both vault tiers the same normalized gallery elevation, retained the 0.74 m bearing-ring depth after the first test measured 0.188 m with an over-deepened course; the corrected course targets the validated overlap band, and rewrote Task 47 to test those actual bearing courses instead of podium foundation floors.
4. **Result:** The radial vaults retain their true concentric spans and now have explicit transformed-mesh bearing checks at both web ends; the required 0.02–0.10 m overlap remains enforced.
5. **Decision:** Pending a fresh full Blender build and visual inspection of the ground-up ring stack and both radial-vault connections.


## Task 72 — Align the three lowest ring bearing floors
1. **Goal:** Ensure the first bearing floor of Ring 1, Ring 2 and Ring 3 begins at exactly one shared ground-up elevation.
2. **Reference preview:** Full build run 49306679678 completed geometry generation and the radial-vault interface checks, then found a 0.04 m difference between Ring 1's 1.80 m floor and the normalized Ring 2/Ring 3 floors at 1.84 m.
3. **What changed:** Raised only Ring 1's lowest annular bearing floor to 1.84 m and synchronized the scene datum and validator expectation; the ring walls and vault geometry remain unchanged.
4. **Result:** The three base-floor top faces now target the same 1.84 m podium datum, with the validator still requiring less than 0.015 m spread.
5. **Decision:** Pending a fresh full Blender build and visual inspection of the complete ground-up stack.


## Task 73 — Show the complete 1/2/3-storey ring stack in elevation
1. **Goal:** Make the visual review render expose the complete vertical stack of the three inner ring walls.
2. **Reference preview:** Run 49307187841 passed geometry validation, but its isolated inner-bearing elevation hid all objects named `Stacked arcade |`, showing only the original first-storey assemblies.
3. **What changed:** Updated the elevation render visibility to include both original `Ambulacrum |` meshes and all duplicated `Stacked arcade |` meshes; geometry is unchanged.
4. **Result:** The next elevation preview will show Ring 1's single storey, Ring 2's two storeys and Ring 3's three storeys together from the shared base.
5. **Decision:** Pending the next full build and visual inspection of the corrected elevation alongside the radial-vault interface render.


## Task 74 — Clear inner arcade doorways and bridge ring landings
1. **Goal:** Keep the inner arcade arch openings visibly clear, provide flat bearing landings between connected ring doorways, and widen both radial gaps.
2. **Reference preview:** Run 49316498080 passed and deployed, but its actual elevation/close-up showed the spandrel infill descending 0.59 m below the tangential arch crown; the wall-body clearance check had missed this separate obstruction.
3. **What changed:** Raised each spandrel's lower face to only 0.04 m below the measured arch crown and retained 0.12 m overlap into the annular wall; added a mesh-space assertion against doorway intrusion. The three landings and 1.25 m-per-side ring spacing change remain.
4. **Result:** The previous render is rejected as visually incorrect despite CI passing; the spandrel mesh now has a targeted correction and a stricter geometry gate. Preserve the 1/2/3-storey stack and southern collapse.
5. **Decision:** Await a fresh full Blender build and inspect the new elevation/close-up; Task 74 remains open until the arch doorways are visibly unobstructed.


## Task 75 — Stack complete arcade courses above the previous wall crown
1. **Goal:** Stack each complete ring-wall course—including its annular wall, inner arches, piers, radial vault ribs and webs—on the bearing crown of the course below, without the lower wall cutting through the next story's arch openings.
2. **Reference preview:** The inspected Task 74 elevation showed the exact defect: the 6.96 m cavea-row interval was reused as the vertical stack pitch even though each arcade course rises 10.81 m from its 1.84 m bearing floor to its 12.65 m wall crown. The next story therefore began 3.85 m inside the previous wall.
3. **What changed:** Kept the 6.96 m offset only for normalizing the original Ring 2/Ring 3 source geometry to the common ground datum; introduced a separate 10.81 m structural stack pitch for upper arcades, the upper Ring 2–3 radial-vault course and the upper annular landing.
4. **Result:** Added mesh-space checks requiring upper piers to overlap the lower wall crown by only 0.10–0.50 m and upper arch springings to sit more than 2.0 m above that crown; updated platform elevation checks to the true stack pitch.
5. **Decision:** Await full Blender CI and inspect elevation, radial-vault interface and close-up renders; accept only when each upper arch doorway is visibly clear and all ring/vault courses meet at their bearing crowns. Keep main untouched and preserve the southern collapse.


## Task 76 — Prove the stacked arcade bearing junction in a focused render
1. **Goal:** Make the lower wall crown, upper pier bearing and upper arch springing readable in one close-up render.
2. **Reference preview:** Task 75 run 49325962668 passed and deployed, but the existing close-up was framed around empty space and showed only the lower arcade course; it did not prove the upper-story junction.
3. **What changed:** Replaced the old crop with an isolated Ring 2 bay-20 study; the first attempt failed because the selection prefix omitted the space before `bay`.
4. **Result:** The close-up selection has been corrected to match the actual object names; the next full preview must still prove the bearing junction visually.
5. **Decision:** Keep Task 76 open until the corrected close-up is inspected; preserve the 1/2/3-storey layout, common base datum, radial vaults and southern collapse. Keep main untouched.

## Task 77 — Reduce the cavea seating slope
1. **Goal:** Make the 48-row seating profile safer and more plausible without distorting the Colosseum's overall historic footprint.
2. **Reference preview:** The existing 0.58 m rise over an approximately 0.83 m radial tread run produced a nominal slope of about 35 degrees, making the seating look uncomfortably steep.
3. **What changed:** Reduced the per-row rise to 0.42 m, lowering the total 48-row rise from 27.84 m to 20.16 m and the nominal slope to about 27 degrees; recalculated the 12-row normalization interval and complete arcade-course bearing pitch from the revised profile.
4. **Result:** All generated seating, stairs, gallery levels, retaining profiles and vault-to-seat checks derive from the shared rise parameter; the outer footprint and southern collapse remain unchanged. Also corrected the focused bearing render's bay-name selection.
5. **Decision:** Run the full Blender validation and inspect seating cross-section, top, three-quarter, elevation and vault-interface renders before accepting the redesign. Keep main untouched.

## Task 78 — Restore independent inner-ring arcade story pitch
1. **Goal:** Keep the gentler cavea profile without compressing the inner-ring arcade stories or obstructing upper arch openings.
2. **Reference preview:** Task 77 run 49339087053 built the geometry but failed validation because the revised 8.89 m pitch lowered upper arch springings into the lower wall-crown clearance zone.
3. **What changed:** Restored the independently measured 10.81 m complete arcade-course pitch; retained the 0.42 m cavea row rise and its 5.04 m source-normalization interval.
4. **Result:** Seating slope and ring-story bearing geometry are now independent parameters; the strict mesh-space arch-clearance validator remains enabled.
5. **Decision:** Re-run full Blender CI, then inspect the seating profile, stacked arcade elevation, bearing close-up and radial-vault interfaces before acceptance. Keep main untouched and preserve the southern collapse.

## Task 79 — Repair the active arcade pitch configuration
1. **Goal:** Restore the inner-ring story pitch as an active build parameter while retaining the gentler seating profile.
2. **Reference preview:** Task 78 run 49341223131 failed during stacked-story construction with `KeyError: 'inner_ring_stack_pitch_m'`; the parameter line had accidentally been swallowed by literal escaped newline characters in a Python comment.
3. **What changed:** Replaced the escaped newline sequences with real source lines so the 10.81 m pitch assignment is executable Python again.
4. **Result:** The 0.42 m seating rise and 5.04 m normalization interval remain unchanged; no validator was removed or weakened.
5. **Decision:** Re-run Blender CI and inspect all required renders and geometry reports before accepting the seating or arcade changes. Keep main untouched and preserve the southern collapse.

## Task 80 — Align stacked arcade piers to the actual wall crown
1. **Goal:** Make upper arcade piers bear directly on the lower annular wall crown while keeping the arch openings clear.
2. **Reference preview:** Task 79 run 49343072021 reached geometry validation but measured an invalid upper-pier overlap; 10.81 m made the piers float above the crown, while 8.89 m lowered the upper arch springing below the required clearance.
3. **What changed:** Derived the pitch from the actual lower wall crown (10.73 m) to the normalized upper pier base (1.54 m), producing a 9.19 m story pitch for the 0.42 m seating profile.
4. **Result:** Expected pier-base/crown joint is coincident; expected arch springing clearance is approximately 2.09 m; the strict 0.10–0.50 m overlap and greater-than-2.0 m arch-clearance checks remain enabled.
5. **Decision:** Run full Blender validation and inspect the seating, inner-ring elevation, bearing junction and both radial-vault tiers before acceptance. Keep main untouched and preserve the southern collapse.


## Task 81 — Seat upper arcade courses without blocking the arches
1. **Goal:** Correct the upper pier-to-wall bearing joint while preserving clear doorways and the gentler 0.42 m seating rise.
2. **Reference preview:** Task 80's 9.19 m pitch placed pier bases exactly at the 10.73 m wall crown, but the validator requires a shallow 0.10–0.50 m bearing overlap; the earlier 8.89 m pitch left only 1.79 m of arch-spring clearance.
3. **What changed:** Set the course pitch to 8.89 m for a 0.30 m pier bearing overlap; raised arcade arch springings and wall soffits together by 0.25 m so the opening clearance remains above 2.0 m.
4. **Result:** Geometry now targets a 10.43 m upper-pier base on the 10.73 m wall crown and approximately 2.04 m arch-spring clearance; all strict validators remain active.
5. **Decision:** Run Blender CI and inspect the actual inner-ring elevation, close-up bearing junction, radial-vault tiers and seating profile before acceptance. Keep main untouched and preserve the southern collapse.


## Task 82 — Soften seating pitch while preserving arcade elevations
1. **Goal:** Make the 48-row cavea safer and less visually precipitous without enlarging the historic footprint or disturbing the inner-ring structure.
2. **Reference preview:** The inspected radial section showed a 0.42 m rise over approximately 0.83 m per row, a nominal slope of about 27 degrees.
3. **What changed:** Reduced seating rise to 0.34 m per row (16.32 m total; approximately 22 degrees) and separated the 0.42 m inner-gallery/vault elevation interval from the cavea seating pitch; corrected the focused Ring 2 close-up selection prefix.
4. **Result:** Arena and outer-shell dimensions remain unchanged; the independent 8.89 m arcade-course pitch, 5.04 m source normalization, radial-vault elevations and strict bearing/doorway validators are retained.
5. **Decision:** Pending full Blender validation and visual inspection of the seating section, top/three-quarter views, stacked arcade elevation, bearing close-up and radial-vault interfaces. Keep main untouched and preserve the southern collapse.


## Task 83 — Restore arcade pier-to-floor alignment after cavea slope reduction
1. **Goal:** Keep the gentler 0.34 m cavea seating rise while ensuring inner arcade piers physically overlap their visible bearing floors.
2. **Reference preview:** Run 49350401128 generated geometry but failed the strict bearing-floor overlap assertion; pier bases still followed the cavea rise while gallery floors followed the independent 0.42 m gallery interval.
3. **What changed:** Updated arcade gallery elevations, pier base datums, stair-to-gallery checks and shared gallery reference calculations to use the independent inner-gallery rise.
4. **Result:** Seating geometry remains at 0.34 m per row; arcade piers and visible annular floors now share the 0.42 m structural datum. No validator was relaxed.
5. **Decision:** Re-run full Blender validation and inspect seating, arcade elevation, bearing junctions and radial-vault interfaces before acceptance. Keep main untouched and preserve the southern collapse.


## Task 83 — Keep vomitorium passages aligned with gallery landings
1. **Goal:** Preserve the gentler 0.34 m cavea seating rise without disconnecting access passages from the fixed inner-gallery landings.
2. **Reference preview:** Task 82 passed the arcade pier-to-bearing-floor checks, then validation exposed a 0.96 m mismatch where the passage profile still followed the seating rise instead of the 0.42 m gallery datum.
3. **What changed:** Updated the passage-floor elevation profile to use the independent inner-gallery rise; seating treads continue to use the reduced cavea rise.
4. **Result:** The passage at the row-12 landing now targets the same elevation as the ambulacrum gallery; all geometry checks remain enabled.
5. **Decision:** Re-run the full Blender build and inspect seating, passage/gallery junctions, stacked arcades, bearing close-up and radial-vault interfaces before acceptance. Keep main untouched and preserve the southern collapse.


## Task 84 — Embed first-storey arcade piers into the podium bearing floor
1. **Goal:** Fix the first-storey ambulacrum pier/floor mismatch without changing the reduced seating slope or the independent gallery elevations.
2. **Reference preview:** Run 49350401128 failed validation because level-1 pier bases were at 1.80 m while the visible bearing floor top was at 1.84 m, giving only 0.04 m embedment against the required 0.24 m minimum.
3. **What changed:** Derive every arcade pier base from its own visible bearing-floor top minus 0.30 m; level 1 now follows the same floor-relative rule as levels 2 and 3.
4. **Result:** The first-storey pier base now targets 1.54 m within the 0.78–1.84 m podium bearing slab; seating remains at 0.34 m per row and no validator is weakened.
5. **Decision:** Re-run full Blender validation, then inspect the seating, arcade elevation, bearing junctions and radial-vault interfaces. Keep main untouched and preserve the southern collapse.


## Task 85 — Restore retaining-web contact at gallery cross-heads
1. **Goal:** Restore a real masonry overlap between the radial cavea retaining webs and the three gallery cross-heads after reducing the seating slope.
2. **Reference preview:** Run 49353990285 passed the ambulacrum pier/floor checks, then failed because the 1.0 m-high cross-head began above the lower retaining-web crown at the fixed gallery datum.
3. **What changed:** Increased cross-head depth from 1.0 m to 1.4 m, extending the masonry downward into the sloping retaining web while retaining the gallery-centred bearing position.
4. **Result:** The cross-head now targets 0.20 m more vertical engagement with the retaining web; the original overlap assertion remains strict.
5. **Decision:** Re-run full Blender validation and inspect the seating, gallery supports, arcade bearing junctions and radial-vault interfaces. Keep main untouched and preserve the southern collapse.


## Task 86 — Fit gallery cross-heads to the retaining-web profile
1. **Goal:** Ensure every gallery cross-head physically engages its radial retaining web at all three gallery rows.
2. **Reference preview:** Run 49354984209 passed pier/floor validation but failed cross-head/web overlap because a fixed 1.4 m block still missed the web at upper gallery levels.
3. **What changed:** Calculate each cross-head underside from the retaining-web crown at its exact row, extend it 0.20 m below that crown, and keep its upper bearing face at gallery_z + 0.25 m.
4. **Result:** Cross-head depth now follows the difference between the gentler cavea profile and the independent gallery datum; the strict mesh-space overlap and annular bearing validators remain unchanged.
5. **Decision:** Re-run full Blender validation and inspect support junctions, stacked arcade elevation, seating section and both radial-vault tiers before acceptance. Keep main untouched and preserve the southern collapse.


## Task 87 — Remove the arbitrary cross-head depth cutoff
1. **Goal:** Let gallery cross-head dimensions follow their actual retaining-web/gallery elevation difference at each lane and row.
2. **Reference preview:** Run 49355984811 stopped during support generation at the new fixed 0.50 m minimum-depth guard, before the mesh-space validators could assess the generated junctions.
3. **What changed:** Replaced the arbitrary 0.50 m cutoff with a positive-extent check; the cross-head underside still derives from the retaining-web crown and the top remains above the gallery datum.
4. **Result:** Structurally valid variable-depth cross-heads can proceed to the unchanged retaining-web overlap and annular bearing checks; inverted geometry still fails immediately.
5. **Decision:** Re-run the full Blender build and inspect the actual support junctions and all required renders; do not accept until validation and visual review pass. Keep main untouched and preserve the southern collapse.


## Task 88 — Align northern gallery and retaining-web datums
1. **Goal:** Keep northern gallery cross-heads vertically valid while preserving their contact with the raised northern retaining web.
2. **Reference preview:** Run 49356434974 failed at support generation because the northern web included the 3.0 m seating lift but its gallery bearing datum did not.
3. **What changed:** Apply the same north-lane lift to gallery_z and web_crown_z before deriving each cross-head's bottom and top; leave southern/eastern/western lanes unchanged.
4. **Result:** The north-lane cross-head height is now derived from two elevations in the same raised datum; positive-extent and downstream bearing/contact validators remain enabled.
5. **Decision:** Run full Blender validation and inspect actual support and vault renders before acceptance. Keep main untouched and preserve the southern collapse.


## Task 89 — Measure northern gallery cross-head engagement
1. **Goal:** Turn the Task 88 northern datum correction into explicit, measurable regression checks rather than relying only on a successful build.
2. **Reference preview:** Task 88 run 49361641730 passed Blender validation and Pages publishing, but its report did not expose cross-head-to-web or cross-head-to-wall overlap measurements.
3. **What changed:** Validate the expected lane-specific gallery elevation on all 18 cross-heads, require all six lane-2 heads to include the 3.0 m lift, and record minimum mesh-space vertical engagement with retaining webs and annular walls.
4. **Result:** The build report now exposes cross-head count, north-lane count, maximum datum error, and minimum web/wall overlap; existing strict footprint and contact checks remain in force.
5. **Decision:** Run the full Blender build and inspect the generated metrics and support renders before acceptance. Keep main untouched, do not scale the overall structure, and preserve the southern collapse.


## Task 90 — Expand the complete radial footprint for the seating slope
1. **Goal:** Give the 48-row cavea more radial depth while preserving its 0.34 m rise per row and the existing arena datum.
2. **Reference preview:** Task 89 retained a 40 m cavea run and approximately 22.2° nominal slope; the radial audit found the outer shell, second arcade and connector bearings included fixed radii that also needed coordinated movement.
3. **What changed:** Extend the outer ellipse by 5 m per side (94 × 78 m to 99 × 83 m), producing a 45 m seating run, 0.9375 m tread run per row and approximately 19.93° slope; derive the second arcade, southern inner wall and northern connector bearing ellipses from the expanded outer datum.
4. **Result:** Cavea, outer façade, podium, second arcade, connector bearings, buttresses and southern ruin features now follow the expanded radial registers; strict geometry checks remain enabled and the build report records the new dimensions.
5. **Decision:** Run full Blender validation, inspect overall/top/seating-section and inner-ring/vault renders, then verify development Pages. Preserve the arena dimensions, stacked inner rings, historic buttresses and southern collapse; do not uniformly scale vertical dimensions.


## Task 91 — Correct cavea tread boundaries and validate every seating row
1. **Goal:** Remove unintended overlap between adjacent seating treads while preserving the 48-row cavea, its approximately 20° slope and the expanded radial footprint.
2. **Reference preview:** Task 90 used a 1.018 radial multiplier for each tread's outer edge; at the outer rows this extended each seat beyond the next row's start radius.
3. **What changed:** Bound each tread between its own ellipse and the next row's ellipse; attach row/radius metadata and select tread fragments by that explicit metadata rather than ambiguous object-name parsing.
4. **Result:** First CI reached geometry validation but exposed a selector bug: the riser exclusion searched for the wrong name substring. The selector now includes only objects carrying tread metadata; geometry checks remain strict.
5. **Decision:** Re-run full Blender CI, verify all 48 rows and inspect seating/profile/support renders before acceptance. Keep the seating slope, vaults, inner rings, buttresses and southern ruin unchanged; keep main untouched.


## Task 92 — Render the actual cavea masonry profile
1. **Goal:** Make the 48-row seating slope legible in a dedicated north-side profile without changing validated dimensions or architecture.
2. **Reference preview:** The first corrected camera run passed Blender validation and Pages deployment, but its actual image still showed the retaining web obscuring the tread/riser silhouette.
3. **What changed:** Keep the profile render limited to generated cavea tread and riser meshes, hide the retaining web and gallery masses from this diagnostic view, and tighten the orthographic framing. The separate stair-support connection render remains the proof of support engagement.
4. **Result:** The +X camera correction fixed the edge-on orientation but did not solve occlusion; artifact review caught that before acceptance. The clean-profile selection is now committed for a fresh build.
5. **Decision:** Re-run full Blender CI and inspect the isolated seating profile alongside the separate support-connection, top, three-quarter and cutaway views. Preserve all seating dimensions, inner rings, radial vaults, historic buttresses and southern collapse; keep main untouched.


## Task 93 — Isolate and enlarge the cavea seating profile
1. **Goal:** Render one clean north-east seating quadrant at readable scale so the actual 48-row tread/riser slope can be judged before any further structural expansion.
2. **Reference preview:** Run #484 exposed a bad sector-name selector; run #485 (49405388605) supplied the corrected profile and full review set.
3. **What changed:** Matched the generated ` sector 1 ` object names, removed the redundant centroid filter, and retained the 52 m orthographic frame with support engagement in a separate render.
4. **Result:** Run #485 passed Blender validation and development Pages. Visual review confirms the full rising 48-row seating profile, annular top plan, support junction, three-quarter massing and cutaway; no seating geometry changed.
5. **Decision:** **Task 93 visually accepted. Do not expand the footprint again yet.** The 45 m radial run, 16.32 m rise and 19.934° nominal slope are adequate for the current profile. Next inspect and improve the complete cavea-to-vault/gallery load path, not the overall scale. Keep main untouched.

## Task 94 — Verify the complete cavea structural load path
1. **Goal:** Show the seating masonry, paired retaining webs, gallery cross-heads, radial-vault tiers and inner-ring arches together in one readable structural section.
2. **Reference preview:** Task 93 run #485 passed and established a legible 48-row seating profile, but its isolated profile and separate support/vault images did not show the complete load path in one view.
3. **What changed:** Added a diagnostic render using actual generated meshes from the north-east cavea quadrant, north lane-2 retaining webs and six cross-heads, both radial-vault tiers at bays 20–21, matching ring arches and gallery returns; added strict selection-count checks and report metrics, plus the preview gallery entry. Registered this diagnostic as render pass 20 in the full-preview pass filter and expected-render set after CI exposed the omission.
4. **Result:** Initial CI showed Blender skipped pass 20 because the full-preview filter and Blender-side expected file set stopped at pass 19. Both registrations are now corrected on development; no structural geometry or dimensions changed. Fresh Blender build, Pages deployment and actual image inspection are pending.
5. **Decision:** Keep geometry unchanged; remove the unreachable checksum-mirror fallback and bound download/checksum retries so infrastructure failures fail fast. Re-run the full build and inspect the combined render before acceptance. Keep main untouched.


## Task 95 — Seat the cavea's first course on the podium datum
1. **Goal:** Correct the seating base so the first tread and riser course bears on the shared podium floor instead of starting below it.
2. **Reference preview:** The 48-row profile uses a 0.34 m rise over a 0.9375 m run; the first tread soffit was 0.30 m below the 1.84 m podium datum.
3. **What changed:** Raised the tread register by 0.30 m, clamped the first riser foot, aligned stairs/galleries/support calculations, and recorded the same north lift on tread and riser metadata.
4. **Result:** Run #493 passed Blender validation and Pages. Artifact metrics confirm 4 first-row treads and 4 risers, with 0.000 m maximum bearing error for both; 48 rows, 0.26 m tread thickness, 0.34 m rise, 0.9375 m run and 19.934° slope remain. Visual inspection found the profile and combined load-path renders too dark/flattened to prove the support junction; all expected support, cross-head, vault and arch meshes are present.
5. **Decision:** **Numerical bearing correction passed; Task 95 is not visually accepted.** Improve diagnostic lighting/framing and clearly expose the seating-to-retaining-web/gallery/vault connection before acceptance. Preserve geometry unless that review reveals a real defect; keep main untouched.

## Task 96 — Improve cavea diagnostic lighting and junction framing
1. **Goal:** Make the 48-row seating profile and cavea-to-retaining-web/gallery/radial-vault load path readable in the actual preview renders.
2. **Reference preview:** Task 95 passed the 1.84 m podium bearing checks, but the profile and combined load-path plates were too dark and visually compressed to verify the support junction.
3. **What changed:** Added temporary local area fills and a modest exposure/world-strength lift only around the two seating diagnostics; shifted the combined load-path camera slightly off-axis. Restored the original world/exposure and removed temporary lights after rendering.
4. **Result:** Run #494 passed Blender validation and Pages deployment. Artifact geometry report confirms 48 tread rows, 48 risers, 2 retaining webs, 6 gallery cross-heads, 8 radial-vault meshes, 6 ring arches and 6 gallery returns; Task 95 bearing errors remain 0.000 m. Actual profile remains a noisy, nearly flat silhouette and combined load-path view still obscures the junctions; separate support image does not prove seating-to-support bearing.
5. **Decision:** Task 96 visual acceptance failed. Next pass must redesign the diagnostic section visibility/cutaway and camera framing around the actual bearing interface; do not alter seating/ring geometry or expand the footprint without a demonstrated defect. Main remains untouched.

## Task 97 — Expose the cavea bearing junction in a structural cutaway
1. **Goal:** Make the actual seating-to-retaining-web-to-gallery-cross-head-to-radial-vault connection readable without changing architectural geometry.
2. **Reference preview:** Task 96 run #494 passed CI and Pages, but the full 48-course seating mass occluded the support junction; lighting-only changes did not solve the visibility problem.
3. **What changed:** Limited the diagnostic to the first 16 generated north-east cavea courses, retained both full-height lane-2 retaining webs, all six gallery cross-heads, both radial-vault tiers, matching ring arches and gallery returns, and changed to a side-on orthographic camera. Run #495 exposed the zero-based row-index mismatch; run #496 then passed Blender and Pages after correcting the tread selector.
4. **Result:** Inspected run #496 artifact. The cutaway remains visually unreadable: the tread/riser profile is not shown as proper individual courses, and the report confirms 16 treads but **0 selected risers**. Root cause: generated riser meshes lacked the shared `cavea_row_index` metadata, so the cutaway selector could not pair risers with their tread rows. Added that metadata at riser creation and a strict first-16-riser-row assertion in source commit `d573a4295a4db65caebff09dab6abe2d0d75807f`. Run #497 was triggered by the preceding selector correction; the metadata fix is queued for a fresh build. No architectural dimensions or geometry were changed.
5. **Decision:** Task 97 is not visually accepted. Verify that the next report contains 16 tread rows and 16 matching riser rows, then inspect the actual image. If still unclear, isolate a smaller bearing-interface close-up instead of further lighting changes or global scaling. Preserve the 48-row model, historic buttresses and southern collapse; keep main untouched.
