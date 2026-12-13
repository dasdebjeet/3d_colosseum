# Radial vault section review — Task 49

## Scope

This review uses the committed procedural geometry on `development` after Task 48. It is a dimensional audit of the current reconstruction parameters, not an archaeological claim.

## Current generated profile

| Parameter | Current value |
|---|---:|
| Radial gallery-to-gallery span | 10.00 m |
| Rib intrados rise | 0.20 m |
| Rise / span | 2.0% |
| Arch extrados rise above spring line | 0.75 m |
| Spring line below lower/upper gallery datum | 1.10 m |
| Cavea soffit below corresponding row datum | 0.18 m |
| Required minimum extrados-to-soffit clearance | 0.12 m |

The 10 m span follows from the current ellipse radii: the lower and upper gallery radii differ by 10 m in both X and Y. The arch intrados rise is only 0.20 m, so the generated rib reads almost flat at monument scale. The arch-ring extrados adds 0.55 m beyond the intrados rise, giving a 0.75 m outer rise above the spring line.

## What the existing checks prove

- Rib springing endpoints are aligned to the exact bearing chord within the validator tolerance.
- Web panels span the complete radial interval from the lower to upper gallery datums.
- The extrados is checked against the interpolated cavea seating soffit; the minimum required clearance is 0.12 m.
- These checks prove endpoint alignment and a non-intersection envelope only. They do not prove a usable passage height or an architecturally convincing vault section.

## Task 49 build and visual inspection

- The Task 49 diagnostic now intersects the generated vault rib/web, cavea tread/riser and gallery meshes with a vertical plane through surviving bay 16. The section contours are derived from polygon-edge intersections, not hand-drawn profile curves.
- Runs `49090547359`, `49091618899` and `49093590299` passed Blender validation and development Pages deployment. The final inspected image is `colosseum-radial-vault-section.png` from run `49093590299`.
- The final image has a readable camera-anchored legend and shows the cavea tread/riser contour, orange vault intersection and cyan gallery/bearing limits. It remains a narrow, shallow diagonal section; it does not by itself prove the complete three-dimensional bearing contact or load path.
- The corridor floor and headroom warnings remain explicit; no floor datum was drawn or invented.

## Geometry-source audit after the Task 49 build

- `build_cavea()` creates discrete seating tread meshes (`Cavea | row ...`) spanning `z - 0.26 m` to `z`, plus separate riser meshes. It does not create a continuous cavea soffit surface over the radial vaults.
- The vault clearance validator instead interpolates a synthetic envelope at `row datum - 0.18 m`. That is a conservative/approximate parameter check, not a direct intersection or clearance measurement against the actual tread/riser meshes. The 0.12 m threshold therefore must not be reported as verified physical mesh clearance.
- The Task 49 section image is generated from intersections of actual mesh polygon edges with the bay 16 vertical section plane. It provides a real mesh-derived section contour, but the selected plane and narrow section view still do not establish all three-dimensional bearing faces or a complete load path.
- The three `Praecinctio | gallery` meshes are real annular walking surfaces at the gallery rows, but they do not establish the missing floor datum of the corridor between the gallery bearings.

## What remains unknown

The current builder does not define a verified finished-floor datum for the corridor directly beneath these vault panels. It also does not contain a continuous cavea soffit mesh at that location. Therefore usable headroom and true vault-to-cavea mesh clearance cannot be calculated from the current validator profile alone. The present 0.20 m rise / 10 m span ratio is visibly shallow, but changing it without resolving the floor datum and cavea envelope could create a collision or distort the seating profile.

The bay-oriented mesh construction also needs a true single-bay section cut against the intended circulation direction before deciding whether the radial rib/web arrangement is the correct vault typology. The walking surface must be established from reliable reference evidence; it must not be inferred from the gallery datum or invented to make the headroom calculation pass.

## Decision

The Task 49 mesh-section diagnostic is complete, but Task 47 remains unaccepted. The section confirms the selected mesh contours and their relative position; it does not verify a usable passage, complete 3D bearing contact or a complete load path. Do not increase the transverse arch rise or move the spring line as a visual-only fix. The next step is to reconcile the generated ramped radial passage with documented circulation plans and establish the actual walking-surface/ramp profile. Only then can passage clearance and the vault geometry be evaluated.


## Source-code audit after reference review

- `build_radial_vaults()` spans each vault tier between cavea rows 12–24 and 24–36. It sets the spring elevations to the corresponding gallery row datums minus 1.10 m, so the spring line rises longitudinally between the two annular galleries.
- The current `0.20 m` value is the transverse intrados arch rise above that inclined spring line. It is not the total longitudinal rise of the passage. The section's diagonal direction is therefore consistent with an inclined radial passage, but the section alone does not prove the intended stair/ramp arrangement.
- The selected bay's cavea tread/riser contours are seating geometry above the vault. They are not the passage walking surface. No floor or stair-flight mesh has been identified in the selected vault span that establishes a continuous passage datum.
- The existing clearance validator compares the vault extrados against a linear synthetic envelope derived from the cavea row datums. It does not measure clearance to a built continuous cavea soffit or to a passage floor.
- Published structural descriptions distinguish annular horizontal circulation corridors from radial passages containing stairways; some technical descriptions identify the radial passage vaulting as ramped. This supports treating the longitudinal slope and transverse vault profile as separate dimensions, but does not provide a measured floor elevation for bay 16.

## Reference interpretation added after the mesh-section review

The current section must be interpreted as a radial passage through the cavea substructure, not as an isolated horizontal annular corridor. Published architectural analysis describes the Colosseum's structure as a system of annular corridors intersected by radial passages; the radial passages accommodate stairs and are roofed by vaults. A technical discussion of the substructure further describes the vaulting over radial passageways as ramped, ascending from a single storey at the inner margin to multiple storeys at the outer margin. The official Parco archeologico architectural overview independently identifies radial brick partitions as part of the load-bearing system and concrete vaults as the roof construction.

This evidence makes the missing corridor floor more important: the passage's longitudinal floor/ramp datum must be distinguished from the cross-sectional vault rise. The current `0.20 m` intrados rise is the rib's shallow transverse arch parameter; it is not the total vertical rise of the radial passage between galleries. Do not use the 2.0% ratio alone to judge the passage slope.

Reference sources:
- D. Gutiérrez et al., *AI and virtual crowds: Populating the Colosseum*, Journal of Cultural Heritage 8 (2007), pp. 176–185. Figures 3, 7 and 8 document the multi-level circulation section, routes and corridor forms: https://graphics.unizar.es/papers/colosseum.pdf
- G.R.H. Wright, *Ancient Building Technology, Volume 3: Construction*, Brill, 2009, chapter 2, “The Colosseum”. The text describes radial passageways/vomitoria between annular corridors and ramped vaulting ascending toward the outer margin. Bibliographic record: https://www.degruyterbrill.com/document/isbn/9789047430896/html
- Simona Coccia et al., *Historical Static Analysis of the Coliseum*. Figure 1 discusses radial arch vaults as a series of arches placed on walls and joined into a unit: https://the-colosseum.net/docs/Coccia%20Como%20Conforto%20-%20Statical%20analysis.pdf
- Fabrizio Vestroni, *The Colosseum: Dynamic Behaviour and Monitoring of the Monument* (2023–24), especially Figure 1 and the description of radial walls, annular walls and inclined concrete vaults: https://www.ilasl.org/Scienze/article/download/872/884
- Parco archeologico del Colosseo, *Architecture*: https://colosseo-roma.it/en/explore/coliseum/architecture/

Caution: the Passage of Commodus is a distinct, later private passage through the foundation. Its published floor-level difference and barrel-vault description must not be transferred to bay 16's spectator circulation passage without independent evidence: https://pdfs.semanticscholar.org/46ae/2ca182ad214f867b4b8ff77aa4d1e568cb2b.pdf

These sources establish the general circulation and structural typology, not a measured floor elevation for bay 16. The exact corridor floor datum remains unverified.


## Task 50 — radial passage floor-datum audit

The source audit found a floor-level definition in `build_vomitoria_passages()`, which had not been identified in Task 49. For each of the three surviving cardinal passage lanes, the builder computes:

```python
floor_z = 1.8 + t * (P["cavea_rows"] * P["cavea_row_rise"])
```

The passage side walls are centred at `floor_z + 1.75 m` and are 3.50 m high. Their actual lower mesh vertices therefore sit at the encoded `floor_z`. This gives a **procedural wall-base floor/ramp datum**, not a constructed floor slab and not an independently measured archaeological elevation.

At the three annular gallery rows, the calculated passage datum is 0.04 m below the corresponding gallery surface. This is a deliberate builder relationship, not a measured survey dimension. The model uses 48 rows at 0.58 m rise, so the full parametric access profile rises 27.84 m across the radial cavea interval. The source does not define discrete treads on this particular covered passage; separate `Vomitorium | lane ... | step` objects belong to the stair-flight system and must not be assumed to be the floor of every radial vault bay.

**Critical alignment correction:** the Task 49 section is through bay 16 (69.75°), selected because the cavea tread/riser meshes intersect that plane. The cardinal north passage wall lane is centred at 90°; its corresponding vault bay is bay 21 (92.25°). Bay 16 and the cardinal vomitorium are not the same passage. The Task 49 section therefore cannot be used to claim headroom or floor clearance for the lane-2 vomitorium. The bay-21 plane also passes through a reserved cavea opening, which is why the previous cavea-only section extractor failed there.

A new validator now tags each radial passage wall with its floor datum and source, then checks the actual world-space bottom vertices of all 48 surviving passage-wall segments against that datum. It also checks the 0.04 m relationship at gallery rows 12, 24 and 36. This validates internal geometric consistency only; it does not establish archaeological accuracy or a continuous walkable floor surface.

### Task 50 interpretation and remaining work

- The broad circulation typology is supported by Gutiérrez et al. (2007): their model distinguishes annular corridors, radial access routes, stairs and corridors at different levels. Figures 7–8 show different passage conditions, including a stair in a well-lit corridor. This is a circulation study, not a measured survey of the exact bay used here.
- The Soane Museum's catalogued historical drawings are useful primary visual evidence for the arrangement of stairs relative to annular corridors. The ground-level quadrant plan describes stair groups in two oval bands, with some stairways rising from an outer annular corridor, turning at a half-landing and continuing to the next level. Its composite section of adjacent wedges likewise depicts stair arrangements in relation to annular corridors. These drawings are historical interpretations and not a modern measured survey.
- The official archaeological park's southern excavation account documents recovery of the original travertine pavement level and describes radial drainage channels and structural platforms. This confirms that pavement/floor datum is an archaeological layer that should be distinguished from a convenient generated surface, but it does not provide the missing upper radial-passage floor level for bay 21.
- The next diagnostic must section bay 21 through the actual vomitoria wall bases, passage vaults, radial vault bay 21 and adjacent gallery surfaces. The bay-16 cavea section remains a separate cavea/vault relationship diagnostic. Do not create a finished floor slab or change vault dimensions until the two distinct systems are reconciled.

Reference sources:
- Gutiérrez et al., *AI and virtual crowds: Populating the Colosseum*, Journal of Cultural Heritage 8 (2007), especially Figures 4, 7 and 8: https://graphics.unizar.es/papers/colosseum.pdf
- Sir John Soane's Museum, *Drawing 1: Colosseum (ground level quadrant)*: https://collections.soane.org/ARC17643
- Sir John Soane's Museum, *Folio 25 verso of flap (Ashby 39A): Colosseum* (composite section of stairways and annular corridors): https://collections.soane.org/ARC14528
- Parco archeologico del Colosseo, *Archaeological work on the Colosseum square: southern side and collapsed ambulatories*: https://colosseo.it/en/event/archaeological-colosseum-square-excavation-southern-side/


### Task 50 — inspected bay-21 section result (run 49119713464)

The full-profile build and development Pages deployment passed, and the generated `colosseum-bay21-passage-section.png` was downloaded and visually inspected. The camera framing is now centred on the extracted geometry, but the section is not structurally legible.

The inspection exposes a source-geometry issue rather than another camera issue:

- `build_vomitoria_passages()` creates eight separate `arch_ring()` objects per lane. Each is a transverse arch ring with only 0.52 m depth; the current builder does not generate a continuous longitudinal barrel-vault web between these rings. A longitudinal plane through lane 2 therefore intersects the narrow arch-ring crowns as isolated short fragments.
- The corresponding radial bay-21 vault is generated with a 0.20 m intrados rise over its radial span. Its section consequently reads as a shallow diagonal strip; the 0.75 m extrados rise does not make the intrados a tall corridor vault.
- The gallery surfaces intersect the plane as separate short horizontal fragments. The red line is the procedural wall-base profile, not a constructed floor.
- The generated passage wall bases do encode a longitudinal ramp profile, but the current scene has no explicit walkable floor mesh for this covered lane. The wall-base datum remains a procedural assumption, not archaeological survey evidence.

**Decision:** Task 50 remains in progress and Task 47 remains unaccepted. This diagnostic is evidence that the current passage construction is incomplete as a continuous covered corridor; it is not evidence that the real Colosseum had eight exposed arch rings. Do not add a barrel-vault web, floor slab, or alter the radial vault rise until the corridor's structural typology and bay alignment are resolved against the historical/architectural references. The next source-level review must determine how the transverse rings, longitudinal vault web, radial bay-21 vault and annular gallery are intended to connect in three dimensions.


### Task 50 follow-up — radial wall frame and gallery crossings (run 49135083254)

A source-level coordinate audit corrected the lane frame. Passage stations progress radially from the arena toward the outer ambulatory; the ellipse tangent is the transverse direction, not the longitudinal passage axis. The earlier wall correction had therefore placed the side walls as repeated transverse barriers. The current builder offsets wall centres along the circumferential tangent and aligns each wall's long axis with the radial lane. The validator measures both the actual world-space centre and transformed local X axis for all 48 wall segments.

The three surviving praecinctio walks now have a passage-width interruption at the north lane-2 crossing. Each gallery is split into west and east returns around a 4.90 m nominal opening (2.45 m half-width). The validator requires exactly two returns at each of the three levels and checks their opening metadata. This removes the previous continuous gallery slabs that physically crossed the covered passage.

The full-profile build and Pages deployment passed in run `49135083254`. The downloaded 3D interface render was inspected: the side walls now follow the radial tunnel, the continuous barrel web is present between the transverse arch ribs, and the three annular gallery walks terminate on either side of the passage opening. The bay-21 section now visibly shows the gallery-surface interruption at the passage. The cutaway retains the overall monument and southern collapse.

**Remaining limits:** the passage floor remains a procedural wall-base datum, not a measured archaeological elevation or a modeled finished walking surface. The section confirms a transverse arch profile and a gallery opening, but it does not establish the archaeological floor construction or prove the separate radial-vault/cavea load path. The radial-vault section still reads as a shallow strip and its clearance remains unresolved.

**Decision:** the lane-2 wall orientation and gallery-crossing geometry are corrected and internally validated. Task 50 remains in progress pending a defensible walking-surface/floor treatment and final passage-to-annular-circulation review. Task 47 remains open; no radial-vault rise or floor slab is accepted from this diagnostic.


### Task 51 — world-space stair, passage and gallery measurements (run 49145520403)

The generated measurement file `task51-floor-stair-measurements.json` compares the north lane-2 passage against actual stair-tread mesh vertices at matching world-space Y positions. It samples 35 overlapping treads and samples the continuous barrel-web intrados across each tread's actual X extent.

- Stair tread top minus passage wall-base datum ranges from **-2.642 m to +1.541 m**. The stair and passage ramp profiles are not aligned.
- Mesh-derived stair-to-intrados clearance ranges from **1.952 m to 6.302 m** over the sampled tread widths. This is a geometric clearance measurement, not a code-compliance or historical dimension.
- At gallery rows 12, 24 and 36, gallery surface minus passage wall-base datum is respectively **+1.095 m, -0.382 m and -1.858 m** at matching world-space Y positions.
- The adjacent stair treads at each gallery transition straddle the gallery elevation: the lower-index tread is 0.52 m below and the next tread is 0.06 m above the gallery surface.

A previous validator compared the passage and gallery using the same normalized row parameter. That was invalid because the passage and cavea use different radial extents. The normalized-parameter assertion has been removed; the builder now reports gallery offsets at matching world-space stations. The passage wall-base line remains a procedural datum, not a built floor or archaeological survey.

**Visual review:** the transverse bay-21 section still shows the passage arch well above the gallery surface and a separate shallow radial-vault fragment. The 3D interface render shows the continuous barrel web and gallery returns, but does not establish a connected longitudinal floor/stair/landing system.

**Decision:** Task 51 is a diagnostic result, not acceptance. Do not shift stairs, alter the passage ramp, or add a finished floor slab until a defensible common circulation profile is established from the historical references and the model's distinct radial extents. Task 47 remains open.
