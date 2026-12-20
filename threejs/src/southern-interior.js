import * as THREE from "three";

const DEG = THREE.MathUtils.degToRad;
const SOUTH_START = DEG(195);
const SOUTH_END = DEG(345);
const BEARING = .72;
const BEARING_BASE_WIDTH = 3.45;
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
  // Main stairways need a wider exclusion than the secondary vomitoria:
  // preserve the 5.7 m structural throat plus the pier/wall half-depth.
  const cardinal = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  if (cardinal.some(p => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < DEG(8.5))) {
    return true;
  }
  return [.62, 2.50].some(p =>
    Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < DEG(3.9)
  );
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

const NORTH_START = DEG(15);
const NORTH_END = DEG(165);
// Carry the northern bearing courses 15 degrees into each side junction.
// The overlap meets the first/last southern remnant footings at 195/345
// degrees, while the central southern collapse sector remains open.
// This is a 210-degree arc crossing the 0/360 seam as one solid course.
const NORTH_BASE_START = DEG(-15);
const NORTH_BASE_END = DEG(195);


function sectorBay(i, level, start, end) {
  const center = (i + .5) * BAY_STEP;
  if (center < start || center > end) return null;
  const n = noise(i, level, 1);
  if (n < .09 && i % 3 !== 0) return null;
  const a0 = center - BAY_STEP * (.5 - .08 * noise(i, level, 2));
  const a1 = center + BAY_STEP * (.5 - .10 * noise(i, level, 3));
  const a = (a0 + a1) * .5;
  if (inPassage(a)) return null;
  return { n, a0, a1, a };
}
function northernBay(i, level) { return sectorBay(i, level, NORTH_START, NORTH_END); }


function addContinuousWhiteBearingBase(group, mats, level, row, baseY, start, end, label) {
  // One uninterrupted bearing course beneath each stacked arcade level.
  // Match the radial width of the existing white pier footings on either side.
  const [rx, rz] = ringRadii(row);
  const innerOffset = BEARING - BEARING_BASE_WIDTH / 2;
  const outerOffset = BEARING + BEARING_BASE_WIDTH / 2;
  const thickness = .48;
  // A single closed annular-sector solid: no bay gaps, omitted end bays,
  // or per-pier blocks interrupt the bearing course.
  const steps = 360;
  const vertices = [];
  const indices = [];
  const point = (offset, angle, y) => {
    const normal = normalAt(rx, rz, angle);
    return [
      (rx * Math.cos(angle) + normal.x * offset),
      y,
      (rz * Math.sin(angle) + normal.z * offset)
    ];
  };
  // Four perimeter rails: inner/outer edges at bottom/top.
  for (const y of [baseY - thickness, baseY]) {
    for (const offset of [innerOffset, outerOffset]) {
      for (let i = 0; i <= steps; i++) {
        vertices.push(...point(offset, start + (end - start) * i / steps, y));
      }
    }
  }
  const stride = steps + 1;
  const rail = (layer, edge, i) => layer * 2 * stride + edge * stride + i;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < steps; i++) {
    const j = i + 1;
    // Top and underside.
    quad(rail(1, 0, i), rail(1, 0, j), rail(1, 1, j), rail(1, 1, i));
    quad(rail(0, 0, j), rail(0, 0, i), rail(0, 1, i), rail(0, 1, j));
    // Inner and outer curved faces.
    quad(rail(0, 0, i), rail(1, 0, i), rail(1, 0, j), rail(0, 0, j));
    quad(rail(0, 1, j), rail(1, 1, j), rail(1, 1, i), rail(0, 1, i));
  }
  // Close both ends of this uninterrupted arc.
  quad(rail(0, 0, 0), rail(0, 1, 0), rail(1, 1, 0), rail(1, 0, 0));
  quad(rail(0, 1, steps), rail(0, 0, steps), rail(1, 0, steps), rail(1, 1, steps));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const base = new THREE.Mesh(geometry, mats.pale);
  base.name = `${label} interior | Level ${level} | continuous white bearing base | ${BEARING_BASE_WIDTH.toFixed(2)} m wide`;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);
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
    const pierWidth = Math.max(2.35, arcLength * .58);
    const pierHeight = yBottom + .22;
    const pierDepth = 3.05;
    const pierRotation = Math.atan2(-tangent.z, tangent.x);
    const pierName = `${label} interior | Level ${level} | foundation-connected bearing pier | bay ${i + 1}`;
    if (label === "North") {
      // Keep the intact northern reference geometry unchanged in this phase.
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pierWidth, pierHeight, pierDepth), mats.tufa);
      pier.name = pierName;
      pier.position.copy(center);
      pier.rotation.y = pierRotation;
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);
    } else {
      // Southern remnants use individual horizontal ashlar courses to show
      // the Roman masonry assembly without changing the original pier envelope.
      const courseCount = 7;
      const courseGap = .028;
      const courseHeight = pierHeight / courseCount;
      for (let courseIndex = 0; courseIndex < courseCount; courseIndex++) {
        const courseMaterial = mats.tufa.clone();
        if (courseMaterial.color) {
          courseMaterial.color.multiplyScalar(courseIndex % 2 === 0 ? .975 : 1.025);
        }
        const course = new THREE.Mesh(
          new THREE.BoxGeometry(pierWidth, courseHeight - courseGap, pierDepth),
          courseMaterial
        );
        course.name = pierName + ` | ashlar course ${courseIndex + 1}`;
        course.position.copy(center);
        course.position.y = courseIndex * courseHeight + courseHeight / 2 - .11;
        course.rotation.y = pierRotation;
        course.castShadow = true;
        course.receiveShadow = true;
        course.userData = {
          type: "southern annular bearing pier ashlar course",
          construction: "individual full-depth tufa masonry block with narrow mortar joint",
          level, bay: i + 1, course: courseIndex + 1, courseCount
        };
        group.add(course);
      }
    }

    // The north has one uninterrupted annular base per ring level, so
    // do not overlay it with isolated rectangular pads. Southern remnants
    // retain individual footings at the correct level datum.
    if (label !== "North") {
      const footing = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, .48, BEARING_BASE_WIDTH),
        mats.pale
      );
      footing.name = `${label} interior | Level ${level} | bearing pier footing | bay ${i + 1}`;
      footing.position.set(center.x, yBottom + .24, center.z);
      footing.rotation.y = pierRotation;
      footing.castShadow = true;
      footing.receiveShadow = true;
      group.add(footing);
    }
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
  // These are the same bearing-ring radii and elevations used by
  // inner-structure.js. The fragments fill only the southern collapse sector;
  // they do not create a second, offset set of galleries or block vomitoria.
  const levels = [
    { level: 1, row: 12, bottom: 7.72, top: 8.46 },
    { level: 2, row: 24, bottom: 13.48, top: 14.22 },
    { level: 3, row: 36, bottom: 19.24, top: 19.98 }
  ];
  for (const item of levels) {
    addContinuousWhiteBearingBase(group, mats, item.level, item.row, item.bottom, NORTH_BASE_START, NORTH_BASE_END, "North");
    // Mirror the southern bearing system into the intact north on the same
    // 80-bay register, with matching walls, supports and grade-connected feet.
    addLoadBearingPiers(group, mats, item.level, item.row, item.bottom, northernBay, "North");
    addBrokenAnnularWall(group, mats, item.level, item.row, item.bottom, item.top, northernBay, "North", false);
    addLoadBearingPiers(group, mats, item.level, item.row, item.bottom);
    addBrokenAnnularWall(group, mats, item.level, item.row, item.bottom, item.top);
  }
}
