import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreySmallPassageArchProfile } from "./inner-wall-foundation.js";

const BAY_COUNT = 13;
const FIRST_NORTH_BAY = 54;
const BASE_Y = 25.0;
const WALL_HEIGHT = 12.0; // matches the full 12 m outer Storey 3 arcade wall height
const WALL_DEPTH = 0.48;
const ROOF_THICKNESS = 0.34;

/**
 * Room 1: one continuous northern masonry enclosure with thirteen matching
 * arched openings on each long face, one matching opening in each end face,
 * a single uninterrupted roof slab, and a continuous stone base floor. No internal partitions.
 */
export function buildNorthernRoomOne(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Northern upper deck | Room 1 | continuous four-sided arched enclosure";
  // The source bay range 54–66 maps to the northern side with this correction.
  // Keep this group a sibling of outerFacade under the unrotated architecture root.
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
  const angles = Array.from({ length: BAY_COUNT }, (_, i) => (FIRST_NORTH_BAY + i) * WALL_BAY_ANGLE);
  const firstEdge = (FIRST_NORTH_BAY - 0.5) * WALL_BAY_ANGLE;
  const lastEdge = (FIRST_NORTH_BAY + BAY_COUNT - 0.5) * WALL_BAY_ANGLE;

  const masonry = materials.pale.clone();
  masonry.color.set(0xc9c5ba);
  masonry.roughness = 0.96;
  masonry.side = THREE.DoubleSide;
  const roofMaterial = materials.tufa.clone();
  roofMaterial.color.set(0x969187);
  roofMaterial.roughness = 0.98;

  const point = (rx, ry, angle) => new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const up = new THREE.Vector3(0, 1, 0);
  const wallGeometries = [];

  function archedWallPanel(width, centre, xAxis, zAxis, openingWidth, spring, rise, label) {
    const half = openingWidth / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(width / 2, WALL_HEIGHT);
    shape.lineTo(-width / 2, WALL_HEIGHT);
    shape.closePath();

    const aperture = new THREE.Path();
    aperture.moveTo(-half, 0);
    aperture.lineTo(-half, spring);
    for (let step = 0; step <= 48; step++) {
      const a = Math.PI - step * Math.PI / 48;
      aperture.lineTo(half * Math.cos(a), spring + rise * Math.sin(a));
    }
    aperture.lineTo(half, 0);
    aperture.closePath();
    shape.holes.push(aperture);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: WALL_DEPTH,
      bevelEnabled: false,
      curveSegments: 48,
      steps: 1
    });
    geometry.translate(0, BASE_Y, -WALL_DEPTH / 2);
    const basis = new THREE.Matrix4().makeBasis(xAxis, up, zAxis);
    geometry.applyMatrix4(basis);
    geometry.translate(centre.x, 0, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    geometry.userData = { label };
    wallGeometries.push(geometry);
  }

  // Both long faces use the exact Storey 2 outer-wall one-bay arch profile.
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const width = profile.span + 0.12;
    const spring = profile.springY - 1.0;
    const rise = profile.rise;

    // Each curved face gets its own orthonormal ellipse frame. A radial
    // vector is not perpendicular to an ellipse tangent and shears the wall.
    const outerTangent = new THREE.Vector3(
      -outerFaceRx * Math.sin(angle), 0, outerFaceRy * Math.cos(angle)
    ).normalize();
    const outerInward = new THREE.Vector3(
      -Math.cos(angle) / outerFaceRx, 0, -Math.sin(angle) / outerFaceRy
    ).normalize();
    const innerTangent = new THREE.Vector3(
      -innerFaceRx * Math.sin(angle), 0, innerFaceRy * Math.cos(angle)
    ).normalize();
    const innerInward = new THREE.Vector3(
      -Math.cos(angle) / innerFaceRx, 0, -Math.sin(angle) / innerFaceRy
    ).normalize();

    const outerCentre = point(outerFaceRx, outerFaceRy, angle);
    archedWallPanel(width, outerCentre, outerTangent, outerInward,
      profile.openingWidth, spring, rise, `outer face bay ${i + 1}`);

    const innerCentre = point(innerFaceRx, innerFaceRy, angle);
    archedWallPanel(width, innerCentre, innerTangent, innerInward,
      profile.openingWidth, spring, rise, `middle face bay ${i + 1}`);
  }

  // The two end faces close the enclosure continuously. Their clear openings
  // use the same width, spring height and rise as the long-side doorways.
  for (const [endName, angle] of [["left", firstEdge], ["right", lastEdge]]) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const radial = new THREE.Vector3(
      Math.cos(angle) / centreRx, 0, Math.sin(angle) / centreRy
    ).normalize();
    const tangent = new THREE.Vector3(
      -centreRx * Math.sin(angle), 0, centreRy * Math.cos(angle)
    ).normalize();
    const centre = point(centreRx, centreRy, angle);
    archedWallPanel(roomDepth + 0.12, centre, radial, tangent,
      profile.openingWidth, profile.springY - 1.0, profile.rise,
      `${endName} end face`);
  }

  // A continuous curved stone base closes the Room 1 footprint at the
  // existing Storey 3 walking datum. The Storey 3 ashlar paving remains the
  // visible finish above it; this is the structural base, not a second tile
  // pattern or a new intermediate floor.
  const floorShape = new THREE.Shape();
  const floorSegments = BAY_COUNT * 16;
  for (let i = 0; i <= floorSegments; i++) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / floorSegments;
    const x = outerFaceRx * Math.cos(angle);
    const z = outerFaceRy * Math.sin(angle);
    if (i === 0) floorShape.moveTo(x, z);
    else floorShape.lineTo(x, z);
  }
  for (let i = floorSegments; i >= 0; i--) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / floorSegments;
    floorShape.lineTo(innerFaceRx * Math.cos(angle), innerFaceRy * Math.sin(angle));
  }
  floorShape.closePath();
  const floorThickness = 0.28;
  const floorGeometry = new THREE.ExtrudeGeometry(floorShape, {
    depth: floorThickness,
    bevelEnabled: false,
    curveSegments: floorSegments,
    steps: 1
  });
  floorGeometry.rotateX(Math.PI / 2);
  const baseFloor = new THREE.Mesh(floorGeometry, roofMaterial);
  baseFloor.name = "Room 1 | continuous curved stone base floor";
  baseFloor.position.y = BASE_Y;
  baseFloor.castShadow = true;
  baseFloor.receiveShadow = true;
  baseFloor.userData = {
    construction: "one continuous curved annular-sector stone floor slab",
    thickness: floorThickness,
    topY: BASE_Y,
    spansAllThirteenBays: true,
    visibleFinish: "existing Storey 3 staggered ashlar paving"
  };
  group.add(baseFloor);

  // Three broad-topped stair blocks stand in front of Room 1. The upper
  // three risers on each side are removed and replaced by a wider level top;
  // overall height, outer footprint, and placement remain unchanged.
  const stairMaterial = materials.tufa.clone();
  stairMaterial.color.set(0xbcb8ad);
  stairMaterial.roughness = 0.98;
  const stairCount = 3;
  // Remove three upper steps from each side (11 -> 8). Their former
  // horizontal span becomes a broad, level top. Keep the 9 m height and
  // the original outer footprint unchanged.
  const stairTotalRise = 9.0;
  const previousStepsPerSide = 11;
  const stairStepsPerSide = previousStepsPerSide - 3;
  const stairRise = stairTotalRise / stairStepsPerSide;
  const originalLandingHalf = 0.24;
  const originalRunHalf = stairTotalRise + originalLandingHalf;
  const removedStepRun = stairTotalRise / previousStepsPerSide;
  const centralLandingHalf = originalLandingHalf + 3 * removedStepRun;
  const stairRunHalf = originalRunHalf;
  const stairDepth = 2.6;
  const stairShape = new THREE.Shape();
  stairShape.moveTo(-stairRunHalf, 0);
  for (let step = 0; step < stairStepsPerSide; step++) {
    const x = -stairRunHalf + step * (stairRunHalf - centralLandingHalf) / stairStepsPerSide;
    const nextX = -stairRunHalf + (step + 1) * (stairRunHalf - centralLandingHalf) / stairStepsPerSide;
    const y = (step + 1) * stairRise;
    stairShape.lineTo(x, y);
    stairShape.lineTo(nextX, y);
  }
  const landingTop = stairTotalRise;
  stairShape.lineTo(centralLandingHalf, landingTop);
  for (let step = stairStepsPerSide - 1; step >= 0; step--) {
    const x = centralLandingHalf + (stairStepsPerSide - step - 1) * (stairRunHalf - centralLandingHalf) / stairStepsPerSide;
    const nextX = centralLandingHalf + (stairStepsPerSide - step) * (stairRunHalf - centralLandingHalf) / stairStepsPerSide;
    const y = step * stairRise;
    stairShape.lineTo(x, y);
    stairShape.lineTo(nextX, y);
  }
  stairShape.lineTo(stairRunHalf, 0);
  stairShape.closePath();
  const stairGeometry = new THREE.ExtrudeGeometry(stairShape, {
    depth: stairDepth,
    bevelEnabled: false,
    curveSegments: 1,
    steps: 1
  });
  stairGeometry.translate(0, 0, -stairDepth / 2);
  stairGeometry.computeVertexNormals();

  const stairBayIndices = [1, 6, 11]; // stair centres separated by five doorway bays
  for (let index = 0; index < stairCount; index++) {
    const bayIndex = stairBayIndices[index];
    const fraction = (bayIndex * 1.0 + 0.5) / BAY_COUNT;
    const angle = angles[bayIndex];
    const tangent = new THREE.Vector3(
      -outerRx * Math.sin(angle), 0, outerRy * Math.cos(angle)
    ).normalize();
    // The arena is radially inward from Room 1, so the stairs sit on the
    // inner face and project away from the room toward the arena.
    const towardArena = new THREE.Vector3(
      -Math.cos(angle) / outerRx, 0, -Math.sin(angle) / outerRy
    ).normalize();
    // Tangent × up points radially inward, keeping this arena-facing basis right-handed.
    const alongFront = tangent.clone();
    const basis = new THREE.Matrix4().makeBasis(alongFront, up, towardArena);
    const geometry = stairGeometry.clone();
    geometry.applyMatrix4(basis);
    const wallPoint = point(innerFaceRx, innerFaceRy, angle);
    const centre = wallPoint.clone().addScaledVector(towardArena, stairDepth / 2 + 0.35);
    geometry.translate(centre.x, BASE_Y, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const stair = new THREE.Mesh(geometry, stairMaterial);
    stair.name = `Room 1 | broad flat-top stair block ${index + 1} of 3`;
    stair.castShadow = true;
    stair.receiveShadow = true;
    stair.userData = {
      type: "twin-flight stair block with broad flat top",
      flights: 2,
      stepsPerFlight: stairStepsPerSide,
      removedUpperStepsPerFlight: 3,
      flatTopWidth: centralLandingHalf * 2,
      totalRise: stairTotalRise,
      totalRiseReference: "kept unchanged at 9 m",
      centredInDoorwayBay: bayIndex + 1,
      direction: "outward from Room 1 toward the arena",
      sharedCentralLanding: true,
      continuousSingleStoneMass: true,
      frontagePosition: fraction,
      clearGapBetweenRoomWallAndStair: 0.35
    };
    group.add(stair);
  }
  stairGeometry.dispose();

  // Fine architectural relief: engaged piers, moulded capitals and deep archivolts.
  // These are surface details only; the existing openings and room footprint stay unchanged.
  const reliefMaterial = materials.tufa.clone();
  reliefMaterial.color.set(0xd4d0c6);
  reliefMaterial.roughness = 0.94;

  function addRoomOneReliefBlock(name, rx, ry, angle, faceSign, width, height, depth, y, xOffset = 0) {
    const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
    const inward = new THREE.Vector3(
      -Math.cos(angle) / rx, 0, -Math.sin(angle) / ry
    ).normalize();
    const geometry = new THREE.BoxGeometry(width, height, depth);
    geometry.applyMatrix4(new THREE.Matrix4().makeBasis(tangent, up, inward));
    const centre = point(rx, ry, angle)
      .addScaledVector(tangent, xOffset)
      .addScaledVector(inward, faceSign * (WALL_DEPTH / 2 + depth / 2 - 0.018));
    geometry.translate(centre.x, y, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, reliefMaterial);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function archArchivolt(name, centre, xAxis, faceAxis, faceSign, openingWidth, spring, rise) {
    const outerHalf = openingWidth / 2 + 0.22;
    const outerSpring = spring + 0.18;
    const outerRise = rise + 0.18;
    const shape = new THREE.Shape();
    shape.moveTo(-outerHalf, 0);
    shape.lineTo(-outerHalf, outerSpring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      shape.lineTo(outerHalf * Math.cos(a), outerSpring + outerRise * Math.sin(a));
    }
    shape.lineTo(outerHalf, 0);
    shape.closePath();

    const innerHalf = openingWidth / 2 + 0.025;
    const opening = new THREE.Path();
    opening.moveTo(-innerHalf, 0);
    opening.lineTo(-innerHalf, spring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      opening.lineTo(innerHalf * Math.cos(a), spring + rise * Math.sin(a));
    }
    opening.lineTo(innerHalf, 0);
    opening.closePath();
    shape.holes.push(opening);

    const depth = 0.10;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: false, curveSegments: 40, steps: 1
    });
    geometry.translate(0, BASE_Y, -depth / 2);
    geometry.applyMatrix4(new THREE.Matrix4().makeBasis(xAxis, up, faceAxis));
    const frameCentre = centre.clone().addScaledVector(faceAxis,
      faceSign * (WALL_DEPTH / 2 + depth / 2 - 0.012));
    geometry.translate(frameCentre.x, 0, frameCentre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, reliefMaterial);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Fine radial joints divide the archivolt into individual voussoirs.
    const jointPositions = [];
    const visibleFace = faceSign * (WALL_DEPTH / 2 + depth - 0.014);
    for (let division = 1; division < 12; division++) {
      const a = Math.PI - division * Math.PI / 12;
      const innerX = innerHalf * Math.cos(a);
      const innerY = spring + rise * Math.sin(a);
      const outerX = outerHalf * Math.cos(a);
      const outerY = outerSpring + outerRise * Math.sin(a);
      const innerPoint = centre.clone()
        .addScaledVector(xAxis, innerX)
        .addScaledVector(up, BASE_Y + innerY)
        .addScaledVector(faceAxis, visibleFace);
      const outerPoint = centre.clone()
        .addScaledVector(xAxis, outerX)
        .addScaledVector(up, BASE_Y + outerY)
        .addScaledVector(faceAxis, visibleFace);
      jointPositions.push(innerPoint.x, innerPoint.y, innerPoint.z,
        outerPoint.x, outerPoint.y, outerPoint.z);
    }
    const jointGeometry = new THREE.BufferGeometry();
    jointGeometry.setAttribute("position", new THREE.Float32BufferAttribute(jointPositions, 3));
    const jointMaterial = new THREE.LineBasicMaterial({
      color: 0x666c68, transparent: true, opacity: 0.58
    });
    const joints = new THREE.LineSegments(jointGeometry, jointMaterial);
    joints.name = `${name} | individual voussoir joints`;
    group.add(joints);
  }

  // Both faces of every long-side doorway receive a projecting archivolt.
  for (let i = 0; i < BAY_COUNT; i++) {
    const angle = angles[i];
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const spring = profile.springY - 1.0;
    for (const [faceName, rx, ry, faceSign] of [
      ["outer", outerFaceRx, outerFaceRy, -1],
      ["inner", innerFaceRx, innerFaceRy, 1]
    ]) {
      const tangent = new THREE.Vector3(
        -rx * Math.sin(angle), 0, ry * Math.cos(angle)
      ).normalize();
      const inward = new THREE.Vector3(
        -Math.cos(angle) / rx, 0, -Math.sin(angle) / ry
      ).normalize();
      archArchivolt(`Room 1 | ${faceName} doorway ${i + 1} | projecting archivolt`,
        point(rx, ry, angle), tangent, inward, faceSign,
        profile.openingWidth, spring, profile.rise);
    }
  }

  // The two end entrances receive matching deep stone surrounds on both faces.
  for (const [endName, angle] of [["left", firstEdge], ["right", lastEdge]]) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const radial = new THREE.Vector3(
      Math.cos(angle) / centreRx, 0, Math.sin(angle) / centreRy
    ).normalize();
    const tangent = new THREE.Vector3(
      -centreRx * Math.sin(angle), 0, centreRy * Math.cos(angle)
    ).normalize();
    const centre = point(centreRx, centreRy, angle);
    for (const faceSign of [-1, 1]) {
      archArchivolt(`Room 1 | ${endName} entrance | projecting archivolt | face ${faceSign}`,
        centre, radial, tangent, faceSign,
        profile.openingWidth, profile.springY - 1.0, profile.rise);
    }
  }

  // Recessed-looking structural rhythm: engaged piers at every bay division,
  // with projecting bases/capitals and a continuous upper cornice course.
  for (const [faceName, rx, ry, faceSign] of [
    ["outer", outerFaceRx, outerFaceRy, -1],
    ["inner", innerFaceRx, innerFaceRy, 1]
  ]) {
    for (let boundary = 0; boundary <= BAY_COUNT; boundary++) {
      const angle = firstEdge + (lastEdge - firstEdge) * boundary / BAY_COUNT;
      addRoomOneReliefBlock(`Room 1 | ${faceName} face | engaged pier ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.42, WALL_HEIGHT - 0.62, 0.16,
        BASE_Y + WALL_HEIGHT / 2, 0);
      addRoomOneReliefBlock(`Room 1 | ${faceName} face | pier base ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.62, 0.34, 0.22, BASE_Y + 0.22, 0);
      addRoomOneReliefBlock(`Room 1 | ${faceName} face | pier capital ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.66, 0.42, 0.24, BASE_Y + WALL_HEIGHT - 0.34, 0);
    }
    for (let bay = 0; bay < BAY_COUNT; bay++) {
      const angle = angles[bay];
      const p0 = point(rx, ry, firstEdge + (lastEdge - firstEdge) * bay / BAY_COUNT);
      const p1 = point(rx, ry, firstEdge + (lastEdge - firstEdge) * (bay + 1) / BAY_COUNT);
      addRoomOneReliefBlock(`Room 1 | ${faceName} face | upper cornice course ${bay + 1}`,
        rx, ry, angle, faceSign, p0.distanceTo(p1) + 0.12, 0.34, 0.18,
        BASE_Y + WALL_HEIGHT - 0.22, 0);
    }
  }

  // Merge all four faces into one mesh: no separately placed arch blocks,
  // detached jambs, piers, partitions, or bay-by-bay wall objects.
  const continuousWalls = mergeGeometries(wallGeometries, false);
  for (const geometry of wallGeometries) geometry.dispose();
  continuousWalls.computeVertexNormals();
  continuousWalls.computeBoundingSphere();
  const wallMesh = new THREE.Mesh(continuousWalls, masonry);
  wallMesh.name = "Room 1 | single continuous masonry body | 28 long-side arches + 2 end arches";
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallMesh.userData = {
    construction: "one merged continuous four-sided arched masonry body",
    longSideDoorways: 13,
    endDoorways: 2,
    openingProfile: "copied from the outer arcade one-bay arched doorway profile",
    clearThroughOpenings: true,
    internalPartitions: 0
  };
  group.add(wallMesh);

  // One continuous curved slab spans the complete footprint and all 13 bays.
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
  roof.name = "Room 1 | one uninterrupted continuous roof slab";
  roof.position.y = BASE_Y + WALL_HEIGHT;
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData = {
    construction: "single continuous extruded curved slab",
    thickness: ROOF_THICKNESS,
    spansAllThirteenBays: true
  };
  group.add(roof);

  // Upper-storey paving uses a restrained opus-spicatum-inspired diagonal bond.
  // Each course turns in the opposite direction to its neighbour and is
  // half-brick staggered; tight, even mortar joints keep the wearing course continuous.
  // The continuous structural slab remains untouched beneath this wearing course.
  {
    const floorY = 25 + 0.035;
    const brickGeometry = new THREE.BoxGeometry(0.52, 0.065, 0.26);
    const brickMaterial = materials.brick.clone();
    brickMaterial.color.set(0xffffff);
    brickMaterial.roughness = 0.96;
    const bricks = new THREE.InstancedMesh(brickGeometry, brickMaterial, 13 * 18 * 18);
    bricks.name = "Room 1 | opus spicatum brick wearing course";
    // Keep the tightly packed floor pavers out of the shadow pass. Their
    // shallow joints provide the relief; self-shadowing only adds blotches.
    bricks.castShadow = false;
    bricks.receiveShadow = false;
    bricks.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const dummy = new THREE.Object3D();
    const tones = [0x9da8aa, 0xb7bbb5, 0x89999e, 0xc6c4ba, 0xaab1b0];
    let count = 0;
    for (let bay = 0; bay < 13; bay++) {
      const a0 = firstEdge + (lastEdge - firstEdge) * bay / 13;
      const a1 = firstEdge + (lastEdge - firstEdge) * (bay + 1) / 13;
      const mid = (a0 + a1) * 0.5;
      const arcRadius = (outerFaceRx + innerFaceRx + outerFaceRy + innerFaceRy) * 0.25;
      const arcLength = arcRadius * (a1 - a0);
      const alongCount = Math.max(2, Math.ceil(arcLength / 0.56));
      const acrossCount = Math.max(2, Math.ceil(roomDepth / 0.56));
      for (let row = 0; row < acrossCount; row++) {
        const radialOffset = 0.28 + (row + 0.5) * (roomDepth - 0.56) / acrossCount;
        for (let col = 0; col < alongCount; col++) {
          const stagger = (row % 2) * 0.5;
          const fraction = Math.min(0.985, (col + 0.5 + stagger) / alongCount);
          const angle = a0 + (a1 - a0) * fraction;
          const rx = outerFaceRx - radialOffset;
          const ry = outerFaceRy - radialOffset;
          const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
          const inward = new THREE.Vector3(-Math.cos(angle) / rx, 0, -Math.sin(angle) / ry).normalize();
          const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
          const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
          // Adjacent courses alternate their 45-degree lay, with the
          // half-brick offset above creating the diagonal fishbone rhythm.
          const turn = (row % 2) ? -Math.PI / 4 : Math.PI / 4;
          rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up, turn));
          const centre = point(rx, ry, angle);
          dummy.position.set(centre.x, floorY, centre.z);
          dummy.quaternion.copy(rotation);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bricks.setMatrixAt(count, dummy.matrix);
          bricks.setColorAt(count, new THREE.Color(tones[(bay * 7 + row * 3 + col) % tones.length]));
          count++;
        }
      }
    }
    bricks.count = count;
    bricks.instanceMatrix.needsUpdate = true;
    if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true;
    bricks.userData = {
      floorFinish: "opus spicatum-inspired staggered diagonal brick bond",
      construction: "individual fired-clay pavers in alternating 45-degree courses with close, consistent mortar joints over a continuous structural slab",
      topY: floorY + 0.0325,
      tileCount: count,
      retainedContinuousSubfloor: true
    };
    group.add(bricks);
  }

  group.userData = {
    side: "north only",
    baseY: BASE_Y,
    wallHeight: WALL_HEIGHT,
    topY: BASE_Y + WALL_HEIGHT,
    heightReference: "matches outer wall Storey 3: world Y 25.0 m to 37.0 m",
    radialDepth: roomDepth,
    longSideDoorwaysPerFace: BAY_COUNT,
    endDoorways: 2,
    totalDoorways: BAY_COUNT * 2 + 2,
    continuousMasonryBody: true,
    continuousRoofSlab: true,
    floor: "continuous 0.28 m curved structural slab at world Y 24.72–25.00 m, finished with individually jointed opus-spicatum-inspired brick pavers",
    southernGeometryChanged: false
  };
  return group;
}
