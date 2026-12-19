# Structural reference-alignment workstream

**Branch:** `fix/structural-reference-alignment`  
**Baseline branch:** `feature/threejs-colosseum`  
**Baseline commit:** `dd56e407e4a16df7e3178c04deb6b59f363df4f1`  
**Status:** audit and implementation plan; geometry changes have not yet started.

## Purpose

Correct the existing Three.js reconstruction so its interior structural systems agree with the project's architectural references. This is a dedicated fix branch so structural changes can be developed, previewed and reviewed without disturbing the current feature branch.

## Hard scope boundary

The perimeter wall system is **not part of this workstream**. Two separate wall systems are planned for a later phase:

1. Inner perimeter wall.
2. Outer perimeter wall.

Do not modify, remove, rebuild, or use either future wall as a workaround for an interior structural issue. In particular, `threejs/src/primary-facade.js` is excluded. Preserve the current perimeter-wall state until the wall-specific phase begins.

Also preserve existing user-facing controls and interaction behaviour unless a structural fix requires a narrowly scoped correction:
- Fullscreen and orbit/touch navigation.
- Section view and inside-arena view.
- Model-only theme switch.
- Seating/structure visibility and existing inspection controls.

## Baseline and working rules

- This branch starts at the exact current feature-branch head recorded above.
- Keep the last accepted preview artifact and its screenshots as the before-state.
- Do not reintroduce radial arch ribs or edge projections removed in commit `dd56e407`. Continuous vault webs and annular springing courses remain the intended current vocabulary unless reference evidence demonstrates a different concealed support.
- Do not treat generated screenshots or automated geometry checks as final visual acceptance. Inspect the fresh preview manually from the relevant views.
- Make changes in small, coherent phases. Each phase must document source files, reference basis, geometry decisions, validation and known limitations.
- Do not claim historical accuracy where a source is illustrative or where exact dimensions are not established.

## Reference hierarchy

Use the source material already catalogued in [the Colosseum reference gallery](../../references/colosseum/README.md). Apply sources according to what they can establish:

1. **Architectural plans and sections** (including the repository's references 12–15, 19 and 20): structural layout, radial/annular relationships, passage positions, floor levels and sectional relationships.
2. **Historical photographs and archaeological documentation:** surviving fabric, masonry character, exposed supports and evidence of construction.
3. **Official Parco archeologico del Colosseo material:** present-day condition and documented archaeological interventions.
4. **User-supplied reference screenshots:** direct visual targets for the specific view or detail they depict.
5. **Current model screenshots:** diagnostic evidence only; never use the current model to justify itself.

Where sources conflict, record the conflict and explain which source governs the particular feature. Do not infer unseen geometry from a single perspective image.

## Audit findings carried into this branch

### 1. Structural builder ownership — high priority

Relevant modules:
- `threejs/src/inner-structure.js`: arcade stories, annular ring walls, galleries and radial vault tiers.
- `threejs/src/southern-interior.js`: northern/southern ring-wall fragments and bearing piers.
- `threejs/src/radial-supports.js`: radial partitions and cardinal support systems.
- `threejs/src/main.js`: scene assembly and circulation generation.

The audit found overlapping responsibilities: arcade-story construction creates piers while the southern-interior builder also emits some ring-wall/pier geometry at related levels. Some sectors may be complementary by design, but ownership is not sufficiently explicit. Map each generated structural element by level, angular span, datum and builder before changing geometry. Establish one authoritative owner per physical element; complementary sectors must be documented as such.

**Acceptance:** no duplicate coincident piers/walls, no gaps caused by removing a legitimate complementary segment, and continuous load paths across north/south transitions.

### 2. Radial vaults and bearing interfaces — high priority

Relevant module: `threejs/src/inner-structure.js`.

The active implementation uses continuous curved web panels and annular springing courses. The recent cleanup deliberately removed exposed radial ribs and edge projections. The remaining issue is whether the webs visibly and geometrically bear on the correct radial partitions, annular walls and gallery floors. Existing structural QA notes (Tasks 47, 49 and 57) contain unresolved interface questions.

**Acceptance:** each vault tier has a clear span, springing datum, radial boundary, annular bearing and connection to adjacent structural bays; no floating panels, unsupported edges, decorative arch projections, or intersections that obstruct circulation. Verify transformed mesh intersections, not only source-level coordinate assumptions.

### 3. Cavea / seating support — high priority

Relevant modules: `threejs/src/main.js`, `threejs/src/radial-supports.js`, `threejs/src/inner-structure.js`.

The current Three.js model has a 48-row seating arrangement split into four registers, while older QA documentation describes a 24-row / 11.25 m profile and a 37-degree rake. These specifications conflict and must not be mixed. Recalculate the active geometry from the actual current parameters and record the effective tread-centre run, total rise, row pitch, aisle bands and resulting rake.

**Acceptance:** horizontal treads and discrete risers form a coherent cavea; radial masonry supports carry the seating loads across each register; praecinctiones and galleries interrupt the seating correctly; no seating floats or intersects walls/vomitoria. The final rake is based on current geometry and a cited reference, not a copied stale assertion.

### 4. Vomitoria, cardinal stairs and galleries — high priority

Relevant modules: `threejs/src/main.js`, `threejs/src/inner-structure.js`.

The four cardinal stair routes, eight secondary seating vomitoria, three praecinctiones and gallery connectors are generated in multiple locations. Their vertical datums and clearances need a single shared coordinate contract.

**Acceptance for every route:** identify its origin register, path, landing level and destination gallery; landing and gallery floor elevations agree; clear width and headroom remain unobstructed; support walls stay outside the passage; cardinal stairs remain distinct from smaller seating vomitoria. Preserve the established four cardinal stairs unless a reference-led reason is documented.

### 5. Arena, podium and hypogeum interface — high priority

Active builder: `threejs/src/arena-system.js`. The older `threejs/src/hypogeum.js` is not imported by the active scene assembly and must not become a competing second implementation.

The current system includes an elliptical arena deck, eight lift openings, a central service spine, lateral passages, concentric underground walls and an inner ambulatory. The generated layout reads overly regular in places and needs stronger spatial relationships between lift shafts, service passages, arena thresholds, support piers and chambers.

**Acceptance:** the arena deck, podium, lift openings and hypogeum form one connected assembly; openings align with the service network; structural supports do not choke passages; inside-arena and section modes reveal the intended system without hiding unrelated structure or breaking controls.

### 6. Upper registers and surviving interior fabric — medium priority

Review upper arcade/gallery levels, seating interfaces, surviving northern structure and southern interior transitions against the relevant plans, sections and current-condition photographs. Keep the present-day damaged silhouette distinct from hypothetical complete ancient reconstruction.

## Implementation sequence

| Phase | Work | Required evidence |
|---|---|---|
| 0 | Baseline inventory and builder ownership map | Source map, level/datum table, before screenshots |
| 1 | Remove duplicate ownership and resolve ring-wall/pier continuity | Plan + section + north/south junction previews |
| 2 | Resolve radial partitions and vault bearing | Vault section, plan and transformed mesh-contact checks |
| 3 | Reconcile cavea profile and continuous support | Seating elevation, underside view and rake calculation |
| 4 | Unify cardinal stairs, vomitoria and gallery datums | One focused view per route family and landing checks |
| 5 | Refine arena/podium/hypogeum connections | Hypogeum plan, side section, oblique and inside-arena views |
| 6 | Verify upper registers and north/south interior transitions | Full structural inspection and section views |
| 7 | Final regression and human visual acceptance | Fresh complete preview set compared with references |

Do not start a later phase while a prior phase has an unresolved structural dependency, unless the dependency is explicitly isolated and documented.

## Required per-fix documentation

Every implementation phase must update its own task note with:

- Problem statement and observed failure.
- Reference IDs, source URLs and what each source actually proves.
- Existing code path and builder ownership.
- Coordinate system, dimensions, elevations and assumptions.
- Chosen geometry and why rejected alternatives were rejected.
- Files changed and any preserved behaviour.
- Automated checks and their limits.
- Fresh preview images inspected manually.
- Remaining uncertainties and explicit acceptance status.

## Preview and review

The branch has a separate GitHub Actions workflow: `.github/workflows/structural-reference-preview.yml`. It builds the Three.js app, captures the review views, stores screenshots as a run artifact, and publishes an isolated Pages path.

- Preview landing page: `https://dasdebjeet.github.io/3d_colosseum/structural-fix/`
- Interactive model: `https://dasdebjeet.github.io/3d_colosseum/structural-fix/threejs/`
- Screenshots: download the `structural-fix-visual-previews-<commit>` artifact from the matching Actions run.

A Pages URL is considered live only after the branch workflow succeeds and the deployed page is opened and checked. The branch's preview is not a production promotion.

## Initial completion gate

Before any geometry fix is accepted:
- [ ] Record and inspect the exact baseline commit and preview screenshots.
- [ ] Complete a builder-ownership inventory for ring walls, piers, radial partitions, vaults, stairs and galleries.
- [ ] Resolve the 48-row vs 24-row cavea specification conflict from active source parameters.
- [ ] Map each reference to the structural claim it supports.
- [ ] Confirm outer perimeter wall files and both future wall systems are untouched.
