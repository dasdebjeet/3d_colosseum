import * as THREE from "three";
import { WALL_REGISTER, isInSouthernLossSector, DOORWAY_AXES, WALL_BAY_ANGLE } from "./wall-geometry-register.js";

// First-storey radial vault webs between the three independent outer wall rings.
// These are continuous shell panels, not freestanding arch frames or tunnel props.
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
// Adjacent wall centrelines are 9.0 m apart; subtract both 1.4 m wall
// half-depths to report the actual clear radial passage width.
const PASSAGE_CLEAR_WIDTH = 9.0 - WALL_REGISTER.wallDepth;
// Every first-storey wall starts at the raised ring-base top (Y = 1.0 m).
// The arch spring is 4.26 m above that datum, not above world zero.
const WALL_ARCH_BASE_Y = 1.0;
const WALL_ARCH_SPRING_Y = WALL_ARCH_BASE_Y + 4.26;
// Match the actual clear intrados crown in buildFirstStoreyArches:
// STANDARD_RISE (2.50 m) plus the 0.24 m opening expansion.
const WALL_ARCH_RISE = 2.74;
// A radial vault is a transverse barrel shell: its two edges bear on the
// adjacent wall piers at the arch spring line, then rise to the arch crown
// over the centre of the bay. Using the crown as the edge datum made the
// previous webs read as nearly-flat shelves sitting above the wall arches.
const SPRING_Y = WALL_ARCH_SPRING_Y;
const WEB_RISE = WALL_ARCH_RISE;
const WEB_THICKNESS = 0.55; // extrados depth from the documented radial-vault section
const ANGULAR_STEPS = 20;
const RADIAL_STEPS = 24;
const JOINT_GAP = 0.0018;

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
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
    // Each radial passage has a shallow circular-segment intrados across
    // its transverse bay width. That profile is carried continuously along
    // the radial span between the annular walls (the vault axis is radial).
    // Use the local ellipse tangent radius so the chord/rise remain coherent
    // as the passage crosses the two concentric wall rings.
    const rx = inner.rx + (outer.rx - inner.rx) * t;
    const ry = inner.ry + (outer.ry - inner.ry) * t;
    // Derive the bay chord from the actual elliptical edge points at this
    // radial station. A circular/tangent-radius approximation accumulates
    // a visible height and bearing mismatch on the east/west ellipse flanks.
    const edgeA = ellipsePoint(rx, ry, a0, 0);
    const edgeB = ellipsePoint(rx, ry, a1, 0);
    const chord = Math.max(0.001, edgeA.distanceTo(edgeB));
    const halfChord = chord * 0.5;
    const circleRadius = (chord * chord) / (8 * WEB_RISE) + WEB_RISE * 0.5;
    const x = (u - 0.5) * chord;
    const edgeY = Math.sqrt(Math.max(0, circleRadius * circleRadius - halfChord * halfChord));
    const profileY = Math.sqrt(Math.max(0, circleRadius * circleRadius - x * x)) - edgeY;
    // Both springing edges meet the wall-pier spring line; the intrados
    // reaches the matching arcade-arch crown at the centre of the bay.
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
  // Match the surrounding tufa masonry rather than using the dark generic
  // concrete material; the vault should read as an integrated stone structure.
  const webMaterial = materials.tufa.clone();
  webMaterial.color.lerp(materials.pale.color, 0.10);
  webMaterial.side = THREE.DoubleSide;
  webMaterial.roughness = 0.98;

  // Wall openings are centred on integer bay axes (bay * 4.5°), not
  // between them. Centre every vault panel on that same axis so its bearing
  // edges and transverse crown register directly with the inner, middle and
  // outer wall arches.
  const entranceBaySet = new Set();
  for (const axis of DOORWAY_AXES) {
    const centreBay = Math.round(axis / WALL_BAY_ANGLE) % WALL_REGISTER.bays;
    for (const offset of [-1, 0, 1]) {
      entranceBaySet.add((centreBay + offset + WALL_REGISTER.bays) % WALL_REGISTER.bays);
    }
  }

  let panelCount = 0;
  let passageBayCount = 0;
  for (const span of spans) {
    for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
      const centre = bay * WALL_BAY_ANGLE;
      const a0 = centre - WALL_BAY_ANGLE * 0.5 + JOINT_GAP;
      const a1 = centre + WALL_BAY_ANGLE * 0.5 - JOINT_GAP;
      if (isInSouthernLossSector(centre)) continue;

      // Keep the same three-bay clear throat as the cardinal doorway arches
      // on all three receiving walls; never let a shell cross a stair passage.
      if (entranceBaySet.has(bay)) {
        passageBayCount++;
        continue;
      }

      const geometry = createVaultWebGeometry(span.inner, span.outer, a0, a1);
      const web = new THREE.Mesh(geometry, webMaterial);
      web.name = "First storey | " + span.label + " | radial vault web | bay " + (bay + 1);
      web.castShadow = true;
      web.receiveShadow = true;
      web.userData = {
        construction: "continuous radial barrel-vault shell with a full-height circular-segment transverse intrados matching the arcade arch profile",
        span: span.label,
        bay: bay + 1,
        innerBearing: { rx: span.inner.rx, ry: span.inner.ry },
        outerBearing: { rx: span.outer.rx, ry: span.outer.ry },
        springY: SPRING_Y,
        wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
        crownRise: WEB_RISE,
        shellThickness: WEB_THICKNESS
      };
      group.add(web);
      panelCount++;
    }
  }

  group.userData = {
    construction: "radial barrel-vault shells springing from the wall-pier imposts and rising to the matching arcade-arch crowns between the inner receiving wall, middle arcade and outer façade; no standalone arch frames or tunnel shells",
    storey: 1,
    springY: SPRING_Y,
    wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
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
