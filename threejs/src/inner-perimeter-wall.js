import * as THREE from "three";

const RX = 91;
const RY = 75;
const BAYS = 80;
const SOUTH_START = THREE.MathUtils.degToRad(195);
const SOUTH_END = THREE.MathUtils.degToRad(345);
const MAIN_STAIRS = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
const SECONDARY_PASSAGES = [0.62, 2.50];
const WALL_BASE = -0.2;
const WALL_TOP = 6.4;
const WALL_DEPTH = 2.8;
const MAIN_CLEAR_WIDTH = 8.4;
const SECONDARY_CLEAR_WIDTH = 3.8;

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function tangentRadius(angle) {
  return Math.hypot(RX * Math.sin(angle), RY * Math.cos(angle));
}

function halfAngleForWidth(angle, width) {
  return Math.asin(Math.min(0.99, (width * 0.5 + 0.35) / tangentRadius(angle)));
}

function point(angle, offset = 0) {
  const nx = Math.cos(angle) / RX;
  const nz = Math.sin(angle) / RY;
  const length = Math.hypot(nx, nz);
  return {
    x: (RX + offset * nx / length) * Math.cos(angle),
    z: (RY + offset * nz / length) * Math.sin(angle)
  };
}

function tangentYaw(angle) {\n  return Math.atan2(-RY * Math.cos(angle), -RX * Math.sin(angle));\n}\n\nfunction tangentOffsetPoint(angle, distance) {\n  const p = point(angle);\n  const tx = -RX * Math.sin(angle);\n  const tz = RY * Math.cos(angle);\n  const length = Math.hypot(tx, tz);\n  return { x: p.x + distance * tx / length, z: p.z + distance * tz / length };\n}\n\nfunction isInSouthLoss(angle) {
  return angle > SOUTH_START && angle < SOUTH_END;
}

function isOpening(angle) {
  if (MAIN_STAIRS.some(axis => Math.abs(wrapAngle(angle - axis)) < halfAngleForWidth(axis, MAIN_CLEAR_WIDTH))) return true;
  return SECONDARY_PASSAGES.some(axis => Math.abs(wrapAngle(angle - axis)) < halfAngleForWidth(axis, SECONDARY_CLEAR_WIDTH));
}

function addPortalArch(group, angle, clearWidth, material, label) {
  const springY = 3.55;
  const outerHalf = clearWidth * 0.5 + 0.62;
  const innerHalf = clearWidth * 0.5;
  const outerRise = 2.10;
  const innerRise = 1.58;
  const shape = new THREE.Shape();
  shape.moveTo(-outerHalf, 0);
  shape.quadraticCurveTo(0, outerRise * 1.95, outerHalf, 0);
  shape.lineTo(-outerHalf, 0);
  const opening = new THREE.Path();
  opening.moveTo(-innerHalf, -0.03);
  opening.lineTo(-innerHalf, 0);
  opening.quadraticCurveTo(0, innerRise * 1.95, innerHalf, 0);
  opening.lineTo(innerHalf, -0.03);
  opening.closePath();
  shape.holes.push(opening);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH + 0.22,
    bevelEnabled: false,
    curveSegments: 24
  });
  geometry.translate(0, 0, -(WALL_DEPTH + 0.22) / 2);
  const arch = new THREE.Mesh(geometry, material);
  const p = point(angle);
  arch.name = label;
  arch.position.set(p.x, springY, p.z);
  arch.rotation.y = tangentYaw(angle);
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);
}

function addPortalPier(group, angle, side, material, label) {
  const p = tangentOffsetPoint(angle, side * (MAIN_CLEAR_WIDTH * 0.5 + 0.675));
  const geometry = new THREE.BoxGeometry(1.35, WALL_TOP - WALL_BASE, WALL_DEPTH + 0.35);
  const pier = new THREE.Mesh(geometry, material);
  pier.name = label;
  pier.position.set(p.x, (WALL_TOP + WALL_BASE) * 0.5, p.z);
  pier.rotation.y = tangentYaw(angle);
  pier.castShadow = true;
  pier.receiveShadow = true;
  group.add(pier);
}

export function buildInnerPerimeterWall(group, mats) {
  const wall = new THREE.Group();
  wall.name = "Wall A | inner perimeter receiving wall | phase 2";
  group.add(wall);

  // Build the northern, eastern and western receiving wall in short tangent
  // aligned masonry panels. The southern archaeological loss sector is open.
  const step = Math.PI * 2 / BAYS;
  for (let bay = 0; bay < BAYS; bay++) {
    const angle = (bay + 0.5) * step;
    if (isInSouthLoss(angle) || isOpening(angle)) continue;

    const p = point(angle);
    const arcLength = step * tangentRadius(angle);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.25, arcLength + 0.08), WALL_TOP - WALL_BASE, WALL_DEPTH),
      mats.tufa
    );
    panel.name = `Wall A | receiving masonry panel | bay ${bay + 1}`;
    panel.position.set(p.x, (WALL_TOP + WALL_BASE) * 0.5, p.z);
    panel.rotation.y = tangentYaw(angle);
    panel.castShadow = true;
    panel.receiveShadow = true;
    wall.add(panel);
  }

  // Four generous principal entrances align with the four existing stairways.
  // The 8.4 m clear opening deliberately exceeds the stair throat, leaving
  // generous shoulders and preventing the new wall from pinching circulation.
  MAIN_STAIRS.forEach((angle, index) => {
    if (isInSouthLoss(angle)) return;
    addPortalPier(wall, angle, -1, mats.pale,
      `Wall A | main stair entrance ${index + 1} | left jamb`);
    addPortalPier(wall, angle, 1, mats.pale,
      `Wall A | main stair entrance ${index + 1} | right jamb`);
    addPortalArch(wall, angle, MAIN_CLEAR_WIDTH, mats.pale,
      `Wall A | main stair entrance ${index + 1} | broad arched head | 8.4 m clear`);
  });

  SECONDARY_PASSAGES.forEach((angle, index) => {
    if (isInSouthLoss(angle)) return;
    addPortalArch(wall, angle, SECONDARY_CLEAR_WIDTH, mats.pale,
      `Wall A | secondary vomitorium entrance ${index + 1} | 3.8 m clear`);
  });

  // A continuous low footing follows the same surviving wall schedule, but is
  // omitted at every entrance and throughout the southern loss sector.
  for (let bay = 0; bay < BAYS; bay++) {
    const angle = (bay + 0.5) * step;
    if (isInSouthLoss(angle) || isOpening(angle)) continue;
    const p = point(angle, -0.18);
    const arcLength = step * tangentRadius(angle);
    const footing = new THREE.Mesh(
      new THREE.BoxGeometry(arcLength + 0.22, 0.72, WALL_DEPTH + 0.7),
      mats.concrete
    );
    footing.name = `Wall A | footing | bay ${bay + 1}`;
    footing.position.set(p.x, WALL_BASE + 0.36, p.z);
    footing.rotation.y = tangentYaw(angle);
    footing.castShadow = true;
    footing.receiveShadow = true;
    wall.add(footing);
  }
}
