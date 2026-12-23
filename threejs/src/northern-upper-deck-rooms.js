import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreySmallPassageArchProfile } from "./inner-wall-foundation.js";

const BAY_COUNT = 13;
const FIRST_NORTH_BAY = 54;
const BASE_Y = 25.0;
const LOWER_HEIGHT = 6.0;
const UPPER_HEIGHT = 5.66;
const PANEL_DEPTH = 0.48;
const ROOM_DEPTH = 9.0 - WALL_REGISTER.wallDepth;

/**
 * Two-level room gallery on the northern upper deck. The thirteen lower
 * arched openings are repeated on both long sides, registered to the same
 * thirteen bay axes. The footprint fills the complete clear middle-to-outer gap.
 */
export function buildNorthernUpperDeckRooms(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Northern upper deck | two-level thirteen-arched room gallery";
  group.rotation.y = Math.PI;
  parent.add(group);

  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;
  const clearGap = 9.0 - WALL_REGISTER.wallDepth;
  const clearance = 0;
  const outerFaceRx = outerRx - WALL_REGISTER.wallDepth / 2 - clearance;
  const outerFaceRy = outerRy - WALL_REGISTER.wallDepth / 2 - clearance;
  const innerFaceRx = outerFaceRx - ROOM_DEPTH;
  const innerFaceRy = outerFaceRy - ROOM_DEPTH;

  const stone = materials.pale.clone();
  stone.color.set(0x969b96);
  stone.roughness = 0.96;
  const secondary = materials.tufa.clone();
  secondary.color.set(0x858b86);
  secondary.roughness = 0.98;
  const trim = materials.travertine.clone();
  trim.color.set(0xa7aaa5);
  trim.roughness = 0.94;

  const up = new THREE.Vector3(0, 1, 0);
  const angles = Array.from({ length: BAY_COUNT }, (_, i) => (FIRST_NORTH_BAY + i) * WALL_BAY_ANGLE);
  const spanAt = angle => Math.hypot(outerRx * Math.sin(angle), outerRy * Math.cos(angle)) * WALL_BAY_ANGLE;
  const point = (rx, ry, angle) => new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));

  function basisAt(angle, rx = outerFaceRx, ry = outerFaceRy) {
    const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
    const inward = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)).normalize();
    return new THREE.Matrix4().makeBasis(tangent, up, inward);
  }

  function addBox(name, angle, rx, ry, y, width, height, depth, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.copy(point(rx, ry, angle));
    mesh.position.y = y;
    mesh.quaternion.setFromRotationMatrix(basisAt(angle, rx, ry));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function addLowerArch(index, angle, faceRx, faceRy, sideLabel) {
    // Reuse the outer Storey 2 one-bay arch profile verbatim: same bay-axis
    // width calculation, 0.52 opening ratio, spring height and arch rise.
    const outerProfile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const span = outerProfile.span;
    const openingWidth = outerProfile.openingWidth;
    const spring = outerProfile.springY - 1.0;
    const rise = outerProfile.rise;
    const half = openingWidth / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-span / 2, 0);
    shape.lineTo(span / 2, 0);
    shape.lineTo(span / 2, LOWER_HEIGHT);
    shape.lineTo(-span / 2, LOWER_HEIGHT);
    shape.closePath();
    const aperture = new THREE.Path();
    aperture.moveTo(-half, 0);
    aperture.lineTo(-half, spring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      aperture.lineTo(half * Math.cos(a), spring + rise * Math.sin(a));
    }
    aperture.lineTo(half, 0);
    aperture.closePath();
    shape.holes.push(aperture);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: PANEL_DEPTH, bevelEnabled: false, curveSegments: 40, steps: 1
    });
    geometry.translate(0, BASE_Y, -PANEL_DEPTH / 2);
    geometry.applyMatrix4(basisAt(angle, faceRx, faceRy));
    const centre = point(faceRx, faceRy, angle);
    geometry.translate(centre.x, 0, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();

    const panel = new THREE.Mesh(geometry, stone);
    panel.name = `Lower gallery | ${sideLabel} arched doorway ${index + 1} of 13`;
    panel.castShadow = true;
    panel.receiveShadow = true;
    panel.userData = {
      outerWallBay: FIRST_NORTH_BAY + index,
      sourceAxisDegrees: angle * 180 / Math.PI,
      facesTowardAdjacentWall: true,
      gallerySide: sideLabel,
      clearOpeningWidth: openingWidth,
      throughOpening: true
    };
    group.add(panel);

    // A continuous impost course at both spring points visually keys the arch
    // into its pier without adding a detached decorative arch frame.
    for (const side of [-1, 1]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.66), trim);
      jamb.name = `Doorway ${index + 1} | impost ${side}`;
      jamb.position.copy(point(faceRx, faceRy, angle));
      jamb.position.y = BASE_Y + spring;
      jamb.position.addScaledVector(new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)), PANEL_DEPTH / 2 + 0.08);
      jamb.position.addScaledVector(new THREE.Vector3(-outerRx * Math.sin(angle), 0, outerRy * Math.cos(angle)).normalize(), side * (half + 0.28));
      jamb.quaternion.setFromRotationMatrix(basisAt(angle, faceRx, faceRy));
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      group.add(jamb);
    }
  }

  const centreRx = (outerFaceRx + innerFaceRx) / 2;
  const centreRy = (outerFaceRy + innerFaceRy) / 2;

  // Reproduce the Storey 2 full-depth bearing course as joined structural
  // stone sections. Each section spans the complete radial gap; a small
  // tangent overlap makes the thirteen sections read as one uninterrupted
  // curved base without relying on a fragile extruded sector polygon.
  const deckBaseThickness = 0.84;
  const deckBaseMaterial = materials.travertine.clone();
  deckBaseMaterial.color.set(0x969b96);
  deckBaseMaterial.roughness = 0.96;
  deckBaseMaterial.map = null;
  deckBaseMaterial.bumpMap = null;
  deckBaseMaterial.needsUpdate = true;
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    const bearing = addBox(
      `Northern Storey 3 base | continuous bearing course | bay ${i + 1} of 13`,
      angle,
      centreRx,
      centreRy,
      BASE_Y - deckBaseThickness / 2,
      spanAt(angle) + 0.18,
      deckBaseThickness,
      ROOM_DEPTH + 0.12,
      deckBaseMaterial
    );
    bearing.castShadow = false;
    bearing.receiveShadow = true;
    bearing.userData = {
      type: "full-depth Storey 2-style continuous bearing course",
      thickness: deckBaseThickness,
      radialCoverage: "entire middle-to-outer clear gap",
      bay: FIRST_NORTH_BAY + i,
      side: "north only"
    };
  }


  // Room 1 is one uninterrupted gallery. Its two long masonry faces are
  // assembled from adjoining arch-bearing wall panels; their shared edges
  // meet without internal partitions. There is no intermediate transverse
  // slab or floor separating the thirteen doorway bays.
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    addLowerArch(i, angle, outerFaceRx, outerFaceRy, "outer-wall side");
    addLowerArch(i, angle, innerFaceRx, innerFaceRy, "middle-wall side");
  }

  // A single continuous upper-level floor/ceiling slab spans the complete
  // gallery length and full radial depth, rather than thirteen separate slabs.
  const floorShape = new THREE.Shape();
  const firstAngle = FIRST_NORTH_BAY * WALL_BAY_ANGLE;
  const lastAngle = (FIRST_NORTH_BAY + BAY_COUNT) * WALL_BAY_ANGLE;
  const segments = BAY_COUNT * 12;
  for (let i = 0; i <= segments; i++) {
    const angle = firstAngle + (lastAngle - firstAngle) * i / segments;
    const x = outerFaceRx * Math.cos(angle);
    const z = outerFaceRy * Math.sin(angle);
    if (i === 0) floorShape.moveTo(x, z);
    else floorShape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = firstAngle + (lastAngle - firstAngle) * i / segments;
    floorShape.lineTo(innerFaceRx * Math.cos(angle), innerFaceRy * Math.sin(angle));
  }
  floorShape.closePath();
  const floorGeometry = new THREE.ExtrudeGeometry(floorShape, {
    depth: 0.28, bevelEnabled: false, curveSegments: 12, steps: 1
  });
  floorGeometry.rotateX(Math.PI / 2);
  const continuousFloor = new THREE.Mesh(floorGeometry, trim);
  continuousFloor.name = "Room 1 | continuous upper floor and lower-room ceiling";
  continuousFloor.position.y = BASE_Y + LOWER_HEIGHT;
  continuousFloor.castShadow = false;
  continuousFloor.receiveShadow = true;
  group.add(continuousFloor);

  // Room 2 is a single upper chamber. Its two side walls are continuous
  // masonry panels joined bay-to-bay, with no vertical partitions between bays.
  const upperWallMaterial = stone;
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    const span = spanAt(angle) + 0.12;
    addBox(`Upper room | outer continuous wall bay ${i + 1}`, angle,
      outerFaceRx, outerFaceRy, BASE_Y + LOWER_HEIGHT + UPPER_HEIGHT / 2,
      span, UPPER_HEIGHT, PANEL_DEPTH, upperWallMaterial);
    addBox(`Upper room | middle continuous wall bay ${i + 1}`, angle,
      innerFaceRx, innerFaceRy, BASE_Y + LOWER_HEIGHT + UPPER_HEIGHT / 2,
      span, UPPER_HEIGHT, PANEL_DEPTH, upperWallMaterial);
  }

  // One continuous roof closes the upper chamber.
  const roofGeometry = floorGeometry.clone();
  roofGeometry.translate(0, UPPER_HEIGHT + 0.34, 0);
  const continuousRoof = new THREE.Mesh(roofGeometry, secondary);
  continuousRoof.name = "Room 2 | continuous roof slab";
  continuousRoof.position.y = BASE_Y + LOWER_HEIGHT;
  continuousRoof.castShadow = false;
  continuousRoof.receiveShadow = true;
  group.add(continuousRoof);

  // Two opposing stair flights occupy the end zones of the same narrow
  // radial footprint. Every tread is a solid riser, not a floating slab.
  const treadCount = 16;
  const run = ROOM_DEPTH - 0.75;
  for (const end of [-1, 1]) {
    const angle = end < 0
      ? angles[0] - WALL_BAY_ANGLE * 0.35
      : angles[BAY_COUNT - 1] + WALL_BAY_ANGLE * 0.35;
    const stair = new THREE.Group();
    stair.name = `Upper room | ${end < 0 ? "west" : "east"} end stair`;
    stair.position.copy(point(centreRx, centreRy, angle));
    stair.quaternion.setFromRotationMatrix(basisAt(angle, centreRx, centreRy));
    group.add(stair);
    const treadDepth = run / treadCount;
    for (let step = 0; step < treadCount; step++) {
      const level = LOWER_HEIGHT * (step + 1) / treadCount;
      const longitudinal = end < 0 ? step + 0.5 : treadCount - step - 0.5;
      const tread = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, level, treadDepth + 0.035), secondary
      );
      tread.name = `End stair ${end < 0 ? "west" : "east"} | solid step ${step + 1} of 16`;
      tread.position.set(0, BASE_Y + level / 2, -run / 2 + longitudinal * treadDepth);
      tread.castShadow = true;
      tread.receiveShadow = true;
      stair.add(tread);
    }
    const landing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 1.0), trim);
    landing.name = `Upper room | ${end < 0 ? "west" : "east"} stair landing`;
    landing.position.set(0, BASE_Y + LOWER_HEIGHT - 0.02,
      end < 0 ? run / 2 + 0.48 : -run / 2 - 0.48);
    landing.castShadow = true;
    landing.receiveShadow = true;
    stair.add(landing);
  }

  group.userData = {
    side: "north only",
    baseY: BASE_Y,
    clearMiddleToOuterGap: clearGap,
    galleryRadialDepth: ROOM_DEPTH,
    remainingRadialClearance: clearance,
    totalHeightAboveDeck: LOWER_HEIGHT + UPPER_HEIGHT,
    storeyThreeBase: { side: "north only", construction: "joined full-depth Storey 2 bearing-course sections", thickness: 0.84, continuousAcrossAll13Bays: true, radialCoverage: "full middle-to-outer clear gap" },
    lowerLevel: { height: LOWER_HEIGHT, archedDoorwaysPerSide: BAY_COUNT, bothSidesOpen: true },
    upperLevel: { height: UPPER_HEIGHT, rooms: 1, stairsAtBothEnds: true },
    bayIndices: angles.map((_, i) => FIRST_NORTH_BAY + i),
    doorwaysAlignedWithOuterWall: true,
    doorwayDirection: "matching openings on outer-wall and middle-wall sides"
  };
  return group;
}
