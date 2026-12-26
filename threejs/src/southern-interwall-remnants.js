import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Archaeological ground remnants in the southern collapse sector.
// The two lost ambulatory corridors are treated independently: sparse,
// connected masonry islands run from one surviving wall footing to the next.
// Large open intervals remain between islands; no low annular wall is rebuilt.
export function buildSouthernInterwallGroundRemnants(parent, materials, receivingDatum) {
  const remnants = new THREE.Group();
  remnants.name = "Southern collapse | connected ground-level patches between inner, middle and outer walls";

  const wallDepth = 2.8;
  const innerRx = receivingDatum.rx + 1.5;
  const innerRy = receivingDatum.ry + 1.5;
  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;

  const baseMaterial = createArchitecturalGreyMaterial(
    materials.pale, 0x92958f, 73, 0.045, 0.96
  );
  const palette = [
    baseMaterial,
    baseMaterial.clone(),
    baseMaterial.clone(),
    baseMaterial.clone(),
    baseMaterial.clone()
  ];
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

  // Unevenly spaced islands intentionally leave the archaeological ground
  // open between surviving fragments. Every island spans its own corridor
  // radially, but the islands do not join into a continuous circumferential band.
  const patchPositions = [0.035, 0.135, 0.245, 0.365, 0.485, 0.605, 0.725, 0.845, 0.955];

  function buildCorridor(label, innerBoundaryRx, innerBoundaryRy, outerBoundaryRx, outerBoundaryRy, seedOffset) {
    const corridor = new THREE.Group();
    corridor.name = "Southern ground remnants | " + label;
    const middleRx = innerBoundaryRx;
    const middleRy = innerBoundaryRy;
    const outerRx = outerBoundaryRx;
    const outerRy = outerBoundaryRy;
    const averageRadius = (middleRx + outerRx + middleRy + outerRy) / 4;
    let stoneCount = 0;

    for (let patchIndex = 0; patchIndex < patchPositions.length; patchIndex += 1) {
      const t = patchPositions[patchIndex] + (hash(patchIndex + seedOffset, 1) - 0.5) * 0.012;
      const centreAngle = start + (end - start) * t;
      const middlePoint = new THREE.Vector3(
        middleRx * Math.cos(centreAngle), 0,
        middleRy * Math.sin(centreAngle)
      );
      const tangent = new THREE.Vector3(
        -middleRx * Math.sin(centreAngle), 0,
        middleRy * Math.cos(centreAngle)
      ).normalize();
      const outward = new THREE.Vector3(
        Math.cos(centreAngle) / middleRx, 0,
        Math.sin(centreAngle) / middleRy
      ).normalize();

      const radialGap = Math.hypot(
        (outerRx - middleRx) * Math.cos(centreAngle),
        (outerRy - middleRy) * Math.sin(centreAngle)
      );
      const patchWidth = 5.2 + hash(patchIndex + seedOffset, 2) * 3.0;
      const columns = 2 + Math.floor(hash(patchIndex + seedOffset, 3) * 3);
      const cellWidth = patchWidth / columns;
      const patchDrift = (hash(patchIndex + seedOffset, 4) - 0.5) * 0.9;

      // Three low radial courses form a single small remnant island. The
      // slight overlaps tie the stones together and into both wall footings.
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const stoneIndex = seedOffset * 1000 + patchIndex * 20 + row * 5 + column;
          const height = 0.18 + hash(stoneIndex, 5) * 0.52;
          const stoneWidth = cellWidth * (0.80 + hash(stoneIndex, 18) * 0.38) + 0.16;
          const tangentOffset =
            (column - (columns - 1) / 2) * cellWidth +
            (hash(stoneIndex, 6) - 0.5) * 0.76 +
            patchDrift +
            (row % 2 === 0 ? -0.24 : 0.24);

          const stoneDepth = radialGap / 3 + 0.22 + (hash(stoneIndex, 19) - 0.5) * 0.22;
          const half = stoneWidth / 2;
          const shape = new THREE.Shape();
          shape.moveTo(-half, 0);
          shape.lineTo(half * (0.86 + hash(stoneIndex, 7) * 0.14), 0);
          shape.lineTo(
            half * (0.66 + hash(stoneIndex, 8) * 0.28),
            height * (0.24 + hash(stoneIndex, 9) * 0.24)
          );
          shape.lineTo(
            half * (0.12 + hash(stoneIndex, 10) * 0.24),
            height * (0.68 + hash(stoneIndex, 11) * 0.26)
          );
          shape.lineTo(
            -half * (0.18 + hash(stoneIndex, 12) * 0.18),
            height * (0.44 + hash(stoneIndex, 13) * 0.28)
          );
          shape.lineTo(
            -half * (0.68 + hash(stoneIndex, 14) * 0.22),
            height * (0.76 + hash(stoneIndex, 15) * 0.20)
          );
          shape.lineTo(-half * (0.92 + hash(stoneIndex, 16) * 0.08), height * 0.18);
          shape.closePath();

          const geometry = new THREE.ExtrudeGeometry(shape, {
            depth: stoneDepth,
            bevelEnabled: false,
            steps: 1,
            curveSegments: 1
          });
          geometry.computeVertexNormals();

          const stone = new THREE.Mesh(geometry, palette[stoneCount % palette.length]);
          const basis = new THREE.Matrix4().makeBasis(tangent.clone().negate(), up, outward);
          stone.quaternion.setFromRotationMatrix(basis);
          stone.position.copy(middlePoint)
            .addScaledVector(tangent, tangentOffset)
            .addScaledVector(outward, row * (radialGap / 3) - 0.10);
          stone.position.y = 0.012 + hash(stoneIndex, 17) * 0.025;
          stone.name =
            "Southern ground remnant | " + label +
            " | island " + (patchIndex + 1) +
            " | course " + (row + 1) +
            " | block " + (column + 1);
          stone.castShadow = true;
          stone.receiveShadow = true;
          stone.userData = {
            type: "individual low fractured ancient masonry block",
            corridor: label,
            island: patchIndex + 1,
            radialCourse: row + 1,
            connects: label === "inner-to-middle"
              ? ["surviving inner-wall footing", "surviving middle-wall footing"]
              : ["surviving middle-wall footing", "surviving outer-wall footing"],
            height,
            radialDepth: stoneDepth
          };
          corridor.add(stone);
          stoneCount += 1;
        }
      }
    }

    corridor.userData = {
      type: "discontinuous southern ground masonry islands",
      corridor: label,
      islandCount: patchPositions.length,
      stoneCount,
      sectorDegrees: [195, 345],
      construction: "nine separated irregular low masonry islands; each island spans and keys into the two bounding surviving wall footings; long open archaeological intervals remain between islands"
    };
    remnants.add(corridor);
  }

  // Inner receiving wall to intermediate arcade.
  buildCorridor(
    "inner-to-middle",
    innerRx + wallDepth / 2,
    innerRy + wallDepth / 2,
    middleRx - wallDepth / 2,
    middleRy - wallDepth / 2,
    11
  );

  // Intermediate arcade to monumental outer wall.
  buildCorridor(
    "middle-to-outer",
    middleRx + wallDepth / 2,
    middleRy + wallDepth / 2,
    outerRx - wallDepth / 2,
    outerRy - wallDepth / 2,
    29
  );

  remnants.userData = {
    type: "southern collapsed ground masonry",
    location: "both southern inter-wall corridors: inner-to-middle and middle-to-outer",
    sectorDegrees: [195, 345],
    corridorCount: 2,
    islandsPerCorridor: patchPositions.length,
    totalIslands: patchPositions.length * 2,
    archaeologicalDistinction: "sparse ancient masonry remnants remain distinct from modern forecourt paving, lost-pier imprints and route markers",
    referenceRule: "preserve open archaeological ground between isolated fragments; do not reconstruct either lost ambulatory as a continuous low wall or annular ring"
  };

  parent.add(remnants);
  return remnants;
}
