import * as THREE from "three";

/**
 * A restrained archaeological presentation setting: textured earth beneath
 * the monument and a low oval travertine apron outside the surviving wall.
 * The apron is deliberately outside the registered outer-wall footprint; it
 * never bridges, fills or hides the southern collapse sector.
 */
export function buildColosseumSetting(parent, materials, receivingDatum) {
  const site = new THREE.Group();
  site.name = "Site | textured ground and travertine perimeter apron";
  parent.add(site);

  // Repeat the fine-grained soil texture at site scale; a single 256px field
  // stretched over a 520m disk reads as a flat colour in the overview.
  const groundMaterial = materials.ground.clone();
  for (const key of ["map", "bumpMap"]) {
    if (groundMaterial[key]) {
      groundMaterial[key] = groundMaterial[key].clone();
      groundMaterial[key].repeat.set(46, 46);
      groundMaterial[key].needsUpdate = true;
    }
  }
  groundMaterial.bumpScale = Math.max(groundMaterial.bumpScale || 0, 0.035);
  // Treat the site as a small patch of the real Earth rather than an
  // infinitely flat disk. The radius is in the same metre-like scene units
  // as the architecture; the spherical sag is therefore subtle near the
  // monument and reaches only about 5.3 m at the 260 m terrain boundary.
  const earthRadius = 6_371_000;
  const terrainRadius = 260;
  const earthSag = radius => earthRadius - Math.sqrt(
    Math.max(0, earthRadius * earthRadius - radius * radius)
  );
  const terrainGeometry = new THREE.CircleGeometry(terrainRadius, 256, 0, Math.PI * 2);
  const terrainPositions = terrainGeometry.getAttribute("position");
  for (let i = 0; i < terrainPositions.count; i += 1) {
    const x = terrainPositions.getX(i);
    const y = terrainPositions.getY(i);
    terrainPositions.setZ(i, -earthSag(Math.hypot(x, y)));
  }
  terrainPositions.needsUpdate = true;
  terrainGeometry.rotateX(-Math.PI / 2);
  terrainGeometry.computeVertexNormals();
  const ground = new THREE.Mesh(terrainGeometry, groundMaterial);
  ground.name = "Site | spherical Earth-curvature terrain surface";
  ground.position.y = -0.22;
  ground.receiveShadow = true;
  site.add(ground);

  const outerRx = receivingDatum.rx + 19.5;
  const outerRz = receivingDatum.ry + 19.5;
  const innerRx = outerRx + 2.1;
  const innerRz = outerRz + 2.1;
  const apronRx = outerRx + 11.2;
  const apronRz = outerRz + 11.2;

  const shape = new THREE.Shape();
  for (let i = 0; i <= 256; i += 1) {
    const a = i / 256 * Math.PI * 2;
    const x = apronRx * Math.cos(a), z = apronRz * Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  shape.closePath();
  const hole = new THREE.Path();
  for (let i = 256; i >= 0; i -= 1) {
    const a = i / 256 * Math.PI * 2;
    const x = innerRx * Math.cos(a), z = innerRz * Math.sin(a);
    if (i === 256) hole.moveTo(x, z); else hole.lineTo(x, z);
  }
  hole.closePath();
  shape.holes.push(hole);
  const baseGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18, bevelEnabled: false, curveSegments: 256
  });
  baseGeometry.rotateX(-Math.PI / 2);
  const basePositions = baseGeometry.getAttribute("position");
  for (let i = 0; i < basePositions.count; i += 1) {
    const radius = Math.hypot(basePositions.getX(i), basePositions.getZ(i));
    basePositions.setY(i, basePositions.getY(i) - earthSag(radius));
  }
  basePositions.needsUpdate = true;
  baseGeometry.computeVertexNormals();
  const base = new THREE.Mesh(baseGeometry, materials.concrete);
  base.name = "Site | continuous bedding beneath the travertine apron";
  base.position.y = -0.10;
  base.receiveShadow = true;
  base.castShadow = true;
  site.add(base);

  // Individual large paving slabs follow the ellipse's changing tangent.
  // One instanced draw call keeps the setting light enough for mobile devices.
  const slabCount = 192;
  const slabGeometry = new THREE.BoxGeometry(3.45, 0.22, 8.45);
  const slabs = new THREE.InstancedMesh(slabGeometry, materials.pale, slabCount);
  slabs.name = "Site | 192 individually jointed travertine apron slabs";
  const tangentAxis = new THREE.Vector3(1, 0, 0);
  const normal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < slabCount; i += 1) {
    const a = (i + 0.5) / slabCount * Math.PI * 2;
    normal.set(Math.cos(a) / apronRx, 0, Math.sin(a) / apronRz).normalize();
    tangent.set(-apronRx * Math.sin(a), 0, apronRz * Math.cos(a)).normalize();
    position.set(apronRx * Math.cos(a), 0.10, apronRz * Math.sin(a))
      .addScaledVector(normal, -5.6);
    // Keep the paving seated on the same spherical ground datum.
    position.y -= earthSag(Math.hypot(position.x, position.z));
    quaternion.setFromUnitVectors(tangentAxis, tangent);
    matrix.compose(position, quaternion, scale);
    slabs.setMatrixAt(i, matrix);
    const variation = 0.94 + 0.09 * (0.5 + 0.5 * Math.sin(i * 12.9898));
    slabs.setColorAt(i, new THREE.Color(variation, variation * 0.985, variation * 0.955));
  }
  slabs.instanceMatrix.needsUpdate = true;
  if (slabs.instanceColor) slabs.instanceColor.needsUpdate = true;
  slabs.castShadow = true;
  slabs.receiveShadow = true;
  site.add(slabs);

  site.userData = {
    groundRadius: terrainRadius,
    earthRadius,
    edgeDrop: earthSag(terrainRadius),
    apronEllipse: [apronRx, apronRz],
    pavingSlabs: slabCount,
    southernCollapsePreserved: true,
    description: "Low travertine perimeter apron on textured site ground; not ancient wall reconstruction"
  };
  return site;
}
