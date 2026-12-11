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
   - **Keep improving — verification pending.**
   - Do not move to another task until the local preview clearly shows both supports as layered brick structures and the overall broken Colosseum shape matches the reference.
