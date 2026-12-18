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
    const tangent = tangentAt(rx, rz, a);
    const normal = normalAt(rx, rz, a);
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
    const center = new THREE.Vector3(rx * Math.cos(a), (yBottom + yTop) * .5, rz * Math.sin(a));
    center.addScaledVector(normal, BEARING);
    const wallHeight = 2.35 + .28 * noise(i, level, 7);
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(1, arcLength - .24), wallHeight, 2.8),
      i % 5 === 0 ? mats.pale : mats.tufa
    );
    wall.name = `North interior | Level ${level} | annular bearing wall segment | bay ${i + 1}`;
    center.y = yBottom + wallHeight * .5;
    wall.position.copy(center);
    wall.rotation.y = Math.atan2(-tangent.z, tangent.x);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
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
    const center = new THREE.Vector3(rx * Math.cos(mid), (yBottom + yTop) * .5, rz * Math.sin(mid));
    center.addScaledVector(normalAt(rx, rz, mid), BEARING);
    const tangent = tangentAt(rx, rz, mid);
    const thickness = 2.8;
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(mid), rz * Math.cos(mid));
    // Full-height surviving masonry bridges adjacent radial supports rather
    // than appearing as short caps perched on isolated bearing piers.
    const height = 2.30 + .42 * noise(i, level, 4);
    center.y = yBottom + height * .5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(arcLength, height, thickness),
      i % 5 === 0 ? mats.pale : mats.tufa);
    wall.name = `South interior | Level ${level} | restored annular bearing wall | bay ${i + 1}`;
    wall.position.copy(center);
    wall.rotation.y = Math.atan2(-tangent.z, tangent.x);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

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
