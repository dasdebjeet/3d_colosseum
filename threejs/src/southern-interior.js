import * as THREE from "three";

const DEG = THREE.MathUtils.degToRad;
const SOUTH_START = DEG(195);
const SOUTH_END = DEG(345);
const BEARING = .72;
const ROWS = 48;
const OUTER = [99, 83];
const ARENA = [43, 27];

function ringRadii(row) {
  const t = row / ROWS;
  const offset = row === 12 ? -1.25 : row === 24 ? 0 : 1.25;
  return [
    ARENA[0] + 3 + (OUTER[0] - 8 - (ARENA[0] + 3)) * t + offset,
    ARENA[1] + 3 + (OUTER[1] - 8 - (ARENA[1] + 3)) * t + offset
  ];
}
function normalAt(rx, rz, a) {
  return new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / rz).normalize();
}
function tangentAt(rx, rz, a) {
  return new THREE.Vector3(-rx * Math.sin(a), 0, rz * Math.cos(a)).normalize();
}
function noise(i, level, salt = 0) {
  const x = Math.sin((i + 1) * 12.9898 + level * 78.233 + salt * 37.719) * 43758.5453;
  return x - Math.floor(x);
}
function inPassage(a) {
  const passages = [0, Math.PI / 2, Math.PI, Math.PI * 1.5, .62, 2.50];
  return passages.some(p => {
    const d = Math.atan2(Math.sin(a - p), Math.cos(a - p));
    return Math.abs(d) < DEG(3.9);
  });
}
const RADIAL_BAYS = 80;
const BAY_STEP = Math.PI * 2 / RADIAL_BAYS;
function southernBay(i, level) {
  // Use the same 80-bay angular register as the cavea's radial masonry.
  // This puts each annular wall segment and its footing pier directly under
  // a radial partition instead of creating a second, offset bay rhythm.
  const center = (i + .5) * BAY_STEP;
  if (center < SOUTH_START || center > SOUTH_END) return null;
  const n = noise(i, level, 1);
  if (n < .035 && i % 3 !== 0) return null;
  // Keep each surviving bay nearly full-width so the annular masonry
  // visibly bridges adjacent bearing piers; leave only a narrow construction
  // joint rather than the wide gaps that made the fragments read as pier caps.
  const a0 = center - BAY_STEP * .5 + .012;
  const a1 = center + BAY_STEP * .5 - .012;
  const a = (a0 + a1) * .5;
  if (inPassage(a)) return null;
  return { n, a0, a1, a };
}

function addCurvedAnnularSegment(group, name, rx, rz, a0, a1, yBottom, yTop, thickness, material) {
  // Build the wall as a true curved annular masonry segment. A tangent-aligned
  // box follows only the midpoint chord of an ellipse; across a long bay this
  // pulls its ends away from the bearing piers. This mesh follows the ellipse
  // at every vertex and closes the inner, outer, top, bottom and end faces.
  const steps = Math.max(3, Math.ceil((a1 - a0) * 48));
  const vertices = [], indices = [];
  const loops = [
    { offset: -thickness / 2, y: yBottom },
    { offset: thickness / 2, y: yBottom },
    { offset: -thickness / 2, y: yTop },
    { offset: thickness / 2, y: yTop }
  ];
  for (const loop of loops) {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * i / steps;
      const p = new THREE.Vector3(rx * Math.cos(a), loop.y, rz * Math.sin(a));
      p.addScaledVector(normalAt(rx, rz, a), BEARING + loop.offset);
      vertices.push(p.x, p.y, p.z);
    }
  }
  const stride = steps + 1;
  const face = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < steps; i++) {
    const j = i + 1;
    face(i, j, stride + j, stride + i);
    face(2 * stride + i, 3 * stride + i, 3 * stride + j, 2 * stride + j);
    face(i, 2 * stride + i, 2 * stride + j, j);
    face(stride + j, 3 * stride + j, 3 * stride + i, stride + i);
  }
  face(0, stride, 3 * stride, 2 * stride);
  const end = steps;
  face(end, 2 * stride + end, 3 * stride + end, stride + end);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const wall = new THREE.Mesh(geometry, material);
  wall.name = name;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);
  return wall;
}

const NORTH_START = DEG(15);
const NORTH_END = DEG(165);

function addNorthernAnnularWall(group, mats, level, row, yBottom, yTop) {
  const [rx, rz] = ringRadii(row);
  const bayStep = Math.PI * 2 / RADIAL_BAYS;
  const passages = [0, Math.PI / 2, Math.PI, Math.PI * 1.5, .62, 2.50];
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const a0 = i * bayStep;
    const a1 = (i + 1) * bayStep;
    const a = (a0 + a1) * .5;
    if (a < NORTH_START || a > NORTH_END) continue;
    if (inPassage(a)) continue;
    const wallHeight = 2.55 + .20 * noise(i, level, 7);
    addCurvedAnnularSegment(group,
      `North interior | Level ${level} | curved annular bearing wall | bay ${i + 1}`,
      rx, rz, a0 + .0015, a1 - .0015, yBottom, yBottom + wallHeight, 2.8,
      i % 5 === 0 ? mats.pale : mats.tufa);
  }
}

function addLoadBearingPiers(group, mats, level, row, yBottom) {
  const [rx, rz] = ringRadii(row);
  // Match every retained annular segment to the same radial partition bay.
  // Each surviving fragment lands on a footing pier that continues to grade.
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const bay = southernBay(i, level);
    if (!bay) continue;
    const { a0, a1, a } = bay;
    const normal = normalAt(rx, rz, a);
    const tangent = tangentAt(rx, rz, a);
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
    const center = new THREE.Vector3(rx * Math.cos(a), yBottom * .5, rz * Math.sin(a));
    center.addScaledVector(normal, BEARING);
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(2.35, arcLength * .58), yBottom + .22, 3.05),
      mats.tufa
    );
    pier.name = `South interior | Level ${level} | foundation-connected bearing pier | bay ${i + 1}`;
    pier.position.copy(center);
    pier.rotation.y = Math.atan2(-tangent.z, tangent.x);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    const footing = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, .48, 3.45),
      mats.pale
    );
    footing.name = `South interior | Level ${level} | bearing pier footing | bay ${i + 1}`;
    footing.position.set(center.x, .24, center.z);
    footing.rotation.y = pier.rotation.y;
    footing.castShadow = true;
    footing.receiveShadow = true;
    group.add(footing);
  }
}
function addBrokenAnnularWall(group, mats, level, row, yBottom, yTop) {
  const [rx, rz] = ringRadii(row);
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const bay = southernBay(i, level);
    if (!bay) continue;
    const { n, a0, a1, a: mid } = bay;
    // Follow the ellipse continuously rather than using a straight chord
    // between bay endpoints; this keeps the wall physically seated on the
    // same bearing line as the radial partitions and foundation piers.
    const height = 2.55 + .20 * noise(i, level, 4);
    const wall = addCurvedAnnularSegment(group,
      `South interior | Level ${level} | curved annular bearing wall | bay ${i + 1}`,
      rx, rz, a0, a1, yBottom, yBottom + height, 2.8,
      i % 5 === 0 ? mats.pale : mats.tufa);

    // Raised, short crown fragments create an irregular surviving masonry edge.
    if (n > .70) {
      const cap = wall.clone();
      cap.name = `South interior | Level ${level} | fractured wall crown | bay ${i + 1}`;
      cap.geometry = new THREE.BoxGeometry(arcLength * (.30 + .25 * n), .42 + .45 * n, thickness * 1.05);
      cap.position.y = yBottom + height + cap.geometry.parameters.height * .5 - .08;
      cap.position.x += normalAt(rx, rz, mid).x * .04;
      cap.position.z += normalAt(rx, rz, mid).z * .04;
      cap.material = mats.pale;
      group.add(cap);
    }
  }
}


export function buildSouthernInterior(group, mats) {
  // These are the same bearing-ring radii and elevations used by
  // inner-structure.js. The fragments fill only the southern collapse sector;
  // they do not create a second, offset set of galleries or block vomitoria.
  const levels = [
    { level: 1, row: 12, bottom: 7.72, top: 8.46 },
    { level: 2, row: 24, bottom: 13.48, top: 14.22 },
    { level: 3, row: 36, bottom: 19.24, top: 19.98 }
  ];
  for (const item of levels) {
    addNorthernAnnularWall(group, mats, item.level, item.row, item.bottom, item.top);
    addLoadBearingPiers(group, mats, item.level, item.row, item.bottom);
    addBrokenAnnularWall(group, mats, item.level, item.row, item.bottom, item.top);
  }
}
