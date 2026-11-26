# First radial bay: structural shell milestone

## What is being built

This milestone creates one bounded wedge-shaped structural cell using the documented 80-bay perimeter rhythm. The Soane Museum's Codex Coner one-bay ground plan identifies the wedge as one of the eighty peripheral bays and catalogs it at approximately 1:190. The overall ground plan explains the polycentric construction and radial/concentric organization.

Primary references:
- [Ashby 3 — one-bay ground-level plan, Codex Coner Folio 2 verso](https://collections.soane.org/ARC18330)
- [Ashby 2 — ground-level plan and polycentric construction](https://collections.soane.org/ARC10192)
- [Ashby 4 — second-level plan and irregular circulation](https://collections.soane.org/ARC18331)
- [Ashby 5 — third-level plan](https://collections.soane.org/ARC18332)
- [Ashby 39 — composite section across three adjacent wedges](https://collections.soane.org/OBJECT5505)

## Geometry in this iteration

The Blender asset contains:
- Five concentric annular bearing-wall lines at each of three storeys.
- Two radial boundary partitions at each storey, defining the wedge cell.
- Annular gallery floor slabs with closed thickness.
- Radial barrel vaults spanning between concentric bearing walls.
- Separate plan, section/elevation and three-quarter QA renders.
- A machine-readable audit of the bay angle and generated structural counts.

## Dimension and interpretation limits

The eighty-bay perimeter count is documented, but the radial-wall azimuths are not assumed to be uniformly spaced. The 4.5° sector in this first pass is only a **nominal equal-sector placeholder**; it must be replaced by measured edge bearings after registering the polycentric main plan. The current radii, wall thicknesses, storey heights and vault rises are **provisional reconstruction parameters**, not dimensions measured from a survey or digitized plan. The Soane one-bay image itself states that its side walls are not shown in full and that dimensions are supplied on the main plan. The next measurement pass must register the one-bay drawing against the dimensioned main plan before these parameters are treated as archaeological dimensions.

This is a structural-shell milestone, not a completed historical bay. It does not yet claim to reproduce the irregular stair and passage arrangement shown in the level plans. Those routes must be traced across the second- and third-level drawings, and the famous Ashby 39 section must not be treated as one continuous staircase because it combines three adjacent wedges.

## Acceptance

CI must generate `public/models/radial-bay.glb`, all three QA images and `artifacts/radial-bay-audit.json`. The audit verifies the documented bay count and the expected annular walls, boundary partitions, vaults and gallery floors. Passing those checks verifies that the parametric structural shell was generated; it does not certify archaeological accuracy.
