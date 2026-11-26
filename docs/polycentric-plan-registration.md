# Polycentric plan registration

## Objective

Replace the equal-sector placeholder with a traceable reconstruction of the Colosseum's ground-plan construction. This pass is deliberately a registration workflow, not a claim that unmeasured pixel coordinates are archaeological dimensions.

## Primary evidence

- Sir John Soane's Museum, SM volume 115/2, Folio 2 recto (Ashby 2), ground-level plan, approximate scale 1:1000: https://collections.soane.org/ARC10192
- Sir John Soane's Museum, SM volume 115/3b, Folio 2 verso (Ashby 3), one-bay plan, approximate scale 1:190: https://collections.soane.org/ARC18330

The museum catalogue describes four concentric-circle construction systems, each with a visible centre. The two smaller-circle centres lie on the long axis inside the arena; the larger-circle centres lie on the cross axis outside the arena. The four centres form a rhombus. These centres also determine the bearings of radial cavea walls. The two walls beside the long-axis entrances are exceptions and are nearly parallel. The museum describes the plan as close to modern surveys.

## Registration model

The workflow separates three kinds of information:

1. **Image registration:** source image dimensions, crop, control points and an affine pixel-to-model transform.
2. **Polycentric boundary tracing:** explicit circular arc segments, each with a measured centre, radius and angular interval. Arc segments are not silently forced into a mathematical ellipse.
3. **Radial-wall tracing:** measured wall bearing records, with a source focal centre and an explicit entrance-exception classification where applicable.

The template `data/polycentric_plan_registration.json` is intentionally marked `unregistered`. It contains no invented centre coordinates, radii, wall bearings or dimensions. The generator refuses to produce a purported archaeological plan until the calibration is populated and marked registered.

## Coordinate convention

- Model coordinates are metres, X along the long axis and Y along the cross axis.
- Image coordinates use pixel origin at the top-left.
- The affine transform maps image pixels to model XY.
- Arc angles are radians in model XY, counter-clockwise from +X.
- Each arc stores its own centre and radius; endpoints are sampled from its measured angular interval.
- Radial wall records store the focal point and bearing in model coordinates. A wall is a finite segment with explicit inner and outer radii.

## Next measurement task

Register the Ashby 2 whole plan first, using its long and cross axes plus the four construction-point locations. Use the one-bay Ashby 3 drawing as a local detail cross-check, not as an independent source of missing dimensions: its catalogue explicitly says its side walls are incomplete and dimensions are on the main plan.

Record uncertainty and source pixel coordinates for every measured item. Do not scale the 1:190 drawing and 1:1000 plan independently and assume their scan margins are equivalent.

## Validation gates

- Four distinct focal points form a non-degenerate rhombus within the declared measurement tolerance.
- Every traced boundary arc has a positive radius, valid interval and explicit source annotation.
- Adjacent arc endpoints meet within the declared closure tolerance.
- Radial walls reference one of the four construction centres, except explicitly classified entrance exceptions.
- The generated plan records its input calibration hash, source references and uncertainty.
- All output remains marked provisional until compared with a modern measured survey.

## Scope boundary

This milestone produces a ground-plan registration and radial-bearing framework. It does not yet generate the full arena/cavea/outer facade or stairs. Circulation is a separate registration pass against Ashby 4, Ashby 5 and Ashby 39/39A.
