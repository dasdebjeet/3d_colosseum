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
     - Retain a descending set of real pier fragments across all four storeys.
     - Leave fewer surviving bays higher up.
     - Give the broken remains uneven heights.
   - Keep upper fragments aligned above surviving lower supports so they read as a damaged building, not floating decoration.
   - Fix the support-height calculation:
     - The first support fix aligned the surviving bays, but the user confirmed that floating pieces remained.
     - The cause was that continuing piers stopped at 96% of the lower storey, leaving a 42 cm gap before the next floor.
     - Continuing piers now reach the next floor and overlap it by 24 cm.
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
     - `2eaa9c1` — ignore generated local folders.
     - `7a23ef8` — harden the live-preview generated-folder check.

4. **Result:**
   - The southern collapse has a stronger stepped profile across all four storeys.
   - Upper levels have progressively fewer surviving fragments and a wider range of broken heights.
   - The fallen-masonry field contains 42 larger blocks along the ruin edge, without intentionally filling the forecourt.
   - Geometry validation requires:
     - At least 120 fractured crown pieces.
     - Exactly 42 fallen masonry blocks.
   - The first support-height correction did not remove the visible gap.
   - The user checked the preview and confirmed that floating structures were still present.
   - The second correction now makes continuing piers reach the next floor and overlap it by 24 cm; non-continuing piers remain irregular broken stumps.
   - The actual rebuilt render has not yet been visually verified.
   - The preview images are generated locally at:
     - `output/colosseum-south.png`
     - `output/colosseum-exterior.png`
     - `output/colosseum-three-quarter.png`
   - These three project previews still need visual review and must then be embedded here.

5. **Decision:**
   - **Keep improving — verification pending.**
   - Do not move to another task until the local preview clearly shows both supports as layered brick structures and the overall broken Colosseum shape matches the reference.
