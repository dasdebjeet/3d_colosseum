import * as THREE from "three";

const START = THREE.MathUtils.degToRad(195);
const END = THREE.MathUtils.degToRad(345);
const BAYS = 24;

function point(rx, rz, a, y = 0) {
  return new THREE.Vector3(rx * Math.cos(a), y, rz * Math.sin(a));
}
function tangent(rx, rz, a) {
  return new THREE.Vector3(-rx * Math.sin(a), 0, rz * Math.cos(a)).normalize();
}
function normal(rx, rz, a) {
  return new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / rz).normalize();
}
function addBlock(group, name, center, tangentAxis, width, depth, height, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name;
  mesh.position.copy(center);
  mesh.rotation.y = Math.atan2(-tangentAxis.z, tangentAxis.x);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
function addArch(group, name, center, tangentAxis, normalAxis, width, rise, springY, depth, material, angleStart = 0, angleEnd = Math.PI) {
  const vertices = [], indices = [], steps = Math.max(8, Math.ceil(24 * (angleEnd - angleStart) / Math.PI));
  const innerHalf = width / 2, outerHalf = innerHalf + .48;
  const innerRise = rise, outerRise = rise + .48;
  for (const side of [-1, 1]) {
    for (const [half, height] of [[innerHalf, innerRise], [outerHalf, outerRise]]) {
      for (let i = 0; i <= steps; i++) {
        const a = angleStart + (angleEnd - angleStart) * i / steps;
        const u = half * Math.cos(a);
        const y = springY + height * Math.sin(a);
        vertices.push(
          center.x + tangentAxis.x * u + normalAxis.x * side * depth / 2,
          y,
          center.z + tangentAxis.z * u + normalAxis.z * side * depth / 2
        );
      }
    }
  }
  const n = steps + 1, layer = 2 * n;
  const idx = (side, ring, i) => side * layer + ring * n + i;
  const face = (a,b,c,d) => indices.push(a,b,c,a,c,d);
  for (let i = 0; i < steps; i++) {
    face(idx(0,0,i),idx(0,0,i+1),idx(0,1,i+1),idx(0,1,i));
    face(idx(1,0,i+1),idx(1,0,i),idx(1,1,i),idx(1,1,i+1));
    face(idx(0,0,i),idx(1,0,i),idx(1,0,i+1),idx(0,0,i+1));
    face(idx(0,1,i+1),idx(1,1,i+1),idx(1,1,i),idx(0,1,i));
  }
  face(idx(0,0,0),idx(0,1,0),idx(1,1,0),idx(1,0,0));
  face(idx(0,0,steps),idx(1,0,steps),idx(1,1,steps),idx(0,1,steps));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
function addArcade(group, mats, label, rx, rz, storyHeights, options = {}) {
  const bays = options.bays ?? BAYS;
  const depth = options.depth ?? 4.8;
  const pierFactor = options.pierFactor ?? .24;
  const angles = Array.from({ length: bays }, (_, i) =>
    START + (END - START) * (i + .5) / bays
  );
  const step = (END - START) / bays;
  const levelMaterials = [mats.travertine, mats.pale, mats.travertine, mats.pale];
  for (let level = 0; level < storyHeights.length; level++) {
    const y0 = storyHeights.slice(0, level).reduce((a,b) => a+b, 0);
    const h = storyHeights[level];
    const y1 = y0 + h;
    for (let i = 0; i < bays; i++) {
      const a = angles[i], p = point(rx, rz, a);
      const tan = tangent(rx, rz, a), norm = normal(rx, rz, a);
      const arcLength = step * Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
      const pierWidth = Math.max(1.55, arcLength * pierFactor);
      const center = p.clone().addScaledVector(norm, depth * .12);
      const wear = (i * 17 + level * 11 + (label === "inner arcade" ? 7 : 0)) % 23;
      const missingPier = level > 0 && wear === 0;
      const shortPier = level === 0 && wear === 3;
      if (!missingPier) {
        for (const side of [-1, 1]) {
          const pierCenter = center.clone().addScaledVector(tan, side * arcLength * .38);
          const pierHeight = shortPier ? h * (.48 + .12 * (i % 3)) : h * .94;
          pierCenter.y = y0 + pierHeight / 2;
          addBlock(group,
            `South ${label} | level ${level + 1} | bay ${i + 1} | ${shortPier ? "surviving broken pier" : "bearing pier"}`,
            pierCenter, tan, pierWidth, depth, pierHeight, mats.travertine);
          const base = pierCenter.clone();
          base.y = y0 + .38;
          addBlock(group, `South ${label} | level ${level + 1} | bay ${i + 1} | pier base`,
            base, tan, pierWidth * 1.28, depth * 1.12, .76, mats.pale);
        }
      }
      const broken = wear === 2 || wear === 9 || (level === 2 && wear === 15);
      if (level < 3 && !broken && !missingPier) {
        addArch(group, `South ${label} | level ${level + 1} | bay ${i + 1} | voussoir arch`,
          p, tan, norm, arcLength * .72, h * .31, y0 + h * .54, depth, mats.pale);
      } else if (level < 3 && broken && !missingPier) {
        const phase = ((i * 7 + level * 5) % 9) / 8;
        // Two partial voussoir limbs remain seated on the pier heads; the
        // crown gap is intentionally irregular and varies by bay.
        const breakLeft = 1.16 + .16 * phase;
        const breakRight = 1.46 + .12 * (1 - phase);
        addArch(group, `South ${label} | level ${level + 1} | bay ${i + 1} | broken right arch limb`,
          p, tan, norm, arcLength * .72, h * .31, y0 + h * .54, depth, mats.pale, 0, breakLeft);
        addArch(group, `South ${label} | level ${level + 1} | bay ${i + 1} | broken left arch limb`,
          p, tan, norm, arcLength * .72, h * .31, y0 + h * .54, depth, mats.pale, breakRight, Math.PI);
      }
      if (level === 3) {
        const panel = p.clone().addScaledVector(norm, depth * .12);
        panel.y = y0 + h * .48;
        if (wear !== 0 && wear !== 8 && wear !== 16) {
          addBlock(group, `South ${label} | attic | bay ${i + 1} | upper masonry panel`,
            panel, tan, arcLength * .70, depth, h * .78, levelMaterials[level]);
          if (i % 3 === 0) {
            const inset = panel.clone().addScaledVector(norm, .12);
            addBlock(group, `South ${label} | attic | bay ${i + 1} | recessed opening`,
              inset, tan, arcLength * .28, .12, h * .38, mats.dark);
          }
        }
      }
    }
    // The continuous cornice is segmented bay-by-bay so the southern ruin
    // has natural breaks instead of a clean semicircular cut edge.
    for (let i = 0; i < bays; i++) {
      if ((i + level * 3) % 19 === 0) continue;
      const a = START + (END - START) * (i + .5) / bays;
      const p = point(rx, rz, a, y1 - .35).addScaledVector(normal(rx, rz, a), depth * .12);
      const tan = tangent(rx, rz, a);
      const arcLength = (END - START) / bays * Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
      addBlock(group, `South ${label} | level ${level + 1} | broken cornice course | bay ${i + 1}`,
        p, tan, arcLength * .92, depth * 1.18, .62, mats.pale);
    }
  }
}
function addRadialBearingLinks(group, mats) {
  // Short, regularly spaced radial bearing bridges tie the two concentric
  // arcades together. They are structural links, not a continuous solid wall.
  const outer = [99, 83], inner = [88, 72];
  for (let i = 0; i < 20; i++) {
    const a = START + (END - START) * (i + .5) / 20;
    if ([4, 9, 14].includes(i)) continue; // preserve the principal passage mouths
    const p0 = point(outer[0] - 2.5, outer[1] - 2.5, a, 10.8);
    const p1 = point(inner[0] + 2.5, inner[1] + 2.5, a, 10.8);
    const direction = p1.clone().sub(p0);
    const length = direction.length();
    const beam = new THREE.Mesh(new THREE.BoxGeometry(length + .35, .72, 1.55), mats.tufa);
    beam.name = `South | lower arcade radial bearing link | bay ${i + 1}`;
    beam.position.copy(p0.clone().add(p1).multiplyScalar(.5));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0), direction.normalize());
    beam.castShadow = true; beam.receiveShadow = true; group.add(beam);
  }
}
export function buildSouthernReconstruction(outerParent, structuralParent, mats) {
  const outer = new THREE.Group();
  outer.name = "Southern outer façade | four-level arcade reconstruction";
  outer.userData = {
    scope: "southern outer façade only",
    angularRangeDegrees: [195, 345],
    ellipse: "99 x 83 m",
    levels: 4,
    basis: "References 24–26"
  };
  outerParent.add(outer);
  addArcade(outer, mats, "outer arcade", 99, 83, [12, 12, 12, 12.5], { depth: 5.2 });

  const inner = new THREE.Group();
  inner.name = "Southern inner arcade | concentric structural ring";
  inner.userData = {
    scope: "southern interior structural ring only",
    ellipse: "88 x 72 m",
    levels: 4,
    basis: "References 24–26"
  };
  structuralParent.add(inner);
  addArcade(inner, mats, "inner arcade", 88, 72, [10.5, 10.5, 10.5, 10.5], { depth: 4.4, pierFactor: .22 });
  addRadialBearingLinks(inner, mats);
  return { outer, inner };
}
