import * as THREE from "three";

const SOUTH_START = THREE.MathUtils.degToRad(195);
const SOUTH_END = THREE.MathUtils.degToRad(345);
const SOUTH_SPAN = SOUTH_END - SOUTH_START;

function ellipsePoint(rx, rz, angle) {
  return new THREE.Vector3(rx * Math.cos(angle), 0, rz * Math.sin(angle));
}

function tangentAt(rx, rz, angle) {
  return new THREE.Vector3(-rx * Math.sin(angle), 0, rz * Math.cos(angle)).normalize();
}

function normalAt(rx, rz, angle) {
  // The true ellipse normal is perpendicular to the local tangent; using the
  // centre-to-point radius here would skew the buttress extrusion.
  return new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / rz).normalize();
}

function addSolidSlab(group, name, corners, topY, thickness, material) {
  // Corners are ordered inner-start, inner-end, outer-end, outer-start.
  // The top face is wound upward and the slab has a real, closed edge profile.
  const vertices = [];
  for (const y of [topY - thickness, topY]) {
    for (const [x, z] of corners) vertices.push(x, y, z);
  }
  const indices = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6,
    3, 0, 4, 3, 4, 7
  ];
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

function addSectorBand(group, name, innerRx, innerRz, outerRx, outerRz, topY, thickness, material, segments = 34) {
  for (let i = 0; i < segments; i++) {
    const a0 = SOUTH_START + SOUTH_SPAN * i / segments;
    const a1 = SOUTH_START + SOUTH_SPAN * (i + 1) / segments;
    const mid = (a0 + a1) * 0.5;
    const tangentRadius = Math.hypot(innerRx * Math.sin(mid), innerRz * Math.cos(mid));
    const gap = Math.min(0.10, 0.12 / Math.max(1, tangentRadius));
    const start = a0 + gap;
    const end = a1 - gap;
    if (end <= start) continue;
    const corners = [
      [innerRx * Math.cos(start), innerRz * Math.sin(start)],
      [innerRx * Math.cos(end), innerRz * Math.sin(end)],
      [outerRx * Math.cos(end), outerRz * Math.sin(end)],
      [outerRx * Math.cos(start), outerRz * Math.sin(start)]
    ];
    addSolidSlab(group, name + " | segment " + (i + 1), corners, topY, thickness, material);
  }
}

function buildBatteredButtress(group, name, angle, widthAtBase, widthAtTop, height, depth, material, shoulderY) {
  const rx = 99, rz = 83;
  const point = ellipsePoint(rx, rz, angle);
  const tangent = tangentAt(rx, rz, angle);
  const normal = normalAt(rx, rz, angle);
  const inward = normal.clone().negate();
  const halfBase = widthAtBase / 2;
  const halfTop = widthAtTop / 2;
  const halfShoulder = halfBase * 0.78;
  const shoulderHalfHeight = shoulderY;
  const profile = new THREE.Shape();
  profile.moveTo(-halfBase, 0);
  profile.lineTo(halfBase, 0);
  profile.lineTo(halfShoulder, shoulderHalfHeight);
  profile.lineTo(halfTop, height);
  profile.lineTo(-halfTop, height);
  profile.lineTo(-halfShoulder, shoulderHalfHeight);
  profile.closePath();

  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth,
    bevelEnabled: false,
    curveSegments: 2,
    steps: 1
  });
  const basis = new THREE.Matrix4().makeBasis(
    tangent,
    new THREE.Vector3(0, 1, 0),
    inward
  );
  geometry.applyMatrix4(basis);
  // The extruded volume straddles the original perimeter and keys into the
  // surviving end masonry instead of standing as a detached plaza object.
  geometry.translate(
    point.x + normal.x * depth * 0.52,
    0,
    point.z + normal.z * depth * 0.52
  );
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const buttress = new THREE.Mesh(geometry, material);
  buttress.name = name;
  buttress.castShadow = true;
  buttress.receiveShadow = true;
  buttress.userData = {
    type: "historic southern brick buttress",
    footprintWidth: widthAtBase,
    topWidth: widthAtTop,
    height,
    depth,
    joinsSurvivingFacade: true
  };
  group.add(buttress);
  return buttress;
}

export function buildSouthernButtresses(group, mats) {
  // The Parco archeologico identifies Valadier at the western end (arch LX)
  // and Stern at the eastern end (arch XVIII). In this scene those are the
  // negative-X and positive-X ends of the southern opening respectively.
  buildBatteredButtress(
    group,
    "Valadier buttress | western southern perimeter | 19th-century brick support",
    SOUTH_START,
    13.5, 5.8, 24, 8.5, mats.brick, 7.5
  );
  buildBatteredButtress(
    group,
    "Stern buttress | eastern southern perimeter | 19th-century battered brick support",
    SOUTH_END,
    16.5, 5.2, 29, 10, mats.brick, 9.0
  );
}

function addOrientedMarker(group, name, rx, rz, angle, tangentWidth, radialDepth, height, baseY, material) {
  const point = ellipsePoint(rx, rz, angle);
  const tangent = tangentAt(rx, rz, angle);
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(tangentWidth, height, radialDepth),
    material
  );
  marker.name = name;
  marker.position.set(point.x, baseY + height / 2, point.z);
  marker.rotation.y = Math.atan2(-tangent.z, tangent.x);
  marker.castShadow = true;
  marker.receiveShadow = true;
  group.add(marker);
  return marker;
}

export function buildSouthernForecourt(parent, mats) {
  const forecourt = new THREE.Group();
  forecourt.name = "Southern archaeological forecourt | modern intervention";
  parent.add(forecourt);

  // The forecourt occupies the lost outer-ambulatory footprint, inside the
  // original 99 x 83 m perimeter. These ellipses produce approximately
  // 3,047 m² over the current 195°–345° southern arc. This is modern paving,
  // not a rebuilt ancient ambulatory or an extra ring outside the monument.
  const innerRx = 85.6, innerRz = 68.8, outerRx = 99, outerRz = 83;
  const radialBands = 3;
  const angularSegments = 34;
  for (let radial = 0; radial < radialBands; radial++) {
    const t0 = radial / radialBands;
    const t1 = (radial + 1) / radialBands;
    const rx0 = innerRx + (outerRx - innerRx) * t0;
    const rz0 = innerRz + (outerRz - innerRz) * t0;
    const rx1 = innerRx + (outerRx - innerRx) * t1;
    const rz1 = innerRz + (outerRz - innerRz) * t1;
    for (let bay = 0; bay < angularSegments; bay++) {
      const a0 = SOUTH_START + SOUTH_SPAN * bay / angularSegments;
      const a1 = SOUTH_START + SOUTH_SPAN * (bay + 1) / angularSegments;
      const mid = (a0 + a1) * 0.5;
      const tangentRadius = Math.hypot((rx0 + rx1) * 0.5 * Math.sin(mid), (rz0 + rz1) * 0.5 * Math.cos(mid));
      const gap = Math.min(0.09, 0.10 / Math.max(1, tangentRadius));
      const start = a0 + gap;
      const end = a1 - gap;
      if (end <= start) continue;
      const corners = [
        [rx0 * Math.cos(start), rz0 * Math.sin(start)],
        [rx0 * Math.cos(end), rz0 * Math.sin(end)],
        [rx1 * Math.cos(end), rz1 * Math.sin(end)],
        [rx1 * Math.cos(start), rz1 * Math.sin(start)]
      ];
      const material = (bay + radial) % 4 === 0 ? mats.pale : mats.travertine;
      const slab = addSolidSlab(
        forecourt,
        "Southern forecourt | trapezoidal travertine slab | band " + (radial + 1) + " | bay " + (bay + 1),
        corners,
        -0.08,
        0.14,
        material
      );
      slab.userData = { surface: "modern travertine paving", radialBand: radial + 1, bay: bay + 1 };
    }
  }

  // Restore the double crepidine as two distinct 38 cm treads with 19 cm
  // risers. These are modernly exposed/reinstated base steps, not ancient
  // replacement walls or a continuation of the missing outer arcades.
  addSectorBand(forecourt, "Southern crepidine | inner tread", 98.62, 82.62, 99.0, 83.0, 0.30, 0.19, mats.pale, angularSegments);
  addSectorBand(forecourt, "Southern crepidine | outer tread", 98.24, 82.24, 98.62, 82.62, 0.11, 0.19, mats.pale, angularSegments);

  // The official 2026 scheme uses 44 extruded, 40 cm-high pillar imprints.
  // Two rows recall the two lost ambulatory rings without reconstructing them.
  const imprintRows = [0.30, 0.70];
  for (let row = 0; row < imprintRows.length; row++) {
    for (let i = 0; i < 22; i++) {
      const endMargin = THREE.MathUtils.degToRad(5);
      const angle = SOUTH_START + endMargin + (SOUTH_SPAN - 2 * endMargin) * (i + 0.5) / 22;
      const t = imprintRows[row];
      const rx = innerRx + (outerRx - innerRx) * t;
      const rz = innerRz + (outerRz - innerRz) * t;
      const imprint = addOrientedMarker(
        forecourt,
        "Southern forecourt | extruded lost-pier imprint " + (row * 22 + i + 1) + " of 44",
        rx, rz, angle, 2.8, 1.75, 0.40, -0.08, mats.pale
      );
      imprint.userData = { modernInterpretation: true, represents: "lost ambulatory pier footprint", height: 0.40 };
    }
  }

  // Eight flush, bush-hammered markers identify ramps and circulation nodes.
  for (let i = 0; i < 8; i++) {
    const angle = SOUTH_START + SOUTH_SPAN * (i + 0.5) / 8;
    const rx = innerRx + (outerRx - innerRx) * 0.52;
    const rz = innerRz + (outerRz - innerRz) * 0.52;
    const marker = addOrientedMarker(
      forecourt,
      "Southern forecourt | flush route marker " + (i + 1) + " of 8",
      rx, rz, angle, 3.0, 2.4, 0.14, -0.22, mats.concrete
    );
    marker.userData = { modernInterpretation: true, purpose: "accessible route / circulation node", flush: true };
  }

  forecourt.userData = {
    scope: "southern exterior only",
    pavingAreaReferenceM2: 3047,
    pavingBands: radialBands,
    angularBays: angularSegments,
    raisedPierImprints: 44,
    flushRouteMarkers: 8,
    crepidine: "two 380 mm treads with 190 mm risers",
    source: "Parco archeologico del Colosseo / Stefano Boeri Interiors technical sheet, March 2026"
  };
  return forecourt;
}
