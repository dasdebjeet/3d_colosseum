import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

// Low collapsed masonry survives only in the southern loss sector, in the
// corridor between the middle and outer walls. Each short patch bridges the
// two surviving wall footprints; no standing wall arc is reconstructed.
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

  const material = createArchitecturalGreyMaterial(
    materials.pale, 0x969a96, 73, 0.045, 0.96
  );
  const palette = [material, material.clone(), material.clone(), material.clone()];
  palette[1].color.set(0x888e8a);
  palette[2].color.set(0xa2a49e);
  palette[3].color.set(0x777f7c);

  const start = THREE.MathUtils.degToRad(195);
  const end = THREE.MathUtils.degToRad(345);
  const totalArc = end - start;
  const averageRadius = (middleRx + outerRx + middleRy + outerRy) / 4;
  const up = new THREE.Vector3(0, 1, 0);

  const hash = (index, salt = 0) => {
    const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  // Short, overlapping transverse patches form a broken but connected chain.
  // Their widths and crowns vary so the remains read as fallen masonry, not
  // as a uniform low wall or a regular row of identical blocks.
  let angle = start;
  let index = 0;
  while (angle < end - 1e-5) {
    const width = 7.2 + hash(index, 1) * 4.8;
    const angularSpan = width / averageRadius;
    const nextAngle = Math.min(end, angle + angularSpan);
    const centreAngle = (angle + nextAngle) / 2;
    const localRadiusX = (middleOuterRx + outerInnerRx) / 2;
    const localRadiusY = (middleOuterRy + outerInnerRy) / 2;

    const point = new THREE.Vector3(
      localRadiusX * Math.cos(centreAngle),
      0,
      localRadiusY * Math.sin(centreAngle)
    );
    const tangent = new THREE.Vector3(
      -localRadiusX * Math.sin(centreAngle),
      0,
      localRadiusY * Math.cos(centreAngle)
    ).normalize();
    const outward = new THREE.Vector3(
      Math.cos(centreAngle) / localRadiusX,
      0,
      Math.sin(centreAngle) / localRadiusY
    ).normalize();

    const radialDepth = Math.hypot(
      (outerInnerRx - middleOuterRx) * Math.cos(centreAngle),
      (outerInnerRy - middleOuterRy) * Math.sin(centreAngle)
    );
    const height = 0.34 + hash(index, 2) * 0.56;
    const halfWidth = (nextAngle - angle) * averageRadius / 2 + 0.10;
    const crown = [
      [0.50, 0.78 + hash(index, 3) * 0.20],
      [0.28, 0.68 + hash(index, 4) * 0.26],
      [0.04, 0.82 + hash(index, 5) * 0.18],
      [-0.19, 0.58 + hash(index, 6) * 0.30],
      [-0.43, 0.72 + hash(index, 7) * 0.22],
      [-0.50, 0.62 + hash(index, 8) * 0.28]
    ];

    const shape = new THREE.Shape();
    shape.moveTo(-halfWidth, 0);
    shape.lineTo(halfWidth, 0);
    for (const [fraction, factor] of crown) {
      shape.lineTo(halfWidth * fraction, height * factor);
    }
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: radialDepth + 0.34,
      bevelEnabled: false,
      steps: 1,
      curveSegments: 1
    });
    geometry.computeVertexNormals();
    const patch = new THREE.Mesh(geometry, palette[index % palette.length]);
    const basis = new THREE.Matrix4().makeBasis(tangent, up, outward);
    patch.quaternion.setFromRotationMatrix(basis);
    patch.position.copy(point).addScaledVector(
      outward,
      (middleOuterRx + outerInnerRx) / 2 - (middleRx + middleRy + outerRx + outerRy) / 4
    );
    patch.position.y = 0.02;
    patch.name = "Southern collapse | ground patch bridging middle and outer walls | " + (index + 1);
    patch.castShadow = true;
    patch.receiveShadow = true;
    patch.userData = {
      type: "low collapsed inter-wall masonry patch",
      connects: ["remaining middle wall", "remaining outer wall"],
      southernSectorDegrees: [195, 345],
      height,
      radialDepth,
      construction: "irregular low stone remnant spanning the collapsed corridor between the middle and outer wall footprints"
    };
    remnants.add(patch);

    // A very small irregular fracture is left between selected patches, while
    // the majority overlap slightly to retain the connected surviving mass.
    const fracture = index % 7 === 4 ? 0.55 / averageRadius : -0.18 / averageRadius;
    angle = Math.min(end, nextAngle + fracture);
    index += 1;
  }

  remnants.userData = {
    type: "southern collapsed inter-wall masonry",
    location: "between the middle and outer wall footprints",
    sectorDegrees: [195, 345],
    construction: "low irregular connected patches bridging the surviving middle- and outer-wall ends; no standing wall arc reconstructed"
  };
  parent.add(remnants);
  return remnants;
}
