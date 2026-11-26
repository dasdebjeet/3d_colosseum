# Codex Coner plan registration

## Registration status

**Orientation is resolved; geometric registration is not yet fitted.** This distinction matters: the four drawings are not four independent images that can be overlaid in their displayed orientations.

## Source-sheet facts

The Soane Museum catalogues Ashby 2, Ashby 4 and Ashby 5 at approximately 1:1000, each on laid paper measuring 231 × 164 mm. Ashby 3 is a local one-bay drawing at approximately 1:190, without its own dimensions; the catalogue says the dimensions are supplied on the main plan.

| Drawing | Side | Scale | Registration role |
|---|---|---:|---|
| Ashby 2 / SM 115/2 | Recto | ~1:1000 | Master ground plan and construction geometry |
| Ashby 3 / SM 115/3b | Verso | ~1:190 | Local one-bay detail |
| Ashby 4 / SM 115/4 | Recto | ~1:1000 | Second-level substructure and stairs |
| Ashby 5 / SM 115/5 | Verso | ~1:1000 | Third-level seating and access points |

Primary catalogue records:
- [Ashby 2](https://collections.soane.org/ARC10192)
- [Ashby 3](https://collections.soane.org/ARC18330)
- [Ashby 4](https://collections.soane.org/ARC18331)
- [Ashby 5](https://collections.soane.org/ARC18332)

## Recto/verso correction

Ashby 2 and Ashby 4 are recto drawings. Ashby 3 and Ashby 5 are verso drawings. The catalogue records the binding/stitching edge on opposite sides for the verso sheets. That identifies which side of the folio is shown, but it does **not** prove that the plan drawing itself is mirrored relative to the recto drawings. After perspective correction, test both direct and horizontally reflected candidates against multiple architectural landmarks. Accept the orientation only when long-axis entrances, cross-axis geometry and distinctive access clusters agree.

This is not a cosmetic flip. An unjustified reflection can put the long-axis entrances and the access pattern on the wrong side of the building.

## Shared coordinate frame

- Origin: intersection of the long and cross axes, estimated from Ashby 2.
- X: cross-axis, positive east.
- Y: long-axis, positive north (the north/south orientation is inscribed on Ashby 2).
- Units: metres.
- The four construction foci remain separate points; they are not collapsed into the coordinate origin.

Ashby 2 describes the plan as concentric ovals generated from four sets of concentric circles. Two foci lie on the long axis inside the arena; two lie on the cross axis just outside it. The four foci form a notional rhombus and govern the radial-wall bearings. The two walls immediately beside the long-axis entrances are exceptions and use separate focal points. This is why a uniform 4.5° fan is not a valid substitute for registration.

## Registration procedure

1. Rectify the four photographed sheets to their physical 164 × 231 mm paper boundaries. Do not use the image canvas bounds as the paper bounds.
2. For Ashby 3 and Ashby 5, test both direct and horizontally reflected orientations; use the architectural content, not the binding edge alone, to resolve handedness.
3. Register Ashby 4 and Ashby 5 to Ashby 2 using at least four non-collinear architectural correspondences. Prefer stable geometric features: arena/cavea boundaries where shown, annular corridor intersections, and long-/cross-axis entrance geometry.
4. Fit and report transforms and residuals. Reject poor fits rather than warping the drawings until they appear to agree.
5. Use Ashby 3 to refine the local bay composition only after its truncated side-wall edges are accounted for.
6. Trace the four construction foci and radial-wall rays from Ashby 2. Keep the special long-axis entrance walls separate from the standard focus-generated walls.
7. Only after these steps assign global bay IDs, azimuths and level-to-level access mappings.

## What is deliberately not filled in yet

The catalogue preview images are not sufficiently precise for me to claim measured pixel coordinates from the current view. The registration data therefore contains no fabricated landmarks, bearings or fitted transforms, and leaves verso handedness unresolved pending landmark comparison. The next input needed for a real fit is the original-resolution image files (or manually reviewed landmark coordinates from them).

## Validation

```bash
python3 scripts/validate_plan_registration.py
```

The validator checks source identities, sheet dimensions and recto/verso orientation policy. It does not claim that geometric registration has been completed.
