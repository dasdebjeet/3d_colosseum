import * as THREE from "three";
import { createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";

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

// Carry the northern bearing course 15 degrees into each side junction.
// The overlap meets the first/last southern remnant footings at 195/345
// degrees, while the central southern collapse sector remains open.
// The intact north bearing piers are built by inner-structure.js.
// This module supplies the registered annular wall infill that its
// annularWall() helper deliberately leaves open for the north sector.
const NORTH_BASE_START = DEG(-15);
const NORTH_BASE_END = DEG(195);
const NORTH_START = DEG(15);
const NORTH_END = DEG(165);
const NORTHERN_RING3_OPENING = [DEG(112.5), DEG(139.5)];

function northernBay(i, level) {
  const bayStart = i * BAY_STEP + .0018;
  const bayEnd = (i + 1) * BAY_STEP - .0018;
  const start = Math.max(bayStart, NORTH_START);
  const end = Math.min(bayEnd, NORTH_END);
  if (end <= start) return null;

  // Match annularWall() exactly: retain the shared 80-bay joints, subtract
  // the same measured passage throats, and preserve the Ring 3 triangle
  // opening. Split partial bays at opening edges instead of deleting a
  // complete bay and leaving oversized gaps around northern circulation.
  let pieces = [[start, end]];
  const [rx, rz] = ringRadii(level * 12);
  const passageAngles = [DEG(0), DEG(90), DEG(180), DEG(270), .62, 2.50];
  for (const passage of passageAngles) {
    const tangentRadius = Math.hypot(rx * Math.sin(passage), rz * Math.cos(passage));
    const halfAngle = Math.asin(Math.min(.99, 3.10 / tangentRadius));
    for (const shift of [-Math.PI * 2, 0, Math.PI * 2]) {
      const lo = passage - halfAngle + shift;
      const hi = passage + halfAngle + shift;
      pieces = pieces.flatMap(([a0, a1]) => {
        if (hi <= a0 || lo >= a1) return [[a0, a1]];
        return [
          ...(lo > a0 ? [[a0, lo]] : []),
          ...(hi < a1 ? [[hi, a1]] : [])
        ];
      });
    }
  }
  if (level === 3) {
    const [lo, hi] = NORTHERN_RING3_OPENING;
    pieces = pieces.flatMap(([a0, a1]) => {
      if (hi <= a0 || lo >= a1) return [[a0, a1]];
      return [
        ...(lo > a0 ? [[a0, lo]] : []),
        ...(hi < a1 ? [[hi, a1]] : [])
      ];
    });
  }
  const n = noise(i, level, 1);
  return pieces
    .filter(([a0, a1]) => a1 - a0 > .001)
    .map(([a0, a1]) => ({ n, a0, a1, a: (a0 + a1) * .5 }));
}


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
  const baseMaterial = mats.pale.clone();
  baseMaterial.color.setHex(0xf2eee4);
  const base = new THREE.Mesh(geometry, baseMaterial);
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
      footing.rotation.y = pier.rotation.y;
      footing.castShadow = true;
      footing.receiveShadow = true;
      group.add(footing);
    }
  }
}
function addBrokenAnnularWall(group, mats, level, row, yBottom, yTop, bayForIndex = southernBay, label = "South", fracturedCrowns = true) {
  const [rx, rz] = ringRadii(row);
  for (let i = 0; i < RADIAL_BAYS; i++) {
    const bayResult = bayForIndex(i, level);
    if (!bayResult) continue;
    const bayPieces = Array.isArray(bayResult) ? bayResult : [bayResult];
    for (let piece = 0; piece < bayPieces.length; piece++) {
      const { n, a0, a1, a: mid } = bayPieces[piece];
      const center = new THREE.Vector3(rx * Math.cos(mid), (yBottom + yTop) * .5, rz * Math.sin(mid));
      center.addScaledVector(normalAt(rx, rz, mid), BEARING);
      const tangent = tangentAt(rx, rz, mid);
      const thickness = 2.8;
      const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(mid), rz * Math.cos(mid));
      // Keep each surviving wall fragment inside its registered storey
      // elevation. The former independent 1.02–1.50 m height ignored yTop,
      // causing fragments to overlap the next bearing level.
      const height = yTop - yBottom;
      center.y = yBottom + height * .5;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(arcLength, height, thickness),
        i % 5 === 0 ? mats.pale : mats.tufa);
      wall.name = `${label} interior | Level ${level} | restored annular bearing wall | bay ${i + 1} | segment ${piece + 1}`;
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
}


export function buildSouthernInterior(group, mats) {
  // The surviving southern interior exposes a broader range of aged masonry:
  // pale fractured limestone at bearing edges, ochre tufa in wall fields and
  // darker weathered stone in recessed/archivolt-like surfaces.
  const southernMats = {
    ...mats,
    pale: createArchitecturalGreyMaterial(mats.pale, 0x969995, 181, 0.082, 0.99),
    tufa: createArchitecturalGreyMaterial(mats.tufa, 0x898d89, 197, 0.096, 0.995),
    brick: createArchitecturalGreyMaterial(mats.brick, 0x7f8481, 211, 0.10, 1.0)
  };
  // These are the same bearing-ring radii and elevations used by
  // inner-structure.js. The fragments fill only the southern collapse sector;
  // they do not create a second, offset set of galleries or block vomitoria.
  const levels = [
    { level: 1, row: 12, bottom: 7.72, top: 8.46 },
    { level: 2, row: 24, bottom: 13.48, top: 14.22 },
    { level: 3, row: 36, bottom: 19.24, top: 19.98 }
  ];
  for (const item of levels) {
    addContinuousWhiteBearingBase(group, southernMats, item.level, item.row, item.bottom, NORTH_BASE_START, NORTH_BASE_END, "North");
    // inner-structure.js owns the full-height northern bearing piers.
    // Its annularWall() intentionally leaves the north sector open for these
    // registered masonry fragments, which complete the ring above the arches.
    // Restore the wall infill only; never duplicate the northern pier shafts.
    addBrokenAnnularWall(group, southernMats, item.level, item.row, item.bottom, item.top, northernBay, "North", false);
    addLoadBearingPiers(group, southernMats, item.level, item.row, item.bottom);
    addBrokenAnnularWall(group, southernMats, item.level, item.row, item.bottom, item.top);
  }
}
