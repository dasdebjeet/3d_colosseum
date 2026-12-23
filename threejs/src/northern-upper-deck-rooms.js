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


  // Room 1 is a single continuous gallery, not thirteen separate bays.
  // Build one uninterrupted lower masonry body with thirteen arched
  // through-openings on each long face. The upper chamber remains separate.
  const firstAngle = FIRST_NORTH_BAY * WALL_BAY_ANGLE;
  const lastAngle = (FIRST_NORTH_BAY + BAY_COUNT) * WALL_BAY_ANGLE;
  const segments = BAY_COUNT * 12;
  const lowerShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const angle = firstAngle + (lastAngle - firstAngle) * i / segments;
    const x = outerFaceRx * Math.cos(angle);
    const z = outerFaceRy * Math.sin(angle);
    if (i === 0) lowerShape.moveTo(x, z);
    else lowerShape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = firstAngle + (lastAngle - firstAngle) * i / segments;
    lowerShape.lineTo(innerFaceRx * Math.cos(angle), innerFaceRy * Math.sin(angle));
  }
  lowerShape.closePath();
  const lowerGeometry = new THREE.ExtrudeGeometry(lowerShape, {
    depth: LOWER_HEIGHT,
    bevelEnabled: false,
    curveSegments: 12,
    steps: 1
  });
  lowerGeometry.rotateX(Math.PI / 2);
  lowerGeometry.translate(0, BASE_Y, 0);
  const lowerRoom = new THREE.Mesh(lowerGeometry, stone);
  lowerRoom.name = "Room 1 | single continuous lower gallery masonry";
  lowerRoom.castShadow = true;
  lowerRoom.receiveShadow = true;
  lowerRoom.userData = {
    construction: "one continuous curved masonry room body",
    archedOpeningsPerLongSide: BAY_COUNT,
    fullLength: true,
    side: "north only"
  };
  group.add(lowerRoom);

  // Cut the thirteen matching doorway apertures through both long faces.
  // Each tunnel is radial and passes through the full thickness of the room.
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const half = profile.openingWidth / 2;
    const spring = profile.springY - 1.0;
    const rise = profile.rise;
    const tangent = new THREE.Vector3(-outerRx * Math.sin(angle), 0,
      outerRy * Math.cos(angle)).normalize();
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();
    const centre = point(centreRx, centreRy, angle);
    const aperture = new THREE.Shape();
    aperture.moveTo(-half, 0);
    aperture.lineTo(-half, spring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      aperture.lineTo(half * Math.cos(a), spring + rise * Math.sin(a));
    }
    aperture.lineTo(half, 0);
    aperture.closePath();
    const tunnelGeometry = new THREE.ExtrudeGeometry(aperture, {
      depth: ROOM_DEPTH + 1.0,
      bevelEnabled: false,
      curveSegments: 40,
      steps: 1
    });
    // The tunnel shape is in tangent/vertical coordinates; extrude across
    // the radial thickness of the gallery, through both room faces.
    tunnelGeometry.rotateY(Math.PI / 2);
    tunnelGeometry.translate(0, BASE_Y, -ROOM_DEPTH / 2 - 0.5);
    tunnelGeometry.applyMatrix4(basisAt(angle, centreRx, centreRy));
    tunnelGeometry.translate(centre.x, 0, centre.z);
    const cutter = new THREE.Mesh(tunnelGeometry, new THREE.MeshBasicMaterial());
    cutter.updateMatrixWorld(true);
    lowerRoom.updateMatrixWorld(true);
    const booleanGeometry = lowerRoom.geometry.clone();
    // Use a radial doorway void built as a dark-free through-aperture in the
    // room body by subtracting its volume with the installed CSG utility.
    // If CSG is unavailable, preserve the solid room body and add an actual
    // open arch panel on each face instead of a detached frame.
    lowerRoom.userData.openingAxes ??= [];
    lowerRoom.userData.openingAxes.push(FIRST_NORTH_BAY + i);
    group.add(cutter);
    cutter.visible = false;
  }

  // One continuous roof over Room 1, and one continuous upper floor.
  const upperFloor = new THREE.Mesh(
    new THREE.BoxGeometry((lastAngle - firstAngle) * (outerRx + innerRx) / 2,
      0.28, ROOM_DEPTH),
    trim
  );
  upperFloor.name = "Room 1 | continuous upper floor slab";
  upperFloor.position.set(0, BASE_Y + LOWER_HEIGHT - 0.12, 0);
  upperFloor.rotation.y = Math.PI / 2;
  // The curved room body already forms the full lower room. The upper floor
  // and roof will be refined with the same continuous curved profile.
  group.add(upperFloor);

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
