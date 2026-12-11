# Colosseum Build Changelog

Each task stays open until its local preview visibly matches the reference. A completed code change is not the same as visual acceptance.

## Task 1 — Make the broken side look like the real Colosseum

1. **Goal:** Make the outside shape look like an ancient building that has partly collapsed over time—not a complete stadium with a few broken pieces added. The two large brick supports at the broken ends should look like real, layered structures rather than smooth slabs.

2. **Reference preview:**

   **Overall southern side — full-width reference image**

   ![Colosseum viewed from the south](https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Colosseum_from_the_south.jpg/1280px-Colosseum_from_the_south.jpg)

   **Brick buttress detail — full-width reference image**

   ![Colosseum outer ring and Pius VII brick buttress](https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg/1280px-Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg)

   The finished preview should show tall surviving rows of arches on one side, a genuinely uneven broken outline on the opposite side, and thick brick supports with visible individual brick courses on their exposed faces. Sources: [South view (CC0)](https://commons.wikimedia.org/wiki/File:Colosseum_from_the_south.jpg) · [Brick buttress detail (CC0)](https://commons.wikimedia.org/wiki/File:Outer_ring_of_the_Colosseum_and_the_Pius_VII_buttress,_Rome.jpg).

3. **What I'll change:** Build the two southern supports around a darker recessed mortar core, then lay individual red and faded bricks over the broad faces and both narrow ends. Then reshape the entire southern skyline: retain a descending set of real pier fragments across all four storeys, with fewer surviving bays higher up and uneven broken heights. Keep upper fragments aligned above surviving lower supports so they read as a damaged building, not floating decoration. A preview inspection reported suspended-looking fragments, so the support rule was tightened once, but the user confirmed the floating pieces remained. A second inspection found the precise issue: continuing piers stopped at 96% of the lower storey, leaving a 42 cm gap before the next level. Continuing piers now extend to the next floor and overlap it by 24 cm. Expand the fallen masonry along the collapsed seating edge from 24 small pieces to 42 larger, varied blocks, while keeping the central forecourt open. Strengthen the geometry checks for the four brick end faces, multi-storey fractured crowns, and the debris field. Changes committed on `development` as `e16742c`, `808e16e`, and `e31e6af`. The local preview supervisor was also hardened to ignore only the known generated `dist/` and `node_modules/` folders while still stopping for actual source edits (`7a23ef8`).

4. **Result:** The southern collapse now has a much stronger stepped profile across all four storeys, with progressively fewer upper remnants and a wider range of broken heights. The fallen-masonry field is also denser and made of larger blocks (42 pieces) along the ruin edge, without intentionally filling the forecourt. Validation now requires at least 120 fractured crown pieces and exactly 42 fallen masonry blocks. The live preview build and rendered images have not yet been inspected, so the visual match is still unconfirmed. The first stepped-collapse rule selected matching bay numbers but still allowed lower piers to stop short of the next floor, leaving upper fragments visibly unsupported. First attempted fix `bb0eef4` aligned the surviving bays but left a vertical gap. The user confirmed the floating pieces remained. Root cause: continuing piers were only 96% of the lower storey height, so they stopped 42 cm short of the next floor. Fixed in `2c41f34`: continuing piers now reach the next floor and overlap it by 24 cm; non-continuing piers remain irregular broken stumps. The rebuilt render still needs visual verification. The first local preview attempt was blocked because `dist/` and `node_modules/` were not ignored. Both are now covered by `.gitignore` (`2eaa9c1`), and the supervisor has a defensive generated-folder check (`7a23ef8`). The three exterior preview renders are generated locally as `output/colosseum-south.png`, `output/colosseum-exterior.png`, and `output/colosseum-three-quarter.png`; they still need visual review and then need to be added as embedded images here.

5. **Decision:** Keep improving / verification pending. Do not move to another task until the local preview clearly shows both supports as layered brick structures and the overall broken Colosseum shape matches the reference.
