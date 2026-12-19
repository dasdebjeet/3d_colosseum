import * as THREE from "three";
import { WALL_REGISTER, OUTER_RECEIVING_DATUM } from "./wall-geometry-register.js";

const BAYS = WALL_REGISTER.bays;
const MAIN_STAIRS = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
const SECONDARY_PASSAGES = [0.62, 2.50];
const MAIN_CLEAR_WIDTH = 8.4;
const SECONDARY_CLEAR_WIDTH = 3.8;
const STEP = Math.PI * 2 / BAYS;

function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function tangentRadius(a) {
  return Math.hypot(OUTER_RECEIVING_DATUM.rx * Math.sin(a), OUTER_RECEIVING_DATUM.ry * Math.cos(a));
}
function normal(a) {
  const x = Math.cos(a) / OUTER_RECEIVING_DATUM.rx;
  const z = Math.sin(a) / OUTER_RECEIVING_DATUM.ry;
  const d = Math.hypot(x, z);
  return { x: x / d, z: z / d };
}
function point(a, offset = 0) {
  const n = normal(a);
  return {
    x: OUTER_RECEIVING_DATUM.rx * Math.cos(a) + offset * n.x,
    z: OUTER_RECEIVING_DATUM.ry * Math.sin(a) + offset * n.z
  };
}
function yaw(a) {
  return Math.atan2(-OUTER_RECEIVING_DATUM.ry * Math.cos(a), -OUTER_RECEIVING_DATUM.rx * Math.sin(a));
}
function southLoss(a) {
  const d = (THREE.MathUtils.radToDeg(a) % 360 + 360) % 360;
  return d > WALL_REGISTER.southernLossStartDeg && d < WALL_REGISTER.southernLossEndDeg;
}
const openings = [
  ...MAIN_STAIRS.map(angle => ({ angle, width: MAIN_CLEAR_WIDTH })),
  ...SECONDARY_PASSAGES.map(angle => ({ angle, width: SECONDARY_CLEAR_WIDTH }))
].map(o => ({
  ...o,
  half: Math.asin(Math.min(0.99, (o.width / 2 + WALL_REGISTER.wallDepth / 2) / tangentRadius(o.angle)))
}));

function subtractCuts(a, b) {
  let pieces = [[a, b]];
  for (const cut of openings) for (const shift of [-Math.PI * 2, 0, Math.PI * 2]) {
    const lo = cut.angle - cut.half + shift, hi = cut.angle + cut.half + shift;
    pieces = pieces.flatMap(([x, y]) => {
      if (hi <= x || lo >= y) return [[x, y]];
      return [...(lo > x ? [[x, lo]] : []), ...(hi < y ? [[hi, y]] : [])];
    });
  }
  return pieces.filter(([x, y]) => y - x > 0.002);
}

function addCurvedSegment(group, name, a0, a1, material) {
  const { baseY, topY } = OUTER_RECEIVING_DATUM;
  const depth = WALL_REGISTER.wallDepth, steps = Math.max(2, Math.ceil((a1 - a0) * BAYS * 5));
  const vertices = [], indices = [], stride = steps + 1;
  for (const [offset, y] of [[-depth / 2, baseY], [depth / 2, baseY], [-depth / 2, topY], [depth / 2, topY]]) {
    for (let i = 0; i <= steps; i++) {
      const p = point(a0 + (a1 - a0) * i / steps, offset);
      vertices.push(p.x, y, p.z);
    }
  }
  const q = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < steps; i++) {
    const j = i + 1;
    q(i, j, stride + j, stride + i);
    q(2 * stride + i, 3 * stride + i, 3 * stride + j, 2 * stride + j);
    q(i, 2 * stride + i, 2 * stride + j, j);
    q(stride + j, 3 * stride + j, 3 * stride + i, stride + i);
  }
  q(0, stride, 3 * stride, 2 * stride);
  q(steps, 2 * stride + steps, 3 * stride + steps, stride + steps);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
}

function addPierAndFooting(group, angle, bay, mats) {
  const p = point(angle), { baseY, topY } = OUTER_RECEIVING_DATUM;
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(WALL_REGISTER.partitionDepth + 0.35, topY - baseY, WALL_REGISTER.wallDepth + 0.35),
    mats.tufa
  );
  pier.name = `Wall A | radial register 4 keyed end pier | bay ${bay + 1}`;
  pier.position.set(p.x, (baseY + topY) / 2, p.z); pier.rotation.y = yaw(angle);
  pier.castShadow = true; pier.receiveShadow = true; group.add(pier);
  const footing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 3.6), mats.concrete);
  footing.name = `Wall A | register 4 footing | bay ${bay + 1}`;
  footing.position.set(p.x, baseY - 0.36, p.z); footing.rotation.y = yaw(angle);
  footing.castShadow = true; footing.receiveShadow = true; group.add(footing);
}

function addPortal(group, angle, width, material, label) {
  const { baseY } = OUTER_RECEIVING_DATUM;
  const springY = baseY + 7.85, jambWidth = width > 5 ? 1.8 : 1.05;
  const jambOffset = width / 2 + jambWidth / 2, center = point(angle), yawAngle = yaw(angle);
  const tx = -OUTER_RECEIVING_DATUM.rx * Math.sin(angle);
  const tz = OUTER_RECEIVING_DATUM.ry * Math.cos(angle), length = Math.hypot(tx, tz);
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(jambWidth, springY - baseY, WALL_REGISTER.wallDepth + 0.42), material);
    jamb.name = `${label} | ${side < 0 ? "left" : "right"} keyed jamb`;
    jamb.position.set(center.x + side * jambOffset * tx / length, (baseY + springY) / 2, center.z + side * jambOffset * tz / length);
    jamb.rotation.y = yawAngle; jamb.castShadow = true; jamb.receiveShadow = true; group.add(jamb);
  }
  const outerHalf = width / 2 + 0.62, innerHalf = width / 2, outerRise = 2.72, innerRise = 2.12;
  const shape = new THREE.Shape();
  shape.moveTo(-outerHalf, 0); shape.quadraticCurveTo(0, outerRise * 1.95, outerHalf, 0); shape.lineTo(-outerHalf, 0);
  const hole = new THREE.Path();
  hole.moveTo(-innerHalf, -0.03); hole.lineTo(-innerHalf, 0);
  hole.quadraticCurveTo(0, innerRise * 1.95, innerHalf, 0); hole.lineTo(innerHalf, -0.03); hole.closePath();
  shape.holes.push(hole);
  const depth = WALL_REGISTER.wallDepth + 0.5;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 });
  geometry.translate(0, 0, -depth / 2);
  const arch = new THREE.Mesh(geometry, material);
  arch.name = `${label} | arched head | ${width.toFixed(1)} m clear`;
  arch.position.set(center.x, springY, center.z); arch.rotation.y = yawAngle;
  arch.castShadow = true; arch.receiveShadow = true; group.add(arch);
}

export function buildInnerPerimeterWall(group, mats) {
  const wall = new THREE.Group();
  wall.name = "Wall A | inner receiving wall | row-derived radial register 4";
  group.add(wall);

  for (let bay = 0; bay < BAYS; bay++) {
    const center = (bay + 0.5) * STEP;
    // Wall A is a continuous inner receiving enclosure. The southern loss
    // applies to the outer ambulatory fabric, not to this inner wall.
    addPierAndFooting(wall, center, bay, mats);
    const a0 = bay * STEP + 0.0018, a1 = (bay + 1) * STEP - 0.0018;
    subtractCuts(a0, a1).forEach(([lo, hi], part) =>
      addCurvedSegment(wall, `Wall A | curved masonry span | bay ${bay + 1} | segment ${part + 1}`, lo, hi, mats.tufa)
    );
  }

  // Preserve all four cardinal stair entrances, including the southern
  // gateway, where the surrounding outer receiving wall is archaeologically lost.
  MAIN_STAIRS.forEach((angle, i) =>
    addPortal(wall, angle, MAIN_CLEAR_WIDTH, mats.pale, `Wall A | main stair entrance ${i + 1}`)
  );
  SECONDARY_PASSAGES.forEach((angle, i) => {
    if (!southLoss(angle)) addPortal(wall, angle, SECONDARY_CLEAR_WIDTH, mats.pale, `Wall A | secondary vomitorium entrance ${i + 1}`);
  });
}
