import * as THREE from "three";
import { OUTER_RECEIVING_DATUM, WALL_REGISTER } from "./wall-geometry-register.js";

// Independent first-stage foundation for the inner receiving wall.
// The top face is registered exactly to the fourth radial partition register;
// the wall itself is intentionally not generated in this module.
function addEllipticalFooting(group, material, innerOffset, outerOffset, bottomY, topY) {
  const { rx, ry } = OUTER_RECEIVING_DATUM;
  const segments = WALL_REGISTER.bays * 8;
  const vertices = [];
  const indices = [];
  const loops = [
    [innerOffset, bottomY],
    [outerOffset, bottomY],
    [innerOffset, topY],
    [outerOffset, topY]
  ];
  for (const [offset, y] of loops) {
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const nx = Math.cos(a) / rx;
      const nz = Math.sin(a) / ry;
      const length = Math.hypot(nx, nz);
      vertices.push(
        rx * Math.cos(a) + (nx / length) * offset,
        y,
        ry * Math.sin(a) + (nz / length) * offset
      );
    }
  }
  const stride = segments + 1;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < segments; i++) {
    const j = i + 1;
    quad(i, j, stride + j, stride + i);
    quad(2 * stride + i, 2 * stride + j, 3 * stride + j, 3 * stride + i);
    quad(i, 2 * stride + i, 2 * stride + j, j);
    quad(stride + j, 3 * stride + j, 3 * stride + i, stride + i);
  }
  quad(0, stride, 3 * stride, 2 * stride);
  const end = segments;
  quad(end, 2 * stride + end, 3 * stride + end, stride + end);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const footing = new THREE.Mesh(geometry, material);
  footing.name = "Inner wall foundation | continuous elliptical footing";
  footing.castShadow = true;
  footing.receiveShadow = true;
  footing.userData = {
    type: "continuous elliptical structural footing",
    innerOffset,
    outerOffset,
    bottomY,
    topY,
    radialRegister: 4,
    circumferenceBays: WALL_REGISTER.bays
  };
  group.add(footing);
  return footing;
}

function addBearingPads(group, material) {
  const { rx, ry } = OUTER_RECEIVING_DATUM;
  const count = WALL_REGISTER.bays;
  const vertices = [];
  const indices = [];
  const tangentialHalf = 1.42;
  const radialHalf = 1.85;
  const bottomY = OUTER_RECEIVING_DATUM.baseY - 1.35;
  const topY = OUTER_RECEIVING_DATUM.baseY + 0.02;

  for (let bay = 0; bay < count; bay++) {
    const a = (bay + 0.5) * Math.PI * 2 / count;
    const nx = Math.cos(a) / rx;
    const nz = Math.sin(a) / ry;
    const nl = Math.hypot(nx, nz);
    const normal = new THREE.Vector3(nx / nl, 0, nz / nl);
    const tangent = new THREE.Vector3(-rx * Math.sin(a), 0, ry * Math.cos(a)).normalize();
    const center = new THREE.Vector3(rx * Math.cos(a), 0, ry * Math.sin(a));
    const corners = [];
    for (const y of [bottomY, topY]) {
      for (const [t, n] of [
        [-tangentialHalf, -radialHalf],
        [ tangentialHalf, -radialHalf],
        [ tangentialHalf,  radialHalf],
        [-tangentialHalf,  radialHalf]
      ]) {
        const p = center.clone().addScaledVector(tangent, t).addScaledVector(normal, n);
        corners.push([p.x, y, p.z]);
      }
    }
    const offset = vertices.length / 3;
    for (const p of corners) vertices.push(...p);
    const faces = [
      [0, 1, 2, 3], [4, 7, 6, 5],
      [0, 4, 5, 1], [1, 5, 6, 2],
      [2, 6, 7, 3], [3, 7, 4, 0]
    ];
    for (const face of faces) {
      for (let i = 1; i < face.length - 1; i++) {
        indices.push(offset + face[0], offset + face[i], offset + face[i + 1]);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const pads = new THREE.Mesh(geometry, material);
  pads.name = "Inner wall foundation | radial-register bearing pads";
  pads.castShadow = true;
  pads.receiveShadow = true;
  pads.userData = {
    type: "radial partition bearing pads",
    count,
    tangentialWidth: tangentialHalf * 2,
    radialDepth: radialHalf * 2,
    bottomY,
    topY,
    alignedTo: "80-bay radial register"
  };
  group.add(pads);
  return pads;
}

export function buildInnerWallFoundation(parent, materials) {
  const foundation = new THREE.Group();
  foundation.name = "Inner wall foundation | new independent construction";
  const datum = OUTER_RECEIVING_DATUM;
  // The register's stepped underside varies by row. Its lowest edge is the
  // bearing datum for this first foundation pass; the 20 mm overlap avoids
  // a daylight seam at the masonry-to-footing junction.
  const topY = datum.baseY + 0.02;
  const bottomY = topY - 1.35;

  addEllipticalFooting(foundation, materials.concrete, -2.35, 2.35, bottomY, topY);
  addBearingPads(foundation, materials.tufa);
  foundation.userData = {
    phase: "foundation only",
    wallAbove: false,
    radialRegister: 4,
    datum: { rx: datum.rx, ry: datum.ry, topY, bottomY },
    southernSector: "continuous inner-wall foundation; does not restore either outer perimeter wall"
  };
  parent.add(foundation);
  return foundation;
}
