# Structural reference-alignment workstream

**Branch:** `fix/structural-reference-alignment`  
**Baseline branch:** `feature/threejs-colosseum`  
**Baseline commit:** `dd56e407e4a16df7e3178c04deb6b59f363df4f1`  
**Status:** Phases 0–2 and 4–6 implemented and automated preview-validated; Phase 7 radial-support regression also passed. Consolidated manual visual acceptance and remaining architectural refinement are still open.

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

The audit found overlapping responsibilities: arcade-story construction creates piers while the southern-interior builder also emitted northern-sector copies at related levels. Phase 1 removed those duplicate northern copies. A follow-up source check then found a stale northern-sector exclusion in `inner-structure.js`; that exclusion has now been removed so the active arcade builder owns the intact north while `southern-interior.js` owns only the southern collapse remnants.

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

## Phase 0 — source ownership inventory (completed)

The following ownership map was checked against the active scene assembly in `threejs/src/main.js` and the builder implementations at baseline commit `dd56e407`.

| System | Active owner | Generated responsibilities | Boundary / overlap notes |
|---|---|---|---|
| Arcade stories, annular bearing walls, galleries and vault webs | `inner-structure.js` / `buildInnerStructure()` | Three lower arcade levels; stacked upper arcade levels; annular floors, walls, piers, arches, buttresses, vault tiers, upper timber cavea and Level 5 portico | Owns intact northern annular structure. Southern collapse sector is intentionally omitted in its arcade geometry. |
| Southern surviving annular fragments | `southern-interior.js` / `buildSouthernInterior()` | Broken southern bearing piers, footings, annular wall segments and fractured crowns at rows 12, 24 and 36 | Must only complement the southern collapse sector; must not mirror intact northern structure. |
| Cavea radial masonry and cardinal stair support | `radial-supports.js` / `buildRadialSupports()` | Four register-wide radial partition systems, relief openings, cardinal stair piers, foundation shoes, cross-heads and selected relieving bridges | Distinct from annular arcade piers. Passage cut-outs must match main.js seating and circulation openings. |
| Seating courses, cardinal stairs, secondary vomitoria and retaining walls | `main.js` / `cavea()` and local builders | 48 seating rows, three praecinctiones, four cardinal stair routes, eight secondary vomitoria and their passage geometry | This file currently owns both scene assembly and substantial geometry generation; datum drift with the other builders is a continuing risk. |
| Arena deck, podium ambulatory and hypogeum | `arena-system.js` / `buildArenaSystem()` | Timber deck, eight lift openings, concentric hypogeum walls, central spine, 16 lateral routes, lift shafts and machinery, inner ambulatory and thresholds | Active hypogeum implementation. `hypogeum.js` is legacy and is not imported by main.js. |
| Lower ambulatory / axial circulation alternative | `circulation.js` / `buildCirculation()` | 3 m lower annular floor and four axial threshold ramps | Not imported by main.js; do not enable alongside arena-system's podium ambulatory without reconciling duplicate floor/threshold geometry. |
| Outer perimeter façade | `primary-facade.js` / `buildPrimaryFacade()` | Existing outer façade | Explicitly excluded from this workstream. Do not edit. |

### Phase 0 geometry findings

1. **Confirmed duplicate northern annular geometry.** `main.js` calls `buildInnerStructure()` and then `buildSouthernInterior()`. In `inner-structure.js`, `buildArcadeStory()` builds the northern portions of annular bearing walls and arcade piers while skipping the southern collapse sector. However, `southern-interior.js` also generated northern-sector bearing piers and annular wall segments at rows 12, 24 and 36. The northern wall fragments occupy the same ring radii and near-identical vertical bands as the intact arcade walls; the extra northern piers overlap the arcade pier system. This is not a complementary sector.
2. **Confirmed southern ownership is complementary.** The active arcade builder omits the southern collapse sector for the relevant wall/pier geometry. `southern-interior.js` supplies the broken southern surviving fragments in that omitted sector. Those southern calls are retained.
3. **Cavea parameter reconciliation.** Active `main.js` uses 48 rows, a 45 m radial envelope and three 3 m praecinctiones. That leaves 36 m for 48 seat treads, or 0.75 m per tread. The active seating top rises from 2.10 m to 24.66 m, a 22.56 m total rise over 47 row-to-row intervals (0.48 m each). The resulting within-register tread/riser rake is approximately `atan(0.48 / 0.75) = 32.6°`. This supersedes the older 24-row / 11.25 m / 37° QA description for this active Three.js geometry; it does not claim a universal historical Colosseum dimension.
4. **Arena and ambulatory duplication risk.** `arena-system.js` creates the active podium ambulatory and four threshold ramps. `circulation.js` independently defines a similar 3 m annular floor and axial ramps but is not imported. Keep it inactive until a deliberate merge/reconciliation.
5. **Legacy hypogeum risk.** `hypogeum.js` is not imported by the active scene. Treat `arena-system.js` as the only active hypogeum owner.
6. **Vault acceptance remains open.** `inner-structure.js` builds the lower and upper vault tiers as continuous webs with annular springing courses. The previous cleanup removed exposed radial ribs/edge projections. This inventory does not establish that the web-to-partition bearing interfaces are structurally resolved; that remains Phase 2 work.

### Phase 1 — duplicate northern builder removal

**Status: implemented and preview-validated.**

- Changed: `threejs/src/southern-interior.js`.
- Removed the northern-sector bay helper and its calls to `addLoadBearingPiers()` and `addBrokenAnnularWall()`.
- Retained all southern collapse-sector pier, footing, wall and fractured-crown generation.
- The intact north now has one owner: `inner-structure.js`.
- No edits were made to `primary-facade.js`, `arena-system.js`, cavea geometry, radial vault geometry or user controls.
- Follow-up correction: `inner-structure.js` still excluded the northern 15°–165° sector from its annular bearing wall because it assumed `southern-interior.js` supplied that sector. After Phase 1 removed the duplicate northern geometry, this became a missing-wall gap. The stale exclusion and cut were removed; the intact northern annular wall is now owned entirely by `inner-structure.js`.
- Expected result: one northern wall/pier owner, plus southern collapse fragments from `southern-interior.js`, with no northern gap.
- Validation still required: fresh Actions build and visual captures, then manual inspection of north/south structure, ring-wall continuity, section view and the radial-vault junctions.

## Preview inspection — Phase 2 datum-alignment build

The successful preview from run `50445414007` (commit `48d2200`) was downloaded and manually inspected. The production build and both Pages deployment jobs passed, and the capture report contains 41 screenshots with no reported browser errors.

The broad oblique and section captures show the cavea, annular galleries and vault tiers in the scene. However, the north-only structural screenshot (`40-north-structure-only.png`) is entirely blank. This was a capture-script selection bug: it filtered for a `North interior |` mesh-name prefix, while intact northern annular structure is owned by `inner-structure.js` and uses `Ambulacrum ...` names. The geometry was therefore hidden by the diagnostic rather than absent from the model.

The capture filter is corrected in `threejs/scripts/capture-visual-previews.mjs`: the north-facing inspection now retains all structural meshes except explicitly named southern-collapse fragments. A new build is required to inspect this view. The blank image is not treated as evidence of a geometry defect, and no geometric acceptance is claimed from it.

## Phase 2 — radial partition and vault-bearing datum alignment

**Status: implemented and validated by transformed-mesh regression and fresh preview.**

- Compared the register boundaries in `main.js`, `radial-supports.js`, `inner-structure.js` and `southern-interior.js`.
- Found that both annular builders used `row / 48` plus ±1.25 m offsets, while the active cavea and radial partitions use a 45 m envelope with three 3 m praecinctiones and 0.75 m seat-row depth.
- The old annular/vault boundary centre-lines missed the radial partition boundaries by 2.00 m at row 12, 1.50 m at row 24 and 1.00 m at row 36.
- Updated both annular builders to use the same register-boundary formula as the seating and radial-support builders. The southern fragments now share those same datums.
- Centralized the formula in `threejs/src/cavea-datums.js`; all four builders now import the same row-start/row-end/register-boundary helpers. Added `npm test` checks for all 48 tread widths, aisle gaps, register boundaries and invalid indices; the preview workflow runs these before building.
- Preserved continuous vault webs and springing courses; did not reintroduce exposed radial ribs or edge projections.
- Detailed calculations and implementation record: [Phase 2 radial-vault bearing alignment](phase-2-radial-vault-bearing-alignment.md).
- Remaining acceptance: fresh preview build, manual plan/section/oblique inspection, and transformed mesh-contact checks. Source-coordinate coincidence is not a substitute for 3D contact validation.

## Phase 4 — secondary vomitorium landing datum correction

**Status: accepted for this structural pass; further per-vomitorium camera iteration closed.**

- Compared the eight secondary vomitorium descending-stair receivers in `main.js` with the shared register boundaries used by `inner-structure.js` and `radial-supports.js`.
- Found a stale coordinate formula: the receiving floor still used `targetRow / 48` with legacy ±1.25 m offsets. That formula no longer matched the active 45 m cavea envelope with three 3 m praecinctiones.
- Changed the receiver radii to use `caveaRegisterBoundaryT(targetRow)` for the actual row-12, row-24 and row-36 gallery boundaries. Removed the obsolete offsets; the existing four-register route selection and geometry remain unchanged.
- Commit: `1f9cd22` — `Align vomitorium stair landings to shared gallery datums`.
- The shared-datum test passed and the production scene/capture ran without browser errors in workflow `50463459480`. The overhead diagnostic of the first-register stair showed no obvious gap between the final tread and receiving-floor extension. This is a practical acceptance for the current pass, not a claim of exhaustive transformed-mesh contact proof across all eight routes.
- Decision: do not spend more time on dedicated camera variants or alter the vomitorium geometry without a concrete defect visible in the full model. The later side-elevation experiment was a poor isolated diagnostic and was removed from the acceptance capture set.
- No perimeter wall files, radial-vault geometry, cardinal stair count or user controls were changed.

## Phase 5 — hypogeum foundation and service-passage continuity

**Status: passage interfaces and four axial ramp elevations corrected and preview-validated; broader arena/podium architectural acceptance remains open.**

- Audited the active `arena-system.js` route network against the foundation collar and perimeter service ambulatory floor.
- Found that both horizontal annular elements were solid across the sixteen north/south lateral passage crossings, even though the concentric hypogeum wall arcs already had passage openings.
- Replaced the solid collar and service floor with segmented annular geometry. Both retain their original ellipse dimensions, elevations and thicknesses; each now has sixteen 2.56 m openings aligned to the eight lift x-coordinates and both passage directions.
- Extended `threejs/scripts/test-cavea-datums.mjs` to build the active arena system and assert that no generated segment's x bounds intrude into any of the sixteen passage bands on either ring.
- Workflow `50464904753` passed the expanded passage-opening regression test, production build, complete visual capture and Pages deployment. The capture report had `capture_complete: true` and no browser errors. Manually inspected `27-hypogeum-plan.png`, `28-hypogeum-side-section.png` and `30-arena-hypogeum-section.png`; the route crossings remain visibly open.
- Also corrected the four axial arena-to-ambulatory ramps: moved their mesh origin from 1.95 m to 1.84 m so the upper faces meet the 1.80 m arena deck and 2.10 m ambulatory levels. A transformed-vertex regression test checks all four ramp endpoints within 2 mm. Workflow `50465444553` passed tests, production build, complete visual capture and Pages deployment.
- Detailed dimensions, reference basis, tests and limitations: [Phase 5 hypogeum foundation and service-passage continuity](phase-5-hypogeum-foundation-and-service-passage-continuity.md).
- Limitation: this confirms geometric clearance, not structural load transfer around the interrupted collar. No dedicated arch/lintel system or engineering calculation has been added. The rest of the arena/podium acceptance remains open.

## Phase 6 — Upper-register portico support chain

- Added a transformed-mesh regression for the six surviving Level 5 portico support chains: Level 3 radial buttress head → plinth → shaft → capital → curved architrave.
- The first draft matched only plan coordinates and was corrected to require the buttress head and plinth underside to coincide in world-space elevation; stacked arcade stories share plan coordinates.
- Workflow `50468609168` passed the complete test suite, production build, 41-view capture, production verification and isolated Pages deployment.
- Detailed dimensions, exact checks and remaining visual/engineering limits: [Phase 6 upper-register portico support stack](phase-6-upper-register-support-stack.md).
- Status: automated contact check complete; dedicated close-up visual acceptance and complete north/south transition review remain open. No portico geometry was changed.

### Phase 7 — radial stair-support continuity audit

- Added `threejs/scripts/test-radial-support-continuity.mjs` to the shared `npm test` command.
- The regression builds the active radial-support system and checks 32 piers, 32 capstones, 8 foundation shoes, 24 gallery cross-heads and 18 intact-lane relieving arches.
- It checks transformed bounding-box intersections for pier/capstone, pier/foundation-shoe and relieving-arch/adjacent-pier interfaces; cross-heads are checked against their actual gallery and radial-web world-space datums, not incorrectly required to overlap discrete piers.
- Workflow 50498929895 passed the complete test suite, production build, 41-view capture, production verification, artifact upload and isolated Pages deployment. The audit note was updated in commit d094d44.
- Detailed scope and limitations: [Radial stair-support continuity audit](radial-stair-support-continuity-audit.md).
- Status: automated regression passed. No radial-support geometry was changed. The cardinal stair screenshots still require architectural/manual acceptance; see the remaining work below.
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

## Consolidated status and remaining work — 19 December 2026

### Verified implementation and preview status

The following structural work has implementation and automated preview evidence:
- Builder ownership correction for intact north vs southern collapse fragments.
- Shared 48-row / four-register cavea datums and annular/vault boundary alignment.
- Transformed world-space radial-vault bearing checks (192 web edges / 2,688 shell vertices).
- Secondary vomitorium receiving-floor datum correction (focused review accepted; not exhaustive contact proof for all eight).
- Six Level 5 portico support chains checked by transformed bounds.
- Hypogeum foundation/service-passage openings and four arena threshold ramp elevation checks.
- Radial stair-support counts and transformed support-contact / cross-head datum checks.

Latest complete geometry workflow: https://github.com/dasdebjeet/3d_colosseum/actions/runs/50498929895 (commit 2c3fce7). It passed tests, production build, 41-view capture, production verification, artifact upload and isolated Pages deployment. Documentation-only follow-up commit: d094d44.

### Remaining work — prioritize by visible architectural impact

1. **Cardinal stair continuity and presentation (high priority).** Review the four local stair junctions and top-down stair plan against the architectural references. The current capture set shows stair runs segmented at register/gallery transitions; confirm each segment connects through the intended landings and that the top-down plan represents the four cardinal routes cleanly. Do not change geometry until the full route and landing datums are traced.
2. **Consolidated north/south structural visual acceptance (high priority).** Inspect the deployed model in full context: annular wall continuity, radial support transitions, surviving southern fragments, footing contact, and vault-to-gallery interfaces. The 41-view capture is diagnostic evidence, not a substitute for this acceptance.
3. **Cavea and seating acceptance (high priority).** Confirm the full seating profile, three praecinctiones, four registers, support beneath each register, and clearance around circulation openings against the references.
4. **Arena/podium/hypogeum architectural refinement (medium priority).** Passage openings and ramp datums are checked; chamber arrangement, lift machinery relationships, route legibility and support clearances still need reference-led visual acceptance.
5. **Upper-register visual acceptance (medium priority).** The six Level 5 support chains pass automated bounds checks, but close-up review and north/south transitions remain.
6. **Perimeter walls (separate future workstream).** Inner and outer perimeter walls remain explicitly out of scope; primary-facade.js must remain untouched in this branch.

### Manual preview inspection notes

Artifact from run 50498929895 contains all 41 captures and reports capture_complete: true with no capture errors. Initial manual inspection confirms the broad cavea, annular/vault, southern-fragment and hypogeum assemblies are present. The cardinal-stair diagnostic views deserve the next focused review: isolated local cutaways show distinct stair flights and cheek/support masses, while the top-down view shows separated flight segments at gallery/register transitions. These may be intended landings, but must be traced against the full route before acceptance. No geometry changes are authorized by the screenshots alone.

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
