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
  // Keep the monument and its immediate travertine apron on a level datum.
  // Beyond that flat archaeological platform, let the surrounding terrain
  // fall away progressively so the site reads as a broad, shallow Earth dome.
  const terrainRadius = 260;
  const flatRadius = Math.max(receivingDatum.rx, receivingDatum.ry) + 36;
  const edgeDrop = 18;
  const earthSag = radius => {
    const t = THREE.MathUtils.clamp(
      (radius - flatRadius) / (terrainRadius - flatRadius), 0, 1
    );
    // Zero slope at the platform edge, then an increasingly visible curve.
    return edgeDrop * t * t;
  };

  // CircleGeometry has only one perimeter ring; a radial grid is needed so
  // the curved profile is smooth rather than a single faceted cone.
  const radialSegments = 96;
  const angularSegments = 256;
  const terrainVertices = [];
  const terrainIndices = [];
  for (let ring = 0; ring <= radialSegments; ring += 1) {
    const radius = terrainRadius * ring / radialSegments;
    for (let segment = 0; segment < angularSegments; segment += 1) {
      const angle = segment / angularSegments * Math.PI * 2;
      terrainVertices.push(radius * Math.cos(angle), -earthSag(radius), radius * Math.sin(angle));
    }
  }
  for (let ring = 0; ring < radialSegments; ring += 1) {
    for (let segment = 0; segment < angularSegments; segment += 1) {
      const next = (segment + 1) % angularSegments;
      const a = ring * angularSegments + segment;
      const b = ring * angularSegments + next;
      const c = (ring + 1) * angularSegments + segment;
      const d = (ring + 1) * angularSegments + next;
      terrainIndices.push(a, b, c, b, d, c);
    }
  }
  const terrainGeometry = new THREE.BufferGeometry();
  terrainGeometry.setAttribute("position", new THREE.Float32BufferAttribute(terrainVertices, 3));
  terrainGeometry.setIndex(terrainIndices);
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

  // An exceptionally dense, overlapping grass carpet covers the surrounding earth while the
  // monument and its complete travertine apron remain clear. 520,000 broad, multi-blade tufts are
  // rendered in one instanced mesh; broad crossed blades overlap to hide bare soil.
  const grassBladeGeometry = new THREE.BufferGeometry();
  const grassVertices = [];
  const bladeCount = 7;
  for (let blade = 0; blade < bladeCount; blade += 1) {
    const angle = blade / bladeCount * Math.PI;
    const dx = Math.cos(angle) * 0.245;
    const dz = Math.sin(angle) * 0.245;
    const tipX = Math.cos(angle + 0.34) * 0.095;
    const tipZ = Math.sin(angle + 0.34) * 0.095;
    const height = 0.58 + (blade % 3) * 0.09;
    grassVertices.push(
      -dx, 0, -dz, dx, 0, dz, tipX, height, tipZ
    );
  }
  grassBladeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(grassVertices, 3));
  grassBladeGeometry.computeVertexNormals();
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide
  });
  const grassCount = 520000;
  const grass = new THREE.InstancedMesh(grassBladeGeometry, grassMaterial, grassCount);
  grass.name = "Site | dense natural green grass beyond the monument apron";
  grass.frustumCulled = true;
  grass.castShadow = false;
  grass.receiveShadow = false;
  let randomSeed = 0x51a7e;
  const random = () => {
    randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
    return randomSeed / 4294967296;
  };
  const grassPosition = new THREE.Vector3();
  const grassQuaternion = new THREE.Quaternion();
  const grassScale = new THREE.Vector3();
  const grassMatrix = new THREE.Matrix4();
  const grassUp = new THREE.Vector3(0, 1, 0);
  const grassColors = [
    new THREE.Color("#315d32"),
    new THREE.Color("#3d7138"),
    new THREE.Color("#4c803d"),
    new THREE.Color("#5b8744"),
    new THREE.Color("#6b914b"),
    new THREE.Color("#47703a")
  ];
  let placedGrass = 0;
  let attempts = 0;
  while (placedGrass < grassCount && attempts < grassCount * 5) {
    attempts += 1;
    const radius = Math.sqrt(random()) * (terrainRadius - 1.5);
    const angle = random() * Math.PI * 2;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    // Preserve the entire oval stone apron as a clean archaeological edge.
    const apronDistance = Math.sqrt((x / (apronRx + 1.8)) ** 2 + (z / (apronRz + 1.8)) ** 2);
    if (apronDistance < 1) continue;

    const terrainY = -0.22 - earthSag(radius);
    grassPosition.set(x, terrainY + 0.012, z);
    grassQuaternion.setFromAxisAngle(grassUp, random() * Math.PI * 2);
    const heightScale = 0.88 + random() * 0.72;
    const widthScale = 0.92 + random() * 0.58;
    grassScale.set(widthScale, heightScale, widthScale);
    grassMatrix.compose(grassPosition, grassQuaternion, grassScale);
    grass.setMatrixAt(placedGrass, grassMatrix);
    const color = grassColors[Math.floor(random() * grassColors.length)].clone();
    color.multiplyScalar(0.88 + random() * 0.22);
    grass.setColorAt(placedGrass, color);
    placedGrass += 1;
  }
  grass.count = placedGrass;
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  site.add(grass);

  site.userData = {
    groundRadius: terrainRadius,
    flatPlatformRadius: flatRadius,
    edgeDrop: earthSag(terrainRadius),
    apronEllipse: [apronRx, apronRz],
    pavingSlabs: slabCount,
    grassTufts: placedGrass,
    southernCollapsePreserved: true,
    description: "Low travertine perimeter apron on textured site ground; not ancient wall reconstruction"
  };
  return site;
}
