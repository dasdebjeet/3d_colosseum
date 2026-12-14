# Task 57 — Three-ring radial-vault junction diagnostic

## Purpose

The radial-vault QA previously verified that web-panel ends vertically overlap annular bearing courses. That does not establish that a radial rib physically joins the corresponding arcade arch on each of the three concentric ring walls.

## New mesh-derived measurement

For every surviving radial rib, the validator now compares:

- The actual transformed end vertices at the lower and upper radial springings.
- The actual transformed crown vertices of the corresponding annular arcade arch at the matching ring level and bay.

Both junctions are measured for every surviving rib. The report records the check count and minimum, maximum and mean Euclidean gap. The diagnostic deliberately does not label a gap as a successful connection.

## Preview

The existing `colosseum-radial-vault-bearing-interface.png` pass now exposes both radial-vault tiers and the corresponding bay-16 arcade arches on all three ring levels in the same view.

## Acceptance gate

Task 47 remains open. Do not accept the radial-vault system until the measured junction gaps are resolved by actual geometry, the web panels visibly join the ribs, cavea clearance remains valid, and the new preview is visually inspected. The southern collapse must remain unchanged.

## Status

Diagnostic instrumentation committed in `af27c2c`. Await full Blender CI, the build report, and inspection of the generated preview.
