import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_PIER_OFFSET_BAYS, DOORWAY_AXES, isInSouthernLossSector, survivingWallArcs } from "./wall-geometry-register.js";

// Intermediate circulation arcade: a distinct, open doorway wall placed in
// the clear zone between the inner receiving-wall footing and outer footing.
// It is deliberately a single lower register; upper storeys and radial vault
// connections are separate follow-on stages.
function annularFooting(group, name, rx, rz, depth, y0, y1, material, segments = 640, continuousFoundation = false) {
  const shape = new THREE.Shape();
  if (continuousFoundation) {
    // Match the inner wall: the buried bearing footing remains continuous
    // through the southern ruin, while the masonry above it is collapsed.
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      const x = rx * Math.cos(a), z = rz * Math.sin(a);
      if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
    }
    shape.closePath();
    const hole = new THREE.Path();
    for (let i = segments; i >= 0; i--) {
      const a = i / segments * Math.PI * 2;
      const x = (rx - depth) * Math.cos(a), z = (rz - depth) * Math.sin(a);
      if (i === segments) hole.moveTo(x, z); else hole.lineTo(x, z);
    }
    hole.closePath();
    shape.holes.push(hole);
  } else {
    // The exposed upper bearing course stops at the two collapse faces.
    const [start, end] = survivingWallArcs()[0];
    for (let i = 0; i <= segments; i++) {
      const a = start + (end - start) * i / segments;
      const x = rx * Math.cos(a), z = rz * -Math.sin(a);
      if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
    }
    for (let i = segments; i >= 0; i--) {
      const a = start + (end - start) * i / segments;
      shape.lineTo((rx - depth) * Math.cos(a), (rz - depth) * -Math.sin(a));
    }
    shape.closePath();
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0, bevelEnabled: false, curveSegments: segments
  });
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.y = y0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { survivingArcDegrees: 210, collapsedArcDegrees: 150 };
  group.add(mesh);
  return mesh;
}

function archSpandrel(group, name, center, tangent, normal, clearWidth, rise, springY, topY, depth, material) {
  const half = clearWidth / 2 + 0.48;
  const shape = new THREE.Shape();
  shape.moveTo(-half, springY);
  shape.lineTo(-half, topY);
  shape.lineTo(half, topY);
  shape.lineTo(half, springY);
  shape.absellipse(0, springY, half, rise + 0.48, 0, Math.PI, false, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40, steps: 1 });
  geometry.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.copy(center);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, new THREE.Vector3(0, 1, 0), normal));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { type: "full-depth arch-shaped spandrel masonry", construction: "curved underside bears on the enlarged archivolt and closes to the arcade upper bearing course" };
  group.add(mesh);
  return mesh;
}
function angularDistance(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

function isMainPortalSpan(angle, rx, rz, width, wallDepth) {
  const tangentRadius = Math.hypot(rx * Math.sin(angle), rz * Math.cos(angle));
  const halfAngle = Math.asin(Math.min(0.99, (width / 2 + wallDepth / 2) / tangentRadius));
  return DOORWAY_AXES.some(axis => angularDistance(angle, axis) < halfAngle + WALL_BAY_ANGLE / 2);
}

function addOrientedBlock(group, name, center, tangent, width, height, depth, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name;
  mesh.position.copy(center);
  mesh.rotation.y = Math.atan2(-tangent.z, tangent.x);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function archRing(group, name, center, tangent, normal, clearWidth, rise, springY, depth, material, steps = 24) {
  const vertices = [], indices = [];
  const innerHalf = clearWidth / 2;
  const outerHalf = innerHalf + 0.48;
  const innerRise = rise;
  const outerRise = rise + 0.48;
  for (const side of [-1, 1]) {
    for (const outer of [false, true]) {
      const half = outer ? outerHalf : innerHalf;
      const height = outer ? outerRise : innerRise;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps;
        const u = half * Math.cos(a);
        const y = springY + height * Math.sin(a);
        vertices.push(
          center.x + tangent.x * u + normal.x * side * depth / 2,
          y,
          center.z + tangent.z * u + normal.z * side * depth / 2
        );
      }
    }
  }
  const n = steps + 1, layer = 2 * n;
  const idx = (side, outer, i) => side * layer + (outer ? n : 0) + i;
  const face = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < steps; i++) {
    face(idx(0, false, i), idx(0, false, i + 1), idx(0, true, i + 1), idx(0, true, i));
    face(idx(1, false, i + 1), idx(1, false, i), idx(1, true, i), idx(1, true, i + 1));
    face(idx(0, false, i), idx(1, false, i), idx(1, false, i + 1), idx(0, false, i + 1));
    face(idx(0, true, i + 1), idx(1, true, i + 1), idx(1, true, i), idx(0, true, i));
  }
  face(idx(0, false, 0), idx(0, true, 0), idx(1, true, 0), idx(1, false, 0));
  face(idx(0, false, steps), idx(1, false, steps), idx(1, true, steps), idx(0, true, steps));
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

export function buildIntermediateArcade(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Intermediate annular arcade | arched circulation doorways";
  parent.add(group);

  const bays = 80;
  const step = WALL_BAY_ANGLE;
  const rx = receivingDatum.rx + 10.5;
  const rz = receivingDatum.ry + 10.5;
  const wallDepth = 2.8;
  const mainPortalWidth = 12.0;
  const mainPortalJambWidth = 2.2;
  const baseBottom = -0.2;
  const baseTop = 1.0;
  const springY = 4.85;
  const archRise = 2.65;
  const wallTop = 9.2;
  const pierWidth = 2.05;

  const footing = annularFooting(
    group, "Intermediate arcade | continuous elliptical footing",
    rx + wallDepth / 2, rz + wallDepth / 2, wallDepth,
    baseBottom, baseTop, materials.pale, 640, true
  );
  footing.userData = {
    clearGapToInnerFooting: 6.1,
    clearGapToOuterFooting: 6.1,
    construction: "continuous annular bearing footing"
  };

  for (let i = 0; i < bays; i++) {
    // Piers sit halfway between the shared doorway axes, never in a doorway centre.
    const a = (i + WALL_PIER_OFFSET_BAYS) * step;
    if (isInSouthernLossSector(a) || isMainPortalSpan(a, rx, rz, mainPortalWidth, wallDepth)) continue;
    const x = rx * Math.cos(a), z = rz * Math.sin(a);
    const tangent = new THREE.Vector3(-rx * Math.sin(a), 0, rz * Math.cos(a)).normalize();
    const normal = new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / rz).normalize();
    const center = new THREE.Vector3(x, (baseTop + wallTop) / 2, z);

    const plinth = center.clone();
    plinth.y = baseTop + 0.32;
    addOrientedBlock(group, `Intermediate arcade | bay ${i + 1} | pier plinth`,
      plinth, tangent, pierWidth + 0.62, 0.64, wallDepth + 0.55, materials.pale);

    addOrientedBlock(group, `Intermediate arcade | bay ${i + 1} | full-height masonry pier`,
      center, tangent, pierWidth, wallTop - baseTop, wallDepth, materials.travertine);

    // Each opening is centred on an integer bay axis shared with the inner wall.
    const doorwayAngle = i * step;
    if (isInSouthernLossSector(doorwayAngle) || isMainPortalSpan(doorwayAngle, rx, rz, mainPortalWidth, wallDepth)) continue;
    const archCenter = new THREE.Vector3(rx * Math.cos(doorwayAngle), 0, rz * Math.sin(doorwayAngle));
    const archTangent = new THREE.Vector3(-rx * Math.sin(doorwayAngle), 0, rz * Math.cos(doorwayAngle)).normalize();
    const archNormal = new THREE.Vector3(Math.cos(doorwayAngle) / rx, 0, Math.sin(doorwayAngle) / rz).normalize();
    const localSpacing = step * Math.hypot(rx * Math.sin(doorwayAngle), rz * Math.cos(doorwayAngle));
    const clearWidth = localSpacing - pierWidth - 0.30;
    archRing(group, `Intermediate arcade | opening ${i + 1} | voussoir arch`,
      archCenter, archTangent, archNormal, clearWidth, archRise, springY,
      wallDepth + 0.12, materials.pale, 28);
  }

  // Four stair portals inherit the inner wall's cardinal axes, 12 m clear
  // width and foundation datum. The southern one remains a broken gateway.
  for (const [index, angle] of DOORWAY_AXES.entries()) {
    const x = rx * Math.cos(angle), z = rz * Math.sin(angle);
    const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, rz * Math.cos(angle)).normalize();
    const isRuinedSouth = isInSouthernLossSector(angle);
    const jambHeight = isRuinedSouth ? 2.0 : springY - baseTop;
    const jambOffset = mainPortalWidth / 2 + mainPortalJambWidth / 2;
    const centerY = baseTop + jambHeight / 2;
    for (const side of [-1, 1]) {
      const center = new THREE.Vector3(x, centerY, z).addScaledVector(tangent, side * jambOffset);
      const jamb = addOrientedBlock(
        group,
        `Intermediate arcade | main stair portal ${index + 1} | ${isRuinedSouth ? "broken lower jamb" : "full-height bearing jamb"} | ${side < 0 ? "left" : "right"}`,
        center, tangent, mainPortalJambWidth, jambHeight, wallDepth + 0.24, materials.travertine
      );
      jamb.userData = {
        type: "full-depth structural portal jamb",
        foundationDatum: { bottomY: baseBottom, footingTopY: baseTop },
        clearPortalWidth: mainPortalWidth,
        alignedWithInnerWallStair: true
      };
    }
    if (!isRuinedSouth) {
      const archCenter = new THREE.Vector3(x, 0, z);
      const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / rz).normalize();
      archRing(
        group,
        `Intermediate arcade | main stair portal ${index + 1} | enlarged structural archivolt`,
        archCenter, tangent, normal, mainPortalWidth, archRise, springY,
        wallDepth + 0.12, materials.pale, 40
      );
      archSpandrel(
        group,
        `Intermediate arcade | main stair portal ${index + 1} | masonry spandrel above arch`,
        archCenter, tangent, normal, mainPortalWidth, archRise, springY, wallTop,
        wallDepth + 0.12, materials.travertine
      );
    }
  }

  const crown = annularFooting(
    group, "Intermediate arcade | continuous upper bearing course",
    rx + wallDepth / 2 + 0.18, rz + wallDepth / 2 + 0.18,
    wallDepth + 0.36, wallTop - 0.72, wallTop, materials.pale
  );
  crown.userData.role = "ties the arcade pier heads into one continuous annular course";

  group.userData = {
    system: "intermediate circulation arcade",
    bays,
    clearOpeningWidthApprox: "varies with elliptical bay spacing",
    footingTopY: baseTop,
    springY,
    archRise,
    wallTop,
    wallDepth,
    doorwayRegistration: "four 12 m clear stair portals share the inner wall cardinal axes and -0.2 m to +1.0 m foundation datum; regular openings and half-bay piers stay outside their clear spans",
    mainStairPortals: "three surviving portals have full-height bearing jambs and enlarged archivolts; the southern portal retains its clear route and continuous footing with broken lower jamb remnants and no reconstructed arch",
    southernDamage: "150-degree upper arcade collapse (15–165 degrees) is open through piers, regular arches and upper bearing course; the buried footing remains continuous like the inner wall foundation",
    note: "Single lower arcade register only; radial vaults and upper connections are subsequent stages."
  };
  return group;
}
