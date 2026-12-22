import * as THREE from "three";
import { WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreyCardinalEntranceArchProfile } from "./inner-wall-foundation.js";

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
// The vault imports the exact three-bay entrance profile from the wall
// builder. The doorway, shell edge and archivolts therefore share one curve.
const SPRING_Y = 1.0 + 4.26;
const WEB_THICKNESS = 0.55; // extrados depth from the documented radial-vault section
const ANGULAR_STEPS = 144;
const RADIAL_STEPS = 96;

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function createCrossVaultGeometry(innerFace, outerFace, axis, innerArch, outerArch) {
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

  // makeOpenArchPanel() defines its doorway intrados as an elliptical
  // half-arch: y = rise * sqrt(1 - (x / halfWidth)^2). Use that exact
  // profile at both wall bearings rather than the old shallow circular arc.
  const innerWidth = innerArch.openingWidth;
  const outerWidth = outerArch.openingWidth;
  const innerRise = innerArch.rise;
  const outerRise = outerArch.rise;
  const ellipticalRise = (position, span, rise) => {
    const normalized = (position - 0.5) * 2;
    return rise * Math.sqrt(Math.max(0, 1 - normalized * normalized));
  };
  // The longitudinal barrel uses the same arch aspect ratio as the doorway
  // and spans only the clear radial distance between the wall faces.
  const meanWidth = (innerWidth + outerWidth) * 0.5;
  const meanRise = (innerRise + outerRise) * 0.5;
  const longitudinalRise = passageLength * meanRise / meanWidth;

  // Two orthogonal elliptical barrels define the vault. Their upper envelope
  // creates four concave webs; the equality curve is the diagonal groin.
  // The transverse barrel exactly follows each wall doorway at its bearing edge.
  const surfacePoint = (u, t) => {
    const width = THREE.MathUtils.lerp(innerWidth, outerWidth, t);
    const rise = THREE.MathUtils.lerp(innerRise, outerRise, t);
    const acrossWidth = ellipticalRise(u, width, rise);
    const alongLength = ellipticalRise(t, passageLength, longitudinalRise);
    const centre = innerCentre.clone().addScaledVector(radialVector, passageLength * t);
    centre.addScaledVector(tangentVector, (u - 0.5) * width);
    centre.y = SPRING_Y + Math.max(acrossWidth, alongLength);
    return centre;
  };
  // The extrados is a true offset of the complete intrados, not a second
  // shallow roof laid over it. A stable edge blend keeps the bearing ends
  // square while the interior retains the shell's normal masonry thickness.
  const surfaceNormal = (u, t) => {
    const du = surfacePoint(Math.min(1, u + 0.001), t)
      .sub(surfacePoint(Math.max(0, u - 0.001), t));
    const dt = surfacePoint(u, Math.min(1, t + 0.001))
      .sub(surfacePoint(u, Math.max(0, t - 0.001)));
    let normal = du.cross(dt).normalize();
    if (!Number.isFinite(normal.y) || normal.lengthSq() < 1e-8) normal = new THREE.Vector3(0, 1, 0);
    if (normal.y < 0) normal.negate();
    const edgeDistance = Math.min(u, 1 - u, t, 1 - t);
    const blend = THREE.MathUtils.smoothstep(edgeDistance, 0, 0.08);
    return normal.lerp(new THREE.Vector3(0, 1, 0), 1 - blend).normalize();
  };
  const extradosPoint = (u, t) =>
    surfacePoint(u, t).addScaledVector(surfaceNormal(u, t), WEB_THICKNESS);

  // Shallow recessed joints give the exposed intrados the scale of real
  // Roman masonry blocks without adding any raised trim, ribs, or pipes.
  // Courses run across the vault; vertical joints are staggered every course.
  const intradosPoint = (u, t) => {
    const point = surfacePoint(u, t);
    const normal = surfaceNormal(u, t);
    const courseCount = 8;
    const blocksPerCourse = 12;
    const coursePosition = t * courseCount;
    const courseFraction = coursePosition - Math.floor(coursePosition);
    const courseDistance = Math.min(courseFraction, 1 - courseFraction) / courseCount;
    const courseGroove = Math.exp(-Math.pow(courseDistance / 0.008, 2));
    const courseIndex = Math.floor(coursePosition);
    const stagger = courseIndex % 2 ? 0.5 : 0;
    const blockPosition = u * blocksPerCourse + stagger;
    const blockFraction = blockPosition - Math.floor(blockPosition);
    const blockDistance = Math.min(blockFraction, 1 - blockFraction) / blocksPerCourse;
    const blockGroove = Math.exp(-Math.pow(blockDistance / 0.009, 2));
    // Keep the masonry joints away from the doorway junctions. They
    // fade completely into the arch bearing line so the removed perimeter
    // pipes cannot leave a recessed seam or daylight slit at either jamb.
    const edgeDistance = Math.min(u, 1 - u, t, 1 - t);
    const edgeBlend = THREE.MathUtils.smoothstep(edgeDistance, 0, 0.055);
    const jointDepth = 0.032 * Math.max(courseGroove, blockGroove) * edgeBlend;
    return point.addScaledVector(normal, -jointDepth);
  };

  for (let layer = 0; layer < 2; layer++) {
    for (let uIndex = 0; uIndex <= ANGULAR_STEPS; uIndex++) {
      const u = uIndex / ANGULAR_STEPS;
      for (let tIndex = 0; tIndex <= RADIAL_STEPS; tIndex++) {
        const t = tIndex / RADIAL_STEPS;
        const point = layer === 0 ? intradosPoint(u, t) : extradosPoint(u, t);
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

  // A shallow masonry upstand fills the space above the extrados to the
  // first-storey wall datum. Its top is level with the wall crown course;
  // its underside follows the vault, so the cross-vault remains curved below.
  const WALL_TOP_Y = 13.0; // PANEL_BOTTOM (1.0 m) + first-storey height (12.0 m)
  const infillVertices = [];
  const infillIndices = [];
  const infillLayerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  for (let uIndex = 0; uIndex <= ANGULAR_STEPS; uIndex++) {
    const u = uIndex / ANGULAR_STEPS;
    for (let tIndex = 0; tIndex <= RADIAL_STEPS; tIndex++) {
      const t = tIndex / RADIAL_STEPS;
      const lower = extradosPoint(u, t);
      infillVertices.push(lower.x, lower.y, lower.z);
    }
  }
  for (let uIndex = 0; uIndex <= ANGULAR_STEPS; uIndex++) {
    const u = uIndex / ANGULAR_STEPS;
    for (let tIndex = 0; tIndex <= RADIAL_STEPS; tIndex++) {
      const t = tIndex / RADIAL_STEPS;
      const upper = surfacePoint(u, t);
      upper.y = WALL_TOP_Y;
      infillVertices.push(upper.x, upper.y, upper.z);
    }
  }
  const infillIndex = (layer, u, t) =>
    layer * infillLayerSize + u * (RADIAL_STEPS + 1) + t;
  // The upper layer is the flat, level masonry finish. The lower layer is
  // intentionally omitted: it is already the continuous extrados of the
  // vault shell, avoiding coincident faces and z-fighting.
  for (let u = 0; u < ANGULAR_STEPS; u++) {
    for (let t = 0; t < RADIAL_STEPS; t++) {
      const a = infillIndex(1, u, t);
      const b = infillIndex(1, u + 1, t);
      const c = infillIndex(1, u + 1, t + 1);
      const d = infillIndex(1, u, t + 1);
      infillIndices.push(a, b, c, a, c, d);
    }
  }
  // Close the four exposed perimeter faces from the curved extrados up to
  // the flat wall-level top. These edges key into the two wall bearing zones.
  for (let u = 0; u < ANGULAR_STEPS; u++) {
    infillIndices.push(
      infillIndex(0, u, 0), infillIndex(1, u, 0), infillIndex(1, u + 1, 0),
      infillIndex(0, u, 0), infillIndex(1, u + 1, 0), infillIndex(0, u + 1, 0),
      infillIndex(0, u + 1, RADIAL_STEPS), infillIndex(1, u + 1, RADIAL_STEPS),
      infillIndex(1, u, RADIAL_STEPS),
      infillIndex(0, u + 1, RADIAL_STEPS), infillIndex(1, u, RADIAL_STEPS),
      infillIndex(0, u, RADIAL_STEPS)
    );
  }
  for (let t = 0; t < RADIAL_STEPS; t++) {
    infillIndices.push(
      infillIndex(0, 0, t + 1), infillIndex(1, 0, t + 1), infillIndex(1, 0, t),
      infillIndex(0, 0, t + 1), infillIndex(1, 0, t), infillIndex(0, 0, t),
      infillIndex(0, ANGULAR_STEPS, t), infillIndex(1, ANGULAR_STEPS, t),
      infillIndex(1, ANGULAR_STEPS, t + 1),
      infillIndex(0, ANGULAR_STEPS, t), infillIndex(1, ANGULAR_STEPS, t + 1),
      infillIndex(0, ANGULAR_STEPS, t + 1)
    );
  }
  const topInfillGeometry = new THREE.BufferGeometry();
  topInfillGeometry.setAttribute("position", new THREE.Float32BufferAttribute(infillVertices, 3));
  topInfillGeometry.setIndex(infillIndices);
  topInfillGeometry.computeVertexNormals();
  topInfillGeometry.computeBoundingSphere();

  return { geometry, topInfillGeometry, longitudinalRise };
}

export function buildFirstStoreyRadialVaultWebs(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "First storey | single middle-to-outer north passage groin cross-vault";
  // This group is parented directly to the Structure layer rather than to
  // outerFacade, so apply the same half-turn explicitly. The 270-degree
  // source axis consequently lands on the walls' north-facing (+Z) side.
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

  // Exactly one vault is built: the northern cardinal passage in the
  // middle-to-outer span. No other passage or inner-to-middle span receives
  // a vault. The parent is the Structure layer (not outerFacade), so this
  // group's half-turn aligns it with the two wall rings without double-rotation.
  const MASTER_AXIS = Math.PI * 1.5;
  const MASTER_SPAN_INDEX = 1;
  const masterSpan = spans[MASTER_SPAN_INDEX];
  const innerArch = getFirstStoreyCardinalEntranceArchProfile(
    rings[1].rx, rings[1].ry, MASTER_AXIS, { continuousBearingCourse: true }
  );
  const outerArch = getFirstStoreyCardinalEntranceArchProfile(
    rings[2].rx, rings[2].ry, MASTER_AXIS, { continuousBearingCourse: true }
  );
  const { geometry, topInfillGeometry, longitudinalRise } = createCrossVaultGeometry(
    masterSpan.inner, masterSpan.outer, MASTER_AXIS, innerArch, outerArch
  );
  const masterVault = new THREE.Mesh(geometry, webMaterial);
  masterVault.name = "First storey | middle-to-outer | north stair passage | groin cross-vault shell";
  masterVault.castShadow = true;
  masterVault.receiveShadow = true;
  group.add(masterVault);

  const topInfill = new THREE.Mesh(topInfillGeometry, webMaterial);
  topInfill.name = "First storey | middle-to-outer north cross-vault | solid masonry infill to level wall top";
  topInfill.castShadow = true;
  topInfill.receiveShadow = true;
  group.add(topInfill);

  // The exposed intrados has shallow staggered recessed masonry joints.
  // They fade to zero at the arch-bearing edges, leaving continuous solid
  // stone contact with both doorway profiles and no raised pipes or trim.

  masterVault.userData = {
    construction: "single continuous shell with shallow staggered intrados joints that fade flush at doorway bearings; solid arch-edge contact with no raised pipes or trim",
    span: masterSpan.label,
    passageType: "stair",
    passageAxisRadians: MASTER_AXIS,
    passageWidthBays: 3,
    doorwayOpeningWidths: { middle: innerArch.openingWidth, outer: outerArch.openingWidth },
    doorwayArchRises: { middle: innerArch.rise, outer: outerArch.rise },
    innerBearing: { rx: masterSpan.inner.rx, ry: masterSpan.inner.ry },
    outerBearing: { rx: masterSpan.outer.rx, ry: masterSpan.outer.ry },
    springY: SPRING_Y,
    wallArchCrownY: SPRING_Y + Math.max(innerArch.rise, outerArch.rise),
    crownRise: longitudinalRise,
    vaultType: "single smooth groin cross-vault without raised ribs, pipes, or archivolts",
    doorwayClearance: "one northern three-bay stair passage; no secondary passage vaults",
    shellThickness: WEB_THICKNESS,
    flatMasonryTopY: 13.0,
    topInfill: "solid masonry above the curved extrados, level with the first-storey wall crown",
    groinArrisCount: 0,
    extradosGroinArrisCount: 0,
    perimeterArchivoltCount: 0,
    perimeterBearingTreatment: "continuous flush masonry return at arch bearings; joints fade to zero at all shell edges; no raised pipe or trim",
    intradosMasonryJointCount: 8 * 12,
    extradosMasonryJointCount: 0,
    extradosBearingCount: 0,
    surfaceSegments: { across: ANGULAR_STEPS, radial: RADIAL_STEPS },
    prototype: false
  };
  const panelCount = 1;
  const passageCount = 1;
  const stairPassageCount = 1;
  const smallPassageCount = 0;

  group.userData = {
    construction: "exactly one detailed groin cross-vault between the middle and outer walls; every other corridor and passage remains open overhead",
    storey: 1,
    springY: SPRING_Y,
    wallArchCrownY: SPRING_Y + Math.max(innerArch.rise, outerArch.rise),
    crownRise: longitudinalRise,
    shellThickness: WEB_THICKNESS,
    passageClearLength: PASSAGE_CLEAR_LENGTH,
    passageAxes: [MASTER_AXIS],
    stairPassageCount,
    smallPassageCount,
    openSouthernRuin: true,
    panelCount,
    passageCount,
    passageBayWidth: 3,
    secondaryPassageAxes: SMALL_PASSAGE_AXES,
    masterPrototypeOnly: false,
    masterSpan: masterSpan.label,
    vaultType: "groin cross vault",
    doorwayOpeningsKeptClear: true,
    spans: spans.map(span => span.label)
  };
  return group;
}
