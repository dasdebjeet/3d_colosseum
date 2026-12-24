import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreySmallPassageArchProfile } from "./inner-wall-foundation.js";

const BAY_COUNT = 7;
const FIRST_NORTH_BAY = 57; // centred over Room 1's 13 bays: omit 3 bays at each end
const BASE_Y = 37.0; // Room 1 roof top
const WALL_HEIGHT = 6.0; // exactly half the 12 m Room 1 wall height
const WALL_DEPTH = 0.48;
const ROOF_THICKNESS = 0.34;
const SECTION_COUNT = 7;

/**
 * Room 2 is a compact, seven-bay-wide northern enclosure centred over Room 1.
 * It uses only the central seven bays; its blocks are not stretched across
 * Room 1's full thirteen-bay footprint. The seven sections in each long wall
 * are connected masonry, not partitions. Front and back walls are solid,
 * with arched entrances at both end walls matching Room 1.
 */
export function buildNorthernRoomTwo(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Northern upper deck | Room 2 | centred seven-bay footprint";
  group.rotation.y = Math.PI;
  parent.add(group);

  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;
  const roomDepth = 9.0 - WALL_REGISTER.wallDepth;
  const outerFaceRx = outerRx - WALL_REGISTER.wallDepth / 2;
  const outerFaceRy = outerRy - WALL_REGISTER.wallDepth / 2;
  const innerFaceRx = outerFaceRx - roomDepth;
  const innerFaceRy = outerFaceRy - roomDepth;
  const centreRx = (outerFaceRx + innerFaceRx) / 2;
  const centreRy = (outerFaceRy + innerFaceRy) / 2;
  const firstEdge = (FIRST_NORTH_BAY - 0.5) * WALL_BAY_ANGLE;
  const lastEdge = (FIRST_NORTH_BAY + BAY_COUNT - 0.5) * WALL_BAY_ANGLE;
  const angleAt = fraction => firstEdge + (lastEdge - firstEdge) * fraction;

  const masonry = materials.pale.clone();
  masonry.color.set(0x969b96);
  masonry.roughness = 0.96;
  masonry.side = THREE.DoubleSide;
  const roofMaterial = materials.tufa.clone();
  roofMaterial.color.set(0x858b86);
  roofMaterial.roughness = 0.98;

  const point = (rx, ry, angle) => new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const up = new THREE.Vector3(0, 1, 0);

  // Seven connected sections form each long wall within the central seven bays.
  // They are full-size blocks: no stretching to Room 1's thirteen-bay width.
  for (const [faceName, rx, ry] of [
    ["front", outerFaceRx, outerFaceRy],
    ["back", innerFaceRx, innerFaceRy]
  ]) {
    for (let section = 0; section < SECTION_COUNT; section++) {
      const start = section / SECTION_COUNT;
      const end = (section + 1) / SECTION_COUNT;
      const middle = (start + end) / 2;
      const angle = angleAt(middle);
      const p0 = point(rx, ry, angleAt(start));
      const p1 = point(rx, ry, angleAt(end));
      const tangent = new THREE.Vector3(
        -rx * Math.sin(angle), 0, ry * Math.cos(angle)
      ).normalize();
      const inward = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)).normalize();
      const arcWidth = p0.distanceTo(p1) + 0.08;
      const geometry = new THREE.BoxGeometry(arcWidth, WALL_HEIGHT, WALL_DEPTH);
      const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
      geometry.applyMatrix4(basis);
      const centre = point(rx, ry, angle);
      geometry.translate(centre.x, BASE_Y + WALL_HEIGHT / 2, centre.z);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, masonry);
      mesh.name = `Room 2 | ${faceName} wall | connected section ${section + 1} of 7`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        section: section + 1,
        sectionCount: SECTION_COUNT,
        construction: "connected solid wall section; not an interior partition",
        continuousOpenInterior: true
      };
      group.add(mesh);
    }
  }

  // Both end walls use the same arched doorway profile as Room 1.
  function endWall(name, angle) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();
    const tangent = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize();
    const shape = new THREE.Shape();

    // Room 2 is only 6 m high, so scale the doorway to its smaller end wall.
    const openingWidth = Math.min(profile.openingWidth * 0.75, roomDepth * 0.46);
    const half = openingWidth / 2;
    const triangleSide = name === "left" ? "left" : "right";
    const triangleJambX = triangleSide === "left" ? -half : half;
    const triangleOuterX = triangleSide === "left" ? -roomDepth / 2 - 0.06 : roomDepth / 2 + 0.06;

    // Keep the existing end wall continuous around its arched doorway.
    // The triangular walls are separate additions, not cut-outs.
    shape.moveTo(-roomDepth / 2 - 0.06, 0);
    shape.lineTo(roomDepth / 2 + 0.06, 0);
    shape.lineTo(roomDepth / 2 + 0.06, WALL_HEIGHT);
    shape.lineTo(-roomDepth / 2 - 0.06, WALL_HEIGHT);
    shape.closePath();
    const spring = WALL_HEIGHT * 0.48;
    const rise = Math.min(openingWidth * 0.5, WALL_HEIGHT - spring - 0.45);
    const opening = new THREE.Path();
    opening.moveTo(-half, 0);
    opening.lineTo(-half, spring);
    for (let step = 0; step <= 48; step++) {
      const a = Math.PI - step * Math.PI / 48;
      opening.lineTo(half * Math.cos(a), spring + rise * Math.sin(a));
    }
    opening.lineTo(half, 0);
    opening.closePath();
    shape.holes.push(opening);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: WALL_DEPTH,
      bevelEnabled: false,
      curveSegments: 48,
      steps: 1
    });
    geometry.translate(0, BASE_Y, -WALL_DEPTH / 2);
    const basis = new THREE.Matrix4().makeBasis(radial, up, tangent);
    geometry.applyMatrix4(basis);
    const centre = point(centreRx, centreRy, angle);
    geometry.translate(centre.x, 0, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, masonry);
    mesh.name = `Room 2 | ${name} end wall | Room 1 matching arched doorway`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      entrance: "arched opening matching Room 1",
      openingWidth,
      springHeight: spring,
      archRise: rise,
      totalOpeningHeight: spring + rise,
      scaledToRoomTwoEndWall: true,
      openingProfile: "getFirstStoreySmallPassageArchProfile",
      onlyEndWallOpening: true
    };
    group.add(mesh);
  }
  endWall("left", firstEdge);
  endWall("right", lastEdge);

  // Two right-triangle extensions continue the arena-facing wall along the
  // curved footprint. Their bases follow the same elliptical arc as Room 2;
  // each extension tapers from full wall height at its joint to floor level.
  function arenaSideTriangle(name, atStart) {
    const rx = innerFaceRx;
    const ry = innerFaceRy;
    const bayAngle = (lastEdge - firstEdge) / SECTION_COUNT;
    const averageRadius = (rx + ry) / 2;
    const overlapAngle = 0.04 / averageRadius;
    const joinAngle = atStart ? firstEdge + overlapAngle : lastEdge - overlapAngle;
    const outerAngle = atStart ? firstEdge - bayAngle : lastEdge + bayAngle;
    const sampleCount = 16;
    const positions = [];
    const addTriangle = (a, b, c) => positions.push(
      a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z
    );
    const radialPoint = (angle, offset, y) => {
      const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const centre = point(rx, ry, angle).addScaledVector(radial, offset);
      centre.y = y;
      return centre;
    };

    for (let i = 0; i < sampleCount; i++) {
      const t0 = i / sampleCount;
      const t1 = (i + 1) / sampleCount;
      const a0 = joinAngle + (outerAngle - joinAngle) * t0;
      const a1 = joinAngle + (outerAngle - joinAngle) * t1;
      const y0 = BASE_Y + WALL_HEIGHT * (1 - t0);
      const y1 = BASE_Y + WALL_HEIGHT * (1 - t1);
      const ob0 = radialPoint(a0, -WALL_DEPTH / 2, BASE_Y);
      const ob1 = radialPoint(a1, -WALL_DEPTH / 2, BASE_Y);
      const ot0 = radialPoint(a0, -WALL_DEPTH / 2, y0);
      const ot1 = radialPoint(a1, -WALL_DEPTH / 2, y1);
      const ib0 = radialPoint(a0, WALL_DEPTH / 2, BASE_Y);
      const ib1 = radialPoint(a1, WALL_DEPTH / 2, BASE_Y);
      const it0 = radialPoint(a0, WALL_DEPTH / 2, y0);
      const it1 = radialPoint(a1, WALL_DEPTH / 2, y1);

      // Arena-facing and room-facing sloped triangular surfaces.
      addTriangle(ob0, ob1, ot1);
      addTriangle(ob0, ot1, ot0);
      addTriangle(ib0, it1, ib1);
      addTriangle(ib0, it0, it1);
      // Curved base and sloping top thickness.
      addTriangle(ob0, ib1, ob1);
      addTriangle(ob0, ib0, ib1);
      addTriangle(ot0, ot1, it1);
      addTriangle(ot0, it1, it0);
    }

    // Close the vertical joint at the existing wall and the pointed outer end.
    const join = joinAngle;
    const tip = outerAngle;
    const joinOb = radialPoint(join, -WALL_DEPTH / 2, BASE_Y);
    const joinOt = radialPoint(join, -WALL_DEPTH / 2, BASE_Y + WALL_HEIGHT);
    const joinIb = radialPoint(join, WALL_DEPTH / 2, BASE_Y);
    const joinIt = radialPoint(join, WALL_DEPTH / 2, BASE_Y + WALL_HEIGHT);
    addTriangle(joinOb, joinOt, joinIt);
    addTriangle(joinOb, joinIt, joinIb);
    const tipOb = radialPoint(tip, -WALL_DEPTH / 2, BASE_Y);
    const tipIb = radialPoint(tip, WALL_DEPTH / 2, BASE_Y);
    addTriangle(tipOb, tipIb, radialPoint(tip, 0, BASE_Y));

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, masonry);
    mesh.name = `Room 2 | arena-side ${name} | curved triangular wall extension`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      side: "arena-facing long wall only",
      shape: "right-angled triangular continuation following the curved Room 2 footprint",
      width: "one bay along the elliptical base",
      height: WALL_HEIGHT,
      thickness: WALL_DEPTH,
      base: "curved base follows the Room 2 circular/elliptical footprint at floor level",
      alignment: "curved to match the adjoining arena-facing wall and circular base",
      outerWallSideChanged: false,
      southernGeometryChanged: false
    };
    group.add(mesh);
  }
  arenaSideTriangle("first end", true);
  arenaSideTriangle("last end", false);

  // Room 1's continuous roof is Room 2's floor; add only the new top cap.
  const roofShape = new THREE.Shape();
  const segments = BAY_COUNT * 16;
  for (let i = 0; i <= segments; i++) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / segments;
    const x = outerFaceRx * Math.cos(angle);
    const z = outerFaceRy * Math.sin(angle);
    if (i === 0) roofShape.moveTo(x, z);
    else roofShape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / segments;
    roofShape.lineTo(innerFaceRx * Math.cos(angle), innerFaceRy * Math.sin(angle));
  }
  roofShape.closePath();
  const roofGeometry = new THREE.ExtrudeGeometry(roofShape, {
    depth: ROOF_THICKNESS,
    bevelEnabled: false,
    curveSegments: segments,
    steps: 1
  });
  roofGeometry.rotateX(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.name = "Room 2 | continuous curved roof slab";
  roof.position.y = BASE_Y + WALL_HEIGHT;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  group.userData = {
    side: "north only",
    footprint: "central 7 of Room 1's 13 bays; 3 bays remain uncovered at each end",
    bayCount: BAY_COUNT,
    firstBay: FIRST_NORTH_BAY,
    baseY: BASE_Y,
    wallHeight: WALL_HEIGHT,
    topY: BASE_Y + WALL_HEIGHT,
    heightReference: "6 m, exactly half of Room 1's 12 m height",
    connectedSectionsPerLongWall: SECTION_COUNT,
    longWallSectionsAreNotPartitions: true,
    interior: "one continuous open space",
    frontAndBackWalls: "solid, no openings",
    endEntrances: 2,
    endEntranceShape: "arched, matching Room 1",
    triangularEndWallSections: 2,
    triangularWalls: "two full-size right-triangle sections extending only the arena-facing long wall, one beyond each end of its seven sections",
    southernGeometryChanged: false
  };
  return group;
}
