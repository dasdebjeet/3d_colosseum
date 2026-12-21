import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_PIER_OFFSET_BAYS, isInSouthernLossSector, survivingWallArcs } from "./wall-geometry-register.js";

const BAY_COUNT = 80;
const BAY_ANGLE = WALL_BAY_ANGLE;
const BASE_Y = 1.0;
const STOREY_HEIGHT = 12.0;
const TOP_Y = BASE_Y + STOREY_HEIGHT;
const WALL_DEPTH = 3.0;
const PIER_WIDTH = 1.72;
const ARCH_SPRING = 5.10;
const ARCH_RISE = 4.20;
const ARCH_BAND = 0.42;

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
    frame.tangent,
    new THREE.Vector3(0, 1, 0),
    frame.normal.clone().negate()
  );
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.position.copy(frame.point).addScaledVector(frame.normal, depth / 2);
}

function annularCourse(group, name, rx, ry, depth, y0, y1, material, segments = 640) {
  // Build only the surviving 210-degree arc. The missing 150-degree sector
  // remains genuinely open instead of being bridged by a hidden full ring.
  const [start, end] = survivingWallArcs()[0];
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * i / segments;
    const x = (rx + depth / 2) * Math.cos(a);
    const z = (ry + depth / 2) * Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const a = start + (end - start) * i / segments;
    shape.lineTo((rx - depth / 2) * Math.cos(a), (ry - depth / 2) * Math.sin(a));
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0,
    bevelEnabled: false,
    curveSegments: segments,
    steps: 1
  });
  geometry.rotateX(-Math.PI / 2);
  const course = addMesh(group, geometry, material, name);
  course.position.y = y0;
  course.userData = { survivingArcDegrees: 210, collapsedArcDegrees: 150 };
  return course;
}

function archBand(group, name, frame, clearWidth, material, steps = 32) {
  const vertices = [];
  const indices = [];
  const innerHalf = clearWidth / 2;
  const outerHalf = innerHalf + ARCH_BAND;
  const innerRise = ARCH_RISE;
  const outerRise = ARCH_RISE + ARCH_BAND;
  const depth = WALL_DEPTH + 0.12;

  for (const side of [-1, 1]) {
    for (const outer of [false, true]) {
      const half = outer ? outerHalf : innerHalf;
      const rise = outer ? outerRise : innerRise;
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

  const row = steps + 1;
  const layer = row * 2;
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

function buildArchedBay(group, materials, rx, ry, bay) {
  // Doorway centre follows the same integer-bay axis as the inner and intermediate walls.
  const angle = bay * BAY_ANGLE;
  if (isInSouthernLossSector(angle)) return;
  const frame = ellipseFrame(rx, ry, angle);
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const baySpan = tangentRadius * BAY_ANGLE + 0.12;
  const clearWidth = baySpan - PIER_WIDTH - 0.28;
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

  const panelGeometry = new THREE.ExtrudeGeometry(panelShape, {
    depth: WALL_DEPTH,
    bevelEnabled: false,
    curveSegments: 32,
    steps: 1
  });
  const panel = addMesh(
    group,
    panelGeometry,
    materials.travertine,
    `Outer façade | first storey | masonry spandrel bay ${bay + 1}`
  );
  orientOnEllipse(panel, frame, WALL_DEPTH);
  panel.position.y = BASE_Y;
  panel.userData = {
    type: "full-depth first-storey façade masonry panel with open arched passage",
    bay: bay + 1,
    clearOpeningWidth: clearWidth,
    clearOpeningHeight: ARCH_SPRING - BASE_Y + ARCH_RISE,
    wallDepth: WALL_DEPTH
  };

  archBand(
    group,
    `Outer façade | first storey | dressed arch archivolt ${bay + 1}`,
    frame,
    clearWidth,
    materials.pale
  );

  // The imposts tie the arch spring into the full-depth masonry piers.
  for (const side of [-1, 1]) {
    const impost = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.46, WALL_DEPTH + 0.22),
      materials.pale
    );
    impost.name = `Outer façade | first storey | arch impost ${bay + 1} | ${side < 0 ? "left" : "right"}`;
    impost.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.normal
    ));
    impost.position.copy(frame.point)
      .addScaledVector(frame.normal, 0)
      .addScaledVector(frame.tangent, side * (halfOpening + 0.08));
    impost.position.y = ARCH_SPRING - 0.18;
    impost.castShadow = true;
    impost.receiveShadow = true;
    group.add(impost);
  }
}

function buildEngagedColumns(group, materials, rx, ry) {
  const columnHeight = 8.35;
  const columnBottom = 2.05;
  const columnTop = columnBottom + columnHeight;
  const columnGeometry = new THREE.CylinderGeometry(
    0.36, 0.42, columnHeight, 20, 1, false, 0, Math.PI
  );
  for (let bay = 0; bay < BAY_COUNT; bay++) {
    // Engaged columns sit on half-bay axes, between aligned doorway centres.
    const angle = (bay + WALL_PIER_OFFSET_BAYS) * BAY_ANGLE;
    if (isInSouthernLossSector(angle)) continue;
    const frame = ellipseFrame(rx, ry, angle);
    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.normal
    );
    const column = addMesh(
      group,
      columnGeometry,
      materials.pale,
      `Outer façade | first storey | engaged half-column ${bay + 1}`
    );
    column.quaternion.setFromRotationMatrix(basis);
    column.position.copy(frame.point).addScaledVector(frame.normal, WALL_DEPTH / 2);
    column.position.y = (columnBottom + columnTop) / 2;
    column.userData = {
      type: "engaged semicircular Tuscan-order column",
      diameter: 0.84,
      height: columnHeight,
      attachedTo: "first-storey masonry pier"
    };

    for (const [label, y, width, height, depth] of [
      ["column base", columnBottom + 0.24, 1.18, 0.48, 0.78],
      ["column capital", columnTop - 0.20, 1.12, 0.40, 0.74]
    ]) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        materials.pale
      );
      block.name = `Outer façade | first storey | ${label} ${bay + 1}`;
      block.quaternion.setFromRotationMatrix(basis);
      block.position.copy(frame.point)
        .addScaledVector(frame.normal, WALL_DEPTH / 2 + depth / 2 - 0.08);
      block.position.y = y;
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);
    }
  }
}

export function buildOuterFacadeFirstStorey(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Monumental outer façade | first arched storey";

  // The centreline is exactly centred on the existing 3 m outer bearing ring:
  // its inner and outer boundaries are 18 m and 21 m beyond the inner base's
  // outer edge, respectively. No change is made to the user's 5x clear gap.
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;

  annularCourse(
    group,
    "Outer façade | first-storey lower plinth course",
    rx, ry, WALL_DEPTH + 0.28, BASE_Y, BASE_Y + 0.62, materials.pale
  );

  for (let bay = 0; bay < BAY_COUNT; bay++) {
    buildArchedBay(group, materials, rx, ry, bay);
  }

  buildEngagedColumns(group, materials, rx, ry);

  annularCourse(
    group,
    "Outer façade | first-storey upper impost and bearing cornice",
    rx, ry, WALL_DEPTH + 0.38, TOP_Y - 0.88, TOP_Y, materials.pale
  );

  group.userData = {
    system: "monumental outer façade",
    completedStage: "first arched storey",
    bays: BAY_COUNT,
    centreline: { rx, ry },
    wallDepth: WALL_DEPTH,
    baseY: BASE_Y,
    topY: TOP_Y,
    arch: {
      clearWidth: "varies with elliptical bay spacing",
      springY: ARCH_SPRING,
      rise: ARCH_RISE,
      archivoltBand: ARCH_BAND
    },
    doorwayRegistration: "surviving arched openings are centred on shared integer-bay axes; engaged columns are on half-bay axes and do not obstruct the four cardinal sightlines",
    southernDamage: "150-degree collapsed sector (195–345 degrees) is open through the plinth, arches, columns and bearing cornice; the remaining 210-degree façade arc is retained",
    engagedColumns: "80 semicircular Tuscan-order columns with stone bases and capitals",
    nextStages: ["second arched storey", "third arched storey", "attic with rectangular windows"]
  };

  parent.add(group);
  return group;
}
