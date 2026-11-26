# Development-only reconstruction history

This file preserves the development-branch history of the superseded PR #19 draft and its rollback. It is intentionally separate from the production changelog so that `change_log.md` can remain identical to the deployed `main` version during branch synchronization.

### Superseded PR #19 draft — historical record
### Cavea section reconstruction — five seating maeniana and stacked vault system (superseded)
- Replaced the former shallow 18-row continuous seating bowl with five separately modelled seating sectors: the four-tier podium, maenianum primum, maenianum secundum imum, maenianum secundum summum, and the upper maenianum summum in ligneis.
- Built 55 individual stepped seating rows with a steeper, continuous rise away from the arena. Each row now has a real annular tread and vertical riser; the radial cuneus aisles are cut through the seating geometry rather than painted over it. Marble and timber seating are differentiated by sector.
- Added four broad elliptical praecinctiones with raised baltei, and aligned the radial stair flights and three descending vomitoria levels to those circulation breaks.
- Rebuilt the internal support profile around three concentric arcaded ambulacra with elliptical barrel-vault soffits and transverse voussoir ribs. Re-spaced four radial vaulted bay systems so their springings and piers form a stacked load-bearing section beneath the seating tiers.
- Moved the upper timber colonnade behind the highest seating sector, rather than leaving it halfway down the cavea.
- Research basis: the official Colosseum architecture guide identifies the podium, primum, divided secundum, upper timber seating and elliptical praecinctiones; Stanford's Forma Urbis project documents the podium, divided seating sectors, radial access and concentric praecinctiones; the structural study's section identifies five seating levels and the supporting vault network.
- References: https://colosseo-roma.it/en/explore/coliseum/architecture/ ; https://formaurbis.stanford.edu/fragment_13de.html ; https://graphics.unizar.es/papers/colosseum.pdf ; https://www.architecturecourses.org/architecture/colosseum-architecture
- Model note: row counts and elevations are reconstruction parameters chosen to reproduce the supplied section's visual hierarchy, not claims of exact archaeological survey dimensions.
- Validation status: development production build and Chromium runtime smoke test pending; browser visual review of the section profile, gallery clearances and seat-to-vomitorium connections remains required.

### Revert of superseded PR #19 draft
- Closed PR #19 without merging it.
- Restored `src/colosseum/build.js` on `development` to the stable `main` implementation; the earlier primitive-based cavea rewrite is no longer active.
- The Blender-authored section workflow is the active reconstruction path.

### Branch-history reconciliation — 2026-11-26
- Reconciled the existing `main` history into `development` with a two-parent merge commit after the feature-to-development integration.
- The merge preserves the full ancestry of both branches. The development source tree remains authoritative because its change-aware CI and combined production/development Pages workflow supersede the earlier main workflow implementations.
- The merged-development Blender build is published at `/previews/development/`; the production root remains built from `main`.
