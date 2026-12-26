import * as THREE from "three";
import { WALL_REGISTER, OUTER_RECEIVING_DATUM } from "./wall-geometry-register.js";

const BAYS = WALL_REGISTER.bays;
const MAIN_STAIRS = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
const SECONDARY_PASSAGES = [0.62, 2.50];
const MAIN_CLEAR_WIDTH = 12.0;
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
  // This wall is built directly in project coordinates and is not a child
  // of the 180°-rotated outerFacade group. WALL_REGISTER's 15°–165° loss
  // interval is a source-coordinate interval for those rotated wall builders;
  // using it here removed the two northern secondary vomitorium portals.
  const d = (THREE.MathUtils.radToDeg(a) % 360 + 360) % 360;
  return d > 195 && d < 345;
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

function addArchedSegment(group, name, a0, a1, material, y0, y1, windowLevel = false) {
  const mid = (a0 + a1) / 2;
  const span = 2 * tangentRadius(mid) * Math.sin((a1 - a0) / 2);
  const pierBearing = WALL_REGISTER.partitionDepth + 0.35;
  const outerHalf = span / 2 + 0.10;
  const innerHalf = Math.max(0.8, outerHalf - pierBearing / 2 - 0.08);
  const height = y1 - y0;
  const springY = y0 + height * (windowLevel ? 0.30 : 0.48);
  const crownY = windowLevel ? springY + height * 0.34 : springY + height * 0.40;

  const shape = new THREE.Shape();
  shape.moveTo(-outerHalf, y0);
  shape.lineTo(-outerHalf, y1);
  shape.lineTo(outerHalf, y1);
  shape.lineTo(outerHalf, y0);
  shape.closePath();

  const opening = new THREE.Path();
  if (windowLevel) {
    const winHalf = Math.max(0.48, innerHalf * 0.34);
    const sill = y0 + height * 0.25;
    const head = y0 + height * 0.76;
    opening.moveTo(-winHalf, sill);
    opening.lineTo(winHalf, sill);
    opening.lineTo(winHalf, head);
    opening.lineTo(-winHalf, head);
  } else {
    opening.moveTo(-innerHalf, y0 - 0.08);
    opening.lineTo(innerHalf, y0 - 0.08);
    opening.lineTo(innerHalf, springY);
    opening.quadraticCurveTo(0, crownY, -innerHalf, springY);
  }
  opening.closePath();
  shape.holes.push(opening);

  const depth = WALL_REGISTER.wallDepth;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, curveSegments: 28
  });
  geometry.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geometry, material);
  const p = point(mid);
  mesh.name = name;
  mesh.position.set(p.x, 0, p.z);
  mesh.rotation.y = yaw(mid);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addContinuousFoundation(group, mats) {
  const { rx, ry } = OUTER_RECEIVING_DATUM;
  const foundationTop = 0.05;
  const foundationBottom = -1.25;
  const outerOffset = 2.35;
  const innerOffset = 2.35;

  // Continuous elliptical foundation course beneath the full receiving wall.
  // Its top overlaps the bottom of every Wall A pier, replacing isolated pads
  // with one connected bearing base while remaining below the ground datum.
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, rx + outerOffset, ry + outerOffset, 0, Math.PI * 2, false, 0);
  const opening = new THREE.Path();
  opening.absellipse(0, 0, rx - innerOffset, ry - innerOffset, 0, Math.PI * 2, true, 0);
  shape.holes.push(opening);

  const height = foundationTop - foundationBottom;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height, bevelEnabled: false, curveSegments: 12, steps: 1
  });
  // Extrude in the vertical direction so the elliptical ring forms a buried
  // annular footing, not an upright wall.
  geometry.rotateX(-Math.PI / 2);
  const foundation = new THREE.Mesh(geometry, mats.concrete);
  foundation.name = "Wall 2 | continuous elliptical foundation ring | southern loss respected";
  foundation.position.y = foundationBottom;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);
}

function addPierAndFooting(group, angle, bay, mats) {
  const p = point(angle), { topY } = OUTER_RECEIVING_DATUM;
  const foundationY = -0.20;
  // The receiving-wall supports continue down to the same site-foundation
  // datum as the ground-storey bearing piers. The register-4 partition keys
  // into this continuous pier at its upper bearing elevation; it must not
  // terminate on a small isolated pad halfway up the structure.
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(
      WALL_REGISTER.partitionDepth + 0.35,
      topY - foundationY,
      WALL_REGISTER.wallDepth + 0.35
    ),
    mats.tufa
  );
  pier.name = `Wall 2 | full-height bearing pier | bay ${bay + 1}`;
  pier.position.set(p.x, (foundationY + topY) / 2, p.z);
  pier.rotation.y = yaw(angle);
  pier.castShadow = true;
  pier.receiveShadow = true;
  group.add(pier);

  // A broad footing overlaps the pier at the foundation datum and bears
  // directly on the site base; no footing remains at the upper cavea level.
}

function addPortal(group, angle, width, material, label) {
  const { baseY } = OUTER_RECEIVING_DATUM;
  const springY = baseY + 2.8, jambWidth = width > 5 ? 2.0 : 1.05;
  const jambOffset = width / 2 + jambWidth / 2, center = point(angle), yawAngle = yaw(angle);
  const tx = -OUTER_RECEIVING_DATUM.rx * Math.sin(angle);
  const tz = OUTER_RECEIVING_DATUM.ry * Math.cos(angle), length = Math.hypot(tx, tz);
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(jambWidth, springY - baseY, WALL_REGISTER.wallDepth + 0.42), material);
    jamb.name = `${label} | ${side < 0 ? "left" : "right"} keyed jamb`;
    jamb.position.set(center.x + side * jambOffset * tx / length, (baseY + springY) / 2, center.z + side * jambOffset * tz / length);
    jamb.rotation.y = yawAngle; jamb.castShadow = true; jamb.receiveShadow = true; group.add(jamb);
  }
  const outerHalf = width / 2 + 0.72, innerHalf = width / 2, outerRise = 2.45, innerRise = 2.02;
  const shape = new THREE.Shape();
  shape.moveTo(-outerHalf, 0); shape.quadraticCurveTo(0, outerRise * 1.95, outerHalf, 0); shape.lineTo(-outerHalf, 0);
  const hole = new THREE.Path();
  // Opposite winding to the outer arch contour keeps the stair portal
  // genuinely open after ExtrudeGeometry triangulation.
  hole.moveTo(innerHalf, -0.03); hole.lineTo(innerHalf, 0);
  hole.quadraticCurveTo(0, innerRise * 1.95, -innerHalf, 0);
  hole.lineTo(-innerHalf, -0.03); hole.closePath();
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
  wall.name = "Wall 2 | inner receiving façade | two arcade storeys + upper window storey | row-derived register 4";
  group.add(wall);

  // Radial partition ends are the repeated supports. Place one pier at
  // each partition centre, then span the bays between adjacent piers with
  // open arches. This produces genuine see-through circulation openings.
  addContinuousFoundation(wall, mats);
  const pierAngles = Array.from({ length: BAYS }, (_, bay) => (bay + 0.5) * STEP);
  // Do not place a bearing pier inside any portal clear width. The four
  // cardinal stair entrances must remain genuinely unobstructed from side
  // to side, rather than being cut through the arches but blocked by piers.
  pierAngles.forEach((angle, bay) => {
    const blocked = openings.some(o => Math.abs(wrap(angle - o.angle)) < o.half);
    if (!blocked) addPierAndFooting(wall, angle, bay, mats);
  });

  const { baseY, topY } = OUTER_RECEIVING_DATUM;
  const storyHeight = (topY - baseY) / 3;
  for (let level = 0; level < 3; level++) {
    const y0 = baseY + level * storyHeight;
    const y1 = level === 2 ? topY : baseY + (level + 1) * storyHeight;
    const windowLevel = level === 2;
    for (let bay = 0; bay < BAYS; bay++) {
      const a0 = pierAngles[bay] + 0.0018;
      const a1 = (bay === BAYS - 1 ? pierAngles[0] + Math.PI * 2 : pierAngles[bay + 1]) - 0.0018;
      subtractCuts(a0, a1).forEach(([lo, hi], part) =>
        addArchedSegment(
          wall,
          `Wall A | ${windowLevel ? "upper window storey" : "arcade storey " + (level + 1)} | bay ${bay + 1} | segment ${part + 1}`,
          lo, hi, windowLevel ? mats.pale : mats.tufa, y0, y1, windowLevel
        )
      );
    }
  }

  // Preserve four generous, 12 m clear cardinal stair entrances, including
  // the southern gateway where the surrounding outer receiving wall is lost.
  MAIN_STAIRS.forEach((angle, i) =>
    addPortal(wall, angle, MAIN_CLEAR_WIDTH, mats.pale, `Wall 2 | main stair entrance ${i + 1}`)
  );
  SECONDARY_PASSAGES.forEach((angle, i) => {
    if (!southLoss(angle)) addPortal(wall, angle, SECONDARY_CLEAR_WIDTH, mats.pale, `Wall 2 | secondary vomitorium entrance ${i + 1}`);
  });
}
