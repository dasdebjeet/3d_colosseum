import * as THREE from "three";
import { WALL_REGISTER } from "./wall-geometry-register.js";

// Wall B starts as a foundation-only system. Its centreline follows the
// documented outer façade envelope; the southern superstructure loss remains
// open above grade while the buried footing and radial tie foundations survive.
const OUTER_RX = WALL_REGISTER.outer[0];
const OUTER_RY = WALL_REGISTER.outer[1];
const INNER_WALL_RX = OUTER_RX - 8;
const INNER_WALL_RY = OUTER_RY - 8;
const FOUNDATION_BOTTOM = -3.0;
const GROUND_DATUM = -0.2;
const FOUNDATION_TOP = 1.17;
const LOST_START = THREE.MathUtils.degToRad(WALL_REGISTER.southernLossStartDeg);
const LOST_END = THREE.MathUtils.degToRad(WALL_REGISTER.southernLossEndDeg);
const TAU = Math.PI * 2;

function addMesh(group, geometry, material, name, userData = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData = userData;
  group.add(mesh);
  return mesh;
}

function makeFullRingShape(outerRx, outerRy, innerRx, innerRy, segments = 320) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const angle = i / segments * TAU;
    const x = outerRx * Math.cos(angle);
    const z = outerRy * Math.sin(angle);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = segments; i >= 0; i--) {
    const angle = i / segments * TAU;
    const x = innerRx * Math.cos(angle);
    const z = innerRy * Math.sin(angle);
    if (i === segments) hole.moveTo(x, z);
    else hole.lineTo(x, z);
  }
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

function makeArcCourseShape(outerRx, outerRy, innerRx, innerRy, start, end, segments = 180) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const angle = start + (end - start) * i / segments;
    const x = outerRx * Math.cos(angle);
    const z = outerRy * Math.sin(angle);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = start + (end - start) * i / segments;
    shape.lineTo(innerRx * Math.cos(angle), innerRy * Math.sin(angle));
  }
  shape.closePath();
  return shape;
}

function extrudeCourse(group, shape, bottom, height, material, name, metadata) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 180,
    steps: 1
  });
  geometry.rotateX(-Math.PI / 2);
  const mesh = addMesh(group, geometry, material, name, {
    construction: "elliptical annular masonry foundation course",
    bottomY: bottom,
    topY: bottom + height,
    ...metadata
  });
  mesh.position.y = bottom;
  return mesh;
}

function pointOnEllipse(rx, ry, angle) {
  return new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
}

function buildRadialTieFoundations(group, material) {
  // These buried radial tie beams key the new outer footing into the existing
  // inner receiving-wall foundation. They sit below the site datum so they do
  // not obstruct the open ground-level circulation bays that will follow.
  const count = WALL_REGISTER.bays;
  const innerRx = INNER_WALL_RX - 2.0;
  const innerRy = INNER_WALL_RY - 2.0;
  const outerRx = OUTER_RX + 2.0;
  const outerRy = OUTER_RY + 2.0;
  const beamHeight = 1.9;
  const beamWidth = 1.35;
  const bottom = FOUNDATION_BOTTOM + 0.9;
  const top = GROUND_DATUM;
  const height = top - bottom;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const beams = new THREE.InstancedMesh(
    new THREE.BoxGeometry(beamWidth, height, 1),
    material,
    count
  );
  beams.name = "Outer wall foundation | 80 buried radial tie beams";
  beams.castShadow = true;
  beams.receiveShadow = true;
  beams.frustumCulled = false;

  for (let i = 0; i < count; i++) {
    const angle = (i + 0.5) * TAU / count;
    const inner = pointOnEllipse(innerRx, innerRy, angle);
    const outer = pointOnEllipse(outerRx, outerRy, angle);
    const axis = outer.clone().sub(inner);
    const length = axis.length() + 0.8;
    const radial = axis.normalize();
    const tangent = new THREE.Vector3(-radial.z, 0, radial.x).normalize();
    const basis = new THREE.Matrix4().makeBasis(tangent, up, radial);
    dummy.position.copy(inner).add(outer).multiplyScalar(0.5);
    dummy.position.y = bottom + height / 2;
    dummy.quaternion.setFromRotationMatrix(basis);
    dummy.scale.set(1, 1, length);
    dummy.updateMatrix();
    beams.setMatrixAt(i, dummy.matrix);
  }
  beams.instanceMatrix.needsUpdate = true;
  beams.userData = {
    type: "buried radial foundation ties",
    count,
    bayRegister: count,
    connects: "existing inner receiving-wall footing to new outer façade footing",
    topY: top,
    bottomY: bottom,
    clearAboveGround: true
  };
  group.add(beams);
}

function buildOuterBearingPads(group, material) {
  // Repeated pads register the future façade piers to the same 80-bay rhythm.
  // The southern archaeological loss sector is deliberately left without
  // raised pier starts; only the buried continuous footing remains there.
  const positions = [];
  for (let i = 0; i < WALL_REGISTER.bays; i++) {
    const angle = (i + 0.5) * TAU / WALL_REGISTER.bays;
    const inLostSector = angle >= LOST_START && angle <= LOST_END;
    if (inLostSector) continue;
    positions.push({ angle, point: pointOnEllipse(OUTER_RX, OUTER_RY, angle) });
  }

  const dummy = new THREE.Object3D();
  const pads = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.55, 0.72, 4.65),
    material,
    positions.length
  );
  pads.name = "Outer wall foundation | first-storey bearing pads";
  pads.castShadow = true;
  pads.receiveShadow = true;
  pads.frustumCulled = false;

  positions.forEach(({ angle, point }, index) => {
    const normal = new THREE.Vector3(
      Math.cos(angle) / OUTER_RX,
      0,
      Math.sin(angle) / OUTER_RY
    ).normalize();
    const tangent = new THREE.Vector3(-normal.z, 0, normal.x).normalize();
    const basis = new THREE.Matrix4().makeBasis(tangent, new THREE.Vector3(0, 1, 0), normal);
    dummy.position.copy(point);
    dummy.position.y = 1.42;
    dummy.quaternion.setFromRotationMatrix(basis);
    dummy.updateMatrix();
    pads.setMatrixAt(index, dummy.matrix);
  });
  pads.instanceMatrix.needsUpdate = true;
  pads.userData = {
    type: "first-storey outer façade bearing pads",
    count: positions.length,
    bayRegister: WALL_REGISTER.bays,
    omittedSectorDegrees: [WALL_REGISTER.southernLossStartDeg, WALL_REGISTER.southernLossEndDeg],
    supportsFuture: "outer façade piers and engaged-column bases"
  };
  group.add(pads);
}

export function buildOuterWallFoundation(group, materials) {
  const foundation = new THREE.Group();
  foundation.name = "Outer wall foundation | Wall B";
  foundation.userData = {
    system: "Wall B outer façade foundation",
    plan: "elliptical",
    centreline: [OUTER_RX, OUTER_RY],
    bayCount: WALL_REGISTER.bays,
    buildStage: "foundation only",
    southernLossSectorDegrees: [WALL_REGISTER.southernLossStartDeg, WALL_REGISTER.southernLossEndDeg]
  };
  group.add(foundation);

  // Continuous buried footing: a broad lower spread and a narrower upper core.
  // Their vertical faces meet exactly, avoiding isolated pads or gaps.
  extrudeCourse(
    foundation,
    makeFullRingShape(OUTER_RX + 5.0, OUTER_RY + 5.0, OUTER_RX - 5.0, OUTER_RY - 5.0),
    FOUNDATION_BOTTOM,
    1.1,
    materials.concrete,
    "Outer wall foundation | continuous lower spread footing",
    { outerAxes: [OUTER_RX + 5.0, OUTER_RY + 5.0], innerAxes: [OUTER_RX - 5.0, OUTER_RY - 5.0] }
  );
  extrudeCourse(
    foundation,
    makeFullRingShape(OUTER_RX + 4.0, OUTER_RY + 4.0, OUTER_RX - 4.0, OUTER_RY - 4.0),
    FOUNDATION_BOTTOM + 1.1,
    GROUND_DATUM - (FOUNDATION_BOTTOM + 1.1),
    materials.tufa,
    "Outer wall foundation | continuous elliptical footing core",
    { outerAxes: [OUTER_RX + 4.0, OUTER_RY + 4.0], innerAxes: [OUTER_RX - 4.0, OUTER_RY - 4.0] }
  );

  // Raised ashlar plinth survives around the northern and lateral perimeter.
  // Its southern gap is intentional and matches the documented ruin sector.
  const intactArcs = [
    [0.02, LOST_START - THREE.MathUtils.degToRad(2)],
    [LOST_END + THREE.MathUtils.degToRad(2), TAU - 0.02]
  ];
  for (const [index, [start, end]] of intactArcs.entries()) {
    extrudeCourse(
      foundation,
      makeArcCourseShape(OUTER_RX + 3.1, OUTER_RY + 3.1, OUTER_RX - 3.1, OUTER_RY - 3.1, start, end),
      GROUND_DATUM,
      0.92,
      materials.pale,
      "Outer wall foundation | surviving raised ashlar plinth " + (index + 1),
      { arcStartRadians: start, arcEndRadians: end, brokenSouthernPerimeter: true }
    );
    extrudeCourse(
      foundation,
      makeArcCourseShape(OUTER_RX + 2.7, OUTER_RY + 2.7, OUTER_RX - 2.7, OUTER_RY - 2.7, start, end),
      GROUND_DATUM + 0.92,
      0.28,
      materials.travertine,
      "Outer wall foundation | upper bearing course " + (index + 1),
      { arcStartRadians: start, arcEndRadians: end, brokenSouthernPerimeter: true }
    );
  }

  buildRadialTieFoundations(foundation, materials.concrete);
  buildOuterBearingPads(foundation, materials.pale);

  foundation.userData.foundationTopY = 1.17;
  foundation.userData.foundationBottomY = FOUNDATION_BOTTOM;
  foundation.userData.radialTieCount = WALL_REGISTER.bays;
  foundation.userData.visualRule = "raised southern plinth remains broken; buried footing and ties continue below grade";
  return foundation;
}
