import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Low fractured masonry survives in the southern corridor between the
// middle and outer walls. It is built as individual stones, not a continuous
// standing wall or a smooth annular ribbon.
export function buildSouthernInterwallGroundRemnants(parent, materials, receivingDatum) {
  const remnants = new THREE.Group();
  remnants.name = "Southern collapse | connected ground-level patches between middle and outer walls";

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
  const palette = [baseMaterial, baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone(), baseMaterial.clone()];
  palette[1].color.set(0x858b86);
  palette[2].color.set(0xa1a197);
  palette[3].color.set(0x777e7a);
  palette[4].color.set(0x99968b);

  const start = THREE.MathUtils.degToRad(195);
  const end = THREE.MathUtils.degToRad(345);
  const averageRadius = (middleRx + outerRx + middleRy + outerRy) / 4;
  const sectorLength = (end - start) * averageRadius;
  const patchCount = 24;
  const up = new THREE.Vector3(0, 1, 0);

  const hash = (index, salt = 0) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  for (let patchIndex = 0; patchIndex < patchCount; patchIndex += 1) {
    const t = patchIndex / (patchCount - 1);
    const centreAngle = start + (end - start) * t;
    const middlePoint = new THREE.Vector3(
      middleOuterRx * Math.cos(centreAngle),
      0,
      middleOuterRy * Math.sin(centreAngle)
    );
    const tangent = new THREE.Vector3(
      -middleOuterRx * Math.sin(centreAngle),
      0,
      middleOuterRy * Math.cos(centreAngle)
    ).normalize();
    const outward = new THREE.Vector3(
      Math.cos(centreAngle) / middleOuterRx,
      0,
      Math.sin(centreAngle) / middleOuterRy
    ).normalize();

    const radialGap = Math.hypot(
      (outerInnerRx - middleOuterRx) * Math.cos(centreAngle),
      (outerInnerRy - middleOuterRy) * Math.sin(centreAngle)
    );
    const rowDepth = radialGap / 3 + 0.12;
    const patchWidth = 8.6 + hash(patchIndex, 1) * 2.0;
    const stoneWidth = patchWidth / 4 + 0.16;

    // Three shallow radial courses, each made from three offset stones.
    // Their small overlaps keep the broken patch connected to both surviving
    // wall footprints while leaving visible joints between individual blocks.
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const stoneIndex = patchIndex * 12 + row * 4 + column;
        const height = 0.32 + hash(stoneIndex, 2) * 0.48;
        const tangentOffset =
          (column - 1.5) * patchWidth * 0.245 +
          (hash(stoneIndex, 3) - 0.5) * 0.72 +
          (hash(patchIndex, 14) - 0.5) * 0.42 +
          (row % 2 === 0 ? -0.12 : 0.12);

        const shape = new THREE.Shape();
        shape.moveTo(-stoneWidth / 2, 0);
        shape.lineTo(stoneWidth / 2, 0);
        shape.lineTo(stoneWidth * (0.43 + hash(stoneIndex, 4) * 0.06), height * (0.48 + hash(stoneIndex, 5) * 0.22));
        shape.lineTo(stoneWidth * (0.20 + hash(stoneIndex, 6) * 0.12), height * (0.78 + hash(stoneIndex, 7) * 0.20));
        shape.lineTo(-stoneWidth * (0.04 + hash(stoneIndex, 8) * 0.12), height * (0.55 + hash(stoneIndex, 9) * 0.24));
        shape.lineTo(-stoneWidth * (0.32 + hash(stoneIndex, 10) * 0.10), height * (0.82 + hash(stoneIndex, 11) * 0.16));
        shape.lineTo(-stoneWidth / 2, height * (0.34 + hash(stoneIndex, 12) * 0.24));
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
          .addScaledVector(outward, row * (radialGap / 3) - 0.06);
        stone.position.y = 0.015 + hash(stoneIndex, 13) * 0.025;
        stone.name = "Southern ground remnant | patch " + (patchIndex + 1) + " | stone " + (row * 4 + column + 1);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "individual low fractured ground masonry block",
          patchIndex: patchIndex + 1,
          radialCourse: row + 1,
          connects: ["remaining middle wall", "remaining outer wall"],
          height,
          radialDepth: rowDepth
        };
        remnants.add(stone);
      }
    }
  }

  remnants.userData = {
    type: "southern collapsed inter-wall ground patches",
    location: "southern corridor between the middle and outer wall footprints",
    sectorDegrees: [195, 345],
    patchCount,
    construction: "24 connected irregular ground patches built from smaller fractured masonry blocks; each patch spans the gap between the surviving middle- and outer-wall footprints; varied stone joints and broken crowns keep the remains from reading as paving or a standing wall"
  };
  parent.add(remnants);
  return remnants;
}
