# Codex Coner access topology: first transcription

## Why this is a separate milestone

The ground-level plan and the level plans answer different questions. Ashby 2 records the polycentric plan construction and radial walls. Ashby 4 records the second-level substructure and circulation sequence. Ashby 5 records the third-level cavea and its access openings. They must be registered to one another before a stair can be assigned to a specific 3D bay.

This milestone transcribes what the Soane Museum catalogue explicitly identifies. It deliberately does **not** invent global bay numbers, azimuths, stair coordinates or a one-to-one mapping between levels.

## Level 2 — Ashby 4

The museum describes Ashby 4 as a horizontal slice through the second level. Its catalogue transcription gives a 20-bay sequence for one quadrant, beginning at and including the bay on the cross axis and continuing downwards:

`O, O, C, E, O, O, O, C, O, E, O, C, O, E, O, T, TO, E, O, O`

| Code | Meaning |
|---|---|
| O | Open passage; no stairs |
| C | Stairs ascending towards the cavea |
| E | Stairs ascending towards the exterior |
| T | Transverse stairs parallel with the seating |
| TO | Transverse stairs cutting across and bridging an open passage |

The sequence is irregular by design. The catalogue identifies four transverse stairways near the long-axis entrances, symmetrically disposed in relation to them. The four quadrants account for the 80-bay perimeter rhythm, but the transcription is not yet registered to global bay IDs.

Source: [Sir John Soane's Museum — Ashby 4, second-level plan](https://collections.soane.org/ARC18331).

## Level 3 — Ashby 5

The catalogue identifies three circuits of access points, each containing 16 openings. It also identifies eight flights running between rows of seats from the arena towards the top of the auditorium; four are depicted in the lower half of the drawing.

These are separate observations. The 48 openings must not be treated as 48 stairs, and the four depicted flights must not be mistaken for the complete set of eight. Their individual bay positions have not yet been registered against the level-2 sequence.

Source: [Sir John Soane's Museum — Ashby 5, third-level plan](https://collections.soane.org/ARC18332).

## Ground-plan registration

Ashby 2 explains that the Colosseum's plan is generated from four sets of concentric circles with four construction centres forming a notional rhombus. The radial-wall bearings follow those construction centres, with exceptions near the long-axis entrances. It is therefore incorrect to distribute the 80 bays at a constant 4.5° angle and call that a measured reconstruction.

Ashby 3 is the one-bay ground-level drawing, catalogued at approximately 1:190. Its side walls are not shown in full and its dimensions are supplied on the main plan. It is useful for identifying the local bay composition, but it cannot independently supply the complete boundary geometry.

Sources:
- [Ashby 2 — ground-level plan](https://collections.soane.org/ARC10192)
- [Ashby 3 — one-bay ground-level plan](https://collections.soane.org/ARC18330)

## Sections — Ashby 39 and 39A

The sectional drawings explain how the level plans relate vertically, but neither should be copied as a single ordinary section.

**Ashby 39** is a longitudinal section combined with a perspectival arena view. The catalogue states that its sectional part combines staircases from three adjacent plan wedges:

- One route occupies **two wedges**. It starts at the inner of the paired external annular corridors, rises inward towards the arena, reaches a vaulted mezzanine landing, turns back, then rises outward to an outer annular corridor on the first floor. The upper return flight crosses a stair moving in the opposite direction.
- A second route occupies **one adjacent wedge**. It starts at the central annular corridor and rises outward in a much steeper single flight to the same first-floor outer corridor.
- The drawing omits some steps and a half landing. Its arena view is perspectival reconstruction, not a strict section.

Source: [Sir John Soane's Museum — Ashby 39](https://collections.soane.org/OBJECT5505).

**Ashby 39A** is a complementary cross-section, also composed from three adjacent wedges. It shows two ground-level stairways: one occupying two wedges and turning back after an inward ascent, and another occupying one adjacent wedge with a steeper outward ascent. The catalogue notes omitted landings and steps, corrections to the steep flight, and incomplete treatment above the second storey.

Source: [Sir John Soane's Museum — Ashby 39A](https://collections.soane.org/ARC14528).

The practical modelling consequence is important: **these are two separate circulation routes distributed across three adjacent wedges**, not one stair stack to be repeated inside a single bay. Ashby 39/39A should constrain route topology and vertical relationships; exact wedge IDs and coordinates still need plan registration.

## Implementation rules

1. Keep `C` and `E` distinct; they ascend in opposite directions.
2. Keep `T` and `TO` as transverse connections, not radial stairs.
3. Do not generate a repeated staircase in every bay.
4. Do not connect the three level-3 circuits to arbitrary level-2 bays.
5. Register Ashby 4 and Ashby 5 to Ashby 2 before assigning global bay IDs or angles.
6. Keep all dimensions inferred from drawings labelled as measured, scaled estimate or provisional, with the source and scale recorded.

## Validation

Run:

```bash
python3 scripts/validate_access_topology.py
```

The validator checks the 20-entry quadrant sequence, the 80-bay total, the three 16-opening circuits, and the eight-versus-four stair-flight distinction. It does not claim geometric registration or archaeological accuracy.
