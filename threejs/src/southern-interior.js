import * as THREE from "three";

// Southern interior reconstruction guided by the 1910 multi-level plans.
// The plans establish the concentric circulation bands and radial structural
// bays; surviving masonry is deliberately represented as irregular fragments.
const DEG = THREE.MathUtils.degToRad;
const SOUTH_START = DEG(195);
const SOUTH_END = DEG(345);
const TAU = Math.PI * 2;

function point(rx, rz, a) {
  return new THREE.Vector3(rx * Math.cos(a), 0, rz * Math.sin(a));
}
function tangent(rx, rz, a) {
  return new THREE.Vector3(-rx * Math.sin(a), 0, rz * Math.cos(a)).normalize();
}
function normal(rx, rz, a) {
  return new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / rz).normalize();
}
function wallBlock(group, name, center, axis, depthAxis, length, thickness, height, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, height, thickness), material);
  mesh.name = name;
  mesh.position.copy(center);
  mesh.rotation.y = Math.atan2(-axis.z, axis.x);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
function stableNoise(index, level, salt = 0) {
  const x = Math.sin((index + 1) * 12.9898 + level * 78.233 + salt * 37.719) * 43758.5453;
  return x - Math.floor(x);
}
function addAnnularFragments(group, mats, level, yBase, ring) {
  const [rx, rz, thickness] = ring;
  const count = 20;
  const step = (SOUTH_END - SOUTH_START) / count;
  for (let i = 0; i < count; i++) {
    const n = stableNoise(i, level, 1);
    // Alternating long restored wall runs and shorter collapsed remnants.
    if (n < .13 && (i + level) % 3 !== 0) continue;
    const a0 = SOUTH_START + i * step + step * (.035 + .08 * stableNoise(i, level, 2));
    const a1 = SOUTH_START + (i + 1) * step - step * (.035 + .12 * stableNoise(i, level, 3));
    const mid = (a0 + a1) * .5;
    const arcLength = (a1 - a0) * Math.hypot(rx * Math.sin(mid), rz * Math.cos(mid));
    const height = 1.25 + stableNoise(i, level, 4) * 2.45;
    const y = yBase + height * .5;
    const p = point(rx, rz, mid).addScaledVector(normal(rx, rz, mid), 0);
    p.y = y;
    wallBlock(group, `South interior | L${level} | annular wall ${ring.index} | fragment ${i + 1}`,
      p, tangent(rx, rz, mid), normal(rx, rz, mid), arcLength, thickness, height,
      i % 4 === 0 ? mats.pale : mats.tufa);
    // A few fragments rise above the general wall head, creating broken profiles.
    if (n > .72) {
      const cap = p.clone();
      cap.y += height * .5 + .34;
      wallBlock(group, `South interior | L${level} | irregular wall crown ${ring.index} | ${i + 1}`,
        cap, tangent(rx, rz, mid), normal(rx, rz, mid), arcLength * (.28 + .25 * n),
        thickness * 1.08, .68 + n * .55, mats.pale);
    }
  }
}
function addRadialPartitions(group, mats, level, yBase, innerRing, outerRing) {
  // Radial walls follow the 1910 plan's repeated structural bays, linking
  // annular circulation walls without filling the passage openings.
  const angles = [DEG(202.5), DEG(225), DEG(247.5), DEG(270), DEG(292.5), DEG(315), DEG(337.5)];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const noise = stableNoise(i, level, 7);
    const innerT = .08 + .12 * noise;
    const outerT = 1 - (.04 + .18 * stableNoise(i, level, 8));
    const start = new THREE.Vector3(
      THREE.MathUtils.lerp(innerRing.rx, outerRing.rx, innerT) * Math.cos(a), 0,
      THREE.MathUtils.lerp(innerRing.rz, outerRing.rz, innerT) * Math.sin(a));
    const end = new THREE.Vector3(
      THREE.MathUtils.lerp(innerRing.rx, outerRing.rx, outerT) * Math.cos(a), 0,
      THREE.MathUtils.lerp(innerRing.rz, outerRing.rz, outerT) * Math.sin(a));
    const span = end.clone().sub(start);
    const radial = span.clone().normalize();
    const transverse = new THREE.Vector3(-radial.z, 0, radial.x);
    const pieces = noise > .56 ? [[0, 1]] : [
      [0, .38 + .12 * noise],
      [.56 + .08 * noise, 1]
    ];
    for (let j = 0; j < pieces.length; j++) {
      const [lo, hi] = pieces[j];
      const p = start.clone().lerp(end, (lo + hi) * .5);
      p.y = yBase;
      const h = 1.35 + stableNoise(i, level, 9 + j) * (level === 1 ? 2.8 : 2.1);
      p.y += h * .5;
      wallBlock(group, `South interior | L${level} | radial partition ${i + 1} | segment ${j + 1}`,
        p, radial, transverse, span.length() * (hi - lo), 1.65 + noise * .45, h,
        (i + j) % 3 === 0 ? mats.pale : mats.tufa);
    }
    // Heavy piers at selected radial-wall junctions make the load path legible.
    if (i % 2 === 0) {
      const p = end.clone().addScaledVector(radial, -1.2);
      p.y = yBase + 1.25;
      wallBlock(group, `South interior | L${level} | radial junction pier ${i + 1}`,
        p, radial, transverse, 2.15, 2.35, 2.5, mats.pale);
    }
  }
}
export function buildSouthernInterior(group, mats) {
  const rings = [
    { index: 1, rx: 54, rz: 38, thickness: 2.0 },
    { index: 2, rx: 67, rz: 51, thickness: 2.15 },
    { index: 3, rx: 80, rz: 64, thickness: 2.3 },
    { index: 4, rx: 91, rz: 75, thickness: 2.45 }
  ];
  // Repeated wall courses correspond to the lower circulation levels and the
  // raised restored-plan registers. Upper courses are sparser, as the south
  // side is a ruin rather than a complete reconstructed interior.
  const levels = [
    { level: 1, y: 1.95, rings: [0, 1, 2, 3], partitions: true },
    { level: 2, y: 7.70, rings: [0, 1, 2], partitions: true },
    { level: 3, y: 13.45, rings: [0, 1], partitions: true },
    { level: 4, y: 20.05, rings: [1, 2], partitions: false }
  ];
  for (const tier of levels) {
    for (const index of tier.rings) addAnnularFragments(group, mats, tier.level, tier.y, rings[index]);
    if (tier.partitions) addRadialPartitions(group, mats, tier.level, tier.y, rings[0], rings[3]);
  }
}
