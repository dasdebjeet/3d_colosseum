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
  // Reference 23, fourth (bottom-right) quadrant: repeated radial masonry
  // partitions tie adjacent concentric bearing rings into connected cells.
  // The panels are broad, sloped masonry walls rather than isolated beams.
  const count = 22;
  const step = (SOUTH_END - SOUTH_START) / count;
  const ringPairs = [
    { innerRow: 12, outerRow: 24, innerY: 7.72, outerY: 13.48 },
    { innerRow: 24, outerRow: 36, innerY: 13.48, outerY: 19.24 }
  ];

  for (const pair of ringPairs) {
    for (let i = 0; i < count; i++) {
      const angle = SOUTH_START + (i + .5) * step;
      if (inPassage(angle)) continue;
      const wear = noise(i, pair.innerRow, 8);
      if (wear < .10 && i % 4 !== 0) continue;

      const [rx0, rz0] = ringRadii(pair.innerRow);
      const [rx1, rz1] = ringRadii(pair.outerRow);
      const inner = new THREE.Vector3(rx0 * Math.cos(angle), 0, rz0 * Math.sin(angle));
      const outer = new THREE.Vector3(rx1 * Math.cos(angle), 0, rz1 * Math.sin(angle));
      const normal = normalAt((rx0 + rx1) * .5, (rz0 + rz1) * .5, angle);
      inner.addScaledVector(normal, BEARING);
      outer.addScaledVector(normal, BEARING);

      const radial = outer.clone().sub(inner);
      radial.y = 0;
      const length = radial.length();
      radial.normalize();
      const tangent = new THREE.Vector3(-radial.z, 0, radial.x);
      // Extend the panel into both annular wall fragments; this overlap is
      // what makes the radial and concentric masonry read as one structure.
      const embed = 1.05;
      const startPoint = inner.clone().addScaledVector(radial, -embed);
      const endPoint = outer.clone().addScaledVector(radial, embed);
      const wallLength = length + embed * 2;
      const innerY = pair.innerY + .36;
      const outerY = pair.outerY + .36;
      const wallHeight = 3.25;

      const shape = new THREE.Shape();
      shape.moveTo(0, innerY);
      shape.lineTo(wallLength, outerY);
      shape.lineTo(wallLength, outerY + wallHeight);
      shape.lineTo(0, innerY + wallHeight);
      shape.closePath();

      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 2.15,
        bevelEnabled: false,
        curveSegments: 1,
        steps: 1
      });
      geometry.translate(0, 0, -1.075);
      const basis = new THREE.Matrix4().makeBasis(radial, new THREE.Vector3(0, 1, 0), tangent);
      geometry.applyMatrix4(basis);
      geometry.translate(startPoint.x, 0, startPoint.z);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();

      const wall = new THREE.Mesh(geometry, wear > .82 ? mats.pale : mats.tufa);
      wall.name = `South interior | radial masonry partition | ring span ${pair.innerRow}-${pair.outerRow} | bay ${i + 1}`;
      wall.castShadow = true;
      wall.receiveShadow = true;
      wall.userData = {
        reference: "23-fourth-quadrant",
        structuralType: "radial masonry partition",
        connectsAnnularRings: true,
        ringSpan: [pair.innerRow, pair.outerRow]
      };
      group.add(wall);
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
