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
function addLoadBearingPiers(group, mats, level, row, yBottom) {
  const [rx, rz] = ringRadii(row);
  const count = 44;
  const step = (SOUTH_END - SOUTH_START) / count;
  // Match every retained wall segment exactly: same bay, same irregular
  // segment endpoints, same passage exclusions and same missing-bay rule.
  // Each surviving fragment therefore lands on a pier that runs continuously
  // from its bearing level down to a visible footing at ground level.
  for (let i = 0; i < count; i++) {
    const n = noise(i, level, 1);
    if (n < .15 && i % 3 !== 0) continue;
    const a0 = SOUTH_START + i * step + step * (.035 + .08 * noise(i, level, 2));
    const a1 = SOUTH_START + (i + 1) * step - step * (.035 + .10 * noise(i, level, 3));
    const a = (a0 + a1) * .5;
    if (inPassage(a)) continue;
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
  const count = 44;
  const step = (SOUTH_END - SOUTH_START) / count;
  for (let i = 0; i < count; i++) {
    const n = noise(i, level, 1);
    // Deliberate missing stretches alternate with longer reconstructed runs.
    if (n < .15 && i % 3 !== 0) continue;
    const a0 = SOUTH_START + i * step + step * (.035 + .08 * noise(i, level, 2));
    const a1 = SOUTH_START + (i + 1) * step - step * (.035 + .10 * noise(i, level, 3));
    const mid = (a0 + a1) * .5;
    if (inPassage(mid)) continue;
    const center = new THREE.Vector3(rx * Math.cos(mid), (yBottom + yTop) * .5, rz * Math.sin(mid));
    center.addScaledVector(normalAt(rx, rz, mid), BEARING);
    const tangent = tangentAt(rx, rz, mid);
    const thickness = 2.8;
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(mid), rz * Math.cos(mid));
    const height = Math.max(.55, (yTop - yBottom) * (.58 + .42 * noise(i, level, 4)));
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

function addRadialStructuralWalls(group, mats) {
  // Reference 23: radial masonry partitions tie the concentric bearing rings
  // into wedge-shaped structural cells. These are confined to the southern
  // collapse sector and stop short of every principal/secondary passage.
  const count = 22;
  const step = (SOUTH_END - SOUTH_START) / count;
  const ringPairs = [[12, 24], [24, 36]];
  const stories = [
    { bottom: 1.84, top: 7.72, footingTop: 1.84 },
    { bottom: 7.72, top: 13.48, footingTop: 7.72 },
    { bottom: 13.48, top: 19.24, footingTop: 13.48 }
  ];
  for (let story = 0; story < stories.length; story++) {
    const { bottom, top, footingTop } = stories[story];
    for (let i = 0; i < count; i++) {
      const a = SOUTH_START + (i + .5) * step;
      if (inPassage(a)) continue;
      // A few deliberately absent bays retain the irregular ruin profile.
      const wear = noise(i, story + 4, 8);
      if (wear < .10 && i % 4 !== 0) continue;
      for (let pair = 0; pair < ringPairs.length; pair++) {
        const [innerRow, outerRow] = ringPairs[pair];
        const [rx0, rz0] = ringRadii(innerRow);
        const [rx1, rz1] = ringRadii(outerRow);
        const p0 = new THREE.Vector3(rx0 * Math.cos(a), 0, rz0 * Math.sin(a));
        const p1 = new THREE.Vector3(rx1 * Math.cos(a), 0, rz1 * Math.sin(a));
        const axis = p1.clone().sub(p0).normalize();
        const length = p0.distanceTo(p1) + 2.2; // overlap both annular walls
        const normal = normalAt((rx0 + rx1) * .5, (rz0 + rz1) * .5, a);
        const center = p0.clone().add(p1).multiplyScalar(.5).addScaledVector(normal, BEARING);
        const thickness = 1.85;
        const height = (top - bottom) * (.82 + .18 * noise(i, story + 5, 3));
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(length, height, thickness),
          wear > .82 ? mats.pale : mats.tufa
        );
        wall.name = `South interior | radial structural partition | story ${story + 1} | ring span ${innerRow}-${outerRow} | bay ${i + 1}`;
        wall.position.set(center.x, bottom + height * .5, center.z);
        wall.rotation.y = Math.atan2(-axis.z, axis.x);
        wall.castShadow = true;
        wall.receiveShadow = true;
        group.add(wall);

        // A continuous low footing closes the load path into the ground or
        // the preceding gallery deck; it overlaps the annular wall footings.
        const shoe = new THREE.Mesh(
          new THREE.BoxGeometry(length + .25, .62, thickness + .34),
          mats.concrete
        );
        shoe.name = `South interior | radial partition foundation shoe | story ${story + 1} | bay ${i + 1}`;
        shoe.position.set(center.x, footingTop - .31, center.z);
        shoe.rotation.y = wall.rotation.y;
        shoe.castShadow = true;
        shoe.receiveShadow = true;
        group.add(shoe);
      }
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
    addLoadBearingPiers(group, mats, item.level, item.row, item.bottom);
    addBrokenAnnularWall(group, mats, item.level, item.row, item.bottom, item.top);
  }
  addRadialStructuralWalls(group, mats);
}
