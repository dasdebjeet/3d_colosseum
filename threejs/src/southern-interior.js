import * as THREE from "three";

const DEG = THREE.MathUtils.degToRad;
const SOUTH_START = DEG(195);
const SOUTH_END = DEG(345);
const BEARING = .72;
const ROWS = 48;
const OUTER = [99, 83];
const ARENA = [43, 27];

function ringRadii(row) {
  // Keep surviving southern fragments on the same register boundaries as
  // main.js seating and radial-supports.js partitions.
  const aisleDepth = 3;
  const seatRowDepth = (45 - 3 * aisleDepth) / ROWS;
  const register = Math.floor(row / 12);
  const t = (seatRowDepth * row + aisleDepth * register) / 45;
  return [
    ARENA[0] + 3 + (OUTER[0] - 8 - (ARENA[0] + 3)) * t,
    ARENA[1] + 3 + (OUTER[1] - 8 - (ARENA[1] + 3)) * t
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
  if (n < .09 && i % 3 !== 0) return null;
  const a0 = center - BAY_STEP * (.5 - .08 * noise(i, level, 2));
  const a1 = center + BAY_STEP * (.5 - .10 * noise(i, level, 3));
  const a = (a0 + a1) * .5;
  if (inPassage(a)) return null;
  return { n, a0, a1, a };
}

function addLoadBearingPiers(group, mats, level, row, yBottom, bayForIndex = southernBay, label = "South") {
  const [rx, rz] = ringRadii(row);
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const bay = bayForIndex(i, level);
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
    pier.name = `${label} interior | Level ${level} | foundation-connected bearing pier | bay ${i + 1}`;
    pier.position.copy(center);
    pier.rotation.y = Math.atan2(-tangent.z, tangent.x);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    const footing = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, .48, 3.45),
      mats.pale
    );
    footing.name = `${label} interior | Level ${level} | bearing pier footing | bay ${i + 1}`;
    footing.position.set(center.x, .24, center.z);
    footing.rotation.y = pier.rotation.y;
    footing.castShadow = true;
    footing.receiveShadow = true;
    group.add(footing);
  }
}
function addBrokenAnnularWall(group, mats, level, row, yBottom, yTop, bayForIndex = southernBay, label = "South", fracturedCrowns = true) {
  const [rx, rz] = ringRadii(row);
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const bay = bayForIndex(i, level);
    if (!bay) continue;
    const { n, a0, a1, a: mid } = bay;
    const center = new THREE.Vector3(rx * Math.cos(mid), (yBottom + yTop) * .5, rz * Math.sin(mid));
    center.addScaledVector(normalAt(rx, rz, mid), BEARING);
    const tangent = tangentAt(rx, rz, mid);
    const thickness = 2.8;
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(mid), rz * Math.cos(mid));
    // Taller surviving masonry makes the annular fragments read as walls
    // that bridge adjacent radial supports, not as thin caps on isolated piers.
    const height = 1.02 + .48 * noise(i, level, 4);
    center.y = yBottom + height * .5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(arcLength, height, thickness),
      i % 5 === 0 ? mats.pale : mats.tufa);
    wall.name = `${label} interior | Level ${level} | restored annular bearing wall | bay ${i + 1}`;
    wall.position.copy(center);
    wall.rotation.y = Math.atan2(-tangent.z, tangent.x);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Raised, short crown fragments create an irregular surviving masonry edge.
    if (fracturedCrowns && n > .70) {
      const cap = wall.clone();
      cap.name = `${label} interior | Level ${level} | fractured wall crown | bay ${i + 1}`;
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
  // inner-structure.js is the sole owner of the intact northern ring walls
  // and arcade piers. This builder owns only the surviving southern fragments
  // inside the documented collapse sector; generating north-sector copies
  // here duplicated the annular wall and bearing piers already built there.
  const levels = [
    { level: 1, row: 12, bottom: 7.72, top: 8.46 },
    { level: 2, row: 24, bottom: 13.48, top: 14.22 },
    { level: 3, row: 36, bottom: 19.24, top: 19.98 }
  ];
  for (const item of levels) {
    // The intact north is generated by buildArcadeStory(); do not mirror
    // its walls or piers here. Only restore the complementary southern bays.
    addLoadBearingPiers(group, mats, item.level, item.row, item.bottom);
    addBrokenAnnularWall(group, mats, item.level, item.row, item.bottom, item.top);
  }
}
