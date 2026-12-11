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

3. **What I'll change:** Add individual brick blocks across the exposed narrow sides of both southern supports (Stern and Valadier), with alternating placement and subtle colour variation. Add a geometry check requiring at least 300 end-face bricks. Code change committed on `development` as `6a4f9f2` (the subsequent branch commit also contains this change).

4. **Result:** The code change is committed, and the geometry validation is in place. The updated Blender preview has not yet been visually checked against the reference, so a visual match is not confirmed.

5. **Decision:** Keep improving / verification pending. Do not move to another task until the local preview clearly shows both supports as layered brick structures and the overall broken Colosseum shape matches the reference.
