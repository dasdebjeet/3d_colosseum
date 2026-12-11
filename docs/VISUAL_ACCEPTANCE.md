# Visual acceptance checklist — present-day Colosseum

This checklist is the release gate for the **present-day damaged monument**. A successful Blender run or a passing geometry validator is necessary, but neither proves visual acceptance.

## Reference hierarchy

1. Current-condition photographs 19–21 in [the reference gallery](../references/colosseum/README.md) govern the ruin silhouette, surviving fabric and buttress relationships.
2. The Parco archeologico southern-ambulatory project and its technical sheet govern the modern forecourt and lost perimeter footprint.
3. Ancient reconstruction images are structural context only; they must not override the present-day damage profile.

## Release gates

### A. Exterior silhouette

- [ ] From a distant exterior view, the model does **not** read as a complete oval amphitheatre.
- [ ] The southern outer perimeter is absent across a broad, continuous sector.
- [ ] The surviving northern outer shell remains a distinct, taller, continuous mass.
- [ ] The transition from the standing shell to the southern ruin is abrupt but irregular, not a clean mirrored cut.
- [ ] No unsupported arches, floating cornices or isolated upper piers bridge the missing perimeter.

### B. Southern ruin fabric

- [ ] The exposed southern profile is lower than the northern shell and visibly uneven across its length.
- [ ] Surviving inner-wall fabric is legible behind/below the missing outer façade.
- [ ] Large end returns/buttresses read as substantial battered masonry, not repeated identical stacks.
- [ ] Travertine arcade fabric, darker brick/concrete core and deep openings remain distinguishable without changing the established material palette.

### C. Cavea and interior

- [ ] The southern seating loss is broad and visible through the cavea height.
- [ ] The cut edge is irregular; it must not resemble a neat radial slice.
- [ ] The northern seating and radial circulation remain structurally coherent.
- [ ] The hypogeum remains inspectable and is not obscured by a falsely complete arena deck.

### D. Present-day archaeological forecourt

- [ ] Modern paving reads as a cleared archaeological forecourt, visually separate from ancient masonry.
- [ ] The two lost ambulatory rings are represented by paving and imprints, not rebuilt as intact ancient walls.
- [ ] The 44 raised pillar imprints, eight flush route markers, arch numerals XVIII–LX and double crepidoma remain present.

### E. Browser and deliverables

- [ ] Browser GLB opens and contains no Section-pipe cutaway-only helper geometry.
- [ ] Editable .blend retains the section helpers and all review cameras.
- [ ] South, exterior, cutaway and hypogeum PNGs exist at review resolution.
- [ ] Build report and automated GLB/render checks pass.
- [ ] A human visually inspects all four latest renders before release promotion.

## Non-negotiable rejection conditions

Reject the build if the exterior still reads as a complete oval, if the southern cavea looks substantially intact, if the upper southern shell bridges the missing perimeter, or if modern paving is confused with ancient building fabric. Camera changes alone do not satisfy a geometry rejection.
