import * as THREE from "three";
import { WALL_REGISTER, isInSouthernLossSector, DOORWAY_AXES, WALL_BAY_ANGLE } from "./wall-geometry-register.js";

// Secondary small vomitoria are cut through the annular bearing rings at these
// same two axes. Keep this register aligned with SMALL_VOMITORIA_ANGLES in
// inner-structure.js; unlike the four cardinal stair portals, these are narrow passages.
const SMALL_PASSAGE_AXES = Object.freeze([0.62, 2.50]);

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

function createCrossVaultGeometry(innerFace, outerFace, axis, a0, a1) {
  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);

  // Work in the passage's own rectangular plan, not in a curved annular
  // sector. The bay opening is measured on each wall face, while the radial
  // axis joins the two facing wall surfaces at the cardinal passage centre.
  const innerCentre = ellipsePoint(innerFace.rx, innerFace.ry, axis, 0);
  const outerCentre = ellipsePoint(outerFace.rx, outerFace.ry, axis, 0);
  const radialVector = outerCentre.clone().sub(innerCentre);
  const passageLength = radialVector.length();
  radialVector.normalize();
  // Use the ellipse tangent at the inner face, then make it exactly
  // perpendicular to the passage centreline. This matters at the oblique
  // secondary vomitoria; the cardinal passages are naturally orthogonal.
  const tangentVector = new THREE.Vector3(
    -innerFace.rx * Math.sin(axis), 0, innerFace.ry * Math.cos(axis)
  ).normalize();
  tangentVector.addScaledVector(radialVector, -tangentVector.dot(radialVector)).normalize();

  const chordWidth = face => ellipsePoint(face.rx, face.ry, a0, 0)
    .distanceTo(ellipsePoint(face.rx, face.ry, a1, 0));
  const innerWidth = chordWidth(innerFace);
  const outerWidth = chordWidth(outerFace);

  const circularRise = (position, span) => {
    const half = span * 0.5;
    const radius = span * span / (8 * WEB_RISE) + WEB_RISE * 0.5;
    const x = (position - 0.5) * span;
    const edgeY = Math.sqrt(Math.max(0, radius * radius - half * half));
    return Math.sqrt(Math.max(0, radius * radius - x * x)) - edgeY;
  };

  // Two orthogonal circular barrels define the vault. Their upper envelope
  // creates four concave webs; the equality curve is the diagonal groin.
  // Unlike an annular-sector roof, this gives a real rectangular cross-vault
  // between the wall faces, with a full arch profile at every perimeter edge.
  const surfacePoint = (u, t) => {
    const width = THREE.MathUtils.lerp(innerWidth, outerWidth, t);
    const acrossWidth = circularRise(u, width);
    const alongLength = circularRise(t, passageLength);
    const centre = innerCentre.clone().addScaledVector(radialVector, passageLength * t);
    centre.addScaledVector(tangentVector, (u - 0.5) * width);
    centre.y = SPRING_Y + Math.max(acrossWidth, alongLength);
    return centre;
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

  // Cardinal stair portals use the shared three-bay opening. The two smaller
  // vomitoria use the same axes as the cuts in the annular bearing walls, but
  // retain their narrower clear width. Both types receive a true groin vault
  // over each of the two inter-wall passage spans.
  const passageSpecs = [
    ...DOORWAY_AXES.map(axis => ({ axis, type: "stair", halfAngle: WALL_BAY_ANGLE * 1.5, widthBays: 3 })),
    ...SMALL_PASSAGE_AXES.map(axis => ({ axis, type: "small-vomitorium", halfAngle: null, widthBays: 1 }))
  ];
  let panelCount = 0;
  let passageCount = 0;
  let stairPassageCount = 0;
  let smallPassageCount = 0;
  for (const span of spans) {
    for (const passage of passageSpecs) {
      const { axis, type } = passage;
      // Keep the southern ruin open for the cardinal portals. The two
      // secondary vomitoria are explicitly registered openings in the
      // surviving inner bearing arcades and must remain connected.
      if (type === "stair" && isInSouthernLossSector(axis)) continue;

      const halfAngle = passage.halfAngle ?? Math.asin(Math.min(
        0.99, 3.10 / Math.hypot(span.inner.rx * Math.sin(axis), span.inner.ry * Math.cos(axis))
      ));
      const a0 = axis - halfAngle + JOINT_GAP;
      const a1 = axis + halfAngle - JOINT_GAP;
      const geometry = createCrossVaultGeometry(span.inner, span.outer, axis, a0, a1);
      const web = new THREE.Mesh(geometry, webMaterial);
      web.name = "First storey | " + span.label + " | " + (type === "stair" ? "three-bay stair" : "small vomitorium") + " groin cross vault";
      web.castShadow = true;
      web.receiveShadow = true;
      web.userData = {
        construction: "two perpendicular circular barrel-vault profiles intersect to form four concave webs and diagonal groin arrises; the perimeter arches align with the matching wall passage openings",
        span: span.label,
        passageType: type,
        passageAxisRadians: axis,
        passageWidthBays: passage.widthBays,
        passageAngularWidthDegrees: THREE.MathUtils.radToDeg(a1 - a0),
        innerBearing: { rx: span.inner.rx, ry: span.inner.ry },
        outerBearing: { rx: span.outer.rx, ry: span.outer.ry },
        springY: SPRING_Y,
        wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
        crownRise: WEB_RISE,
        vaultType: "groin cross vault",
        doorwayClearance: "all four perimeter arches remain clear and align with the corresponding annular-wall opening",
        shellThickness: WEB_THICKNESS
      };
      group.add(web);
      panelCount++;
      passageCount++;
      if (type === "stair") stairPassageCount++;
      else smallPassageCount++;
    }
  }

  group.userData = {
    construction: "groin cross-vaults over both the four cardinal stair passages and the two secondary small-vomitorium passages; each vault is formed by two perpendicular barrel profiles with four concave webs and diagonal groin arrises",
    storey: 1,
    springY: SPRING_Y,
    wallArchCrownY: WALL_ARCH_SPRING_Y + WALL_ARCH_RISE,
    crownRise: WEB_RISE,
    shellThickness: WEB_THICKNESS,
    passageClearLength: PASSAGE_CLEAR_LENGTH,
    passageAxes: [...DOORWAY_AXES, ...SMALL_PASSAGE_AXES],
    stairPassageCount,
    smallPassageCount,
    openSouthernRuin: true,
    panelCount,
    passageCount,
    passageBayWidth: 3,
    secondaryPassageAxes: SMALL_PASSAGE_AXES,
    vaultType: "groin cross vault",
    doorwayOpeningsKeptClear: true,
    spans: spans.map(span => span.label)
  };
  return group;
}
