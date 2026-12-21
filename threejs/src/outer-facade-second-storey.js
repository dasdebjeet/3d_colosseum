import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_PIER_OFFSET_BAYS, isInSouthernLossSector, survivingWallArcs } from "./wall-geometry-register.js";

const BAY_COUNT = 80;
const BASE_Y = 13.0;
const STOREY_HEIGHT = 10.5;
const TOP_Y = BASE_Y + STOREY_HEIGHT;
const WALL_DEPTH = 2.8;
const PIER_WIDTH = 1.58;
const ARCH_SPRING = 17.15;
const ARCH_RISE = 3.65;
const ARCH_BAND = 0.38;

function ellipseFrame(rx, ry, angle) {
  const point = new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / ry).normalize();
  const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
  return { point, normal, tangent };
}

function addMesh(group, geometry, material, name) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function orientOnEllipse(mesh, frame, depth) {
  const basis = new THREE.Matrix4().makeBasis(
    frame.tangent, new THREE.Vector3(0, 1, 0), frame.normal.clone().negate()
  );
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.position.copy(frame.point).addScaledVector(frame.normal, depth / 2);
}

function annularCourse(group, name, rx, ry, depth, y0, y1, material, segments = 640) {
  const [start, end] = survivingWallArcs()[0];
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * i / segments;
    const x = (rx + depth / 2) * Math.cos(a);
    const z = (ry + depth / 2) * -Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const a = start + (end - start) * i / segments;
    shape.lineTo((rx - depth / 2) * Math.cos(a), (ry - depth / 2) * -Math.sin(a));
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0, bevelEnabled: false, curveSegments: segments, steps: 1
  });
  geometry.rotateX(-Math.PI / 2);
  const course = addMesh(group, geometry, material, name);
  course.position.y = y0;
  course.userData = { survivingArcDegrees: 210, collapsedArcDegrees: 150 };
  return course;
}

function archBand(group, name, frame, clearWidth, material, steps = 32) {
  const vertices = [], indices = [];
  const depth = WALL_DEPTH + 0.12;
  for (const side of [-1, 1]) {
    for (const outer of [false, true]) {
      const half = clearWidth / 2 + (outer ? ARCH_BAND : 0);
      const rise = ARCH_RISE + (outer ? ARCH_BAND : 0);
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps;
        const u = half * Math.cos(a);
        const y = ARCH_SPRING + rise * Math.sin(a);
        vertices.push(
          frame.point.x + frame.tangent.x * u + frame.normal.x * side * depth / 2,
          y,
          frame.point.z + frame.tangent.z * u + frame.normal.z * side * depth / 2
        );
      }
    }
  }
  const row = steps + 1, layer = row * 2;
  const at = (side, outer, i) => side * layer + (outer ? row : 0) + i;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < steps; i++) {
    quad(at(0, false, i), at(0, false, i + 1), at(0, true, i + 1), at(0, true, i));
    quad(at(1, false, i + 1), at(1, false, i), at(1, true, i), at(1, true, i + 1));
    quad(at(0, false, i), at(1, false, i), at(1, false, i + 1), at(0, false, i + 1));
    quad(at(0, true, i + 1), at(1, true, i + 1), at(1, true, i), at(0, true, i));
  }
  quad(at(0, false, 0), at(0, true, 0), at(1, true, 0), at(1, false, 0));
  quad(at(0, false, steps), at(1, false, steps), at(1, true, steps), at(0, true, steps));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return addMesh(group, geometry, material, name);
}

function buildBay(group, materials, rx, ry, bay) {
  const angle = bay * WALL_BAY_ANGLE;
  if (isInSouthernLossSector(angle)) return;
  const frame = ellipseFrame(rx, ry, angle);
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const baySpan = tangentRadius * WALL_BAY_ANGLE + 0.12;
  const clearWidth = baySpan - PIER_WIDTH - 0.24;
  const halfSpan = baySpan / 2;
  const halfOpening = clearWidth / 2;

  const panelShape = new THREE.Shape();
  panelShape.moveTo(-halfSpan, 0);
  panelShape.lineTo(halfSpan, 0);
  panelShape.lineTo(halfSpan, STOREY_HEIGHT);
  panelShape.lineTo(-halfSpan, STOREY_HEIGHT);
  panelShape.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-halfOpening, 0);
  opening.lineTo(halfOpening, 0);
  opening.lineTo(halfOpening, ARCH_SPRING - BASE_Y);
  opening.absarc(0, ARCH_SPRING - BASE_Y, halfOpening, 0, Math.PI, false);
  opening.lineTo(-halfOpening, 0);
  opening.closePath();
  panelShape.holes.push(opening);

  const panel = addMesh(
    group,
    new THREE.ExtrudeGeometry(panelShape, {
      depth: WALL_DEPTH, bevelEnabled: false, curveSegments: 32, steps: 1
    }),
    materials.travertine,
    `Outer façade | second storey | masonry spandrel bay ${bay + 1}`
  );
  orientOnEllipse(panel, frame, WALL_DEPTH);
  panel.position.y = BASE_Y;
  panel.userData = {
    type: "full-depth second-storey façade masonry panel with open arched passage",
    bay: bay + 1, wallDepth: WALL_DEPTH,
    clearOpeningHeight: ARCH_SPRING - BASE_Y + ARCH_RISE
  };

  archBand(
    group,
    `Outer façade | second storey | dressed arch archivolt ${bay + 1}`,
    frame, clearWidth, materials.pale
  );

  // A slimmer engaged half-column marks each half-bay pier axis.
  const pierAngle = (bay + WALL_PIER_OFFSET_BAYS) * WALL_BAY_ANGLE;
  if (!isInSouthernLossSector(pierAngle)) {
    const pierFrame = ellipseFrame(rx, ry, pierAngle);
    const columnBottom = 14.35;
    const columnHeight = 7.25;
    const columnDepth = 0.66;
    const basis = new THREE.Matrix4().makeBasis(
      pierFrame.tangent, new THREE.Vector3(0, 1, 0), pierFrame.normal
    );
    const column = addMesh(
      group,
      new THREE.CylinderGeometry(0.30, 0.35, columnHeight, 20, 1, false, 0, Math.PI),
      materials.pale,
      `Outer façade | second storey | engaged half-column ${bay + 1}`
    );
    column.quaternion.setFromRotationMatrix(basis);
    column.position.copy(pierFrame.point)
      .addScaledVector(pierFrame.normal, WALL_DEPTH / 2);
    column.position.y = columnBottom + columnHeight / 2;
    column.userData = { type: "engaged semicircular upper-storey column", attachedTo: "second-storey masonry pier" };

    for (const [label, y, width, height, depth] of [
      ["base", columnBottom + 0.20, 0.98, 0.38, 0.72],
      ["capital", columnBottom + columnHeight - 0.16, 0.94, 0.34, 0.70]
    ]) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials.pale);
      block.name = `Outer façade | second storey | column ${label} ${bay + 1}`;
      block.quaternion.setFromRotationMatrix(basis);
      block.position.copy(pierFrame.point)
        .addScaledVector(pierFrame.normal, WALL_DEPTH / 2 + depth / 2 - 0.08);
      block.position.y = y;
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);
    }
  }
}

export function buildOuterFacadeSecondStorey(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Monumental outer façade | second arched storey";
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;

  annularCourse(
    group, "Outer façade | second-storey lower bearing course",
    rx, ry, WALL_DEPTH + 0.34, BASE_Y, BASE_Y + 0.62, materials.pale
  );

  for (let bay = 0; bay < BAY_COUNT; bay++) {
    buildBay(group, materials, rx, ry, bay);
  }

  annularCourse(
    group, "Outer façade | second-storey upper impost and bearing cornice",
    rx, ry, WALL_DEPTH + 0.42, TOP_Y - 0.86, TOP_Y, materials.pale
  );

  group.userData = {
    system: "monumental outer façade",
    completedStage: "second arched storey",
    bays: BAY_COUNT,
    centreline: { rx, ry },
    wallDepth: WALL_DEPTH,
    baseY: BASE_Y,
    topY: TOP_Y,
    arch: { springY: ARCH_SPRING, rise: ARCH_RISE, archivoltBand: ARCH_BAND },
    southernDamage: "The same 150-degree southern collapse sector remains fully open; the buried first-storey foundation is unaffected.",
    support: "Full-depth masonry spandrels, aligned piers, engaged half-columns and continuous surviving-arc bearing courses."
  };
  parent.add(group);
  return group;
}
