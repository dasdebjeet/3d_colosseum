import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Connected, low masonry patchwork in the southern collapse sector.
// Keep the southern remnants in project space so their -Z sector aligns with the three surviving wall systems.
// Individual fractured stones interlock into one broad inner-to-outer
// southern ground patch crossing the middle-wall line; they are not isolated rubble islands or walls.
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
    const narrowEnd = 0.62 + hash(seed, 1) * 0.08;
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
    // The reference shows a small number of very large trapezoidal units.
    // Each unit spans the full inner-to-outer corridor in one piece; do not
    // subdivide the radial width into rows of small paving-like stones.
    const targetBlockLength = 6.8;
    const angularStep = targetBlockLength / meanRadius;
    const patchRanges = [
      [start, start + THREE.MathUtils.degToRad(18)],
      [end - THREE.MathUtils.degToRad(18), end]
    ];
    let stoneCount = 0;

    for (const [patchIndex, [patchStart, patchEnd]] of patchRanges.entries()) {
      const segmentCount = Math.max(3, Math.ceil((patchEnd - patchStart) / angularStep));
      const angularStepExact = (patchEnd - patchStart) / segmentCount;
      const patchCenter = (patchStart + patchEnd) * 0.5;
      for (let column = 0; column < segmentCount; column += 1) {
        const seed = seedOffset * 100000 + patchIndex * 1000 + column + 500;
        const angle = patchStart + (column + 0.5) * angularStepExact +
          (hash(seed, 31) - 0.5) * angularStepExact * 0.18;
        const clampedAngle = THREE.MathUtils.clamp(angle, start, end);
        const innerPoint = new THREE.Vector3(
          innerBoundaryRx * Math.cos(clampedAngle), 0,
          innerBoundaryRy * Math.sin(clampedAngle)
        );
        const outerPoint = new THREE.Vector3(
          outerBoundaryRx * Math.cos(clampedAngle), 0,
          outerBoundaryRy * Math.sin(clampedAngle)
        );
        const outward = outerPoint.clone().sub(innerPoint).normalize();
        const tangent = new THREE.Vector3(
          -((innerBoundaryRx + outerBoundaryRx) * 0.5) * Math.sin(clampedAngle), 0,
          ((innerBoundaryRy + outerBoundaryRy) * 0.5) * Math.cos(clampedAngle)
        );
        tangent.addScaledVector(outward, -tangent.dot(outward)).normalize();

        const radialGap = outerPoint.distanceTo(innerPoint);
        const width = targetBlockLength * (1.12 + hash(seed, 13) * 0.16);
        const depth = radialGap + 0.42 + hash(seed, 14) * 0.24;
        const height = 0.34 + hash(seed, 15) * 0.66;
        const alongOffset = (hash(seed, 16) - 0.5) * 0.22;
        const radialOffset = radialGap * 0.5;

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
        stone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(up, (hash(seed, 19) - 0.5) * 0.045));
        stone.position.y = 0.012 + hash(seed, 17) * 0.035;
        stone.name = "Southern large trapezoidal ground masonry | " + label + " | unit " + (column + 1);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "single large trapezoidal ground-masonry unit",
          corridor: label,
          radialCourses: 1,
          connects: ["surviving inner-wall footing", "surviving outer-wall footing"],
          height,
          footprint: "one large four-sided trapezoid spanning the full inner-to-outer corridor",
          radialDepth: depth,
          continuousPatchwork: true
        };
        corridor.add(stone);

        // Small square footing stones sit at the middle- and outer-wall
        // lines, while the main trapezoid remains one uninterrupted unit.
        const baseHeight = 0.30 + hash(seed, 22) * 0.16;
        const baseSize = 2.55 + hash(seed, 23) * 0.22;
        const baseRotation = new THREE.Matrix4().makeBasis(tangent, outward, up);
        const baseQuaternion = new THREE.Quaternion().setFromRotationMatrix(baseRotation);
        const wallBaseLocations = [
          { label: "middle-wall", rx: middleRx, ry: middleRy },
          { label: "outer-wall", rx: outerRx, ry: outerRy }
        ];
        for (const [baseIndex, wallBase] of wallBaseLocations.entries()) {
          const basePoint = new THREE.Vector3(
            wallBase.rx * Math.cos(clampedAngle), 0,
            wallBase.ry * Math.sin(clampedAngle)
          );
          const baseGeometry = new THREE.BoxGeometry(baseSize, baseSize, baseHeight);
          const base = new THREE.Mesh(baseGeometry, palette[(stoneCount + baseIndex + 2) % palette.length]);
          base.quaternion.copy(baseQuaternion);
          base.position.copy(basePoint);
          base.position.y = baseHeight * 0.5 + 0.018;
          base.name = "Southern square wall-footing stone | " + wallBase.label + " | unit " + (column + 1);
          base.castShadow = true;
          base.receiveShadow = true;
          base.userData = {
            type: "small square stone wall footing",
            wall: wallBase.label,
            supports: "large single trapezoidal ground-masonry unit",
            footprint: "square"
          };
          corridor.add(base);
        }
        stoneCount += 1;
      }
    }

    corridor.userData = {
      type: "continuous broken ground masonry patchwork",
      corridor: label,
      radialCourses: 1,
      stoneCount,
      sectorDegrees: [195, 345],
      patchRangesDegrees: [[195, 213], [327, 345]],
      construction: "two broad terminal patches built from a small number of large individual trapezoidal units; each unit spans the full inner-to-outer corridor in one piece, with small square footing stones at the middle and outer walls; central southern collapse forecourt remains open, with no continuous ring, paving or rebuilt wall"
    };
    remnants.add(corridor);
  }

  buildCorridor(
    "inner-to-outer",
    innerRx + wallDepth / 2,
    innerRy + wallDepth / 2,
    outerRx - wallDepth / 2,
    outerRy - wallDepth / 2,
    11
  );

  remnants.userData = {
    type: "southern continuous collapsed ground masonry",
    location: "one broad southern ground-masonry patch spanning inner-to-outer walls across the middle-wall line",
    sectorDegrees: [195, 345],
    corridorCount: 1,
    radialCourses: 1,
    archaeologicalDistinction: "large individual trapezoidal ancient ground-masonry units spanning from the inner wall to the outer wall at the surviving southern ends, across the middle-wall line, distinct from modern forecourt paving and route markers",
    referenceRule: "use a small number of large single trapezoidal masonry units, each spanning the full inner-to-outer corridor with long uninterrupted faces; add small square stone bases at the middle and outer walls; keep the central southern forecourt open and do not subdivide the units into small stones or courses"
  };

  parent.add(remnants);
  return remnants;
}
