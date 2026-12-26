import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Connected, low masonry patchwork in the southern collapse sector.
// Keep the southern remnants in project space so their -Z sector aligns with the three surviving wall systems.
// Individual fractured stones interlock into continuous runs across BOTH
// lost ambulatory corridors; they are not isolated rubble islands or walls.
export function buildSouthernInterwallGroundRemnants(parent, materials, receivingDatum) {
  const remnants = new THREE.Group();
  remnants.name = "Southern collapse | continuous broken ground masonry between inner, middle and outer walls";

  const wallDepth = 2.8;
  const innerRx = receivingDatum.rx + 1.5;
  const innerRy = receivingDatum.ry + 1.5;
  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;

  const baseMaterial = createArchitecturalGreyMaterial(materials.pale, 0x92958f, 73, 0.045, 0.96);
  const palette = [baseMaterial, baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone()];
  palette[1].color.set(0x858b86);
  palette[2].color.set(0xa1a197);
  palette[3].color.set(0x777e7a);
  palette[4].color.set(0x99968b);

  const start = THREE.MathUtils.degToRad(195);
  const end = THREE.MathUtils.degToRad(345);
  const up = new THREE.Vector3(0, 1, 0);

  const hash = (index, salt = 0) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  function makeBrokenFootprint(width, depth, seed) {
    // The surviving ground-wall fragments in the references read as
    // roughly trapezoidal masonry units, not rounded rubble or octagonal pavers.
    // Keep four dominant faces, with small per-block variations so adjacent
    // stones still interlock as an irregular archaeological patch.
    const hw = width / 2;
    const hd = depth / 2;
    const narrowEnd = 0.82 + hash(seed, 1) * 0.08;
    const wideEnd = 0.96 + hash(seed, 2) * 0.08;
    const skew = (hash(seed, 3) - 0.5) * width * 0.12;
    const nearY = -hd * (0.90 + hash(seed, 4) * 0.10);
    const farY = hd * (0.88 + hash(seed, 5) * 0.12);
    const shape = new THREE.Shape();
    shape.moveTo(-hw * narrowEnd + skew, nearY);
    shape.lineTo(hw * narrowEnd + skew, nearY * (0.96 + hash(seed, 6) * 0.04));
    shape.lineTo(hw * wideEnd, farY);
    shape.lineTo(-hw * wideEnd, farY * (0.96 + hash(seed, 7) * 0.04));
    shape.closePath();
    return shape;
  }

  function buildCorridor(label, innerBoundaryRx, innerBoundaryRy, outerBoundaryRx, outerBoundaryRy, seedOffset) {
    const corridor = new THREE.Group();
    corridor.name = "Southern continuous broken masonry | " + label;

    const meanRadius = (
      (innerBoundaryRx + outerBoundaryRx) * 0.5 +
      (innerBoundaryRy + outerBoundaryRy) * 0.5
    ) * 0.5;
    const targetBlockLength = 2.8;
    const angularStep = targetBlockLength / meanRadius;
    // The aerial references show a mostly open southern forecourt with only
    // short surviving ground-level masonry runs near the ends of the lost
    // ambulatory. Keep each run internally connected, but leave the centre
    // of the collapse sector open instead of drawing two continuous rings.
    const patchRanges = [
      [start, start + THREE.MathUtils.degToRad(18)],
      [end - THREE.MathUtils.degToRad(18), end]
    ];
    let stoneCount = 0;

    // Each terminal patch spans the corridor as connected, overlapping
    // masonry, but its perimeter and joints are deliberately irregular.
    // The short runs stop well before the centre of the southern forecourt.
    for (const [patchIndex, [patchStart, patchEnd]] of patchRanges.entries()) {
      const segmentCount = Math.ceil((patchEnd - patchStart) / angularStep);
      const angularStepExact = (patchEnd - patchStart) / segmentCount;
      for (let row = 0; row < 3; row += 1) {
        const rowStagger = (hash(seedOffset * 1000 + patchIndex * 10 + row, 31) - 0.5) * angularStepExact * 0.42;
        for (let column = -1; column <= segmentCount; column += 1) {
          const angle = patchStart + column * angularStepExact + rowStagger;
          if (angle < patchStart - angularStepExact * 0.55 || angle > patchEnd + angularStepExact * 0.55) continue;

        const clampedAngle = THREE.MathUtils.clamp(angle, start, end);
        const innerPoint = new THREE.Vector3(
          innerBoundaryRx * Math.cos(clampedAngle), 0,
          innerBoundaryRy * Math.sin(clampedAngle)
        );
        const outerPoint = new THREE.Vector3(
          outerBoundaryRx * Math.cos(clampedAngle), 0,
          outerBoundaryRy * Math.sin(clampedAngle)
        );
        // Measure and place each course along the actual inner-to-outer
        // boundary chord, not the ellipse normal. This keeps the three
        // overlapping courses tied to both surviving wall footings.
        const outward = outerPoint.clone().sub(innerPoint).normalize();
        const tangent = new THREE.Vector3(
          -((innerBoundaryRx + outerBoundaryRx) * 0.5) * Math.sin(clampedAngle), 0,
          ((innerBoundaryRy + outerBoundaryRy) * 0.5) * Math.cos(clampedAngle)
        );
        tangent.addScaledVector(outward, -tangent.dot(outward)).normalize();

        const radialGap = outerPoint.distanceTo(innerPoint);
        const localCourseDepth = radialGap / 3;
        const seed = seedOffset * 100000 + patchIndex * 1000 + row * 10000 + column + 500;
        // Keep the narrow end wider than the angular placement interval so
        // neighbouring trapezoids overlap and the patch reads as connected masonry.
        const width = targetBlockLength * (1.72 + hash(seed, 13) * 0.12);
        // Extra radial overlap makes adjacent courses physically meet instead
        // of reading as three separate strips of neatly laid paving.
        const depth = localCourseDepth + 0.34 + hash(seed, 14) * 0.20;
        const height = 0.28 + hash(seed, 15) * 0.78;
        const alongOffset = (hash(seed, 16) - 0.5) * 0.14;
        const radialOffset = row * localCourseDepth + localCourseDepth * 0.5 + (hash(seed, 18) - 0.5) * 0.12;

        const geometry = new THREE.ExtrudeGeometry(makeBrokenFootprint(width, depth, seed), {
          depth: height,
          bevelEnabled: false,
          steps: 1,
          curveSegments: 1
        });
        geometry.computeVertexNormals();

        const stone = new THREE.Mesh(geometry, palette[stoneCount % palette.length]);
        stone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, outward, up));
        stone.position.copy(innerPoint)
          .addScaledVector(tangent, alongOffset)
          .addScaledVector(outward, radialOffset);
        stone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(up, (hash(seed, 19) - 0.5) * 0.12));
        stone.position.y = 0.012 + hash(seed, 17) * 0.035;
        stone.name = "Southern connected ground masonry | " + label + " | course " + (row + 1) + " | block " + (column + 2);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "individual fractured block within continuous connected masonry patch",
          corridor: label,
          radialCourse: row + 1,
          connects: label === "inner-to-middle"
            ? ["surviving inner-wall footing", "surviving middle-wall footing"]
            : ["surviving middle-wall footing", "surviving outer-wall footing"],
          height,
          footprint: "four-sided trapezoidal masonry block with a narrower end and a wider end",
          radialDepth: depth,
          continuousPatchwork: true
        };
        corridor.add(stone);
        stoneCount += 1;
        }
      }
    }

    corridor.userData = {
      type: "continuous broken ground masonry patchwork",
      corridor: label,
      radialCourses: 3,
      stoneCount,
      sectorDegrees: [195, 345],
      patchRangesDegrees: [[195, 213], [327, 345]],
      construction: "two extended connected terminal patches of predominantly trapezoidal masonry blocks, with narrower and wider ends, staggered joints and uneven heights; central southern collapse forecourt remains open, with no continuous ring, paving or rebuilt wall"
    };
    remnants.add(corridor);
  }

  buildCorridor(
    "inner-to-middle",
    innerRx + wallDepth / 2,
    innerRy + wallDepth / 2,
    middleRx - wallDepth / 2,
    middleRy - wallDepth / 2,
    11
  );

  buildCorridor(
    "middle-to-outer",
    middleRx + wallDepth / 2,
    middleRy + wallDepth / 2,
    outerRx - wallDepth / 2,
    outerRy - wallDepth / 2,
    29
  );

  remnants.userData = {
    type: "southern continuous collapsed ground masonry",
    location: "both southern inter-wall corridors: inner-to-middle and middle-to-outer",
    sectorDegrees: [195, 345],
    corridorCount: 2,
    radialCourses: 3,
    archaeologicalDistinction: "short connected patches of low trapezoidal ancient masonry blocks at the surviving ends of both lost inter-wall corridors, distinct from modern forecourt paving and route markers",
    referenceRule: "keep each terminal patch internally connected and tied into the surviving wall footings, while leaving the central southern forecourt open; do not create continuous annular bands, isolated rubble piles or rebuilt walls"
  };

  parent.add(remnants);
  return remnants;
}
