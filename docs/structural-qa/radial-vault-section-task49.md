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
