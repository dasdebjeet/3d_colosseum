import * as THREE from "three";
import { WALL_REGISTER, isInSouthernLossSector, DOORWAY_AXES, WALL_BAY_ANGLE } from "./wall-geometry-register.js";

// First-storey radial vault webs between the three independent outer wall rings.
// These are continuous shell panels, not freestanding arch frames or tunnel props.
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
// Adjacent wall centrelines are 9.0 m apart; subtract both 1.4 m wall
// half-depths to report the actual clear radial passage width.
const PASSAGE_CLEAR_LENGTH = 9.0 - WALL_REGISTER.wallDepth;
// Every first-storey wall starts at the raised ring-base top (Y = 1.0 m).
// The arch spring is 4.26 m above that datum, not above world zero.
const WALL_ARCH_BASE_Y = 1.0;
const WALL_ARCH_SPRING_Y = WALL_ARCH_BASE_Y + 4.26;
// Match the actual clear intrados crown in buildFirstStoreyArches:
// STANDARD_RISE (2.50 m) plus the 0.24 m opening expansion.
const WALL_ARCH_RISE = 2.74;
// A straight radial passage runs outward through the wall rings. Its barrel
// axis follows the radial direction; the arch cross-section spans one bay's
// tangential width. Bearings terminate at the facing wall surfaces.
const SPRING_Y = WALL_ARCH_SPRING_Y;
const WEB_RISE = WALL_ARCH_RISE;
const WEB_THICKNESS = 0.55; // extrados depth from the documented radial-vault section
const ANGULAR_STEPS = 20;
const RADIAL_STEPS = 24;
const JOINT_GAP = 0.0018;

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function createVaultWebGeometry(innerFace, outerFace, a0, a1) {
  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  const surfacePoint = (u, t) => {
    const angle = a0 + (a1 - a0) * u;
    const innerPoint = ellipsePoint(innerFace.rx, innerFace.ry, angle, SPRING_Y);
    const outerPoint = ellipsePoint(outerFace.rx, outerFace.ry, angle, SPRING_Y);
    const point = innerPoint.lerp(outerPoint, t);

    // The barrel-vault cross-section arches across the tangential width of
    // the bay. That same section is carried along the radial passage from
    // the outer face of the inner wall to the inner face of the next wall.
    const rx = innerFace.rx + (outerFace.rx - innerFace.rx) * t;
    const ry = innerFace.ry + (outerFace.ry - innerFace.ry) * t;
    const edgeA = ellipsePoint(rx, ry, a0, 0);
    const edgeB = ellipsePoint(rx, ry, a1, 0);
    const chord = Math.max(0.001, edgeA.distanceTo(edgeB));
    const halfChord = chord * 0.5;
    const circleRadius = (chord * chord) / (8 * WEB_RISE) + WEB_RISE * 0.5;
    const x = (u - 0.5) * chord;
    const edgeY = Math.sqrt(Math.max(0, circleRadius * circleRadius - halfChord * halfChord));
    const profileY = Math.sqrt(Math.max(0, circleRadius * circleRadius - x * x)) - edgeY;
    point.y = SPRING_Y + profileY;
    return point;
  };

  for (let layer = 0; layer < 2; layer++) {
    for (let uIndex = 0; uIndex <= ANGULAR_STEPS; uIndex++) {
      const u = uIndex / ANGULAR_STEPS;
      for (let tIndex = 0; tIndex <= RADIAL_STEPS; tIndex++) {
        const t = tIndex / RADIAL_STEPS;
        const point = surfacePoint(u, t);
        const du = surfacePoint(Math.min(1, u + 0.001), t)
          .sub(surfacePoint(Math.max(0, u - 0.001), t));
        const dt = surfacePoint(u, Math.min(1, t + 0.001))
          .sub(surfacePoint(u, Math.max(0, t - 0.001)));
        let normal = du.cross(dt).normalize();
        if (!Number.isFinite(normal.y) || normal.lengthSq() < 1e-8) normal = new THREE.Vector3(0, 1, 0);
        if (normal.y < 0) normal.negate();
        if (layer === 1) point.addScaledVector(normal, WEB_THICKNESS);
        vertices.push(point.x, point.y, point.z);
      }
    }
  }

  const index = (layer, u, t) =>
    layer * layerSize + u * (RADIAL_STEPS + 1) + t;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);

  for (let u = 0; u < ANGULAR_STEPS; u++) {
    for (let t = 0; t < RADIAL_STEPS; t++) {
      quad(index(0, u, t), index(0, u + 1, t), index(0, u + 1, t + 1), index(0, u, t + 1));
      quad(index(1, u, t + 1), index(1, u + 1, t + 1), index(1, u + 1, t), index(1, u, t));
    }
  }

  // Close both ends of the radial shell and the two wall-bearing edges.
  for (let u = 0; u < ANGULAR_STEPS; u++) {
    quad(index(0, u, 0), index(1, u, 0), index(1, u + 1, 0), index(0, u + 1, 0));
    quad(index(0, u + 1, RADIAL_STEPS), index(1, u + 1, RADIAL_STEPS),
      index(1, u, RADIAL_STEPS), index(0, u, RADIAL_STEPS));
  }
  for (let t = 0; t < RADIAL_STEPS; t++) {
    quad(index(0, 0, t + 1), index(1, 0, t + 1), index(1, 0, t), index(0, 0, t));
    quad(index(0, ANGULAR_STEPS, t), index(1, ANGULAR_STEPS, t),
      index(1, ANGULAR_STEPS, t + 1), index(0, ANGULAR_STEPS, t + 1));
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

