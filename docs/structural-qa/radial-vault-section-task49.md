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

- Full development run `49079684237` completed successfully: Blender build, preview-output validation, artifact upload and GitHub Pages deployment all passed.
- The generated section preview is a parameter-derived profile diagram from the current builder values, not a direct section cut through the generated meshes. It displays both successive tiers together and is visually cluttered; it cannot be used as proof of mesh contact, full vault thickness or a load path.
- The isolated bearing preview still reads as a narrow, shallow strip and does not make both bearing interfaces legible. The overall cutaway confirms the vault assemblies exist, but does not resolve their corridor cross-section.

## What remains unknown

The current builder does not define a verified finished-floor datum for the corridor directly beneath these vault panels. Therefore usable headroom cannot be calculated from the vault and seating soffit alone. The present 0.20 m rise / 10 m span ratio is visibly shallow, but changing it without resolving the floor datum and cavea envelope could create a collision or distort the seating profile.

The bay-oriented mesh construction also needs a true single-bay section cut against the intended circulation direction before deciding whether the radial rib/web arrangement is the correct vault typology. The walking surface must be established from reliable reference evidence; it must not be inferred from the gallery datum or invented to make the headroom calculation pass.

## Decision

Do not accept Task 47 yet. Do not increase the rise or move the spring line as a visual-only fix. Next, establish the corridor floor datum and make a section through one surviving radial bay that includes the cavea soffit, both gallery bearing lines, the complete rib/web thickness and the walking surface. Then compare the resulting clear height and load path before changing the geometry.
