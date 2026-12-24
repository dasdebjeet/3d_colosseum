import * as THREE from "three";
import { buildInnerWallFirstStorey, createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";

// Both outer-wall levels share the exact first-storey ellipse and bay register.
// The source 210-degree arc is rotated by the outerFacade parent so it faces
// project north (+Z); the southern loss sector remains excluded.
const SURVIVING_ARC = Object.freeze([165, 375]);
const STOREY_HEIGHT = 12;

export function buildOuterFacadeFirstStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  const wall = buildInnerWallFirstStorey(parent, materials, rx, ry, {
    name: "Outer wall | monumental first arcade | north-aligned",
    survivingArc: SURVIVING_ARC,
    materialStyle: "outer-facade",
    columnOrder: "doric",
    pierWidth: 2.4,
    restoreFirstStoreyPierBase: true,
    profiledOuterFace: true,
    continuousBearingCourse: true,
    springerReveal: 0.02,
    standardOpeningRatio: 0.52,
    storeyLabel: "outer-first-storey"
  });
  wall.userData.orientationCorrection = "inherits 180-degree outerFacade parent rotation; complete 210-degree arc faces project north (+Z)";
  return wall;
}

export function buildOuterFacadeSecondStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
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
    storeyLabel: "outer-second-storey"
  });
  arcade.userData.stage = "storey 2";
  arcade.userData.architecturalOrder = "matches outer first-storey Tuscan/Doric engaged-pier treatment";
  return level;
}

export function buildOuterFacadeThirdStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  const level = new THREE.Group();
  level.name = "Outer wall | monumental third arcade | matching exterior order | north only";
  level.position.y = STOREY_HEIGHT * 2;
  level.userData = {
    storey: 3,
    datum: "24 m above the first-storey base datum",
    structuralAlignment: "same ellipse, 80-bay register and pier centrelines as storeys 1 and 2",
    architecturalOrder: "third exterior arcade uses the Corinthian order, with fluted engaged shafts and acanthus-enriched capitals",
    survivingArcDegrees: SURVIVING_ARC,
    southernSector: "excluded; no third-storey geometry generated"
  };

  parent.add(level);
  const arcade = buildInnerWallFirstStorey(level, materials, rx, ry, {
    name: "Outer wall | third-storey exterior arcade",
    survivingArc: SURVIVING_ARC,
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
    storeyLabel: "outer-third-storey"
  });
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
  const start = THREE.MathUtils.degToRad(165);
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
    survivingArcDegrees: [165, 375],
    southernSector: "excluded; no fourth-storey geometry generated",
    architecturalFeatures: "solid travertine curtain wall; shallow Corinthian pilasters with double acanthus-leaf crowns and central floral finials on continuous projecting plinths; grouped recessed rectangular windows separated by blank ashlar bays; three individually detailed velarium corbels above every attic wall bay; three projecting mast-socket bosses per bay, with rectangular mouths facing outward from the upper vertical exterior side of the attic wall; bold molded cornice; iron-clamp extraction pockmarks",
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
  const addOrientedBox = (name, frame, x, y, z, sx, sy, sz, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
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
  for (let i = 0; i < WALL_REGISTER.bays; i++) {
    const moduleAngle = i * WALL_BAY_ANGLE;
    const pierAngle = (i + 0.5) * WALL_BAY_ANGLE;
    if (isNorthArcAngle(moduleAngle)) moduleAngles.push(moduleAngle);
    if (isNorthArcAngle(pierAngle)) pierAngles.push(pierAngle);
  }
  // Keep the arc in continuous architectural order across the 360° seam.
  // Windows alternate one bay on, one complete plain ashlar bay off.
  const arcOrder = angle => (THREE.MathUtils.radToDeg(angle) - 165 + 360) % 360;
  moduleAngles.sort((a, b) => arcOrder(a) - arcOrder(b));
  pierAngles.sort((a, b) => arcOrder(a) - arcOrder(b));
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
      addOrientedBox("Outer attic | window-bay lower ashlar panel", frame, 0, openingBottom / 2, 0,
        bayWidth, openingBottom, depth, wall);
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
      addOrientedBox("Outer attic | plain blank ashlar field", frame, 0, height / 2, 0,
        bayWidth, height, depth, wall);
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
        const angle = start + (end - start) * i / segments;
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
    addEndCap(start, "closed north-west end");
    addEndCap(end, "closed north-east end", true);
    level.add(course);
    return course;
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

    for (const x of socketXs) {
      // Projecting travertine socket boss fixed to the upper outer side face.
      addOrientedBox("Outer attic | projecting velarium side-socket boss", frame, x, socketY,
        -depth / 2 - 0.43, socketWidth, socketHeight, 0.46, stone);
      // Dark rectangular mouth on the outward-facing vertical surface.
      addOrientedBox("Outer attic | outward-facing velarium mast socket opening", frame, x, socketY,
        mouthZ, mouthWidth, mouthHeight, 0.025, recess);
      // Four raised stone arrises frame the aperture while leaving its centre open.
      addOrientedBox("Outer attic | velarium socket upper side rim", frame, x, socketY + mouthHeight / 2 + rim / 2,
        mouthZ - 0.018, mouthWidth + rim * 2, rim, 0.10, trim);
      addOrientedBox("Outer attic | velarium socket lower side rim", frame, x, socketY - mouthHeight / 2 - rim / 2,
        mouthZ - 0.018, mouthWidth + rim * 2, rim, 0.10, trim);
      for (const side of [-1, 1]) {
        addOrientedBox("Outer attic | velarium socket vertical side jamb", frame,
          x + side * (mouthWidth / 2 + rim / 2), socketY,
          mouthZ - 0.018, rim, mouthHeight, 0.10, trim);
      }
      // Short dark reveals give the side-facing socket a visible tunnel depth.
      for (const side of [-1, 1]) {
        addOrientedBox("Outer attic | velarium socket inner vertical reveal", frame,
          x + side * (mouthWidth / 2 - 0.012), socketY,
          wallSide - 0.025, 0.024, mouthHeight - 0.025, 0.24, recess);
        addOrientedBox("Outer attic | velarium socket inner horizontal reveal", frame, x,
          socketY + side * (mouthHeight / 2 - 0.012),
          wallSide - 0.025, mouthWidth - 0.025, 0.024, 0.24, recess);
      }
      // A subtle drip hood and projecting sill articulate the socket mouth
      // without narrowing its clear opening or piercing the coping above.
      addOrientedBox("Outer attic | velarium socket upper drip hood", frame, x,
        socketY + mouthHeight / 2 + rim + 0.025,
        mouthZ - 0.055, mouthWidth + 0.22, 0.055, 0.20, stone);
      addOrientedBox("Outer attic | velarium socket lower sill course", frame, x,
        socketY - mouthHeight / 2 - rim - 0.035,
        mouthZ - 0.075, mouthWidth + 0.24, 0.075, 0.24, trim);

      // Three substantial travertine brackets remain below the sockets,
      // aligned to their respective mast positions in every attic bay.
      const corbelY = 7.15 + 0.80 + 0.28;
      const corbelWidth = Math.min(0.48, bayWidth * 0.12);
      const corbelFace = -depth / 2 - 0.38;
      addOrientedBox("Outer attic | velarium corbel stepped lower foot", frame, x, corbelY - 0.22,
        corbelFace - 0.04, corbelWidth * 1.22, 0.12, 0.98, trim);
      addOrientedBox("Outer attic | velarium corbel sloped bracket body", frame, x, corbelY,
        corbelFace, corbelWidth, 0.56, 0.92, stone);
      addOrientedBox("Outer attic | velarium corbel neck moulding", frame, x, corbelY + 0.20,
        corbelFace - 0.055, corbelWidth * 1.12, 0.10, 1.02, trim);
      addOrientedBox("Outer attic | velarium corbel bearing cap", frame, x, corbelY + 0.30,
        -depth / 2 - 0.46, Math.min(0.60, bayWidth * 0.15), 0.14, 1.08, trim);
      addOrientedBox("Outer attic | velarium corbel cap upper course", frame, x, corbelY + 0.39,
        -depth / 2 - 0.47, Math.min(0.52, bayWidth * 0.13), 0.06, 0.98, stone);
      // Small carved boss and four-petal rosette enrich the exposed face of
      // each bracket; these sit clear of the bearing cap and do not alter load geometry.
      const corbelFaceDetail = corbelFace - 0.50;
      addOrientedEllipsoid("Outer attic | velarium corbel central carved boss", frame,
        x, corbelY - 0.015, corbelFaceDetail, 0.13, 0.13, 0.055, trim);
      for (const petal of [
        { dx: -0.075, dy: 0, rotation: -0.35 },
        { dx: 0.075, dy: 0, rotation: 0.35 },
        { dx: 0, dy: -0.075, rotation: Math.PI / 2 },
        { dx: 0, dy: 0.075, rotation: Math.PI / 2 }
      ]) {
        addOrientedEllipsoid("Outer attic | velarium corbel rosette petal", frame,
          x + petal.dx, corbelY - 0.015 + petal.dy, corbelFaceDetail - 0.018,
          0.075, 0.12, 0.045, stone, petal.rotation);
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

  level.userData.generatedBays = bayCount;
  level.userData.pilasterCount = pierAngles.length;
  level.userData.moduleRegister = "integer bay axes; one window bay alternates with one plain blank ashlar bay";
  level.userData.pilasterRegister = "half-bay axes; every attic pilaster aligns above a lower outer-arcade pier";
  level.userData.windowBays = windowBayCount;
  level.userData.windowGrouping = "one window bay followed by one blank ashlar bay, repeating continuously across the generated attic wall";
  level.userData.velariumCorbelsPerBay = 3;
  level.userData.velariumSupportCoverage = "every attic wall bay, including blank ashlar bays";
  level.userData.velariumSocketsPerBay = 3;
  level.userData.velariumSocketPlacement = "three outward-facing rectangular socket mouths projecting from the upper vertical exterior side face; the horizontal coping remains solid and unperforated";
  level.userData.pilasterOrder = "flat Roman Corinthian pilasters: double acanthus-leaf crown with a central floral finial, seated on the existing continuous projecting plinth course";
  level.userData.masonryTexture = "shallow pockmarks representing extracted iron clamp locations";
  return level;
}


// Four-storey triangular return at the RIGHT-HAND end of the northern
// outer façade. Each storey is a separate, properly dressed masonry mass;
// the four trapezoidal courses meet on continuous horizontal bearing joints.
// The return starts flush at the façade end and steps outward to the circular
// base. It is not laid over the face of the existing outer wall.
export function buildNorthernOuterEndButtress(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const rz = receivingDatum.ry + 19.5;
  const height = 49.5;
  const extension = 24;
  const depth = WALL_REGISTER.wallDepth;
  const meanRadius = (rx + rz) / 2;
  // Keep the terminal anchor exactly where it is: the 165-degree datum
  // with the same 8 cm keyed overlap. Reverse the diagonal sweep so the
  // return moves to the opposite (right-hand) side of the fixed terminal.
  const terminalBayEdge = THREE.MathUtils.degToRad(165);
  const startAngle = terminalBayEdge - 0.08 / meanRadius;
  const angularSpan = -extension / meanRadius;
  // Match the real outer-façade datums: lower arcade, second arcade,
  // third arcade/crown, then the solid attic. Equal 12.375 m bands drifted
  // away from the existing storey joints and made the return look misaligned.
  const storeyBreaks = [0, 12, 24, 37, height];
  // Reuse the exact exterior-façade masonry recipes: identical source
  // materials, colour values, procedural grain seeds, bump response and
  // roughness to the adjoining outer-wall piers and ashlar fields.
  const stone = createArchitecturalGreyMaterial(materials.tufa, 0x898e89, 83, 0.066, 0.97);
  const dressedStone = createArchitecturalGreyMaterial(materials.pale, 0x9da19d, 71, 0.052, 0.94);
  const archivoltStone = createArchitecturalGreyMaterial(materials.brick, 0x777d79, 97, 0.058, 0.98);
  const joint = new THREE.MeshStandardMaterial({ color: 0x626762, roughness: 1 });
  const returnWall = new THREE.Group();
  returnWall.name = "Northern outer wall | integrated four-storey triangular end return";
  const angleAtHeight = y => startAngle + angularSpan * (1 - y / height);
  // The return is an exterior buttress: shift its full thickness outward
  // so its inner broad face keys directly against the outer façade's exterior
  // face, rather than straddling the wall centreline or projecting into the arena.
  const pointAt = (angle, radialOffset, y) => [
    (rx + depth + radialOffset) * Math.cos(angle),
    y,
    (rz + depth + radialOffset) * Math.sin(angle)
  ];
  const addCurve = (name, points, radius, material, parentGroup = returnWall) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 2), radius, 6, false), material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parentGroup.add(mesh);
    return mesh;
  };

  // The return is a solid end wall, but its two broad faces still carry the
  // same arcade rhythm as the adjoining façade. Recessed blind arches, dark
  // archivolts, pale imposts and keystones prevent the triangular mass from
  // reading as a smooth featureless wedge.
  const recess = new THREE.MeshStandardMaterial({
    color: 0x4d5551,
    roughness: 1,
    side: THREE.DoubleSide
  });
  const facePoint = (side, x, y, extra = 0.055) => {
    const centreAngle = (startAngle + angleAtHeight(y)) / 2;
    return pointAt(centreAngle + x / meanRadius, side * (depth / 2 + extra), y);
  };
  const addFaceBlock = (name, side, x, y, width, blockHeight, blockDepth, material) => {
    const centreAngle = (startAngle + angleAtHeight(y)) / 2 + x / meanRadius;
    const tangent = new THREE.Vector3(-rx * Math.sin(centreAngle), 0, rz * Math.cos(centreAngle)).normalize();
    const inward = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, blockHeight, blockDepth), material);
    mesh.name = name;
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      tangent, new THREE.Vector3(0, 1, 0), inward
    ));
    mesh.position.set(...facePoint(side, x, y, 0.11));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    returnWall.add(mesh);
    return mesh;
  };
  const addBlindArch = (side, storey, centreX, sillY, springY, halfWidth) => {
    const shape = new THREE.Shape();
    shape.moveTo(-halfWidth, sillY);
    shape.lineTo(halfWidth, sillY);
    shape.lineTo(halfWidth, springY);
    for (let i = 0; i <= 28; i++) {
      const theta = i / 28 * Math.PI;
      shape.lineTo(halfWidth * Math.cos(theta), springY + halfWidth * Math.sin(theta));
    }
    shape.closePath();

    const panelGeometry = new THREE.ShapeGeometry(shape, 28);
    const positions = panelGeometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) + centreX;
      const y = positions.getY(i);
      const p = facePoint(side, x, y, 0.065);
      positions.setXYZ(i, p[0], p[1], p[2]);
    }
    positions.needsUpdate = true;
    panelGeometry.computeVertexNormals();
    const panel = new THREE.Mesh(panelGeometry, recess);
    panel.name = `Northern outer return | storey ${storey} | recessed blind arch panel`;
    panel.castShadow = false;
    panel.receiveShadow = true;
    returnWall.add(panel);

    const jambPoints = [];
    for (let i = 0; i <= 8; i++) {
      const y = sillY + (springY - sillY) * i / 8;
      jambPoints.push(facePoint(side, centreX - halfWidth, y, 0.14));
    }
    addCurve(`Northern outer return | storey ${storey} | blind-arch left jamb`, jambPoints, 0.085, archivoltStone);
    addCurve(`Northern outer return | storey ${storey} | blind-arch right jamb`,
      jambPoints.map((_, i) => facePoint(side, centreX + halfWidth, sillY + (springY - sillY) * i / 8, 0.14)),
      0.085, archivoltStone);

    const archPoints = [];
    for (let i = 0; i <= 32; i++) {
      const theta = Math.PI - i / 32 * Math.PI;
      archPoints.push(facePoint(side,
        centreX + halfWidth * Math.cos(theta),
        springY + halfWidth * Math.sin(theta),
        0.15));
    }
    addCurve(`Northern outer return | storey ${storey} | dressed blind-arch archivolt`,
      archPoints, 0.115, archivoltStone);

    addFaceBlock(`Northern outer return | storey ${storey} | left arch impost`,
      side, centreX - halfWidth, springY, 0.42, 0.28, 0.24, dressedStone);
    addFaceBlock(`Northern outer return | storey ${storey} | right arch impost`,
      side, centreX + halfWidth, springY, 0.42, 0.28, 0.24, dressedStone);
    addFaceBlock(`Northern outer return | storey ${storey} | carved arch keystone`,
      side, centreX, springY + halfWidth - 0.04, 0.44, 0.54, 0.25, dressedStone);
  };

  // Construct four individual trapezoidal storey masses. The upper and lower
  // outlines follow one uninterrupted diagonal, while each level has a real
  // horizontal bearing interface and its own dressed masonry.
  for (let storey = 0; storey < 4; storey++) {
    const y0 = storeyBreaks[storey];
    const y1 = storeyBreaks[storey + 1];
    const storeyHeight = y1 - y0;
    const a0 = angleAtHeight(y0);
    const a1 = angleAtHeight(y1);
    const vertices = [];
    for (const radial of [-depth / 2, depth / 2]) {
      vertices.push(
        ...pointAt(startAngle, radial, y0),
        ...pointAt(startAngle, radial, y1),
        ...pointAt(a1, radial, y1),
        ...pointAt(a0, radial, y0)
      );
    }
    const faces = [
      0,1,2, 0,2,3,       // first exposed face
      4,6,5, 4,7,6,       // opposite exposed face
      0,4,5, 0,5,1,       // vertical façade-end joint
      3,2,6, 3,6,7,       // sloping end
      0,3,7, 0,7,4,       // lower bearing
      1,5,6, 1,6,2        // upper bearing
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const levelMaterial = stone.clone();
    levelMaterial.side = THREE.DoubleSide;
    const mass = new THREE.Mesh(geometry, levelMaterial);
    mass.name = `Northern outer return | storey ${storey + 1} masonry mass`;
    mass.castShadow = true;
    mass.receiveShadow = true;
    mass.userData = { storey: storey + 1, totalStoreys: 4, baseY: y0, topY: y1 };
    returnWall.add(mass);

    // Match the terminal wall's arcade language with three lower arches,
    // three second-storey arches, two third-storey arches and one attic arch.
    // The opening count reduces with the taper so every recess stays inside
    // the actual triangular face rather than hanging over its sloping edge.
    const archCounts = [3, 3, 2, 1];
    const archSpringY = y0 + storeyHeight * 0.56;
    const availableWidth = Math.abs(angleAtHeight(archSpringY) - startAngle) * meanRadius;
    const archWidth = Math.min(2.6, availableWidth * 0.58);
    const halfArchWidth = archWidth / 2;
    const archSillY = y0 + Math.min(1.15, storeyHeight * 0.12);
    const count = archCounts[storey];
    const centreOffsets = count === 3
      ? [-availableWidth * 0.29, 0, availableWidth * 0.29]
      : count === 2
        ? [-availableWidth * 0.22, availableWidth * 0.22]
        : [0];
    for (const side of [-1, 1]) {
      for (const centreX of centreOffsets) {
        addBlindArch(side, storey + 1, centreX, archSillY, archSpringY, halfArchWidth);
      }
    }

    // Two fine ashlar bed joints per storey on both faces, with staggered
    // vertical joints. These are shallow, recessed-looking stone joints,
    // not bright raised stripes.
    for (const side of [-1, 1]) {
      const faceOffset = side * (depth / 2 + 0.018);
      for (const fraction of [0.34, 0.68]) {
        const y = y0 + storeyHeight * fraction;
        const a = angleAtHeight(y);
        addCurve("Northern outer return | recessed horizontal ashlar bed joint",
          [pointAt(startAngle, faceOffset, y), pointAt((startAngle + a) / 2, faceOffset, y), pointAt(a, faceOffset, y)],
          0.026, joint);
      }
      const perpends = storey % 2 === 0 ? [0.32, 0.68] : [0.48];
      for (const fraction of perpends) {
        const y = y0 + storeyHeight * fraction;
        const a = angleAtHeight(y);
        addCurve("Northern outer return | staggered ashlar perpend",
          [pointAt(a, faceOffset, y0 + 0.10), pointAt(a, faceOffset, (y0 + y1) / 2), pointAt(a, faceOffset, y1 - 0.10)],
          0.022, joint);
      }
    }

    // Dressed end quoins and a narrow darker shadow fillet carry the
    // same pale-support / darker-joint hierarchy as the outer arcade.
    // Keep these details confined to the exposed return, never laid over
    // the adjoining outer-wall face.
    const endFrameA = pointAt(startAngle, depth / 2 + 0.035, y0);
    const endFrameB = pointAt(startAngle, depth / 2 + 0.035, y1);
    addCurve("Northern outer return | dressed terminal edge quoin", [
      endFrameA,
      pointAt(startAngle, depth / 2 + 0.035, (y0 + y1) / 2),
      endFrameB
    ], 0.115, dressedStone);

    // A continuous, restrained projecting stringcourse marks each storey
    // without breaking the sloping silhouette or making a second wall layer.
    if (storey > 0) {
      const y = y0;
      const a = angleAtHeight(y);
      for (const side of [-1, 1]) {
        const faceOffset = side * (depth / 2 + 0.045);
        const points = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          points.push(pointAt(startAngle + (a - startAngle) * t, faceOffset, y));
        }
        addCurve("Northern outer return | storey bearing stringcourse", points, 0.105, dressedStone);
      }
    }
  }

  // A subtle darker stone fillet sits immediately below the pale coping,
  // matching the shadow-line treatment used around the exterior arcade.
  const filletPoints = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    filletPoints.push(pointAt(startAngle + angularSpan * t, 0, height * (1 - t) - 0.18));
  }
  addCurve("Northern outer return | sloping attic shadow fillet", filletPoints, 0.045, archivoltStone);

  // One dressed sloping coping, fitted to the diagonal edge of the four
  // storeys. It is narrow and flush enough to read as the wall's own crown.
  const copingPoints = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const y = height * (1 - t);
    copingPoints.push(pointAt(startAngle + angularSpan * t, 0, y));
  }
  addCurve("Northern outer return | sloping dressed-stone coping", copingPoints, 0.13, dressedStone);

  // The base bearing follows the receiving ellipse and meets the circular
  // foundation continuously. A low plinth gives the return the same grounded
  // masonry language as the outer façade.
  const plinthPoints = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    plinthPoints.push(pointAt(startAngle + angularSpan * t, 0, 0.16));
  }
  addCurve("Northern outer return | continuous curved base plinth", plinthPoints, 0.16, dressedStone);

  returnWall.position.y = 0;
  returnWall.userData = {
    side: "north",
    position: "right-hand terminal end at source-local 165-degree datum after outerFacade 180-degree rotation",
    profile: "four-storey triangular masonry return; four separate trapezoidal masses with continuous diagonal silhouette",
    storeys: 4,
    storeyBreaks,
    height,
    horizontalExtension: extension,
    wallDepth: depth,
    terminalStartAngleDegrees: THREE.MathUtils.radToDeg(startAngle),
    integration: "fixed at the terminal 165-degree outer-façade datum with the original 8 cm structural overlap; full wall thickness shifted outward so the inner broad face keys against the exterior façade face; diagonal sweep reversed to the right-hand side without moving the anchor",
    southernGeometryChanged: false
  };
  parent.add(returnWall);
  return returnWall;
}
