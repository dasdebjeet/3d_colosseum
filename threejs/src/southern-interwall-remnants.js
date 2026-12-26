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

  function buildCorridor(label, innerBoundaryRx, innerBoundaryRy, outerBoundaryRx, outerBoundaryRy, seedOffset) {
    const corridor = new THREE.Group();
    corridor.name = "Southern continuous broken masonry | " + label;

    const meanRadius = (
      (innerBoundaryRx + outerBoundaryRx) * 0.5 +
      (innerBoundaryRy + outerBoundaryRy) * 0.5
    ) * 0.5;
    // Each terminal patch is one broad unit whose tangential width matches
    // two 12 m clear arched doorways in the inner wall (24 m total).
    // Keep it as one uninterrupted trapezoidal mesh across the full radial gap.
    const targetBlockLength = 24.0;
    const angularStep = targetBlockLength / meanRadius;
    const patchRanges = [
      [start, start + THREE.MathUtils.degToRad(18)],
      [end - THREE.MathUtils.degToRad(18), end]
    ];
    let stoneCount = 0;

    for (const [patchIndex, [patchStart, patchEnd]] of patchRanges.entries()) {
      const segmentCount = 1;
      const patchCenter = (patchStart + patchEnd) * 0.5;
      for (let column = 0; column < segmentCount; column += 1) {
        const seed = seedOffset * 100000 + patchIndex * 1000 + column + 500;
        // Build the unit from points sampled directly on both elliptical
        // wall datums. Its outer arc is 24 m wide; the inner arc tapers
        // naturally to make one broad curved trapezoid.
        const clampedAngle = patchCenter;
        const meanRx = (innerBoundaryRx + outerBoundaryRx) * 0.5;
        const meanRy = (innerBoundaryRy + outerBoundaryRy) * 0.5;
        const maxHalfAngle = targetBlockLength / (2 * meanRadius);
        const innerHalfAngle = maxHalfAngle * 0.72;
        const outerHalfAngle = maxHalfAngle;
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
          -meanRx * Math.sin(clampedAngle), 0,
          meanRy * Math.cos(clampedAngle)
        );
        tangent.addScaledVector(outward, -tangent.dot(outward)).normalize();
        const localOutward = outward.clone()
          .addScaledVector(tangent, -outward.dot(tangent)).normalize();
        const localOrigin = innerPoint.clone().add(outerPoint).multiplyScalar(0.5);
        const toLocal = (point) => {
          const delta = point.clone().sub(localOrigin);
          return new THREE.Vector2(delta.dot(tangent), delta.dot(localOutward));
        };
        const shape = new THREE.Shape();
        const arcSegments = 48;
        for (let i = 0; i <= arcSegments; i += 1) {
          const angle = clampedAngle - innerHalfAngle + (innerHalfAngle * 2 * i) / arcSegments;
          const point = new THREE.Vector3(
            innerBoundaryRx * Math.cos(angle), 0,
            innerBoundaryRy * Math.sin(angle)
          );
          const local = toLocal(point);
          if (i === 0) shape.moveTo(local.x, local.y);
          else shape.lineTo(local.x, local.y);
        }
        for (let i = arcSegments; i >= 0; i -= 1) {
          const angle = clampedAngle - outerHalfAngle + (outerHalfAngle * 2 * i) / arcSegments;
          const point = new THREE.Vector3(
            outerBoundaryRx * Math.cos(angle), 0,
            outerBoundaryRy * Math.sin(angle)
          );
          const local = toLocal(point);
          shape.lineTo(local.x, local.y);
        }
        shape.closePath();

        const radialGap = outerPoint.distanceTo(innerPoint);
        const depth = radialGap;
        const height = 0.34 + hash(seed, 15) * 0.66;

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
          steps: 1,
          curveSegments: 1
        });
        geometry.computeVertexNormals();

        const stone = new THREE.Mesh(geometry, palette[stoneCount % palette.length]);
        stone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, localOutward, up));
        stone.position.copy(localOrigin);
        stone.position.y = 0.012 + hash(seed, 17) * 0.035;
        stone.name = "Southern large trapezoidal ground masonry | " + label + " | unit " + (column + 1);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "single curved trapezoidal ground-masonry unit",
          corridor: label,
          radialCourses: 1,
          connects: ["surviving inner-wall footing", "surviving outer-wall footing"],
          height,
          footprint: "one continuous curved trapezoid with sampled elliptical inner and outer edges spanning the full inner-to-outer corridor",
          radialDepth: depth,
          continuousPatchwork: true
        };
        corridor.add(stone);

        // Small square footing stones sit at the middle- and outer-wall
        // lines, while the main trapezoid remains one uninterrupted unit.
        const baseHeight = 0.30 + hash(seed, 22) * 0.16;
        const baseSize = 2.55 + hash(seed, 23) * 0.22;
        const wallBaseLocations = [
          // The middle-wall square is centred on its curved wall line.
          { label: "middle-wall", rx: middleRx, ry: middleRy, inwardOffset: 0 },
          // Offset the outer square inward along the true ellipse normal so
          // it stays inside the trapezoid, not outside the outer wall.
          { label: "outer-wall", rx: outerRx, ry: outerRy, inwardOffset: wallDepth / 2 + baseSize / 2 }
        ];
        for (const [baseIndex, wallBase] of wallBaseLocations.entries()) {
          const wallPoint = new THREE.Vector3(
            wallBase.rx * Math.cos(clampedAngle), 0,
            wallBase.ry * Math.sin(clampedAngle)
          );
          const localTangent = new THREE.Vector3(
            -wallBase.rx * Math.sin(clampedAngle), 0,
            wallBase.ry * Math.cos(clampedAngle)
          ).normalize();
          const baseOutward = new THREE.Vector3(
            Math.cos(clampedAngle) / wallBase.rx, 0,
            Math.sin(clampedAngle) / wallBase.ry
          ).normalize();
          const basePoint = wallPoint.addScaledVector(baseOutward, -wallBase.inwardOffset);
          const localBaseQuaternion = new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(localTangent, baseOutward, up)
          );
          const baseGeometry = new THREE.BoxGeometry(baseSize, baseSize, baseHeight);
          const base = new THREE.Mesh(baseGeometry, palette[(stoneCount + baseIndex + 2) % palette.length]);
          base.quaternion.copy(localBaseQuaternion);
          base.position.copy(basePoint);
          // Embed the square footing in the upper face of the large unit:
          // most of its height is buried, leaving a small raised stone face.
          base.position.y = stone.position.y + height - baseHeight * 0.32;
          base.name = "Southern square wall-footing stone | " + wallBase.label + " | unit " + (column + 1);
          base.castShadow = true;
          base.receiveShadow = true;
          base.userData = {
            type: "small square stone insert embedded within large trapezoidal unit",
            wall: wallBase.label,
            followsWallOutline: true,
            supports: "large single trapezoidal ground-masonry unit",
            footprint: "square, aligned to the local tangent and true normal of the wall ellipse"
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
      construction: "two broad terminal patches, one single curved trapezoidal mesh per patch; its 24 m outer arc equals two 12 m inner-wall arched doorways, and both long edges follow the inner and outer elliptical wall curves; square stone inserts are embedded inside the unit and aligned to the middle- and outer-wall elliptical outlines; central southern collapse forecourt remains open"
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
    referenceRule: "one large single curved trapezoidal unit per southern terminal patch, with a 24 m outer arc equal to two inner-wall arched doorways; make both long edges follow the elliptical wall curvature; embed square stone inserts within each large unit along the curved outlines of the middle and outer walls; keep the central southern forecourt open"
  };

  parent.add(remnants);
  return remnants;
}
