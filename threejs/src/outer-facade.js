import * as THREE from "three";
import { buildInnerWallFirstStorey } from "./inner-wall-foundation.js";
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
    architecturalFeatures: "solid travertine curtain wall; shallow Corinthian pilasters on continuous projecting plinths; grouped recessed rectangular windows separated by blank ashlar bays; three individually detailed velarium corbels above every window bay, each aligned to a matching rectangular cornice socket; bold molded cornice; iron-clamp extraction pockmarks"
  };
  parent.add(level);

  const stone = materials.pale;
  const wall = materials.tufa;
  const trim = materials.pale;
  const recess = new THREE.MeshStandardMaterial({ color: 0x342d25, roughness: 1 });
  const corniceMaterial = materials.pale;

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
  const addAcanthusLeaf = (frame, x, y, z, width, height, rotation) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -height / 2);
    shape.quadraticCurveTo(-width * 0.82, -height * 0.12, 0, height / 2);
    shape.quadraticCurveTo(width * 0.82, -height * 0.12, 0, -height / 2);
    const geometry = new THREE.ShapeGeometry(shape, 12);
    geometry.rotateZ(rotation);
    const leaf = new THREE.Mesh(geometry, trim);
    leaf.name = "Outer attic | flattened Corinthian acanthus leaf";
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
    const bayWidth = tangentRadius * step - 0.16;
    const windowBay = i % 2 === 0;
    if (windowBay) windowBayCount++;
    const openingWidth = Math.min(1.45, bayWidth * 0.24);
    const openingBottom = 5.35;
    const openingTop = 7.15;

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
      // A dark recessed reveal sits behind the through-opening to make its
      // depth legible without turning the attic into a row of open arcades.
      addOrientedBox("Outer attic | recessed rectangular window shadow", frame, 0,
        (openingBottom + openingTop) / 2, depth * 0.30,
        openingWidth * 0.88, openingTop - openingBottom - 0.16, 0.08, recess);
      addOrientedBox("Outer attic | dressed window sill", frame, 0, openingBottom + 0.04,
        -depth / 2 - 0.08, openingWidth + 0.32, 0.16, 0.42, trim);
      addOrientedBox("Outer attic | dressed window lintel", frame, 0, openingTop - 0.04,
        -depth / 2 - 0.08, openingWidth + 0.32, 0.16, 0.42, trim);
    } else {
      addOrientedBox("Outer attic | plain blank ashlar field", frame, 0, height / 2, 0,
        bayWidth, height, depth, wall);
      // Blank travertine bay: retain the plain ashlar face, with no shield
      // relief or other applied ornament.
    }

    // Fine recessed ashlar joints break the attic's broad wall fields into
    // readable masonry courses. Bed joints remain clear of the window reveals;
    // staggered perpends stay outside each opening.
    const jointMaterial = materials.tufa.clone();
    jointMaterial.color.set(0x6f5c49);
    jointMaterial.roughness = 1;
    const faceZ = -depth / 2 - 0.026;
    for (const y of [2.55, 5.05, 7.55, 10.05]) {
      if (windowBay && y > openingBottom - 0.18 && y < openingTop + 0.18) continue;
      addOrientedBox("Outer attic | horizontal ashlar bed joint", frame, 0, y,
        faceZ, bayWidth - 0.18, 0.032, 0.026, jointMaterial);
    }
    for (let course = 0; course < 5; course++) {
      const x = (course % 2 === 0 ? 1 : -1) * bayWidth * 0.25;
      const y0 = course * 2.5 + 0.10;
      const y1 = (course + 1) * 2.5 - 0.10;
      addOrientedBox("Outer attic | staggered ashlar perpend", frame, x, (y0 + y1) / 2,
        faceZ, 0.034, y1 - y0, 0.026, jointMaterial);
    }
  }

  // Flat pilasters mark the attic bay rhythm and align with the arcade
  // supports below. They remain shallow wall strips, not another column order.
  for (const angle of pierAngles) {
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const pilasterWidth = Math.min(0.78, tangentRadius * step * 0.13);
    addOrientedBox("Outer attic | shallow Corinthian pilaster shaft", frame, 0, height / 2,
      -depth / 2 - 0.15, pilasterWidth, height - 0.92, 0.30, stone);
    addOrientedBox("Outer attic | Corinthian pilaster capital abacus", frame, 0, height - 0.54,
      -depth / 2 - 0.22, pilasterWidth + 0.38, 0.30, 0.44, trim);
    addOrientedBox("Outer attic | Corinthian capital neck", frame, 0, height - 0.79,
      -depth / 2 - 0.20, pilasterWidth + 0.18, 0.22, 0.38, stone);
    // Three pointed acanthus leaves articulate the shallow capital while
    // keeping the order flattened against the curtain wall.
    for (const leaf of [
      { x: -pilasterWidth * 0.27, rotation: -0.34 },
      { x: 0, rotation: 0 },
      { x: pilasterWidth * 0.27, rotation: 0.34 }
    ]) {
      addAcanthusLeaf(frame, leaf.x, height - 0.55, -depth / 2 - 0.455,
        pilasterWidth * 0.31, 0.30, leaf.rotation);
    }
    addOrientedBox("Outer attic | Corinthian pilaster base", frame, 0, 0.42,
      -depth / 2 - 0.21, pilasterWidth + 0.26, 0.30, 0.42, trim);
  }

  // A continuous projecting plinth supports the flattened pilaster order.
  // Closely fitted bay stones preserve the lower arcade's exact register.
  for (const angle of moduleAngles) {
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.04;
    addOrientedBox("Outer attic | continuous pilaster plinth course", frame, 0, 0.16,
      -depth / 2 - 0.20, bayWidth, 0.34, 0.62, trim);
  }

  // The bold molded cornice is assembled as a fascia, cyma-like transition,
  // and broad coping. Mast sockets are provided only over window bays, with
  // their three detailed supports sit consistently above every window bay with a 0.80 m clear gap.
  for (let bayIndex = 0; bayIndex < moduleAngles.length; bayIndex++) {
    const angle = moduleAngles[bayIndex];
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.04;
    addOrientedBox("Outer attic | molded cornice lower fascia", frame, 0, height - 0.10,
      -depth / 2 - 0.13, bayWidth, 0.30, 0.58, corniceMaterial);
    addOrientedBox("Outer attic | molded cornice transition", frame, 0, height + 0.12,
      -depth / 2 - 0.19, bayWidth + 0.08, 0.20, 0.72, corniceMaterial);

    // The alternate plain bay keeps an uninterrupted coping with no corbels
    // or mast sockets; all three supports belong to the window bay below.
    if (bayIndex % 2 !== 0) {
      addOrientedBox("Outer attic | solid cornice coping over blank bay", frame, 0,
        height + 0.32, -depth / 2 - 0.24, bayWidth, 0.30, 0.82, corniceMaterial);
      continue;
    }

    const socketXs = [-0.30, 0, 0.30].map(v => v * bayWidth);
    const socketWidth = Math.min(0.22, bayWidth * 0.055);
    const socketDepth = 0.28;
    const copingDepth = 0.82;
    const copingZ = -depth / 2 - 0.24;
    let segmentStart = -bayWidth / 2;
    for (const x of socketXs) {
      const segmentEnd = x - socketWidth / 2;
      if (segmentEnd > segmentStart) {
        addOrientedBox("Outer attic | cornice coping between mast sockets", frame,
          (segmentStart + segmentEnd) / 2, height + 0.32, copingZ,
          segmentEnd - segmentStart, 0.30, copingDepth, corniceMaterial);
      }
      const railDepth = (copingDepth - socketDepth) / 2;
      for (const side of [-1, 1]) {
        addOrientedBox("Outer attic | cornice coping socket-end rail", frame, x, height + 0.32,
          copingZ + side * (socketDepth / 2 + railDepth / 2),
          socketWidth, 0.30, railDepth, corniceMaterial);
      }
      addOrientedBox("Outer attic | rectangular velarium socket recess", frame, x, height + 0.17,
        copingZ, socketWidth, 0.035, socketDepth, recess);

      // Every window bay receives three individually detailed corbels.
      // Their consistent clear gap above the lintel is 0.80 m; blank bays stay plain.
      const corbelY = 7.15 + 0.80 + 0.21;
      const corbelWidth = Math.min(0.30, bayWidth * 0.075);
      const corbelFace = -depth / 2 - 0.34;

      // Each of the three supports has a stepped travertine foot, bracket body,
      // neck moulding, bearing cap and upper course. Repeat this detail at all
      // three socket positions on every window bay for a consistent rhythm.
      addOrientedBox("Outer attic | velarium corbel lower foot", frame, x, corbelY - 0.16,
        corbelFace - 0.015, corbelWidth * 1.18, 0.10, 0.76, trim);
      addOrientedBox("Outer attic | velarium travertine corbel", frame, x, corbelY,
        corbelFace, corbelWidth, 0.42, 0.72, stone);
      addOrientedBox("Outer attic | velarium corbel neck moulding", frame, x, corbelY + 0.16,
        corbelFace - 0.035, corbelWidth * 1.12, 0.09, 0.78, trim);
      addOrientedBox("Outer attic | velarium corbel bearing cap", frame, x, corbelY + 0.22,
        -depth / 2 - 0.40, Math.min(0.42, bayWidth * 0.10), 0.12, 0.82, trim);
      addOrientedBox("Outer attic | velarium corbel cap upper course", frame, x, corbelY + 0.29,
        -depth / 2 - 0.405, Math.min(0.36, bayWidth * 0.09), 0.045, 0.76, stone);
      segmentStart = x + socketWidth / 2;
    }
    if (bayWidth / 2 > segmentStart) {
      addOrientedBox("Outer attic | cornice coping between mast sockets", frame,
        (segmentStart + bayWidth / 2) / 2, height + 0.32, copingZ,
        bayWidth / 2 - segmentStart, 0.30, copingDepth, corniceMaterial);
    }
  }

  // Small, irregularly spaced clamp-extraction scars in the exposed
  // travertine faces. These are shallow dark pockmarks, not through-holes.
  const scarMaterial = new THREE.MeshStandardMaterial({ color: 0x51483e, roughness: 1 });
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
  level.userData.velariumSocketsPerBay = 3;
  level.userData.pilasterOrder = "flattened Corinthian, seated on continuous projecting plinth course";
  level.userData.masonryTexture = "shallow pockmarks representing extracted iron clamp locations";
  return level;
}
