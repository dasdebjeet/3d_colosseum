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

3. **What I'll change:** Build the two southern supports around a darker recessed mortar core, then lay individual red and faded bricks over the broad faces and both narrow ends. This makes the gaps read as real joints instead of the same solid brick colour. Strengthen the geometry check so each of the four exposed end faces must contain at least 50 individual bricks, as well as keeping the 300-brick total. Changes committed on `development` as `e16742c`.

4. **Result:** The darker recessed mortar core and per-face brick checks are committed. The live preview build and rendered images have not yet been inspected, so the visual match is still unconfirmed.

5. **Decision:** Keep improving / verification pending. Do not move to another task until the local preview clearly shows both supports as layered brick structures and the overall broken Colosseum shape matches the reference.
