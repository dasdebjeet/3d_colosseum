import * as THREE from "three";
import { buildInnerWallFirstStorey, createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";

// Both outer-wall levels share the exact first-storey ellipse and bay register.
// The source 210-degree arc is rotated by the outerFacade parent so it faces
// project north (+Z); the southern loss sector remains excluded.
const SURVIVING_ARC = Object.freeze([165, 375]);

const STOREY_HEIGHT = 12;
// The southern terminal opening removed from Storey 2; keep this bay absent
// through the Storey 3 arcade and the solid attic directly above it.
const SOUTHERN_REMOVED_BAY_AXIS = THREE.MathUtils.degToRad(166.5);
const SOUTHERN_REMOVED_BAY_COURSE_GAP = [
  SOUTHERN_REMOVED_BAY_AXIS - WALL_BAY_ANGLE / 2,
  SOUTHERN_REMOVED_BAY_AXIS + WALL_BAY_ANGLE / 2
];

// Extend only the three outer-arcade crown bearing courses to the actual
// tangent end-face planes of their terminal masonry panels. The arc remains
// open across the southern loss sector; it is not a closed 360-degree ring.
function getOuterBearingCourseArc(rx, ry, terminalInset = 0, startBayIndex = 37, startBaySpanExtra = 0.12) {
  const panelEndAngle = (bayIndex, side, extra) => {
    const centre = bayIndex * WALL_BAY_ANGLE;
    const tangentRadius = Math.hypot(rx * Math.sin(centre), ry * Math.cos(centre));
    const span = tangentRadius * WALL_BAY_ANGLE + extra;
    const target = side * span / 2;
    const centrePoint = { x: rx * Math.cos(centre), z: ry * Math.sin(centre) };
    const tangent = {
      x: -rx * Math.sin(centre) / tangentRadius,
      z: ry * Math.cos(centre) / tangentRadius
    };
    const projection = angle => {
      const x = rx * Math.cos(angle) - centrePoint.x;
      const z = ry * Math.sin(angle) - centrePoint.z;
      return x * tangent.x + z * tangent.z;
    };
    let lo = centre - 0.12;
    let hi = centre + 0.12;
    for (let i = 0; i < 64; i++) {
      const mid = (lo + hi) / 2;
      if (projection(mid) < target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  // Bay 37 is the start terminal; bay 3 is the end terminal after the seam.
  let start = panelEndAngle(startBayIndex, -1, startBaySpanExtra);
  let end = panelEndAngle(3, 1, 0.12) + Math.PI * 2;
  // The moulded cornice profile projects radially beyond the wall face.
  // Pull the upper-storey courses back from both broken terminal ends so
  // their square ends sit inside the triangular returns, not beyond them.
  if (terminalInset > 0) {
    const startRadius = Math.hypot(rx * Math.sin(start), ry * Math.cos(start));
    const endRadius = Math.hypot(rx * Math.sin(end), ry * Math.cos(end));
    start += terminalInset / startRadius;
    end -= terminalInset / endRadius;
  }
  return [start, end];
}


/**
 * Add a right-angled return at the beginning of the southern outer arcade.
 * It mirrors the middle-wall start return: the first section keys flush to
 * the terminal panel and the triangular base follows the outer-wall ellipse
 * into the collapsed sector. The caller selects the storey.
 */
function addOuterFirstStoreyTerminalTriangle(wall, materials, rx, ry, storey = 1, panelOverride = null, sharedWidth = null) {
  const degreesPerBay = THREE.MathUtils.radToDeg(WALL_BAY_ANGLE);
  const terminalBay = Math.ceil(SURVIVING_ARC[0] / degreesPerBay);
  const bayIndex = THREE.MathUtils.euclideanModulo(terminalBay, WALL_REGISTER.bays);
  const wallPanel = panelOverride || wall.children.find(child =>
    child.userData.type === "first-storey open arcade panel" &&
    child.name.endsWith(`bay ${bayIndex + 1}`)
  );
  if (!wallPanel) {
    throw new Error(`Missing outer-wall Storey ${storey} start panel for bay ${bayIndex + 1}.`);
  }

  wallPanel.geometry.computeBoundingBox();
  const bounds = wallPanel.geometry.boundingBox;
  const tangent = new THREE.Vector3(1, 0, 0)
    .applyQuaternion(wallPanel.quaternion).normalize();
  const inward = new THREE.Vector3(0, 0, 1)
    .applyQuaternion(wallPanel.quaternion).normalize();
  let terminalFace = new THREE.Vector3(
    bounds.min.x, 0, (bounds.min.z + bounds.max.z) / 2
  ).applyQuaternion(wallPanel.quaternion).add(wallPanel.position);

  // All four terminal returns share one width: half of the attic's first-bay
  // width. The attic bay register starts at 180 degrees and uses the same
  // 4.5-degree module plus its 0.12 m masonry overlap.
  const atticBayTangentRadius = Math.hypot(rx * Math.sin(Math.PI), ry * Math.cos(Math.PI));
  const atticReferenceWidth = atticBayTangentRadius * WALL_BAY_ANGLE + 0.12;
  const triangleWidth = (sharedWidth ?? atticReferenceWidth) * 0.65;
  const triangleDepth = WALL_REGISTER.wallDepth;
  const halfDepth = triangleDepth / 2;
  const baseY = wallPanel.userData.baseY ?? 1.0;
  const topY = wallPanel.userData.topY ?? 13.0;

  const baseAngle = Math.atan2(terminalFace.z / ry, terminalFace.x / rx);
  const ellipsePoint = new THREE.Vector3(
    rx * Math.cos(baseAngle), 0, ry * Math.sin(baseAngle)
  );
  const radialNormal = new THREE.Vector3(
    Math.cos(baseAngle) / rx, 0, Math.sin(baseAngle) / ry
  ).normalize();
  const panelOffset = terminalFace.clone().sub(ellipsePoint);
  const centrelineOffset = panelOffset.dot(radialNormal);
  const tangentCorrection = panelOffset.addScaledVector(radialNormal, -centrelineOffset);
  const tangentRadius = Math.hypot(rx * Math.sin(baseAngle), ry * Math.cos(baseAngle));
  // Both storeys use the same established Storey 1 terminal placement.
  const attachmentOverlap = 0.30;
  const segmentCount = Math.max(8, Math.ceil((triangleWidth + attachmentOverlap) / 0.18));
  const sections = [];

  for (let i = 0; i <= segmentCount; i++) {
    const progress = i / segmentCount;
    const angle = baseAngle + (attachmentOverlap - triangleWidth * progress) / tangentRadius;
    const normal = new THREE.Vector3(
      Math.cos(angle) / rx, 0, Math.sin(angle) / ry
    ).normalize();
    const centre = new THREE.Vector3(
      rx * Math.cos(angle), 0, ry * Math.sin(angle)
    ).add(tangentCorrection).addScaledVector(normal, centrelineOffset);
    const innerDirection = inward.clone().negate().lerp(normal, progress).normalize();
    const outerDirection = inward.clone().lerp(normal.clone().negate(), progress).normalize();
    const innerBase = centre.clone().addScaledVector(innerDirection, halfDepth);
    const outerBase = centre.clone().addScaledVector(outerDirection, halfDepth);
    const sectionHeight = baseY + (topY - baseY) * (1 - progress);
    const innerTop = innerBase.clone();
    const outerTop = outerBase.clone();
    innerTop.y = sectionHeight;
    outerTop.y = sectionHeight;
    innerBase.y = baseY;
    outerBase.y = baseY;
    sections.push({ innerBase, outerBase, innerTop, outerTop });
  }

  const terminalFoot = sections[sections.length - 1].innerBase
    .clone()
    .add(sections[sections.length - 1].outerBase)
    .multiplyScalar(0.5);
  const terminalFootAngleDegrees = THREE.MathUtils.radToDeg(
    Math.atan2(terminalFoot.z / ry, terminalFoot.x / rx)
  );

  const vertices = [];
  const uvs = [];
  const indices = [];
  const addTriangle = (a, b, c) => {
    // The sloped return tapers to zero height at its terminal foot. The final
    // side quads therefore contain one zero-area triangle; omit it rather than
    // sending degenerate faces to the renderer and topology audit.
    const ab = b.clone().sub(a);
    const ac = c.clone().sub(a);
    if (ab.cross(ac).lengthSq() < 1e-16) return;
    const first = vertices.length / 3;
    for (const point of [a, b, c]) {
      vertices.push(point.x, point.y, point.z);
      // The return is custom BufferGeometry, not a BoxGeometry. Give it
      // continuous world-projected UVs so its stone colour and bump maps
      // resolve as real masonry instead of a single flat sampled texel.
      uvs.push((point.x + point.z) * 0.34, point.y * 0.34);
    }
    indices.push(first, first + 1, first + 2);
  };
  const addQuad = (a, b, c, d) => {
    addTriangle(a, b, c);
    addTriangle(a, c, d);
  };
  for (let i = 0; i < segmentCount; i++) {
    const current = sections[i];
    const next = sections[i + 1];
    addQuad(current.innerBase, next.innerBase, next.innerTop, current.innerTop);
    addQuad(current.outerBase, current.outerTop, next.outerTop, next.outerBase);
    addQuad(current.innerTop, current.outerTop, next.outerTop, next.innerTop);
    addQuad(current.innerBase, current.outerBase, next.outerBase, next.innerBase);
  }
  const start = sections[0];
  addQuad(start.innerBase, start.innerTop, start.outerTop, start.outerBase);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const flatGeometry = geometry.toNonIndexed();
  geometry.dispose();
  flatGeometry.computeVertexNormals();
  flatGeometry.computeBoundingBox();
  flatGeometry.computeBoundingSphere();

  const material = createArchitecturalGreyMaterial(
    materials.travertine, 0x858b86, 241, 0.055, 0.98
  );
  material.side = THREE.DoubleSide;
  const triangle = new THREE.Mesh(flatGeometry, material);
  triangle.name = `Outer wall | southern Storey ${storey} beginning | right-angled triangular return`;
  triangle.castShadow = true;
  triangle.receiveShadow = true;
  triangle.userData = {
    type: `integrated Storey ${storey} right-angled triangular wall return`,
    side: "beginning of the southern outer-wall arc",
    storey,
    sourceAngleDegrees: THREE.MathUtils.radToDeg(baseAngle),
    height: topY - baseY,
    baseY,
    topY,
    width: triangleWidth,
    widthDefinition: "matches the registered outer-wall small-doorway clear opening",
    wallDepth: triangleDepth,
    profile: "vertical wall leg, horizontal curved base and sloped hypotenuse",
    attachment: "curved base follows the outer-wall ellipse into the southern loss sector",
    terminalFootAngleDegrees,
    upperStoreysChanged: false
  };
  wall.add(triangle);
  return triangle;
}

export function buildOuterFacadeFirstStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  const bearingCourseArc = getOuterBearingCourseArc(rx, ry);
  const wall = buildInnerWallFirstStorey(parent, materials, rx, ry, {
    name: "Outer wall | monumental first arcade | north-aligned",
    survivingArc: SURVIVING_ARC,
    terminalBayIndex: 3,
    terminalBaySpanExtra: 0.12,
    materialStyle: "outer-facade",
    columnOrder: "doric",
    pierWidth: 2.4,
    restoreFirstStoreyPierBase: true,
    profiledOuterFace: true,
    continuousBearingCourse: true,
    springerReveal: 0.02,
    standardOpeningRatio: 0.52,
    storeyLabel: "outer-first-storey",
    bearingCourseArc
  });
  const terminalTriangle = addOuterFirstStoreyTerminalTriangle(wall, materials, rx, ry, 1, null);
  wall.userData.terminalFootAngleDegrees = terminalTriangle.userData.terminalFootAngleDegrees;
  wall.userData.southernStartReturn = "one curved Storey 1 right-angled triangular return, flush with the first outer-arcade panel; Storeys 2–4 unchanged";
  wall.userData.orientationCorrection = "inherits 180-degree outerFacade parent rotation; complete 210-degree arc faces project north (+Z)";
  return wall;
}

export function buildOuterFacadeSecondStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  // Match the course endpoint to the first open wall panel (bay 39), where
  // the Storey 2 triangular return attaches; do not extend it into the ruin.
  const bearingCourseArc = getOuterBearingCourseArc(rx, ry, 0, 38, 0.10);
  const level = new THREE.Group();
  level.name = "Outer wall | monumental second arcade | matching exterior order | north only";
  level.position.y = STOREY_HEIGHT;
  level.userData = {
    storey: 2,
    datum: "12 m above the first-storey base datum",
    structuralAlignment: "same ellipse, 80-bay register and pier centrelines as storey 1",
    entranceTreatment: "three regular upper arches over each wide lower entrance; intermediate piers bear above the lower entrance shoulders",
    architecturalOrder: "same exterior pier order and crown language as storey 1",
    survivingArcDegrees: SURVIVING_ARC,
    southernSector: "excluded; no second-storey geometry generated"
  };

  parent.add(level);
  const arcade = buildInnerWallFirstStorey(level, materials, rx, ry, {
    name: "Outer wall | second-storey exterior arcade",
    survivingArc: SURVIVING_ARC,
    terminalBayIndex: 3,
    terminalBaySpanExtra: 0.12,
    materialStyle: "outer-facade",
    columnOrder: "doric",
    columnLabel: "Outer wall | second-storey exterior order",
    restoreFirstStoreyPierBase: true,
    pierWidth: 2.4,
    profiledOuterFace: true,
    continuousBearingCourse: true,
    useStandardArchesAtEntrances: true,
    restoreEntranceIntermediatePiers: true,
    springerReveal: 0.02,
    standardOpeningRatio: 0.52,
    // The Storey 2 receiving doorway at the start terminal is closed with
    // solid masonry; its matching middle-to-outer cross-vault is omitted.
    excludedStandardArchAxes: [SOUTHERN_REMOVED_BAY_AXIS],
    fillExcludedStandardArchWithMasonry: true,
    disableEntranceTransferCorbels: true,
    bearingCourseExcludedArc: SOUTHERN_REMOVED_BAY_COURSE_GAP,
    corniceProjectionReduction: 0.20,
    bearingCourseProjectionReduction: 0.20,
    // Remove only the right-hand jamb pier of the first surviving Storey 2
    // arch at the southern terminal (arch axis 171°, right jamb 168.75°).
    excludedPierAngles: [THREE.MathUtils.degToRad(168.75)],
    storeyLabel: "outer-second-storey",
    bearingCourseArc
  });
  // Bay 38 is the excluded solid infill, not the terminal open wall panel.
  // Attach the Storey 2 triangle to the first surviving open panel (bay 39),
  // matching the wall-face attachment used by the other storey returns.
  const firstStorey2Panel = arcade.children.find(child =>
    child.userData.type === "first-storey open arcade panel" &&
    child.userData.openingFilledWithMasonry !== true &&
    child.name.endsWith("bay 39")
  );
  if (!firstStorey2Panel) {
    throw new Error("Missing outer-wall Storey 2 first surviving open panel for bay 39.");
  }
  addOuterFirstStoreyTerminalTriangle(arcade, materials, rx, ry, 2, firstStorey2Panel);
  const terminalBay = Math.ceil(SURVIVING_ARC[0] / THREE.MathUtils.radToDeg(WALL_BAY_ANGLE));
  const terminalBayIndex = THREE.MathUtils.euclideanModulo(terminalBay, WALL_REGISTER.bays);
  const temporaryInfill = arcade.children.find(child =>
    child.userData.openingFilledWithMasonry === true &&
    child.name.endsWith(`bay ${terminalBayIndex + 1}`)
  );
  if (!temporaryInfill) {
    throw new Error(`Missing temporary Storey 2 terminal infill for bay ${terminalBayIndex + 1}.`);
  }
  arcade.remove(temporaryInfill);
  temporaryInfill.geometry?.dispose();
  temporaryInfill.material?.dispose();
  arcade.userData.stage = "storey 2";
  arcade.userData.southernStartReturn = "one curved Storey 2 right-angled triangular return at the same start terminal as Storey 1";
  arcade.userData.architecturalOrder = "matches outer first-storey Tuscan/Doric engaged-pier treatment";
  return level;
}

export function buildOuterFacadeThirdStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  // Match the course endpoint to the first open wall panel (bay 40), where
  // the Storey 3 triangular return attaches; do not extend it into the ruin.
  const bearingCourseArc = getOuterBearingCourseArc(rx, ry, 0, 39, 0.10);
  const level = new THREE.Group();
  level.name = "Outer wall | monumental third arcade | matching exterior order | north only";
  level.position.y = STOREY_HEIGHT * 2;
  level.userData = {
    storey: 3,
    datum: "24 m above the first-storey base datum",
    structuralAlignment: "same ellipse, 80-bay register and pier centrelines as storeys 1 and 2",
    architecturalOrder: "third exterior arcade uses the Corinthian order, with fluted engaged shafts and acanthus-enriched capitals",
    survivingArcDegrees: SURVIVING_ARC,
    southernSector: "excluded except for the aligned single-bay terminal loss",
    removedBayAxisDegrees: 166.5,
    removedBayTreatment: "first southern-terminal bay omitted in full, including its crown-course and cornice continuation"
  };

  parent.add(level);
  const arcade = buildInnerWallFirstStorey(level, materials, rx, ry, {
    name: "Outer wall | third-storey exterior arcade",
    survivingArc: [168.75, SURVIVING_ARC[1]],
    terminalBayIndex: 4,
    terminalBaySpanExtra: 0.12,
    materialStyle: "outer-facade",
    columnOrder: "corinthian",
    columnLabel: "Outer wall | third-storey Corinthian exterior order",
    restoreFirstStoreyPierBase: true,
    pierWidth: 2.4,
    profiledOuterFace: true,
    continuousBearingCourse: true,
    useStandardArchesAtEntrances: true,
    restoreEntranceIntermediatePiers: true,
    springerReveal: 0.02,
    standardOpeningRatio: 0.52,
    // Remove the first actual Storey 3 doorway at the southern terminal (171°).
    // Its two jamb piers (168.75° and 173.25°) are removed with the arch.
    excludedStandardArchAxes: [THREE.MathUtils.degToRad(171)],
    excludedPierAngles: [
      THREE.MathUtils.degToRad(168.75),
      THREE.MathUtils.degToRad(173.25)
    ],
    // Stop the Storey 3 crown bearing course and swept cornice over the
    // doorway removed at 171°; leave the neighbouring bays unchanged.
    bearingCourseExcludedArc: [
      THREE.MathUtils.degToRad(171) - WALL_BAY_ANGLE / 2,
      THREE.MathUtils.degToRad(171) + WALL_BAY_ANGLE / 2
    ],
    corniceProjectionReduction: 0.20,
    bearingCourseProjectionReduction: 0.20,
    disableEntranceTransferCorbels: true,
    storeyLabel: "outer-third-storey",
    bearingCourseArc
  });
  // Storey 3 omits the first three registered bays at this terminal:
  // bays 38–39 fall before its surviving arc, and bay 40 is the first
  // generated open panel after the 171° doorway and its jambs are removed.
  // Use that actual first surviving panel as the triangle attachment datum.
  const firstStorey3Panel = arcade.children.find(child =>
    child.userData.type === "first-storey open arcade panel" &&
    child.name.endsWith("bay 40")
  );
  if (!firstStorey3Panel) {
    throw new Error("Missing outer-wall Storey 3 first surviving panel for bay 40.");
  }
  addOuterFirstStoreyTerminalTriangle(arcade, materials, rx, ry, 3, firstStorey3Panel);
  arcade.userData.southernStartReturn = "one curved Storey 3 right-angled triangular return matching the Storey 1 construction";
  arcade.userData.stage = "storey 3";
  arcade.userData.architecturalOrder = "Corinthian third exterior order, distinct from the lower-storey orders";
  return level;
}


// Storey 4 is the solid attic above the three exterior arcades. Its north-only
// construction is independent of the lower arcade builder: a travertine curtain
// wall with shallow Corinthian pilasters, grouped rectangular windows, and
// the corbel-and-socket system for the velarium.
export function buildOuterFacadeFourthStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  const baseY = 37.0; // Storey 3 bearing crown: 24 m parent + 13 m local top
  const height = 12.5;
  const depth = WALL_REGISTER.wallDepth; // same 2.8 m structural thickness as outer storeys 1–3
  // Remove the first two southern-terminal attic bays (165°–174°).
  // All attic masonry, pilasters and upper crown/cornice courses start together.
  const start = THREE.MathUtils.degToRad(174);
  const end = THREE.MathUtils.degToRad(375);
  const step = WALL_BAY_ANGLE; // exact 4.5-degree register shared by the lower outer façade
  const level = new THREE.Group();
  level.name = "Outer wall | fourth-storey solid attic | north only";
  level.position.y = baseY;
  level.userData = {
    storey: 4,
    type: "solid attic storey, not an arcade",
    datum: "37.0 m above the first-storey base datum",
    height,
    wallThickness: depth,
    thicknessReference: "matches WALL_REGISTER.wallDepth used by outer storeys 1, 2 and 3",
    survivingArcDegrees: [176.25, 375],
    southernSector: "first two southern-terminal bays and the first remaining attic wall panel excluded",
    removedBayAxisDegrees: [166.5, 171, 174],
    removedBayTreatment: "first remaining attic wall panel at 174° omitted; continuous upper crown/cornice courses start at its end; shared half-bay support retained",
    architecturalFeatures: "solid travertine curtain wall; shallow Corinthian pilasters with double acanthus-leaf crowns and central floral finials on continuous projecting plinths; grouped recessed rectangular windows separated by blank ashlar bays; three mast-socket assemblies on window bays only; no corbel brackets on the attic wall, with rectangular mouths facing outward from the upper vertical exterior side of the attic wall; bold molded cornice; iron-clamp extraction pockmarks",
    atticPierTreatment: "each 2.4 m supporting pier is expressed as a full-height wall-attached Corinthian pilaster; its centreline follows the lower arcade half-bay pier axis; fluted planar shaft with raised arrises, moulded base on the continuous plinth, two acanthus-leaf tiers, central floral finial, and projecting abacus; repeated across the north attic, including blank ashlar bays; no free-standing columns, Ionic volutes, or Composite capitals"
  };
  parent.add(level);

  // The attic uses the same architectural-grey family as the lower outer
  // arcade, but retains a clear hierarchy of dressed trim, ashlar fields and
  // darker reveals. Fine stone grain and bump relief keep the finish tactile.
  const stone = createArchitecturalGreyMaterial(materials.pale, 0xa0a49f, 171, 0.052, 0.94);
  const wall = createArchitecturalGreyMaterial(materials.travertine, 0x898e89, 183, 0.066, 0.97);
  const trim = createArchitecturalGreyMaterial(materials.pale, 0x969b96, 195, 0.058, 0.95);
  const corniceMaterial = createArchitecturalGreyMaterial(materials.pale, 0x929792, 207, 0.050, 0.95);
  const recess = new THREE.MeshStandardMaterial({ color: 0x343a37, roughness: 1 });

  const makeFrame = angle => {
    const point = new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
    const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / ry).normalize();
    const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
    const inward = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    return { point, normal, tangent, inward };
  };
  // Attic details repeat a small set of exact masonry dimensions. Share
  // their immutable box buffers while retaining per-piece transforms and names.
  const atticBoxGeometryCache = new Map();
  const getAtticBoxGeometry = (width, height, depth) => {
    const key = [width, height, depth].join("|");
    let geometry = atticBoxGeometryCache.get(key);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(width, height, depth);
      atticBoxGeometryCache.set(key, geometry);
    }
    return geometry;
  };
  const addOrientedBox = (name, frame, x, y, z, sx, sy, sz, material) => {
    const mesh = new THREE.Mesh(getAtticBoxGeometry(sx, sy, sz), material);
    mesh.name = name;
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    mesh.quaternion.setFromRotationMatrix(basis);
    mesh.position.copy(frame.point)
      .addScaledVector(frame.tangent, x)
      .add(new THREE.Vector3(0, y, 0))
      .addScaledVector(frame.inward, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    level.add(mesh);
    return mesh;
  };

  // The bay masonry is assembled from tangent-plane solids for accurate
  // openings and exterior details. Add a continuous, smoothly curved inner
  // facing over those solids so the arena-side wall follows the ellipse rather
  // than exposing a sequence of flat panel facets.
  const addCurvedInnerPatch = (name, angleStart, angleEnd, yBottom, yTop) => {
    if (angleEnd - angleStart < 1e-5 || yTop - yBottom < 1e-5) return;
    const angularSegments = Math.max(3, Math.ceil((angleEnd - angleStart) / (step / 24)));
    const positions = [];
    const normals = [];
    const indices = [];
    const innerOffset = depth / 2 + 0.018;
    for (let i = 0; i <= angularSegments; i++) {
      const angle = angleStart + (angleEnd - angleStart) * i / angularSegments;
      const frame = makeFrame(angle);
      const point = frame.point.clone().addScaledVector(frame.inward, innerOffset);
      positions.push(point.x, yBottom, point.z, point.x, yTop, point.z);
      normals.push(frame.inward.x, 0, frame.inward.z, frame.inward.x, 0, frame.inward.z);
      if (i < angularSegments) {
        const v = i * 2;
        indices.push(v, v + 2, v + 3, v, v + 3, v + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setIndex(indices);
    const innerMaterial = wall.clone();
    innerMaterial.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geometry, innerMaterial);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    level.add(mesh);
    return mesh;
  };
  const addOrientedDisc = (name, frame, x, y, z, radius, thickness, material) => {
    const geometry = new THREE.CylinderGeometry(radius, radius, thickness, 24);
    geometry.rotateX(Math.PI / 2); // cylinder axis becomes the facade normal
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    mesh.quaternion.setFromRotationMatrix(basis);
    mesh.position.copy(frame.point)
      .addScaledVector(frame.tangent, x)
      .add(new THREE.Vector3(0, y, 0))
      .addScaledVector(frame.inward, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    level.add(mesh);
    return mesh;
  };
  const addOrientedEllipsoid = (name, frame, x, y, z, width, height, depth, material, rotation = 0) => {
    const geometry = new THREE.SphereGeometry(1, 20, 12);
    geometry.scale(width / 2, height / 2, depth / 2);
    geometry.rotateZ(rotation);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    mesh.quaternion.setFromRotationMatrix(basis);
    mesh.position.copy(frame.point)
      .addScaledVector(frame.tangent, x)
      .add(new THREE.Vector3(0, y, 0))
      .addScaledVector(frame.inward, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    level.add(mesh);
    return mesh;
  };
  const addAcanthusLeaf = (frame, x, y, z, width, height, rotation) => {
    // Broad, deeply scalloped acanthus blade with a pointed tip and
    // rounded lobes. A shallow bevel gives the foliage real carved relief.
    const shape = new THREE.Shape();
    const half = width / 2;
    const bottom = -height / 2;
    const top = height / 2;
    shape.moveTo(0, bottom);
    shape.quadraticCurveTo(-half * 0.30, bottom + height * 0.10, -half * 0.78, bottom + height * 0.23);
    shape.quadraticCurveTo(-half * 0.60, bottom + height * 0.31, -half * 0.30, bottom + height * 0.37);
    shape.quadraticCurveTo(-half * 0.70, bottom + height * 0.43, -half * 0.92, bottom + height * 0.55);
    shape.quadraticCurveTo(-half * 0.62, bottom + height * 0.61, -half * 0.34, bottom + height * 0.68);
    shape.quadraticCurveTo(-half * 0.70, bottom + height * 0.76, -half * 0.72, bottom + height * 0.84);
    shape.quadraticCurveTo(-half * 0.34, bottom + height * 0.82, 0, top);
    shape.quadraticCurveTo(half * 0.34, bottom + height * 0.82, half * 0.72, bottom + height * 0.84);
    shape.quadraticCurveTo(half * 0.70, bottom + height * 0.76, half * 0.34, bottom + height * 0.68);
    shape.quadraticCurveTo(half * 0.62, bottom + height * 0.61, half * 0.92, bottom + height * 0.55);
    shape.quadraticCurveTo(half * 0.70, bottom + height * 0.43, half * 0.30, bottom + height * 0.37);
    shape.quadraticCurveTo(half * 0.60, bottom + height * 0.31, half * 0.78, bottom + height * 0.23);
    shape.quadraticCurveTo(half * 0.30, bottom + height * 0.10, 0, bottom);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025
    });
    geometry.rotateZ(rotation);
    const leaf = new THREE.Mesh(geometry, trim);
    leaf.name = "Outer attic | lobed Corinthian acanthus leaf";
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    leaf.quaternion.setFromRotationMatrix(basis);
    leaf.position.copy(frame.point)
      .addScaledVector(frame.tangent, x)
      .add(new THREE.Vector3(0, y, 0))
      .addScaledVector(frame.inward, z);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    level.add(leaf);
    return leaf;
  };

  const addCorinthianFlower = (frame, x, y, z, radius) => {
    // Raised, rounded petals and a projecting centre make the floral crown
    // legible in the exterior view rather than relying on a flat silhouette.
    for (let petal = 0; petal < 8; petal++) {
      const angle = petal * Math.PI / 4;
      addOrientedEllipsoid("Outer attic | raised Corinthian capital flower petal", frame,
        x + Math.cos(angle) * radius * 0.43,
        y + Math.sin(angle) * radius * 0.43,
        z,
        radius * 0.62, radius * 0.42, 0.095, trim, angle);
    }
    addOrientedDisc("Outer attic | raised Corinthian capital flower centre", frame,
      x, y, z + 0.075, radius * 0.30, 0.12, stone);
  };

  // Lower arcade openings are centred on integer bay axes (i * 4.5°),
  // while their supporting piers sit on the half-bay axes ((i + 0.5) * 4.5°).
  // Keep those two registers separate: attic masonry panels occupy the bays,
  // and attic pilasters sit directly above the piers.
  const isNorthArcAngle = angle => {
    const degrees = (angle * 180 / Math.PI % 360 + 360) % 360;
    return degrees >= 165 || degrees <= 15;
  };
  const moduleAngles = [];
  const pierAngles = [];
  const arcOffsetFromSouthernStart = angle =>
    (THREE.MathUtils.radToDeg(angle) - 165 + 360) % 360;
  for (let i = 0; i < WALL_REGISTER.bays; i++) {
    const moduleAngle = i * WALL_BAY_ANGLE;
    const pierAngle = (i + 0.5) * WALL_BAY_ANGLE;
    // Leave the attic wall bay directly above the removed Storey 2/3 bay
    // open. Half-bay pilaster axes remain untouched, preserving both supports.
    const moduleArcOffset = arcOffsetFromSouthernStart(moduleAngle);
    const pierArcOffset = arcOffsetFromSouthernStart(pierAngle);
    // Remove only the first remaining attic wall panel at 174°, while
    // retaining the shared half-bay support and all following wall panels.
    if (isNorthArcAngle(moduleAngle) && moduleArcOffset >= 13.5 - 1e-6 && moduleArcOffset <= 210 + 1e-6) {
      moduleAngles.push(moduleAngle);
    }
    if (isNorthArcAngle(pierAngle) && pierArcOffset >= 9 - 1e-6 && pierArcOffset <= 210 + 1e-6) {
      pierAngles.push(pierAngle);
    }
  }
  // Keep the arc in continuous architectural order across the 360° seam.
  // Windows alternate one bay on, one complete plain ashlar bay off.
  const arcOrder = angle => (THREE.MathUtils.radToDeg(angle) - 165 + 360) % 360;
  moduleAngles.sort((a, b) => arcOrder(a) - arcOrder(b));
  pierAngles.sort((a, b) => arcOrder(a) - arcOrder(b));
  // The first attic pilaster immediately beside the small southern-terminal
  // triangular return is absent. Keep the adjoining attic wall panel and the
  // continuous plinth/cap courses intact; remove only this first pier order.
  const removedTerminalPierAngle = pierAngles.shift();
  const bayCount = moduleAngles.length;
  let windowBayCount = 0;
  for (let i = 0; i < moduleAngles.length; i++) {
    const angle = moduleAngles[i];
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    // Slightly overlap adjacent tangent-plane masonry panels so the attic curtain wall has no vertical seams or daylight gaps between bays.
    const bayWidth = tangentRadius * step + 0.12;
    const windowBay = i % 2 === 0;
    if (windowBay) windowBayCount++;
    const openingWidth = Math.min(1.65, bayWidth * 0.275);
    const openingBottom = 5.35;
    const openingTop = 7.00;

    if (windowBay) {
      const lowerPanel = addOrientedBox("Outer attic | window-bay lower ashlar panel", frame, 0, openingBottom / 2, 0,
        bayWidth, openingBottom, depth, wall);
      if (i === 0) {
        lowerPanel.userData = {
          type: "first-storey open arcade panel",
          openingWidth: bayWidth,
          baseY: 0,
          topY: height
        };
      }
      addOrientedBox("Outer attic | window-bay upper ashlar panel", frame, 0, (openingTop + height) / 2, 0,
        bayWidth, height - openingTop, depth, wall);
      const jambWidth = (bayWidth - openingWidth) / 2;
      for (const side of [-1, 1]) {
        addOrientedBox("Outer attic | rectangular window jamb", frame,
          side * (openingWidth / 2 + jambWidth / 2), (openingBottom + openingTop) / 2, 0,
          jambWidth, openingTop - openingBottom, depth, wall);
      }
      // Leave the full wall thickness open: no dark backing panel or glazing
      // is placed behind this aperture, so the attic window is genuinely
      // see-through from the exterior to the interior.
      addOrientedBox("Outer attic | dressed window sill", frame, 0, openingBottom + 0.04,
        -depth / 2 - 0.08, openingWidth + 0.32, 0.16, 0.42, trim);
      addOrientedBox("Outer attic | dressed window lintel", frame, 0, openingTop - 0.04,
        -depth / 2 - 0.08, openingWidth + 0.32, 0.16, 0.42, trim);
      // Fine dressed architrave around the rectangular attic window. The
      // narrow jamb strips and projecting hood moulding articulate the opening
      // without changing its clear width, height, or position.
      const surroundFace = -depth / 2 - 0.17;
      const surroundWidth = 0.14;
      for (const side of [-1, 1]) {
        addOrientedBox("Outer attic | window architrave vertical moulded jamb", frame,
          side * (openingWidth / 2 + surroundWidth / 2 + 0.13),
          (openingBottom + openingTop) / 2, surroundFace,
          surroundWidth, openingTop - openingBottom + 0.28, 0.22, trim);
        addOrientedBox("Outer attic | window architrave jamb inner fillet", frame,
          side * (openingWidth / 2 + 0.035),
          (openingBottom + openingTop) / 2, surroundFace - 0.015,
          0.055, openingTop - openingBottom + 0.12, 0.24, stone);
      }
      addOrientedBox("Outer attic | window hood moulding", frame, 0, openingTop + 0.17,
        surroundFace - 0.035, openingWidth + 0.66, 0.14, 0.34, trim);
      addOrientedBox("Outer attic | window hood upper fillet", frame, 0, openingTop + 0.27,
        surroundFace - 0.045, openingWidth + 0.78, 0.07, 0.38, stone);
      // Projecting sill course completes the four-sided stone architrave.
      // Keep both mouldings below the clear opening so the window dimensions
      // and reveal remain unchanged.
      addOrientedBox("Outer attic | window sill projecting bed mould", frame, 0, openingBottom - 0.13,
        surroundFace - 0.045, openingWidth + 0.78, 0.14, 0.42, trim);
      addOrientedBox("Outer attic | window sill upper fillet", frame, 0, openingBottom - 0.035,
        surroundFace - 0.055, openingWidth + 0.62, 0.065, 0.38, stone);
    } else {
      const blankPanel = addOrientedBox("Outer attic | plain blank ashlar field", frame, 0, height / 2, 0,
        bayWidth, height, depth, wall);
      if (i === 0) {
        blankPanel.userData = {
          type: "first-storey open arcade panel",
          openingWidth: bayWidth,
          baseY: 0,
          topY: height
        };
      }
      // Blank travertine bay: retain the plain ashlar face, with no shield
      // relief or other applied ornament.
    }

    // Fine recessed ashlar joints break the attic's broad wall fields into
    // readable masonry courses. Bed joints remain clear of the window reveals;
    // staggered perpends stay outside each opening.
    const jointMaterial = createArchitecturalGreyMaterial(materials.tufa, 0x737975, 219 + i, 0.022, 1);
    // Fine recessed joints stay close to the stone family, but their darker
    // value and physical recess make every ashlar course legible.
    const faceZ = -depth / 2 - 0.018;
    // Use shorter, more convincing travertine ashlar courses. The previous
    // 2.5 m course spacing made each attic block read as an oversized panel
    // compared with the surviving north-side masonry.
    for (let joint = 1; joint < 10; joint++) {
      const y = joint * 1.25 + 0.05;
      if (windowBay && y > openingBottom - 0.18 && y < openingTop + 0.18) continue;
      addOrientedBox("Outer attic | horizontal ashlar bed joint", frame, 0, y,
        faceZ, bayWidth - 0.18, 0.018, 0.012, jointMaterial);
    }
    // Stagger one narrow perpend through each course. A restrained repeating
    // bond with small offsets avoids the rigid checkerboard/grid appearance.
    for (let course = 0; course < 10; course++) {
      const stagger = [0.21, -0.28, 0.16, -0.23, 0.29, -0.18, 0.24, -0.31, 0.19, -0.25][course];
      const bayShift = (i % 3 - 1) * 0.035;
      const x = (stagger + bayShift) * bayWidth;
      const y0 = course * 1.25 + 0.08;
      const y1 = (course + 1) * 1.25 - 0.08;
      addOrientedBox("Outer attic | staggered ashlar perpend", frame, x, (y0 + y1) / 2,
        faceZ, 0.022, y1 - y0, 0.012, jointMaterial);
    }
  }

  // Smooth arena-facing lining. Each bay shares the same elliptical
  // surface, while the four patch regions around each square window preserve
  // the true through-opening instead of placing a backing sheet across it.
  for (let i = 0; i < moduleAngles.length; i++) {
    const angle = moduleAngles[i];
    const bayStart = Math.max(start, angle - step / 2);
    const bayEnd = Math.min(end, angle + step / 2);
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.12;
    const windowBay = i % 2 === 0;
    if (!windowBay) {
      addCurvedInnerPatch("Outer attic | continuous smooth inner ashlar face", bayStart, bayEnd, 0, height);
      continue;
    }
    const openingWidth = Math.min(1.65, bayWidth * 0.275);
    const openingBottom = 5.35;
    const openingTop = 7.00;
    const halfOpeningAngle = openingWidth / (2 * tangentRadius);
    const openingStart = angle - halfOpeningAngle;
    const openingEnd = angle + halfOpeningAngle;
    addCurvedInnerPatch("Outer attic | inner window-bay left return", bayStart, openingStart, 0, height);
    addCurvedInnerPatch("Outer attic | inner window-bay right return", openingEnd, bayEnd, 0, height);
    addCurvedInnerPatch("Outer attic | inner window-bay lower return", openingStart, openingEnd, 0, openingBottom);
    addCurvedInnerPatch("Outer attic | inner window-bay upper return", openingStart, openingEnd, openingTop, height);
  }

  // Flat pilasters mark the attic bay rhythm and align with the arcade
  // supports below. They remain shallow wall strips, not another column order.
  for (const angle of pierAngles) {
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const pilasterWidth = 2.4; // exact width of the lower-storey supporting piers
    addOrientedBox("Outer attic | shallow Corinthian pilaster shaft", frame, 0, height / 2,
      -depth / 2 - 0.15, pilasterWidth, height - 0.92, 0.30, stone);
    // The individual capital abacus is replaced by the continuous cap course
    // below, which ties every north-side pilaster together without changing
    // the Corinthian foliage or the capital's bearing elevation.
    addOrientedBox("Outer attic | Corinthian capital neck", frame, 0, height - 0.79,
      -depth / 2 - 0.20, pilasterWidth + 0.18, 0.22, 0.38, stone);
    // The Colosseum's fourth-storey order is Corinthian: build a compact
    // double crown of acanthus foliage and a central floral finial. Do not
    // use the large paired Ionic volutes of a later Composite capital.
    for (const row of [
      // Broad lower acanthus leaves establish the Corinthian crown silhouette;
      // the smaller upper tier fills the capital beneath its projecting abacus.
      { y: height - 1.22, width: pilasterWidth * 0.52, leafHeight: 0.82 },
      { y: height - 0.98, width: pilasterWidth * 0.48, leafHeight: 0.68 }
    ]) {
      for (const leaf of [
        { x: -pilasterWidth * 0.24, rotation: -0.42 },
        { x: -pilasterWidth * 0.12, rotation: -0.20 },
        { x: 0, rotation: 0 },
        { x: pilasterWidth * 0.12, rotation: 0.20 },
        { x: pilasterWidth * 0.24, rotation: 0.42 }
      ]) {
        addAcanthusLeaf(frame, leaf.x, row.y, -depth / 2 - 0.82,
          row.width, row.leafHeight, leaf.rotation);
        // A narrow raised midrib catches the light and gives each leaf
        // the incised, carved-stone definition of a Corinthian crown.
        addOrientedEllipsoid("Outer attic | raised acanthus leaf central vein", frame,
          leaf.x, row.y, -depth / 2 - 0.87,
          Math.max(0.045, row.width * 0.15), row.leafHeight * 0.82, 0.055,
          stone, leaf.rotation);
      }
    }
    // Enlarge and lower the floral rosette so it reads clearly on the
    // visible face of the capital, immediately beneath the abacus.
    addCorinthianFlower(frame, 0, height - 0.80, -depth / 2 - 0.80,
      Math.min(0.46, pilasterWidth * 0.44));
    addOrientedBox("Outer attic | Corinthian pilaster base", frame, 0, 0.42,
      -depth / 2 - 0.21, pilasterWidth + 0.26, 0.30, 0.42, trim);

    // Additive reference-led detailing: narrow vertical recessed flutes,
    // raised edge fillets, and layered base/capital mouldings. These sit on
    // the existing pilaster faces and do not alter their size or placement.
    const pilasterFace = -depth / 2 - 0.315;
    for (const x of [-pilasterWidth * 0.30, 0, pilasterWidth * 0.30]) {
      addOrientedBox("Outer attic | pilaster recessed vertical flute", frame, x, 5.90,
        pilasterFace - 0.012, 0.026, 9.55, 0.024, recess);
    }
    for (const side of [-1, 1]) {
      addOrientedBox("Outer attic | pilaster raised arris fillet", frame,
        side * (pilasterWidth * 0.43), 5.90, pilasterFace - 0.035,
        0.055, 9.62, 0.065, trim);
    }
    addOrientedBox("Outer attic | pilaster base lower torus", frame, 0, 0.24,
      -depth / 2 - 0.27, pilasterWidth + 0.34, 0.10, 0.52, stone);
    addOrientedBox("Outer attic | pilaster base upper fillet", frame, 0, 0.61,
      -depth / 2 - 0.285, pilasterWidth + 0.30, 0.075, 0.54, stone);
    addOrientedBox("Outer attic | pilaster capital lower neck moulding", frame, 0, height - 0.92,
      -depth / 2 - 0.30, pilasterWidth + 0.26, 0.075, 0.54, trim);
    addOrientedBox("Outer attic | pilaster capital crown fillet", frame, 0, height - 0.34,
      -depth / 2 - 0.30, pilasterWidth + 0.46, 0.075, 0.56, stone);
  }

  // Sweep each cap course as one curved solid along the complete surviving
  // north ellipse. Tangent-plane boxes leave wedge-shaped daylight seams on a
  // curved wall, even when their ends overlap; a swept mesh has no bay joints.
  const addContinuousCurvedCourse = (name, y, courseHeight, faceOffset, radialDepth, material) => {
    // The first attic wall panel is centred on bay 41 (180 degrees). End
    // every swept course at its actual tangent end plane above the return.
    const courseArcStart = getOuterBearingCourseArc(rx, ry, 0, 40, 0.12)[0];
    const intervals = [[courseArcStart, end]]
      .filter(([a, b]) => b - a > 1e-5);
    for (const [courseStart, courseEnd] of intervals) {
    const segments = 280;
    const course = new THREE.Group();
    course.name = name;
    const sectionPoint = (angle, radialOffset, verticalOffset) => {
      const frame = makeFrame(angle);
      const p = frame.point.clone()
        .addScaledVector(frame.inward, faceOffset + radialOffset);
      return new THREE.Vector3(p.x, y + verticalOffset, p.z);
    };
    // Build each longitudinal face as an indexed strip. Shared vertices
    // between adjacent samples let Three.js calculate continuous normals;
    // the previous triangle soup gave every segment a hard lighting seam.
    const addStrip = (suffix, samplePair) => {
      const positions = [];
      const indices = [];
      for (let i = 0; i <= segments; i++) {
        const angle = courseStart + (courseEnd - courseStart) * i / segments;
        const [a, b] = samplePair(angle);
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        if (i < segments) {
          const v = i * 2;
          indices.push(v, v + 2, v + 3, v, v + 3, v + 1);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const stripMaterial = material.clone();
      stripMaterial.side = THREE.DoubleSide;
      const mesh = new THREE.Mesh(geometry, stripMaterial);
      mesh.name = name + " | " + suffix;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      course.add(mesh);
    };
    const halfDepth = radialDepth / 2;
    const halfHeight = courseHeight / 2;
    addStrip("upper continuous face", angle => [
      sectionPoint(angle, halfDepth, halfHeight),
      sectionPoint(angle, -halfDepth, halfHeight)
    ]);
    addStrip("lower continuous face", angle => [
      sectionPoint(angle, -halfDepth, -halfHeight),
      sectionPoint(angle, halfDepth, -halfHeight)
    ]);
    addStrip("outer continuous face", angle => [
      sectionPoint(angle, -halfDepth, -halfHeight),
      sectionPoint(angle, -halfDepth, halfHeight)
    ]);
    addStrip("inner continuous face", angle => [
      sectionPoint(angle, halfDepth, halfHeight),
      sectionPoint(angle, halfDepth, -halfHeight)
    ]);
    const addEndCap = (angle, suffix, reverse = false) => {
      const points = [
        sectionPoint(angle, -halfDepth, -halfHeight),
        sectionPoint(angle, halfDepth, -halfHeight),
        sectionPoint(angle, halfDepth, halfHeight),
        sectionPoint(angle, -halfDepth, halfHeight)
      ];
      const ordered = reverse ? [points[0], points[3], points[2], points[1]] : points;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(
        ordered.flatMap(point => [point.x, point.y, point.z]), 3));
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      geometry.computeVertexNormals();
      const capMaterial = material.clone();
      capMaterial.side = THREE.DoubleSide;
      const cap = new THREE.Mesh(geometry, capMaterial);
      cap.name = name + " | " + suffix;
      cap.castShadow = true;
      cap.receiveShadow = true;
      course.add(cap);
    };
    addEndCap(courseStart, "closed segment end");
    addEndCap(courseEnd, "closed segment end", true);
    level.add(course);
    }
  };
  const slabY = height - 0.54;
  const slabFace = -depth / 2 - 0.22;
  addContinuousCurvedCourse("Outer attic | continuous Corinthian pier-top cap slab",
    slabY, 0.30, slabFace, 0.44, trim);
  addContinuousCurvedCourse("Outer attic | continuous pier-cap lower fillet",
    slabY - 0.125, 0.045, slabFace - 0.035, 0.50, stone);
  addContinuousCurvedCourse("Outer attic | continuous pier-cap upper fillet",
    slabY + 0.125, 0.045, slabFace - 0.035, 0.50, stone);

  // A continuous projecting plinth supports the flattened pilaster order.
  // Closely fitted bay stones preserve the lower arcade's exact register.
  for (const angle of moduleAngles) {
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.04;
    addOrientedBox("Outer attic | continuous pilaster plinth course", frame, 0, 0.16,
      -depth / 2 - 0.20, bayWidth, 0.34, 0.62, trim);
  }

  // Sweep the attic cornice courses around the north ellipse as continuous
  // solids. Per-bay tangent boxes created small daylight seams on the curve.
  addContinuousCurvedCourse("Outer attic | continuous molded cornice lower fascia",
    height - 0.10, 0.30, -depth / 2 - 0.13, 0.58, corniceMaterial);
  addContinuousCurvedCourse("Outer attic | continuous molded cornice transition",
    height + 0.12, 0.20, -depth / 2 - 0.19, 0.72, corniceMaterial);
  addContinuousCurvedCourse("Outer attic | continuous cornice lower astragal bead",
    height - 0.25, 0.075, -depth / 2 - 0.405, 0.66, trim);
  addContinuousCurvedCourse("Outer attic | continuous cornice fascia upper fillet",
    height + 0.015, 0.065, -depth / 2 - 0.505, 0.76, stone);
  addContinuousCurvedCourse("Outer attic | continuous cornice crown projecting bead",
    height + 0.225, 0.065, -depth / 2 - 0.575, 0.86, trim);
  addContinuousCurvedCourse("Outer attic | continuous solid upper coping",
    height + 0.32, 0.30, -depth / 2 - 0.24, 0.90, corniceMaterial);

  // The bold molded cornice remains continuous. Velarium mast sockets are
  // mounted through the OUTER VERTICAL SIDE of the attic at its upper edge:
  // their mouths face outward and project beyond the wall, never upward
  // through the horizontal coping surface.
  for (let bayIndex = 0; bayIndex < moduleAngles.length; bayIndex++) {
    const angle = moduleAngles[bayIndex];
    // Match the window/blank-bay alternation used by the attic masonry loop.
    // The corbel assembly below is emitted only for window bays.
    const windowBay = bayIndex % 2 === 0;
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.04;


    const socketXs = [-0.30, 0, 0.30].map(v => v * bayWidth);
    const socketWidth = Math.min(0.48, bayWidth * 0.12);
    const socketHeight = 0.38;
    const mouthWidth = Math.min(0.25, socketWidth * 0.58);
    const mouthHeight = 0.20;
    // Keep the socket mouths on the upper vertical wall face, just below
    // the cornice fascia. The previous elevation intersected the coping and
    // made the apertures read as dark interruptions across its top surface.
    const socketY = height - 0.48;
    const wallSide = -depth / 2 - 0.34;
    const mouthZ = -depth / 2 - 0.66;
    const rim = 0.075;

    // The complete mast-socket and corbel assembly belongs only to
    // window bays. Blank ashlar bays have uninterrupted stone faces: no
    // dark mouths, recessed tunnels, reveals, bosses, rims, hoods or sills.
    if (windowBay) {
      for (const x of socketXs) {
        addOrientedBox("Outer attic | outward-facing velarium mast socket opening", frame, x, socketY,
          mouthZ, mouthWidth, mouthHeight, 0.025, recess);
        for (const side of [-1, 1]) {
          addOrientedBox("Outer attic | velarium socket inner vertical reveal", frame,
            x + side * (mouthWidth / 2 - 0.012), socketY,
            wallSide - 0.025, 0.024, mouthHeight - 0.025, 0.24, recess);
          addOrientedBox("Outer attic | velarium socket inner horizontal reveal", frame, x,
            socketY + side * (mouthHeight / 2 - 0.012),
            wallSide - 0.025, mouthWidth - 0.025, 0.024, 0.24, recess);
        }
        if (windowBay) {
        // Window-bay sockets retain their dressed stone surrounds. Plain
        // blank bays keep only the flush aperture and its recessed tunnel.
        addOrientedBox("Outer attic | projecting velarium side-socket boss", frame, x, socketY,
          -depth / 2 - 0.43, socketWidth, socketHeight, 0.46, stone);
        addOrientedBox("Outer attic | velarium socket upper side rim", frame, x, socketY + mouthHeight / 2 + rim / 2,
          mouthZ - 0.018, mouthWidth + rim * 2, rim, 0.10, trim);
        addOrientedBox("Outer attic | velarium socket lower side rim", frame, x, socketY - mouthHeight / 2 - rim / 2,
          mouthZ - 0.018, mouthWidth + rim * 2, rim, 0.10, trim);
        for (const side of [-1, 1]) {
          addOrientedBox("Outer attic | velarium socket vertical side jamb", frame,
            x + side * (mouthWidth / 2 + rim / 2), socketY,
            mouthZ - 0.018, rim, mouthHeight, 0.10, trim);
        }
        // A subtle drip hood and projecting sill articulate window-bay sockets.
        addOrientedBox("Outer attic | velarium socket upper drip hood", frame, x,
          socketY + mouthHeight / 2 + rim + 0.025,
          mouthZ - 0.055, mouthWidth + 0.22, 0.055, 0.20, stone);
        addOrientedBox("Outer attic | velarium socket lower sill course", frame, x,
          socketY - mouthHeight / 2 - rim - 0.035,
          mouthZ - 0.075, mouthWidth + 0.24, 0.075, 0.24, trim);
      }

      // Velarium corbel assemblies are intentionally omitted from Storey 4.
    }
  }
  }

  // Small, irregularly spaced clamp-extraction scars in the exposed
  // travertine faces. These are shallow dark pockmarks, not through-holes.
  const scarMaterial = new THREE.MeshStandardMaterial({ color: 0x555b57, roughness: 1 });
  for (let i = 0; i < moduleAngles.length; i++) {
    const angle = moduleAngles[i];
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step;
    for (const scar of [
      { x: -bayWidth * 0.31, y: 1.65 + (i % 3) * 0.13, r: 0.045 },
      { x: bayWidth * 0.27, y: 8.05 + (i % 4) * 0.11, r: 0.052 }
    ]) {
      addOrientedDisc("Outer attic | iron-clamp extraction pockmark", frame,
        scar.x, scar.y, -depth / 2 - 0.035, scar.r, 0.025, scarMaterial);
    }
  }

  // Add the same curved right-angled triangular return at the attic's
  // first surviving wall panel. Its width follows that complete attic bay,
  // and its height is limited to the attic storey.
  const firstAtticPanel = level.children.find(child =>
    child.userData.type === "first-storey open arcade panel"
  );
  if (!firstAtticPanel) throw new Error("Missing first attic wall panel for triangular return.");
  addOuterFirstStoreyTerminalTriangle(level, materials, rx, ry, 4, firstAtticPanel);

  level.userData.generatedBays = bayCount;
  level.userData.southernStartReturn = "one curved Storey 4 right-angled triangular return matching the Storey 1 construction";
  level.userData.pilasterCount = pierAngles.length;
  level.userData.removedFirstTerminalPilasterAngleDegrees = THREE.MathUtils.radToDeg(removedTerminalPierAngle);
  level.userData.moduleRegister = "integer bay axes; one window bay alternates with one plain blank ashlar bay";
  level.userData.pilasterRegister = "half-bay axes; every attic pilaster aligns above a lower outer-arcade pier";
  level.userData.windowBays = windowBayCount;
  level.userData.windowGrouping = "one window bay followed by one blank ashlar bay, repeating continuously across the generated attic wall";
  level.userData.velariumCorbelsPerWindowBay = 0;
  level.userData.velariumSupportCoverage = "mast-socket assemblies on window bays only; no corbel brackets anywhere on Storey 4; blank ashlar bays have uninterrupted masonry faces";
  level.userData.velariumSocketsPerWindowBay = 3;
  level.userData.velariumSocketPlacement = "three outward-facing rectangular mast sockets on each window bay only; blank bays remain solid and uninterrupted; the horizontal coping remains solid and unperforated";
  level.userData.pilasterOrder = "flat Roman Corinthian pilasters: double acanthus-leaf crown with a central floral finial, seated on the existing continuous projecting plinth course";
  level.userData.masonryTexture = "shallow pockmarks representing extracted iron clamp locations";
  return level;
}

// The final north-side façade bay is centred at 13.5° after the 360° seam.
// Its tangent-plane masonry ends at half of the bay panel span. Solve for the
// ellipse point whose projection lands exactly on that end-face plane: the
// return meets the terminal panel flush, with no buried overlap or visible gap.
function getSouthernOuterWallTerminalAngle(rx, rz) {
  const terminalBayAngle = THREE.MathUtils.degToRad(13.5);
  const tangentRadius = Math.hypot(
    rx * Math.sin(terminalBayAngle),
    rz * Math.cos(terminalBayAngle)
  );
  const terminalPanelSpan = tangentRadius * WALL_BAY_ANGLE + 0.12;
  const terminalPoint = new THREE.Vector3(
    rx * Math.cos(terminalBayAngle), 0, rz * Math.sin(terminalBayAngle)
  );
  const terminalTangent = new THREE.Vector3(
    -rx * Math.sin(terminalBayAngle), 0, rz * Math.cos(terminalBayAngle)
  ).normalize();
  const target = terminalPanelSpan / 2;
  let low = terminalBayAngle;
  let high = terminalBayAngle + THREE.MathUtils.degToRad(5);
  for (let i = 0; i < 48; i++) {
    const middle = (low + high) / 2;
    const point = new THREE.Vector3(rx * Math.cos(middle), 0, rz * Math.sin(middle));
    const projectedRun = point.sub(terminalPoint).dot(terminalTangent);
    if (projectedRun < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}


function addSouthernOuterTriangleJunctionClosure(group, materials, rx, rz, startAngle, baseY, topY, depth) {
  const terminalAngle = THREE.MathUtils.degToRad(13.5);
  const tangentRadius = Math.hypot(rx * Math.sin(terminalAngle), rz * Math.cos(terminalAngle));
  const terminalSpan = tangentRadius * WALL_BAY_ANGLE + 0.12;
  const terminalPoint = new THREE.Vector3(rx * Math.cos(terminalAngle), 0, rz * Math.sin(terminalAngle));
  const tangent = new THREE.Vector3(-rx * Math.sin(terminalAngle), 0, rz * Math.cos(terminalAngle)).normalize();
  const inward = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const targetCentre = terminalPoint.clone().addScaledVector(tangent, terminalSpan / 2);
  const terminalNormal = new THREE.Vector3(
    Math.cos(terminalAngle) / rx, 0, Math.sin(terminalAngle) / rz
  ).normalize();
  const terminalOuterFace = targetCentre.clone().addScaledVector(terminalNormal, depth / 2);
  const terminalInnerFace = terminalOuterFace.clone().addScaledVector(inward, depth);
  const sourceNormal = new THREE.Vector3(
    Math.cos(startAngle) / rx, 0, Math.sin(startAngle) / rz
  ).normalize();
  const sourceCentre = new THREE.Vector3(rx * Math.cos(startAngle), 0, rz * Math.sin(startAngle));
  const source = [], target = [];
  const sourceOffsets = [-depth / 2, depth / 2, depth / 2, -depth / 2];
  const targetFaces = [terminalInnerFace, terminalOuterFace, terminalOuterFace, terminalInnerFace];
  const heights = [baseY, baseY, topY, topY];
  for (let i = 0; i < 4; i++) {
    const a = sourceCentre.clone().addScaledVector(sourceNormal, sourceOffsets[i]);
    a.y = heights[i]; source.push(a);
    const b = targetFaces[i].clone();
    b.y = heights[i]; target.push(b);
  }
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, base = positions.length / 3;
    for (const p of [source[i], source[j], target[j], target[i]]) {
      positions.push(p.x, p.y, p.z);
      uvs.push((p.x + p.z) * 0.34, p.y * 0.34);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const material = createArchitecturalGreyMaterial(materials.travertine, 0x858b86, 241, 0.055, 0.98);
  material.side = THREE.DoubleSide;
  const closure = new THREE.Mesh(geometry, material);
  closure.name = "Outer wall | triangular-return exact two-face terminal junction closure";
  closure.castShadow = true; closure.receiveShadow = true;
  closure.userData = { type: "terminal masonry closure", alignment: "independently joins inner and outer thickness-face endpoints", baseY, topY, thickness: depth };
  group.add(closure);
  return closure;
}


/**
 * Build the southern outer-wall return once as a single full-height shell.
 * All four legacy storey entry points delegate here, so the result has no
 * storey-to-storey mesh boundaries, duplicated closure faces, or horizontal
 * seams. The outer arcade and its bearing courses remain independent.
 */
function buildSouthernOuterTriangleReturn(parent, materials, receivingDatum) {
  if (parent.userData.southernOuterTriangleReturn) {
    return parent.userData.southernOuterTriangleReturn;
  }

  const rx = receivingDatum.rx + 19.5;
  const rz = receivingDatum.ry + 19.5;
  let startAngle = getSouthernOuterWallTerminalAngle(rx, rz);
  if (startAngle < THREE.MathUtils.degToRad(375)) startAngle += Math.PI * 2;
  const totalHeight = 49.5;
  const fullExtension = totalHeight / Math.tan(THREE.MathUtils.degToRad(70));
  const depth = WALL_REGISTER.wallDepth;
  const meanRadius = (rx + rz) / 2;
  const endAngle = startAngle + fullExtension / meanRadius;
  const sampleCount = 128;
  const masonry = createArchitecturalGreyMaterial(materials.travertine, 0x858b86, 241, 0.055, 0.98);

  const radialPoint = (angle, offset, y) => {
    const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / rz).normalize();
    const point = new THREE.Vector3(rx * Math.cos(angle), 0, rz * Math.sin(angle))
      .addScaledVector(normal, offset);
    point.y = y;
    return point;
  };

  const group = new THREE.Group();
  group.name = "Outer wall | southern triangular return | one continuous full-height mass";
  group.userData = {
    side: "southern",
    sourceEndpointDegrees: 375,
    baseStartAngleDegrees: THREE.MathUtils.radToDeg(startAngle),
    baseEndAngleDegrees: THREE.MathUtils.radToDeg(endAngle),
    storeys: [1, 2, 3, 4],
    totalHeight,
    totalBaseExtension: fullExtension,
    thickness: depth,
    triangleAngles: { apex: 20, farBase: 70, wallJunctionBase: 90 },
    shape: "single uninterrupted 49.5 m high 20-70-90 curved triangular return",
    construction: "one full-height curved masonry shell with continuous inner and outer faces, base, hypotenuse and one terminal junction closure",
    storeySeams: false,
    outerArcadeChanged: false,
    bearingCoursesChanged: false
  };

  const positions = [], uvs = [];
  const tri = (a, b, c) => {
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z);
      // The continuous terminal shell is custom BufferGeometry; project
      // stable world-space UVs so the travertine grain spans every face.
      uvs.push((point.x + point.z) * 0.34, point.y * 0.34);
    }
  };

  for (let i = 0; i < sampleCount; i++) {
    const t0 = i / sampleCount;
    const t1 = (i + 1) / sampleCount;
    const a0 = startAngle + (endAngle - startAngle) * t0;
    const a1 = startAngle + (endAngle - startAngle) * t1;
    const h0 = totalHeight * (1 - t0);
    const h1 = totalHeight * (1 - t1);

    const ob0 = radialPoint(a0, -depth / 2, 0);
    const ob1 = radialPoint(a1, -depth / 2, 0);
    const ot0 = radialPoint(a0, -depth / 2, h0);
    const ot1 = radialPoint(a1, -depth / 2, h1);
    const ib0 = radialPoint(a0, depth / 2, 0);
    const ib1 = radialPoint(a1, depth / 2, 0);
    const it0 = radialPoint(a0, depth / 2, h0);
    const it1 = radialPoint(a1, depth / 2, h1);

    // Continuous exterior and interior skins, curved base and sloping top.
    // At the tapered final sample, each skin quad collapses to one triangle.
    // Emit only its non-zero-area half instead of retaining a degenerate face.
    if (i === sampleCount - 1) {
      tri(ob0, ot1, ot0);
      tri(ib0, it0, it1);
    } else {
      tri(ob0, ob1, ot1); tri(ob0, ot1, ot0);
      tri(ib0, it1, ib1); tri(ib0, it0, it1);
    }
    tri(ob0, ib1, ob1); tri(ob0, ib0, ib1);
    tri(ot0, ot1, it1); tri(ot0, it1, it0);
  }

  // One full-height source end and one tapered far tip; no per-storey caps.
  const jo = radialPoint(startAngle, -depth / 2, 0);
  const jt = radialPoint(startAngle, -depth / 2, totalHeight);
  const ji = radialPoint(startAngle, depth / 2, 0);
  const jit = radialPoint(startAngle, depth / 2, totalHeight);
  tri(jo, jt, jit); tri(jo, jit, ji);

  // The two curved skins converge to a shared tip line; no cap has area there.

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, masonry);
  mesh.name = "Outer wall | southern triangular return | continuous full-height curved masonry";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = {
    side: "southern outer-wall terminal",
    shape: "one continuous four-storey 20-70-90 triangular profile",
    totalHeight,
    totalBaseExtension: fullExtension,
    thickness: depth,
    continuousInnerFace: true,
    continuousOuterFace: true,
    continuousHypotenuse: true,
    storeySeams: false
  };
  group.add(mesh);
  addSouthernOuterTriangleJunctionClosure(group, materials, rx, rz, startAngle, 0, totalHeight, depth);
  parent.add(group);
  parent.userData.southernOuterTriangleReturn = group;
  return group;
}

export function buildSouthernOuterTriangleFirstStorey(parent, materials, receivingDatum) {
  return buildSouthernOuterTriangleReturn(parent, materials, receivingDatum);
}

export function buildSouthernOuterTriangleSecondStorey(parent, materials, receivingDatum) {
  return buildSouthernOuterTriangleReturn(parent, materials, receivingDatum);
}

export function buildSouthernOuterTriangleThirdStorey(parent, materials, receivingDatum) {
  return buildSouthernOuterTriangleReturn(parent, materials, receivingDatum);
}

export function buildSouthernOuterTriangleFourthStorey(parent, materials, receivingDatum) {
  return buildSouthernOuterTriangleReturn(parent, materials, receivingDatum);
}
