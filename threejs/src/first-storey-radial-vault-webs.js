import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreyCardinalEntranceArchProfile, getFirstStoreySmallPassageArchProfile, createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// The wall assemblies and this vault group both apply a 180-degree parent
// rotation to place their source geometry on the complete north side. Their
// LOCAL axes must therefore be identical; adding another half-turn here
// placed the small vaults on the opposite side of the wall openings.
// The surviving first-storey wall arc runs from source 165° through 375°.
// Every regular one-bay doorway on that northern arc receives a small vault.
// The three cardinal stair portals occupy three bays each and are handled by
// the larger doorway-vault template below.
const NORTHERN_ARC_START = THREE.MathUtils.degToRad(156);
const NORTHERN_ARC_END = THREE.MathUtils.degToRad(384);
const STAIR_AXES = Object.freeze([
  Math.PI * 0.5,
  Math.PI,
  Math.PI * 1.5,
  Math.PI * 2
]);
const SMALL_PASSAGE_AXES = Object.freeze(
  Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
    .filter(axis => {
      const arcAxis = axis < NORTHERN_ARC_START ? axis + Math.PI * 2 : axis;
      if (arcAxis < NORTHERN_ARC_START - 1e-6 || arcAxis > NORTHERN_ARC_END + 1e-6) return false;
      return !STAIR_AXES.some(stairAxis => {
        const delta = Math.atan2(Math.sin(axis - stairAxis), Math.cos(axis - stairAxis));
        return Math.abs(delta) <= WALL_BAY_ANGLE * 1.5 + 1e-6;
      });
    })
);

// Capture routing: changes in this builder must run the focused cross-vault preview set.
// First-storey groin/cross vaults over the clear passages between the three independent wall rings.
// These are continuous shell panels, not freestanding arch frames or tunnel props.
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
// Adjacent wall centrelines are 9.0 m apart; subtract both 1.4 m wall
// half-depths to report the actual clear radial passage width.
const PASSAGE_CLEAR_LENGTH = 9.0 - WALL_REGISTER.wallDepth;
// The vault imports the exact three-bay entrance profile from the wall
// builder. The doorway, shell edge and archivolts therefore share one curve.
const WEB_THICKNESS = 0.55; // extrados depth from the documented radial-vault section
// Carry each vault bearing 0.16 m inward from the corridor-facing wall face.
// The shell therefore keys into the wall panel and its full-depth archivolt.
const BEARING_OVERLAP = 0.16;
const ANGULAR_STEPS = 144;
const RADIAL_STEPS = 96;

function ellipsePoint(rx, ry, angle, y, normalOffset = 0) {
  const point = new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
  if (normalOffset !== 0) {
    const normal = new THREE.Vector3(
      Math.cos(angle) / rx, 0, Math.sin(angle) / ry
    ).normalize();
    point.addScaledVector(normal, normalOffset);
  }
  return point;
}

function createCrossVaultGeometry(innerFace, outerFace, axis, innerArch, outerArch, openingBayCount, resolution = 1) {
  const angularSteps = Math.max(24, Math.round(ANGULAR_STEPS * resolution));
  const radialSteps = Math.max(24, Math.round(RADIAL_STEPS * resolution));
  const vertices = [];
  const indices = [];
  const layerSize = (angularSteps + 1) * (radialSteps + 1);

  // Work in the passage's own rectangular plan, not in a curved annular
  // sector. The bay opening is measured on each wall face, while the radial
  // axis joins the two facing wall surfaces at the cardinal passage centre.
  // Wall openings are extruded from their centreline tangent planes along
  // the ellipse normal. Do not approximate those bearing faces by changing
  // rx/ry: that moves the end cross-section sideways and leaves the vault
  // narrower than the actual arch at oblique passage angles.
  const innerCentre = ellipsePoint(innerFace.rx, innerFace.ry, axis, 0, innerFace.normalOffset);
  const outerCentre = ellipsePoint(outerFace.rx, outerFace.ry, axis, 0, outerFace.normalOffset);
  // The receiving doorway panels are bent around the elliptical wall, not
  // left as flat tangent planes. Map every vault bearing vertex through the
  // same angle = axis + localX / tangentRadius construction used by
  // makeOpenArchPanel(followEllipse=true). This makes the vault's arch edge
  // coincide with the actual curved doorway intrados in both elevation and
  // plan, including the oblique east/west entrances.
  const pointOnVaultPlan = (u, t) => {
    const rx = THREE.MathUtils.lerp(innerFace.rx, outerFace.rx, t);
    const ry = THREE.MathUtils.lerp(innerFace.ry, outerFace.ry, t);
    const normalOffset = THREE.MathUtils.lerp(innerFace.normalOffset, outerFace.normalOffset, t);
    const tangentRadius = Math.hypot(rx * Math.sin(axis), ry * Math.cos(axis));
    const doorwayWidth = THREE.MathUtils.lerp(innerWidth, outerWidth, t);
    // Work in angular coordinates so neighbouring modules share the exact
    // same left/right boundary on the elliptical plan. A tangent-distance
    // approximation (width / tangentRadius) varies slightly from bay to bay
    // on the ellipse and leaves visible daylight slits in top view.
    // Preserve each doorway's exact bearing width, then flare to an identical
    // angular bay pitch at corridor mid-span.
    const doorwayHalfAngle = doorwayWidth / (2 * tangentRadius);
    const moduleHalfAngle = WALL_BAY_ANGLE * openingBayCount * 0.5;
    // Carry the vault and its upper masonry across the complete bay pitch
    // from wall to wall. The former doorway-width bearing left the wall-pier
    // shoulders uncovered on both sides. These lateral extensions terminate
    // on pier centre-lines, so adjacent vault modules meet exactly without
    // a gap or overlap.
    const halfAngle = moduleHalfAngle;
    const angleAt = axis + (u - 0.5) * 2 * halfAngle;
    const point = ellipsePoint(rx, ry, angleAt, 0, normalOffset);
    return { point, width: 2 * halfAngle * tangentRadius };
  };

  // makeOpenArchPanel() defines its doorway intrados as this exact elliptical
  // half-arch. At t=0 and t=1 the cross-vault uses the corresponding receiving
  // wall's own opening width, spring datum and rise without approximation.
  const innerWidth = innerArch.openingWidth;
  const outerWidth = outerArch.openingWidth;
  const innerRise = innerArch.rise;
  const outerRise = outerArch.rise;
  const springY = innerArch.springY;
  // The wall doorway intrados is authored as 28 straight arch segments in
  // makeOpenArchPanel(). Reproduce that same piecewise-linear curve at both
  // vault bearings instead of a smooth ellipse, eliminating hairline seams.
  const doorwayArchRise = (position, rise) => {
    const normalizedX = THREE.MathUtils.clamp(position * 2 - 1, -1, 1);
    const theta = Math.acos(normalizedX);
    const segmentAngle = Math.PI / 28;
    const segment = Math.min(27, Math.floor(theta / segmentAngle));
    // ExtrudeGeometry joins the doorway arch samples with straight chords.
    // Interpolate by local X (not by angle) to reproduce those same chords.
    const xA = Math.cos(segment * segmentAngle);
    const xB = Math.cos((segment + 1) * segmentAngle);
    const fraction = THREE.MathUtils.clamp((xA - normalizedX) / (xA - xB), 0, 1);
    return rise * THREE.MathUtils.lerp(
      Math.sin(segment * segmentAngle),
      Math.sin((segment + 1) * segmentAngle),
      fraction
    );
  };
  const longitudinalArchRise = (position, rise) => {
    const normalized = (position - 0.5) * 2;
    return rise * Math.sqrt(Math.max(0, 1 - normalized * normalized));
  };
  const meanRise = (innerRise + outerRise) * 0.5;
  // Every module must share the same side-junction profile. The small
  // doorway template establishes the common 2.74 m longitudinal rise; using
  // it for the large stair vaults as well keeps their lateral edges flush
  // with the neighbouring one-bay vaults while their end arches stay exact.
  const longitudinalRise = Math.min(meanRise, 2.74);

  // Two orthogonal elliptical barrel profiles define the groin vault. The
  // across-width profile reproduces each doorway exactly at its bearing edge;
  // the longitudinal profile rises between the two walls. Their envelope
  // creates the four concave webs and diagonal groin lines.
  const surfacePoint = (u, t) => {
    const { point, width } = pointOnVaultPlan(u, t);
    const innerPoint = pointOnVaultPlan(u, 0).point;
    const outerPoint = pointOnVaultPlan(u, 1).point;
    const localPassageLength = innerPoint.distanceTo(outerPoint);
    const rise = THREE.MathUtils.lerp(innerRise, outerRise, t);
    const tangentRadius = Math.hypot(
      THREE.MathUtils.lerp(innerFace.rx, outerFace.rx, t) * Math.sin(axis),
      THREE.MathUtils.lerp(innerFace.ry, outerFace.ry, t) * Math.cos(axis)
    );
    const extendedHalfAngle = pointOnVaultPlan(u, t).width / (2 * tangentRadius);
    const originalDoorwayHalfAngle = THREE.MathUtils.lerp(innerWidth, outerWidth, t) /
      (2 * tangentRadius);
    // Evaluate the original doorway arch against its original chord width.
    // Outside that chord the profile stays on the spring line, extending the
    // arch shoulders sideways over the pier while preserving the exact
    // existing arch curvature, crown height and radius.
    const nominalPosition = 0.5 + (u - 0.5) * extendedHalfAngle / originalDoorwayHalfAngle;
    const acrossWidth = doorwayArchRise(nominalPosition, rise);
    const alongLength = longitudinalArchRise(t, longitudinalRise);
    point.y = springY + Math.max(acrossWidth, alongLength);
    return point;
  };
  // The extrados is a true offset of the complete intrados, not a second
  // shallow roof laid over it. A stable edge blend keeps the bearing ends
  // square while the interior retains the shell's normal masonry thickness.
  const surfaceNormal = (u, t) => {
    const du = surfacePoint(Math.min(1, u + 0.001), t)
      .sub(surfacePoint(Math.max(0, u - 0.001), t));
    const dt = surfacePoint(u, Math.min(1, t + 0.001))
      .sub(surfacePoint(u, Math.max(0, t - 0.001)));
    // Test the raw cross product before normalizing. At the four springing
    // corners the max-envelope surface has a degenerate derivative; normalizing
    // a near-zero vector first amplifies floating-point noise into sideways
    // extrados offsets, which appear as small spikes at the vault bearings.
    let normal = du.cross(dt);
    if (!Number.isFinite(normal.x) || !Number.isFinite(normal.y) ||
      !Number.isFinite(normal.z) || normal.lengthSq() < 1e-8) {
      normal.set(0, 1, 0);
    } else {
      normal.normalize();
    }
    if (normal.y < 0) normal.negate();
    const edgeDistance = Math.min(u, 1 - u, t, 1 - t);
    // Keep the shell's bearing perimeter square for longer, then blend
    // smoothly into the true surface normal away from the doorway edges.
    const blend = THREE.MathUtils.smoothstep(edgeDistance, 0, 0.12);
    return normal.lerp(new THREE.Vector3(0, 1, 0), 1 - blend).normalize();
  };
  // Keep the extrados directly above the intrados by the nominal web depth.
  // A normal offset across the max() groin envelope changes direction abruptly
  // where the two barrel profiles meet; that creates lateral ripples and small
  // spikes at the four bearing corners. The upper envelope is a height field,
  // so a vertical masonry-depth offset is stable and keeps the bearing outline
  // flush with the receiving arch jambs.
  const extradosPoint = (u, t) =>
    surfacePoint(u, t).add(new THREE.Vector3(0, WEB_THICKNESS, 0));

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
    for (let uIndex = 0; uIndex <= angularSteps; uIndex++) {
      const u = uIndex / angularSteps;
      for (let tIndex = 0; tIndex <= radialSteps; tIndex++) {
        const t = tIndex / radialSteps;
        const point = layer === 0 ? intradosPoint(u, t) : extradosPoint(u, t);
        vertices.push(point.x, point.y, point.z);
      }
    }
  }

  const index = (layer, u, t) =>
    layer * layerSize + u * (radialSteps + 1) + t;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let u = 0; u < angularSteps; u++) {
    for (let t = 0; t < radialSteps; t++) {
      quad(index(0, u, t), index(0, u + 1, t), index(0, u + 1, t + 1), index(0, u, t + 1));
      quad(index(1, u, t + 1), index(1, u + 1, t + 1), index(1, u + 1, t), index(1, u, t));
    }
  }
  for (let u = 0; u < angularSteps; u++) {
    quad(index(0, u, 0), index(1, u, 0), index(1, u + 1, 0), index(0, u + 1, 0));
    quad(index(0, u + 1, radialSteps), index(1, u + 1, radialSteps),
      index(1, u, radialSteps), index(0, u, radialSteps));
  }
  for (let t = 0; t < radialSteps; t++) {
    quad(index(0, 0, t + 1), index(1, 0, t + 1), index(1, 0, t), index(0, 0, t));
    quad(index(0, angularSteps, t), index(1, angularSteps, t),
      index(1, angularSteps, t + 1), index(0, angularSteps, t + 1));
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  // A shallow masonry upstand fills the space above the extrados to the
  // local wall-top datum for this storey. Its top is level with the wall
  // bearing course; the second-storey group's +12 m parent offset places
  // this same local datum at world Y=25 m without changing the vault profile.
  const WALL_TOP_Y = 13.0; // PANEL_BOTTOM (1.0 m) + one storey height (12.0 m)
  const infillVertices = [];
  const infillIndices = [];
  const infillLayerSize = (angularSteps + 1) * (radialSteps + 1);
  for (let uIndex = 0; uIndex <= angularSteps; uIndex++) {
    const u = uIndex / angularSteps;
    for (let tIndex = 0; tIndex <= radialSteps; tIndex++) {
      const t = tIndex / radialSteps;
      const lower = extradosPoint(u, t);
      infillVertices.push(lower.x, lower.y, lower.z);
    }
  }
  for (let uIndex = 0; uIndex <= angularSteps; uIndex++) {
    const u = uIndex / angularSteps;
    for (let tIndex = 0; tIndex <= radialSteps; tIndex++) {
      const t = tIndex / radialSteps;
      const upper = surfacePoint(u, t);
      // Keep the extrados covered by a continuous, level bearing crown.
      // Intrados masonry joints provide the visible block articulation;
      // cutting grooves into this load-bearing top creates false seams.
      upper.y = WALL_TOP_Y;
      infillVertices.push(upper.x, upper.y, upper.z);
    }
  }
  const infillIndex = (layer, u, t) =>
    layer * infillLayerSize + u * (radialSteps + 1) + t;
  // The upper layer is the flat, level masonry finish. The lower layer is
  // intentionally omitted: it is already the continuous extrados of the
  // vault shell, avoiding coincident faces and z-fighting.
  for (let u = 0; u < angularSteps; u++) {
    for (let t = 0; t < radialSteps; t++) {
      const a = infillIndex(1, u, t);
      const b = infillIndex(1, u + 1, t);
      const c = infillIndex(1, u + 1, t + 1);
      const d = infillIndex(1, u, t + 1);
      infillIndices.push(a, b, c, a, c, d);
    }
  }
  // Close the four exposed perimeter faces from the curved extrados up to
  // the flat wall-level top. These edges key into the two wall bearing zones.
  for (let u = 0; u < angularSteps; u++) {
    infillIndices.push(
      infillIndex(0, u, 0), infillIndex(1, u, 0), infillIndex(1, u + 1, 0),
      infillIndex(0, u, 0), infillIndex(1, u + 1, 0), infillIndex(0, u + 1, 0),
      infillIndex(0, u + 1, radialSteps), infillIndex(1, u + 1, radialSteps),
      infillIndex(1, u, radialSteps),
      infillIndex(0, u + 1, radialSteps), infillIndex(1, u, radialSteps),
      infillIndex(0, u, radialSteps)
    );
  }
  for (let t = 0; t < radialSteps; t++) {
    infillIndices.push(
      infillIndex(0, 0, t + 1), infillIndex(1, 0, t + 1), infillIndex(1, 0, t),
      infillIndex(0, 0, t + 1), infillIndex(1, 0, t), infillIndex(0, 0, t),
      infillIndex(0, angularSteps, t), infillIndex(1, angularSteps, t),
      infillIndex(1, angularSteps, t + 1),
      infillIndex(0, angularSteps, t), infillIndex(1, angularSteps, t + 1),
      infillIndex(0, angularSteps, t + 1)
    );
  }
  const topInfillGeometry = new THREE.BufferGeometry();
  topInfillGeometry.setAttribute("position", new THREE.Float32BufferAttribute(infillVertices, 3));
  topInfillGeometry.setIndex(infillIndices);
  topInfillGeometry.computeVertexNormals();
  topInfillGeometry.computeBoundingSphere();

  return { geometry, topInfillGeometry, longitudinalRise };
}


function addThirdFirstStoreyPassageTriangle(group, materials, receivingDatum) {
  // The two added inner-to-middle vault bays are 157.5° and 162°.
  // Continue that sequence with the triangular third piece in the next bay.
  const axis = THREE.MathUtils.degToRad(166.5);
  // This terminal return belongs OUTSIDE the outer wall, beyond the
  // middle-to-outer passage and its extended cross-vault bearings. It must
  // not sit in either annular passage or between the outer-wall vault webs.
  const outerRx = receivingDatum.rx + WALL_CENTRELINE_OFFSETS[2];
  const outerRy = receivingDatum.ry + WALL_CENTRELINE_OFFSETS[2];
  // Match the outer receiving wall's registered small-arch profile. The
  // terminal triangle is outside that wall, not in the inner-to-middle bay.
  const profile = getFirstStoreySmallPassageArchProfile(
    outerRx, outerRy, axis,
    { standardOpeningRatio: 0.52, continuousBearingCourse: true }
  );
  const baseY = profile.panelBottomY;
  const height = profile.springY - baseY + profile.rise;
  const triangleWidth = profile.openingWidth * 0.5;
  const radial = new THREE.Vector3(Math.cos(axis), 0, Math.sin(axis)).normalize();
  const tangent = new THREE.Vector3(-Math.sin(axis), 0, Math.cos(axis)).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const basis = new THREE.Matrix4().makeBasis(radial, up, tangent);
  const shape = new THREE.Shape();
  shape.moveTo(-triangleWidth, 0);
  shape.lineTo(0, height);
  shape.lineTo(0, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: triangleWidth,
    bevelEnabled: false,
    steps: 1
  });
  const material = createArchitecturalGreyMaterial(
    materials.tufa, 0x858b86, 127, 0.072, 0.98
  );
  const triangle = new THREE.Mesh(geometry, material);
  triangle.quaternion.setFromRotationMatrix(basis);
  // The prism's local radial extent is [-triangleWidth, 0]. Place its
  // inner edge exactly beyond the outer wall's exterior face, so the whole
  // triangular return sits after the outer-wall terminal vault extensions.
  const outerFaceRx = outerRx + WALL_HALF_DEPTH;
  const outerFaceRy = outerRy + WALL_HALF_DEPTH;
  const terminalRx = outerFaceRx + triangleWidth;
  const terminalRy = outerFaceRy + triangleWidth;
  triangle.position.set(
    terminalRx * Math.cos(axis),
    baseY,
    terminalRy * Math.sin(axis)
  );
  triangle.castShadow = true;
  triangle.receiveShadow = true;
  triangle.name = "Storey 1 | beyond outer wall terminal end | right-angled triangle";
  triangle.userData = {
    type: "right-angled triangular masonry prism",
    storey: 1,
    sequence: 3,
    followsVaultAxesDegrees: [157.5, 162],
    axisDegrees: 166.5,
    height,
    width: triangleWidth,
    widthRatioToDoorway: 0.5,
    base: "rests at the existing first-storey passage base datum",
    location: "outside the outer wall, beyond the middle-to-outer passage and extended terminal vault bearings"
  };
  group.add(triangle);
}

export function buildFirstStoreyRadialVaultWebs(parent, materials, receivingDatum, options = {}) {
  const group = new THREE.Group();
  const storey = options.storey ?? 1;
  const verticalOffset = options.verticalOffset ?? (storey - 1) * 12;
  const isSecondStorey = storey >= 2;
  group.name = `Storey ${storey} | inner-to-middle and middle-to-outer groin cross-vaults`;
  group.position.y = verticalOffset;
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
    { inner: { ...rings[0], normalOffset: WALL_HALF_DEPTH - BEARING_OVERLAP },
      outer: { ...rings[1], normalOffset: -WALL_HALF_DEPTH + BEARING_OVERLAP }, label: "Inner wall to middle wall" },
    { inner: { ...rings[1], normalOffset: WALL_HALF_DEPTH - BEARING_OVERLAP },
      outer: { ...rings[2], normalOffset: -WALL_HALF_DEPTH + BEARING_OVERLAP }, label: "Middle wall to outer wall" }
  ];
  // Keep the cross-vaults in the same grey stone family, with a slightly
  // darker, textured intrados so the groins and shell depth remain readable.
  const webMaterial = createArchitecturalGreyMaterial(materials.tufa, 0x858b86, 241, 0.078, 0.98);
  webMaterial.side = THREE.DoubleSide;

  // Populate both surviving northern annular passages with the same
  // continuous groin-vault construction. Each receiving edge uses the
  // opening width and arch rise registered on that specific wall.
  // Inner/middle/outer small-arch ratios remain 0.74/0.64/0.52.
  const stairSpans = [
    { span: spans[0], innerRing: 0, outerRing: 1, label: "inner-to-middle" },
    { span: spans[1], innerRing: 1, outerRing: 2, label: "middle-to-outer" }
  ];
  // Keep both passages intact; only the two terminal one-bay modules
  // in the middle-to-outer passage may be omitted on Storey 1.
  const activeStairSpans = stairSpans;
  const shellGeometries = [];
  const infillGeometries = [];
  const moduleMetadata = [];
  const addVault = (span, axis, innerArch, outerArch, label, passageType, openingBayCount) => {
    const built = createCrossVaultGeometry(span.inner, span.outer, axis, innerArch, outerArch, openingBayCount, isSecondStorey ? 0.5 : 1);
    shellGeometries.push(built.geometry);
    infillGeometries.push(built.topInfillGeometry);
    moduleMetadata.push({
      label,
      passageType,
      passageAxisRadians: axis,
      passageWidthBays: openingBayCount,
      doorwayOpeningWidths: { nearWall: innerArch.openingWidth, farWall: outerArch.openingWidth },
      doorwayArchRises: { middle: innerArch.rise, outer: outerArch.rise },
      springY: innerArch.springY,
      longitudinalRise: built.longitudinalRise
    });
    return built;
  };
  // The source axis is rotated by the group's half-turn into project space.
  // Exclude the south-facing cardinal portal (source 90 degrees): it lies in
  // the collapsed southern sector and must not receive a floating vault.
  const survivingStairAxes = STAIR_AXES.filter(axis => {
    const degrees = THREE.MathUtils.radToDeg(axis);
    const normalized = (degrees % 360 + 360) % 360;
    return normalized >= 156 || normalized <= 24;
  });
  const stairVaults = isSecondStorey ? [] : activeStairSpans.flatMap(({ span, innerRing, outerRing, label }) =>
    survivingStairAxes.map((axis, index) => {
      const innerArch = getFirstStoreyCardinalEntranceArchProfile(
        rings[innerRing].rx, rings[innerRing].ry, axis, { continuousBearingCourse: true }
      );
      const outerArch = getFirstStoreyCardinalEntranceArchProfile(
        rings[outerRing].rx, rings[outerRing].ry, axis, { continuousBearingCourse: true }
      );
      const cardinalLabel = ["east", "north", "west"][index];
      return addVault(span, axis, innerArch, outerArch,
        cardinalLabel + " " + label + " three-bay stair passage",
        "stair", 3);
    })
  );
  const upperStoreyBayAxes = Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
    .filter(axis => {
      const arcAxis = axis < NORTHERN_ARC_START ? axis + Math.PI * 2 : axis;
      return arcAxis >= NORTHERN_ARC_START - 1e-6 && arcAxis <= NORTHERN_ARC_END + 1e-6;
    });
  const smallVaults = spans.flatMap((span, spanIndex) => {
    const innerRing = spanIndex;
    const outerRing = spanIndex + 1;
    const openingRatios = [0.74, 0.64, 0.52];
    const axes = isSecondStorey ? upperStoreyBayAxes : SMALL_PASSAGE_AXES;
    // Remove the four terminal cross-vault modules at both ends of the
    // surviving northern arc from BOTH annular passages on BOTH storeys.
    // These are the same four terminal bay axes in each passage; all other
    // bays and the separate triangular wall extensions remain unchanged.
    const cutawayVaultAxes = [157.5, 162, 18, 22.5]
      .map(degrees => THREE.MathUtils.degToRad(degrees));
    // The large triangular return occupies the source 13.5° terminal.
    // The opposite, flat terminal is the 156° end of the surviving arc.
    // The two added one-bay modules beside that flat end are 157.5° and
    // 162°. After the group's half-turn these land opposite the triangle.
    // Storey 1 keeps both; Storey 2 keeps only the second (162°) module.
    // Build them ONLY inner-to-middle.
    const requestedNorthernAxes = spanIndex === 0
      ? (isSecondStorey ? [162] : [157.5, 162])
        .map(degrees => THREE.MathUtils.degToRad(degrees))
      : [];
    // Reserve the next bay after the two requested terminal vaults for
    // the first-storey triangular masonry return. Do not generate a third
    // inner-to-middle vault in the same opening: it would occupy and hide
    // the triangle's exact footprint. The outer passage remains unchanged.
    const terminalTriangleAxis = THREE.MathUtils.degToRad(166.5);
    const passageAxes = axes.filter(axis =>
      !cutawayVaultAxes.some(cutawayAxis =>
        Math.abs(Math.atan2(Math.sin(axis - cutawayAxis), Math.cos(axis - cutawayAxis))) < 1e-6) &&
      !requestedNorthernAxes.some(requestedAxis =>
        Math.abs(Math.atan2(Math.sin(axis - requestedAxis), Math.cos(axis - requestedAxis))) < 1e-6) &&
      !(!isSecondStorey && spanIndex === 0 &&
        Math.abs(Math.atan2(Math.sin(axis - terminalTriangleAxis), Math.cos(axis - terminalTriangleAxis))) < 1e-6));
    const buildOneBayVault = (axis, label, passageType) => {
      const innerArch = getFirstStoreySmallPassageArchProfile(
        rings[innerRing].rx, rings[innerRing].ry, axis,
        { standardOpeningRatio: openingRatios[innerRing], continuousBearingCourse: true }
      );
      const outerArch = getFirstStoreySmallPassageArchProfile(
        rings[outerRing].rx, rings[outerRing].ry, axis,
        { standardOpeningRatio: openingRatios[outerRing], continuousBearingCourse: true }
      );
      return addVault(span, axis, innerArch, outerArch, label, passageType, 1);
    };
    const regularVaults = passageAxes.map((axis, index) => {
      const isStairPortalBay = isSecondStorey && survivingStairAxes.some(stairAxis => {
        const delta = Math.atan2(Math.sin(axis - stairAxis), Math.cos(axis - stairAxis));
        return Math.abs(delta) <= WALL_BAY_ANGLE * 1.5 + 1e-6;
      });
      const label = isSecondStorey
        ? `${isStairPortalBay ? "stair portal" : "small passage"} one-bay module ${index + 1} | ${span.label}`
        : `small doorway bay ${index + 1} | ${span.label}`;
      return buildOneBayVault(axis, label,
        isStairPortalBay ? "stair-portal-bay" : "small-vomitorium");
    });

    // Rebuild the four requested modules explicitly as inner-to-middle
    // vaults on both Storeys 1 and 2. The equivalent regular modules above
    // were filtered out first, so this does not duplicate any geometry.
    const requestedNorthernVaults = requestedNorthernAxes
      .filter(axis => axes.some(candidate =>
        Math.abs(Math.atan2(Math.sin(candidate - axis), Math.cos(candidate - axis))) < 1e-6))
      .map((axis, index) => buildOneBayVault(
        axis,
        `requested triangle-free northern inner-to-middle cross-vault ${index + 1}`,
        "small-vomitorium"
      ));
    return [...regularVaults, ...requestedNorthernVaults];
  });

  // Assemble every northern module into one welded shell geometry and one
  // continuous upper masonry geometry. Adjacent modules use the exact same
  // bay-pitch boundary (zero overlap, zero intentional clearance); welding
  // coincident vertices joins their shared edge without doubled geometry.
  const combinedShell = mergeVertices(mergeGeometries(shellGeometries, false));
  const combinedInfill = mergeVertices(mergeGeometries(infillGeometries, false));
  combinedShell.computeVertexNormals();
  combinedShell.computeBoundingSphere();
  combinedInfill.computeVertexNormals();
  combinedInfill.computeBoundingSphere();

  const continuousShell = new THREE.Mesh(combinedShell, webMaterial);
  continuousShell.name = `Storey ${storey} | ${activeStairSpans.map(item => item.label).join(" and ")} | continuous northern cross-vault shell`;
  continuousShell.castShadow = true;
  continuousShell.receiveShadow = true;
  continuousShell.userData = {
    construction: "one combined welded geometry containing both northern annular passages of full-bay-width groin cross-vault webs, extended over wall-pier shoulders while retaining each receiving doorway arch curvature",
    moduleCount: moduleMetadata.length,
    modules: moduleMetadata,
    shellThickness: WEB_THICKNESS,
    junctionOverlapDegrees: 0,
    continuous: true
  };
  group.add(continuousShell);

  const continuousInfill = new THREE.Mesh(combinedInfill, webMaterial);
  continuousInfill.name = `Storey ${storey} | ${activeStairSpans.map(item => item.label).join(" and ")} | continuous northern masonry top`;
  continuousInfill.castShadow = true;
  continuousInfill.receiveShadow = true;
  continuousInfill.userData = {
    construction: "one combined welded upper masonry geometry following both passages’ full-bay-width groin-vault extrados and filling the wall-pier shoulders",
    moduleCount: moduleMetadata.length,
    continuous: true
  };
  group.add(continuousInfill);

  // Add the first-storey terminal triangle after the merged vault meshes.
  // Its reserved doorway bay is kept free above, so the full prism remains
  // visible instead of being buried inside the continuous cross-vault shell.
  if (!isSecondStorey) addThirdFirstStoreyPassageTriangle(group, materials, receivingDatum);

  group.userData = {
    construction: isSecondStorey
      ? "one combined continuous northern upper-storey cross-vault assembly spanning both annular passages; every upper-storey arch is served by an individual one-bay groin vault, including the three regular arches over each stair portal"
      : `one combined continuous northern first-storey cross-vault assembly spanning ${activeStairSpans.map(item => item.label).join(" and ")} passages; the retained modules are merged into one shell geometry and one upper masonry geometry`,
    storey,
    verticalOffset,
    shellThickness: WEB_THICKNESS,
    bearingOverlapPerSide: BEARING_OVERLAP,
    lateralJunctionOverlapDegrees: 0,
    lateralPierBearingExtension: "full bay-pitch width at both wall bearings; original arch curve retained with spring-line shoulders extended over the piers",
    passageClearLength: PASSAGE_CLEAR_LENGTH,
    // Source axes are rotated by the group's half-turn into the wall register.
    sourcePassageAxes: isSecondStorey ? upperStoreyBayAxes : [...activeStairSpans.flatMap(() => STAIR_AXES), ...SMALL_PASSAGE_AXES],
    worldPassageAxes: (isSecondStorey ? upperStoreyBayAxes : [...stairSpans.flatMap(() => STAIR_AXES), ...SMALL_PASSAGE_AXES])
      .map(axis => (axis + Math.PI) % (Math.PI * 2)),
    mainDoorwayVaultCount: isSecondStorey ? 0 : stairVaults.length,
    stairPassageCount: isSecondStorey ? survivingStairAxes.length : stairVaults.length,
    stairPortalBayVaultCount: isSecondStorey ? moduleMetadata.filter(item => item.passageType === "stair-portal-bay").length : 0,
    smallPassageCount: isSecondStorey
      ? moduleMetadata.filter(item => item.passageType === "small-vomitorium").length
      : smallVaults.length,
    northernSurvivingArcDegrees: [156, 384],
    excludedSouthernStairAxisDegrees: 90,
    lateralModulesMeetAtCorridorMidspan: true,
    unifiedGeometry: true,
    unifiedShellMeshCount: 1,
    unifiedTopMasonryMeshCount: 1,
    moduleCount: moduleMetadata.length,
    openSouthernRuin: true,
    panelCount: stairVaults.length + smallVaults.length,
    passageCount: stairVaults.length + smallVaults.length,
    stairSpans: activeStairSpans.map(item => item.span.label),
    smallPassageSpans: activeStairSpans.map(item => item.span.label),
    vaultType: isSecondStorey
      ? "continuous assembly of repeated smooth one-bay groin cross vaults with solid masonry top infill and recessed intrados masonry joints"
      : "continuous assembly of repeated smooth groin cross vaults with solid masonry top infill and recessed intrados masonry joints; one-bay and three-bay profiles retained in one combined geometry",
    doorwayOpeningsKeptClear: true,
    spans: activeStairSpans.map(item => item.span.label),
    smallPassageProfile: "one-bay standard open arch; inner/middle/outer opening ratios 0.74/0.64/0.52 respectively; each vault bearing matches its receiving wall spring and rise",
    stairPassageAxes: [...STAIR_AXES],
    smallPassageAxes: [...SMALL_PASSAGE_AXES]
  };
  return group;
}
