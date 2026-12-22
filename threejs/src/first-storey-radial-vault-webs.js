import * as THREE from "three";
import { WALL_REGISTER, isInSouthernLossSector, DOORWAY_AXES, WALL_BAY_ANGLE } from "./wall-geometry-register.js";

// First-storey radial vault webs between the three independent outer wall rings.
// These are continuous shell panels, not freestanding arch frames or tunnel props.
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
const PASSAGE_CLEAR_WIDTH = 8.4;
const SPRING_Y = 4.26; // matches the first-storey annular arcade arch spring line
const WEB_RISE = 2.50; // matches the 2.50 m rise to the 6.76 m arcade crown
const WEB_THICKNESS = 0.48;
const ANGULAR_STEPS = 20;
const RADIAL_STEPS = 24;
const JOINT_GAP = 0.0018;

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function overlapsPassage(start, end, centre, halfAngle) {
  for (const shift of [-Math.PI * 2, 0, Math.PI * 2]) {
    const a = centre + shift;
    if (end > a - halfAngle && start < a + halfAngle) return true;
  }
  return false;
}

function createVaultWebGeometry(inner, outer, a0, a1) {
  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  const surfacePoint = (u, t) => {
    const angle = a0 + (a1 - a0) * u;
    const innerPoint = ellipsePoint(inner.rx, inner.ry, angle, SPRING_Y);
    const outerPoint = ellipsePoint(outer.rx, outer.ry, angle, SPRING_Y);
    const point = innerPoint.lerp(outerPoint, t);
    // A radial barrel vault has one transverse arch profile across the bay
    // and carries that profile continuously between the annular walls. It
    // must not dome up and fall back down along the radial run.
    point.y = SPRING_Y + WEB_RISE * Math.sin(Math.PI * u);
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

  // Close all four shell edges; no end wall or portal arch is generated.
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

export function buildFirstStoreyRadialVaultWebs(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "First storey | radial barrel vaults between inner, middle and outer walls";
  // Middle and outer walls inherit this same half-turn from outerFacade.
  // Apply it to the vaults as well, so their surviving northern bays meet
  // the same wall bays instead of appearing on the opposite side of the rings.
  group.rotation.y = Math.PI;
  parent.add(group);

  const rings = WALL_CENTRELINE_OFFSETS.map(offset => ({
    rx: receivingDatum.rx + offset,
    ry: receivingDatum.ry + offset
  }));
  const spans = [
    { inner: rings[0], outer: rings[1], label: "Inner wall to middle wall" },
    { inner: rings[1], outer: rings[2], label: "Middle wall to outer wall" }
  ];
  const passageHalfAngle = (angle, ring) => {
    const tangentRadius = Math.hypot(ring.rx * Math.sin(angle), ring.ry * Math.cos(angle));
    return Math.asin(Math.min(0.99, (PASSAGE_CLEAR_WIDTH * 0.5) / tangentRadius));
  };
  // Match the surrounding tufa masonry rather than using the dark generic
  // concrete material; the vault should read as an integrated stone structure.
  const webMaterial = materials.tufa.clone();
  webMaterial.color.lerp(materials.pale.color, 0.10);
  webMaterial.side = THREE.DoubleSide;
  webMaterial.roughness = 0.98;

  let panelCount = 0;
  let passageBayCount = 0;
  for (const span of spans) {
    for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
      const a0 = bay * WALL_BAY_ANGLE + JOINT_GAP;
      const a1 = (bay + 1) * WALL_BAY_ANGLE - JOINT_GAP;
      const mid = (a0 + a1) * 0.5;
      if (isInSouthernLossSector(mid)) continue;

      const passageCut = DOORWAY_AXES.some(axis =>
        overlapsPassage(a0, a1, axis, passageHalfAngle(axis, span.inner) + WALL_BAY_ANGLE * 0.5)
      );
      if (passageCut) {
        passageBayCount++;
        continue;
      }

      const geometry = createVaultWebGeometry(span.inner, span.outer, a0, a1);
      const web = new THREE.Mesh(geometry, webMaterial);
      web.name = "First storey | " + span.label + " | radial vault web | bay " + (bay + 1);
      web.castShadow = true;
      web.receiveShadow = true;
      web.userData = {
        construction: "continuous radial barrel-vault shell with a transverse semicircular arch profile",
        span: span.label,
        bay: bay + 1,
        innerBearing: { rx: span.inner.rx, ry: span.inner.ry },
        outerBearing: { rx: span.outer.rx, ry: span.outer.ry },
        springY: SPRING_Y,
        crownRise: WEB_RISE,
        shellThickness: WEB_THICKNESS
      };
      group.add(web);
      panelCount++;
    }
  }

  group.userData = {
    construction: "radial barrel-vault shells spanning between the inner receiving wall, middle arcade and outer façade; no standalone arch frames or tunnel shells",
    storey: 1,
    springY: SPRING_Y,
    crownRise: WEB_RISE,
    shellThickness: WEB_THICKNESS,
    passageClearWidth: PASSAGE_CLEAR_WIDTH,
    passageAxes: DOORWAY_AXES,
    openSouthernRuin: true,
    panelCount,
    passageBayCount,
    spans: spans.map(span => span.label)
  };
  return group;
}
