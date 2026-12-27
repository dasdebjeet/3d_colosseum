import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";

const FIRST_NORTH_BAY = 54;
const BAY_COUNT = 13;
const FLOOR_TOP_Y = 25.0;
const SLAB_THICKNESS = 0.42;

export function buildNorthernUpperDeckPlatform(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Northern upper deck | continuous corbel-supported stone platform";
  group.rotation.y = Math.PI;
  parent.add(group);

  const outerWallCentre = receivingDatum.rx + 19.5;
  const outerWallFace = outerWallCentre - WALL_REGISTER.wallDepth / 2;
  const roomDepth = 9.0 - WALL_REGISTER.wallDepth;
  const roomInnerFace = outerWallFace - roomDepth;
  // Keep a clear open gap between the Room 1 floor and the corbel-supported
  // deck. The two floor systems previously met on the same edge/elevation,
  // so no upper-deck slab or paving bridges into Room 1.
  const roomFloorClearance = 1.2;
  const deckRoomEdge = roomInnerFace - roomFloorClearance;
  const innerWallCentre = receivingDatum.rx + 1.5;
  const innerWallOuterFace = innerWallCentre + WALL_REGISTER.wallDepth / 2;
  const radialDepth = deckRoomEdge - innerWallOuterFace;
  if (!(radialDepth > 1)) throw new Error("Upper-deck platform has an invalid radial span");

  const firstEdge = (FIRST_NORTH_BAY - 0.5) * WALL_BAY_ANGLE;
  const lastEdge = (FIRST_NORTH_BAY + BAY_COUNT - 0.5) * WALL_BAY_ANGLE;
  const span = lastEdge - firstEdge;
  const radialY = radiusX => receivingDatum.ry + (radiusX - receivingDatum.rx);
  const point = (rx, ry, angle) => new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const tangentAt = (rx, ry, angle) => new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
  const up = new THREE.Vector3(0, 1, 0);

  const slabShape = new THREE.Shape();
  const segments = BAY_COUNT * 24;
  for (let i = 0; i <= segments; i++) {
    const a = firstEdge + span * i / segments;
    const p = point(deckRoomEdge, radialY(deckRoomEdge), a);
    if (i === 0) slabShape.moveTo(p.x, p.z); else slabShape.lineTo(p.x, p.z);
  }
  for (let i = segments; i >= 0; i--) {
    const a = firstEdge + span * i / segments;
    const p = point(innerWallOuterFace, radialY(innerWallOuterFace), a);
    slabShape.lineTo(p.x, p.z);
  }
  slabShape.closePath();

  const stone = materials.pale.clone();
  stone.color.set(0xcac6bc);
  stone.roughness = 0.97;
  const slabGeometry = new THREE.ExtrudeGeometry(slabShape, { depth: SLAB_THICKNESS, bevelEnabled: false, curveSegments: segments });
  slabGeometry.rotateX(Math.PI / 2);
  const slab = new THREE.Mesh(slabGeometry, stone);
  slab.name = "Northern upper deck | solid continuous inner platform slab";
  slab.position.y = FLOOR_TOP_Y;
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.userData = { construction: "closed solid annular-sector stone slab", thickness: SLAB_THICKNESS, topY: FLOOR_TOP_Y, joinsRoomOneFloor: false, roomFloorClearance };
  group.add(slab);

  const ribMaterial = materials.tufa.clone();
  ribMaterial.color.set(0x99958b);
  ribMaterial.roughness = 0.98;
  const innerRx = innerWallOuterFace + 0.12, outerRx = deckRoomEdge - 0.12;
  const innerRy = radialY(innerRx), outerRy = radialY(outerRx);
  const ribCount = BAY_COUNT + 1;
  for (let i = 0; i < ribCount; i++) {
    const a = firstEdge + span * i / BAY_COUNT;
    const midRx = (innerRx + outerRx) / 2, midRy = (innerRy + outerRy) / 2;
    const tangent = tangentAt(midRx, midRy, a);
    const radial = new THREE.Vector3(Math.cos(a) / midRx, 0, Math.sin(a) / midRy).normalize();
    const basis = new THREE.Matrix4().makeBasis(tangent, up, radial);
    const ribLength = Math.abs((outerRx - innerRx) * Math.cos(a) * radial.x + (outerRy - innerRy) * Math.sin(a) * radial.z);
    // Let the radial rib sit directly beneath the slab instead of being
    // almost completely buried inside it. Its top face meets the slab soffit
    // at 24.58 m, leaving a clear 0.72 m deep bearing rib below the deck.
    const ribDepth = 0.72;
    const ribGeometry = new THREE.BoxGeometry(0.58, ribDepth, ribLength);
    ribGeometry.applyMatrix4(basis);
    const centre = point(midRx, midRy, a);
    ribGeometry.translate(centre.x, FLOOR_TOP_Y - SLAB_THICKNESS - ribDepth / 2, centre.z);
    ribGeometry.computeVertexNormals();
    const rib = new THREE.Mesh(ribGeometry, ribMaterial);
    rib.name = "Northern upper deck | full-depth radial stone rib " + (i + 1);
    rib.castShadow = true; rib.receiveShadow = true; group.add(rib);

    for (const bearing of [
      { side: "inner", rx: innerWallOuterFace, ry: radialY(innerWallOuterFace), direction: 1, baseY: 23.88, projections: [0.48, 0.74, 1.0] },
      // Extend the room-side corbels exactly to the set-back deck edge. The
      // 4 cm embed allowance below keeps the final course bearing beneath
      // the slab edge without bridging the open floor gap to Room 1.
      { side: "room", rx: roomInnerFace, ry: radialY(roomInnerFace), direction: -1, baseY: 23.89, projections: [0.48, 0.84, roomFloorClearance + 0.04] }
    ]) {
      const faceRadial = new THREE.Vector3(
        bearing.direction * Math.cos(a) / bearing.rx, 0,
        bearing.direction * Math.sin(a) / bearing.ry
      ).normalize();
      const faceTangent = tangentAt(bearing.rx, bearing.ry, a);
      const faceBasis = new THREE.Matrix4().makeBasis(faceTangent, up, faceRadial);
      bearing.projections.forEach((projection, course) => {
        const height = 0.23;
        const blockGeometry = new THREE.BoxGeometry(0.92, height, projection);
        blockGeometry.applyMatrix4(faceBasis);
        const blockCentre = point(bearing.rx, bearing.ry, a).addScaledVector(faceRadial, projection / 2 - 0.04);
        blockGeometry.translate(blockCentre.x, bearing.baseY + height * (course + 0.5), blockCentre.z);
        blockGeometry.computeVertexNormals();
        const corbel = new THREE.Mesh(blockGeometry, stone);
        corbel.name = "Northern upper deck | " + bearing.side + " bearing | stepped stone corbel " + (i + 1) + " course " + (course + 1);
        corbel.castShadow = true; corbel.receiveShadow = true; group.add(corbel);
      });
    }
  }

  const paverMaterial = materials.pale.clone();
  paverMaterial.color.set(0xffffff);
  paverMaterial.roughness = 0.98;
  const radialRows = Math.ceil(radialDepth / 0.72);
  const radialPitch = radialDepth / radialRows;
  const maxPerRow = Math.ceil((Math.hypot((innerRx + outerRx) / 2, (innerRy + outerRy) / 2) * span) / 0.88) + 4;
  const pavers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paverMaterial, radialRows * maxPerRow);
  pavers.name = "Northern upper deck | staggered ashlar stone floor blocks";
  // Paving blocks are coplanar wearing surfaces; self-shadowing between
  // adjacent blocks creates speckled shadow acne and wastes shadow-map detail.
  pavers.castShadow = false; pavers.receiveShadow = false;
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  let index = 0;
  for (let row = 0; row < radialRows; row++) {
    // Leave the outermost strip beside Room 1 unpaved. Keep the structural
    // platform slab intact; only omit the white ashlar wearing-course blocks.
    if (row === radialRows - 1) continue;
    const rx = innerWallOuterFace + (row + 0.5) * radialPitch, ry = radialY(rx);
    const aMid = (firstEdge + lastEdge) / 2;
    const arcLength = Math.hypot(rx * Math.sin(aMid), ry * Math.cos(aMid)) * span;
    const count = Math.ceil(arcLength / 0.88), pitch = span / count;
    for (let column = 0; column < count; column++) {
      const a = firstEdge + (column + 0.5 + (row % 2) * 0.5) * pitch;
      if (a >= lastEdge) continue;
      const tangent = tangentAt(rx, ry, a);
      const radial = new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / ry).normalize();
      dummy.position.set(rx * Math.cos(a), FLOOR_TOP_Y + 0.055, ry * Math.sin(a));
      dummy.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, up, radial));
      const tileWidth = pitch * Math.hypot(rx * Math.sin(a), ry * Math.cos(a)) - 0.035;
      dummy.scale.set(Math.max(0.35, tileWidth), 0.11, radialPitch - 0.035);
      dummy.updateMatrix();
      pavers.setMatrixAt(index, dummy.matrix);
      const tone = (row * 7 + column * 3) % 6;
      if (tone === 0) color.setHSL(0.12, 0.10, 0.73);
      else color.setHSL(0.55 + (tone % 3) * 0.012, 0.07 + (tone % 2) * 0.025, 0.64 + (tone % 3) * 0.025);
      pavers.setColorAt(index, color);
      index++;
    }
  }
  pavers.count = index;
  pavers.instanceMatrix.needsUpdate = true;
  if (pavers.instanceColor) pavers.instanceColor.needsUpdate = true;
  group.add(pavers);

  group.userData = {
    system: "northern corbel-supported upper-level stone platform with a clear reveal beside the rooms",
    floorDatum: FLOOR_TOP_Y, slabThickness: SLAB_THICKNESS,
    innerBearingRadius: innerWallOuterFace, roomJunctionRadius: roomInnerFace, roomFloorClearance, deckOuterEdgeRadius: deckRoomEdge, roomConnectionFloorRemoved: true,
    radialSpan: radialDepth, baySpan: BAY_COUNT, radialRibs: ribCount,
    corbelCoursesPerBearing: 3, stoneFinish: "staggered ashlar blocks with the Room 1 edge strip left unpaved",
    southernGeometryChanged: false
  };
  return group;
}
