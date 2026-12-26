import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Ancient low masonry survives as irregular, ground-level patches across the
// southern gap. Each patch keys into both surviving wall footprints; no
// annular wall, arcade, or continuous standing structure is reconstructed.
export function buildSouthernInterwallGroundRemnants(parent, materials, receivingDatum) {
  const remnants = new THREE.Group();
  remnants.name = "Southern collapse | irregular connected ground masonry between middle and outer walls";

  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;
  const wallDepth = 2.8;
  const middleOuterRx = middleRx + wallDepth / 2;
  const middleOuterRy = middleRy + wallDepth / 2;
  const outerInnerRx = outerRx - wallDepth / 2;
  const outerInnerRy = outerRy - wallDepth / 2;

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
  const patchCount = 22;
  const up = new THREE.Vector3(0, 1, 0);

  const hash = (index, salt = 0) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  for (let patchIndex = 0; patchIndex < patchCount; patchIndex += 1) {
    const t = patchIndex / (patchCount - 1);
    const centreAngle = start + (end - start) * t;
    const middlePoint = new THREE.Vector3(
      middleOuterRx * Math.cos(centreAngle), 0,
      middleOuterRy * Math.sin(centreAngle)
    );
    const tangent = new THREE.Vector3(
      -middleOuterRx * Math.sin(centreAngle), 0,
      middleOuterRy * Math.cos(centreAngle)
    ).normalize();
    const outward = new THREE.Vector3(
      Math.cos(centreAngle) / middleOuterRx, 0,
      Math.sin(centreAngle) / middleOuterRy
    ).normalize();

    const radialGap = Math.hypot(
      (outerInnerRx - middleOuterRx) * Math.cos(centreAngle),
      (outerInnerRy - middleOuterRy) * Math.sin(centreAngle)
    );
    const rowDepth = radialGap / 3 + 0.16;
    // The clusters overlap slightly along the perimeter so the remains read
    // as one broken, connected trace rather than evenly spaced rubble piles.
    const patchWidth = 12.0 + hash(patchIndex, 1) * 2.8;
    const columns = 3 + Math.floor(hash(patchIndex, 2) * 3);
    const stoneWidth = patchWidth / columns + 0.24;
    const patchDrift = (hash(patchIndex, 3) - 0.5) * 0.55;

    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const stoneIndex = patchIndex * 18 + row * 6 + column;
        // Keep every radial course present so each patch remains keyed from
        // the middle-wall footing to the outer-wall footing. Individual
        // blocks vary in height, width, rotation and fractured crown profile.
        const height = 0.22 + hash(stoneIndex, 4) * 0.58;
        const stagger = row % 2 === 0 ? -0.18 : 0.18;
        const tangentOffset =
          (column - (columns - 1) / 2) * (patchWidth / columns) +
          (hash(stoneIndex, 5) - 0.5) * 0.68 +
          patchDrift + stagger;

        const shape = new THREE.Shape();
        const half = stoneWidth / 2;
        shape.moveTo(-half, 0);
        shape.lineTo(half * (0.88 + hash(stoneIndex, 6) * 0.12), 0);
        shape.lineTo(
          half * (0.72 + hash(stoneIndex, 7) * 0.24),
          height * (0.30 + hash(stoneIndex, 8) * 0.22)
        );
        shape.lineTo(
          half * (0.20 + hash(stoneIndex, 9) * 0.22),
          height * (0.66 + hash(stoneIndex, 10) * 0.28)
        );
        shape.lineTo(
          -half * (0.12 + hash(stoneIndex, 11) * 0.20),
          height * (0.46 + hash(stoneIndex, 12) * 0.30)
        );
        shape.lineTo(
          -half * (0.70 + hash(stoneIndex, 13) * 0.22),
          height * (0.78 + hash(stoneIndex, 14) * 0.20)
        );
        shape.lineTo(-half * (0.92 + hash(stoneIndex, 15) * 0.08), height * 0.22);
        shape.closePath();

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: rowDepth,
          bevelEnabled: false,
          steps: 1,
          curveSegments: 1
        });
        geometry.computeVertexNormals();

        const stone = new THREE.Mesh(geometry, palette[stoneIndex % palette.length]);
        const basis = new THREE.Matrix4().makeBasis(tangent.clone().negate(), up, outward);
        stone.quaternion.setFromRotationMatrix(basis);
        stone.position.copy(middlePoint)
          .addScaledVector(tangent, tangentOffset)
          .addScaledVector(tangent, patchDrift)
          .addScaledVector(outward, row * (radialGap / 3) - 0.08);
        stone.position.y = 0.012 + hash(stoneIndex, 16) * 0.028;
        stone.name =
          "Southern ground remnant | connected patch " + (patchIndex + 1) +
          " | course " + (row + 1) + " | block " + (column + 1);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "individual fractured ground-level wall masonry",
          patchIndex: patchIndex + 1,
          radialCourse: row + 1,
          connects: ["surviving middle-wall footing", "surviving outer-wall footing"],
          height,
          radialDepth: rowDepth,
          sourceInterpretation: "low connected ancient masonry remnant, not modern paving"
        };
        remnants.add(stone);
      }
    }
  }

  remnants.userData = {
    type: "southern collapsed inter-wall ground masonry",
    location: "southern corridor between the middle and outer wall footprints",
    sectorDegrees: [195, 345],
    patchCount,
    construction: "22 irregular overlapping ground-level patches; individual fractured blocks vary in width, height and crown profile; each radial patch connects the surviving middle- and outer-wall footings without rebuilding either missing ambulatory ring",
    archaeologicalDistinction: "ancient masonry fragments remain separate in material and height from modern forecourt paving and raised pier-position markers"
  };
  parent.add(remnants);
  return remnants;
}
