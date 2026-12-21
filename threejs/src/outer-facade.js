import * as THREE from "three";
import { WALL_REGISTER, WALL_BAY_ANGLE, DOORWAY_AXES, isInSouthernLossSector } from "./wall-geometry-register.js";

// The outer first storey now uses the inner receiving wall's structural
// grammar: full-depth masonry bays, open arches and keyed bearing piers.
// It is adapted to the larger outer ellipse and built only on the north arc.
const BASE_Y = 1.0, TOP_Y = 13.0, WALL_DEPTH = 3.0;
const BAY_COUNT = WALL_REGISTER.bays;
const PIER_WIDTH = WALL_REGISTER.partitionDepth + 0.35;
const MAIN_PORTAL_WIDTH = 12.0;
const SURVIVING_ARC = Object.freeze([165, 375]);

function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function tangentRadius(rx, ry, a) { return Math.hypot(rx * Math.sin(a), ry * Math.cos(a)); }
function point(rx, ry, a, offset = 0) {
  const nx = Math.cos(a) / rx, nz = Math.sin(a) / ry, d = Math.hypot(nx, nz);
  return { x: rx * Math.cos(a) + offset * nx / d, z: ry * Math.sin(a) + offset * nz / d };
}
function yaw(rx, ry, a) { return Math.atan2(-ry * Math.cos(a), -rx * Math.sin(a)); }
function addMesh(group, geometry, material, name) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh;
}
function portalHalf(rx, ry, a) {
  return Math.asin(Math.min(0.99, (MAIN_PORTAL_WIDTH / 2 + WALL_DEPTH / 2) / tangentRadius(rx, ry, a)));
}
function nearMainPortal(rx, ry, a) {
  return DOORWAY_AXES.some(axis => axis !== Math.PI / 2 &&
    Math.abs(wrap(a - axis)) < portalHalf(rx, ry, axis) + WALL_BAY_ANGLE * 0.55);
}
function addArchedBay(group, mats, rx, ry, bay) {
  const a = (bay + 0.5) * WALL_BAY_ANGLE;
  if (isInSouthernLossSector(a) || nearMainPortal(rx, ry, a)) return;
  const halfSpan = tangentRadius(rx, ry, a) * WALL_BAY_ANGLE / 2 - 0.08;
  const halfOpen = Math.max(0.85, halfSpan - PIER_WIDTH / 2 - 0.10);
  const spring = BASE_Y + (TOP_Y - BASE_Y) * 0.47;
  const crown = spring + (TOP_Y - BASE_Y) * 0.37;
  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, BASE_Y); shape.lineTo(-halfSpan, TOP_Y);
  shape.lineTo(halfSpan, TOP_Y); shape.lineTo(halfSpan, BASE_Y); shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-halfOpen, BASE_Y - 0.08); hole.lineTo(halfOpen, BASE_Y - 0.08);
  hole.lineTo(halfOpen, spring); hole.quadraticCurveTo(0, crown, -halfOpen, spring); hole.closePath();
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: WALL_DEPTH, bevelEnabled: false, curveSegments: 32 });
  geometry.translate(0, 0, -WALL_DEPTH / 2);
  const mesh = addMesh(group, geometry, mats.travertine, `Outer wall | first storey | open arched bay ${bay + 1}`);
  const p = point(rx, ry, a);
  mesh.position.set(p.x, 0, p.z); mesh.rotation.y = yaw(rx, ry, a);
  mesh.userData = { construction: "inner-wall-derived full-depth masonry spandrel with open arch", bay: bay + 1, wallDepth: WALL_DEPTH };
}
function addPier(group, mats, rx, ry, bay) {
  const a = (bay + 1) * WALL_BAY_ANGLE;
  if (isInSouthernLossSector(a) || nearMainPortal(rx, ry, a)) return;
  const p = point(rx, ry, a);
  const pier = addMesh(group, new THREE.BoxGeometry(PIER_WIDTH, TOP_Y - BASE_Y, WALL_DEPTH + 0.35),
    mats.tufa, `Outer wall | first storey | keyed bearing pier ${bay + 1}`);
  pier.position.set(p.x, (BASE_Y + TOP_Y) / 2, p.z); pier.rotation.y = yaw(rx, ry, a);
}
function addPortal(group, mats, rx, ry, a, index) {
  const spring = BASE_Y + 3.0, jambWidth = 2.0;
  const c = point(rx, ry, a), tangent = { x: -rx * Math.sin(a), z: ry * Math.cos(a) };
  const len = Math.hypot(tangent.x, tangent.z), angleYaw = yaw(rx, ry, a);
  const offset = MAIN_PORTAL_WIDTH / 2 + jambWidth / 2;
  for (const side of [-1, 1]) {
    const jamb = addMesh(group, new THREE.BoxGeometry(jambWidth, spring - BASE_Y, WALL_DEPTH + 0.45),
      mats.pale, `Outer wall | main portal ${index} | ${side < 0 ? "left" : "right"} jamb`);
    jamb.position.set(c.x + side * offset * tangent.x / len, (BASE_Y + spring) / 2,
      c.z + side * offset * tangent.z / len);
    jamb.rotation.y = angleYaw;
  }
  const outer = MAIN_PORTAL_WIDTH / 2 + 0.68, inner = MAIN_PORTAL_WIDTH / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-outer, 0); shape.quadraticCurveTo(0, 4.75, outer, 0); shape.lineTo(-outer, 0);
  const hole = new THREE.Path();
  hole.moveTo(inner, -0.04); hole.lineTo(inner, 0); hole.quadraticCurveTo(0, 3.95, -inner, 0);
  hole.lineTo(-inner, -0.04); hole.closePath(); shape.holes.push(hole);
  const depth = WALL_DEPTH + 0.5;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
  geometry.translate(0, 0, -depth / 2);
  const arch = addMesh(group, geometry, mats.pale, `Outer wall | main portal ${index} | open arched head`);
  arch.position.set(c.x, spring, c.z); arch.rotation.y = angleYaw;
}
function addPartialCourse(group, mats, rx, ry, y, height, depth, name) {
  const start = THREE.MathUtils.degToRad(SURVIVING_ARC[0]);
  const end = THREE.MathUtils.degToRad(SURVIVING_ARC[1]);
  const count = 160;
  for (let i = 0; i < count; i++) {
    const a = start + (end - start) * (i + 0.5) / count;
    const span = tangentRadius(rx, ry, a) * (end - start) / count;
    const p = point(rx, ry, a);
    const block = addMesh(group, new THREE.BoxGeometry(span + 0.04, height, depth), mats.pale, `${name} | block ${i + 1}`);
    block.position.set(p.x, y + height / 2, p.z); block.rotation.y = yaw(rx, ry, a);
  }
}
export function buildOuterFacadeFirstStorey(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Monumental outer wall | rebuilt northern surviving first storey";
  const rx = receivingDatum.rx + 19.5, ry = receivingDatum.ry + 19.5;
  addPartialCourse(group, materials, rx, ry, BASE_Y, 0.62, WALL_DEPTH + 0.35, "Outer wall | lower bearing course");
  for (let bay = 0; bay < BAY_COUNT; bay++) { addArchedBay(group, materials, rx, ry, bay); addPier(group, materials, rx, ry, bay); }
  // North, east and west entrances align with the inner wall. The southern
  // portal and its surrounding wall are intentionally absent in the ruin.
  for (const [i, a] of [0, Math.PI, Math.PI * 1.5].entries()) addPortal(group, materials, rx, ry, a, i + 1);
  addPartialCourse(group, materials, rx, ry, TOP_Y - 0.78, 0.78, WALL_DEPTH + 0.45, "Outer wall | upper bearing course");
  group.userData = {
    constructionReference: "inner receiving wall first-storey pier-and-open-arch construction",
    completedStage: "rebuilt first arched storey only", centreline: { rx, ry }, wallDepth: WALL_DEPTH,
    survivingArcDegrees: SURVIVING_ARC, collapsedSectorDegrees: [15, 165],
    southernSide: "open ruin; no masonry, portal or bearing course crosses the south",
    mainPortals: "north, east and west aligned to inner-wall stair axes", baseY: BASE_Y, topY: TOP_Y
  };
  parent.add(group); return group;
}
