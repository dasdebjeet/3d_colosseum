import * as THREE from "three";
import { WALL_REGISTER, isInSouthernLossSector, DOORWAY_AXES, WALL_BAY_ANGLE } from "./wall-geometry-register.js";

// First-storey groin/cross vaults over the clear passages between the three independent wall rings.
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
const ANGULAR_STEPS = 72;
const RADIAL_STEPS = 48;
const JOINT_GAP = 0.00012; // 2–3 mm construction clearance at the passage crown edges

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function createCrossVaultGeometry(innerFace, outerFace, a0, a1) {
  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);

  // Construct the intrados from two perpendicular circular barrel profiles:
  // one spans the tangential passage width, the other spans its radial length.
  // Their upper envelope gives the four concave webs and the diagonal groin
  // arrises, while retaining an arch along every one of the four perimeter edges.
  // This is the key distinction from a single barrel roof or a flat end cap.
  const surfacePoint = (u, t) => {
    const angle = a0 + (a1 - a0) * u;
    const rx = innerFace.rx + (outerFace.rx - innerFace.rx) * t;
    const ry = innerFace.ry + (outerFace.ry - innerFace.ry) * t;
    const point = ellipsePoint(rx, ry, angle, SPRING_Y);

    const tangentA = ellipsePoint(rx, ry, a0, 0);
    const tangentB = ellipsePoint(rx, ry, a1, 0);
    const width = Math.max(0.001, tangentA.distanceTo(tangentB));
    const radialA = ellipsePoint(innerFace.rx, innerFace.ry, angle, 0);
    const radialB = ellipsePoint(outerFace.rx, outerFace.ry, angle, 0);
    const length = Math.max(0.001, radialA.distanceTo(radialB));

    const circularRise = (position, span) => {
      const half = span * 0.5;
      const radius = span * span / (8 * WEB_RISE) + WEB_RISE * 0.5;
      const x = (position - 0.5) * span;
      const edgeY = Math.sqrt(Math.max(0, radius * radius - half * half));
      return Math.sqrt(Math.max(0, radius * radius - x * x)) - edgeY;
    };

    const acrossWidth = circularRise(u, width);
    const alongLength = circularRise(t, length);
    // The vault surface follows whichever orthogonal barrel profile is higher.
    // The equality locus is the diagonal groin; the four perimeter edges remain
    // semicircular arches at the wall faces, so the doorway crowns stay clear.
    point.y = SPRING_Y + Math.max(acrossWidth, alongLength);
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
  group.name = "First storey | cross vaults above clear passages between inner, middle and outer walls";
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
    { inner: { rx: rings[0].rx + WALL_HALF_DEPTH, ry: rings[0].ry + WALL_HALF_DEPTH },
      outer: { rx: rings[1].rx - WALL_HALF_DEPTH, ry: rings[1].ry - WALL_HALF_DEPTH }, label: "Inner wall to middle wall" },
    { inner: { rx: rings[1].rx + WALL_HALF_DEPTH, ry: rings[1].ry + WALL_HALF_DEPTH },
      outer: { rx: rings[2].rx - WALL_HALF_DEPTH, ry: rings[2].ry - WALL_HALF_DEPTH }, label: "Middle wall to outer wall" }
  ];
  // Match the surrounding tufa masonry rather than using the dark generic
  // concrete material; the vault should read as an integrated stone structure.
  const webMaterial = materials.tufa.clone();
  webMaterial.color.lerp(materials.pale.color, 0.10);
  webMaterial.side = THREE.DoubleSide;
  webMaterial.roughness = 0.98;

  // Each cardinal passage is a single three-bay opening through all wall
  // rings. Build one continuous groin vault across the full rectangular throat,
  // rather than a barrel tunnel or three narrow parallel strips. The wall and
  // annular-vault builders use the same bay-centred axes.
  const passageHalfAngle = WALL_BAY_ANGLE * 1.5;
  let panelCount = 0;
  let passageCount = 0;
  for (const span of spans) {
    for (const axis of DOORWAY_AXES) {
      // The southern loss sector remains open; no vault is fabricated across
      // the collapsed south-western/southern infrastructure.
      if (isInSouthernLossSector(axis)) continue;

      const a0 = axis - passageHalfAngle + JOINT_GAP;
      const a1 = axis + passageHalfAngle - JOINT_GAP;
      const geometry = createCrossVaultGeometry(span.inner, span.outer, a0, a1);
      const web = new THREE.Mesh(geometry, webMaterial);
      web.name = "First storey | " + span.label + " | three-bay groin cross vault";
      web.castShadow = true;
      web.receiveShadow = true;
      web.userData = {
        construction: "two perpendicular circular barrel-vault profiles intersect to form four concave webs and diagonal groin arrises; all four perimeter edges remain arched and the shell stays above the clear doorway openings",
        span: span.label,
        passageAxisRadians: axis,
        passageWidthBays: 3,
        passageAngularWidthDegrees: 13.5,
        innerBearing: { rx: span.inner.rx, ry: span.inner.ry },
        outerBearing: { rx: span.outer.rx, ry: span.outer.ry },
        springY: SPRING_Y,
        wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
        crownRise: WEB_RISE,
        vaultType: "groin cross vault",
        doorwayClearance: "all four perimeter arches remain open; no web or rib descends into the doorway apertures",
        shellThickness: WEB_THICKNESS
      };
      group.add(web);
      panelCount++;
      passageCount++;
    }
  }

  group.userData = {
    construction: "one true groin cross-vault above each surviving three-bay passage throat, formed by two perpendicular barrel profiles; four concave webs meet along diagonal groin arrises and the perimeter arch openings remain clear",
    storey: 1,
    springY: SPRING_Y,
    wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
    crownRise: WEB_RISE,
    shellThickness: WEB_THICKNESS,
    passageClearLength: PASSAGE_CLEAR_LENGTH,
    passageAxes: DOORWAY_AXES,
    openSouthernRuin: true,
    panelCount,
    passageCount,
    passageBayWidth: 3,
    vaultType: "groin cross vault",
    doorwayOpeningsKeptClear: true,
    spans: spans.map(span => span.label)
  };
  return group;
}
