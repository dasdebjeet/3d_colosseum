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
  masonry.color.set(0x969b96);
  masonry.roughness = 0.96;
  masonry.side = THREE.DoubleSide;
  const roofMaterial = materials.tufa.clone();
  roofMaterial.color.set(0x858b86);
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
    const tangent = new THREE.Vector3(
      -outerRx * Math.sin(angle), 0, outerRy * Math.cos(angle)
    ).normalize();
    const inward = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)).normalize();
    const width = profile.span + 0.12;
    const spring = profile.springY - 1.0;
    const rise = profile.rise;

    const outerCentre = point(outerFaceRx, outerFaceRy, angle);
    archedWallPanel(width, outerCentre, tangent, inward,
      profile.openingWidth, spring, rise, `outer face bay ${i + 1}`);

    const innerCentre = point(innerFaceRx, innerFaceRy, angle);
    archedWallPanel(width, innerCentre, tangent, inward,
      profile.openingWidth, spring, rise, `middle face bay ${i + 1}`);
  }

  // The two end faces close the enclosure continuously. Their clear openings
  // use the same width, spring height and rise as the long-side doorways.
  for (const [endName, angle] of [["left", firstEdge], ["right", lastEdge]]) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();
    const tangent = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize();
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

  // Three reverse-V stair blocks stand in front of Room 1. Each is one
  // continuous stepped stone mass: both flights rise inward to a shared
  // central landing. Their centres are evenly distributed with clear margins
  // at both ends of the thirteen-bay frontage.
  const stairMaterial = materials.tufa.clone();
  stairMaterial.color.set(0x858b86);
  stairMaterial.roughness = 0.98;
  const stairCount = 3;
  // Raise the previous 3.5 m stair profile by 2.5x to 8.75 m.
  // Remove four upper steps from each flight (15 -> 11) and finish both
  // flights at one level central landing, creating a flat-topped profile.
  // Keep each flight at approximately 45 degrees by matching run to rise.
  const doorwayClearHeight = (4.26 + 2.74);
  const previousStairRise = doorwayClearHeight / 2;
  const stairTotalRise = previousStairRise * 2.5;
  const stairStepsPerSide = 11;
  const stairRise = stairTotalRise / stairStepsPerSide;
  const centralLandingHalf = 0.24;
  const stairRunHalf = stairTotalRise + centralLandingHalf;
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
  const landingTop = stairStepsPerSide * stairRise;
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

  const stairBayIndices = [3, 6, 9]; // three separated doorway bays, centred between their jamb pillars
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
    stair.name = `Room 1 | reverse-V stair block ${index + 1} of 3`;
    stair.castShadow = true;
    stair.receiveShadow = true;
    stair.userData = {
      type: "reverse-V twin-flight stair block",
      flights: 2,
      stepsPerFlight: stairStepsPerSide,
      totalRise: stairTotalRise,
      totalRiseReference: "half the clear arched doorway height",
      flightSlopeDegrees: 45,
      rightIsoscelesProfile: true,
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
    floor: "continuous 0.28 m curved stone base slab at world Y 24.72–25.00 m, beneath the existing Storey 3 ashlar paving",
    southernGeometryChanged: false
  };
  return group;
}
