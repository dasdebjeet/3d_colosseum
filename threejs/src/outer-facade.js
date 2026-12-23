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
// construction is deliberately independent of the lower arcade builder: the
// attic is a continuous masonry band with flat pilasters, alternating small
// openings and shield panels, and a continuous projecting cornice.
export function buildOuterFacadeFourthStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  const baseY = 37.0; // Storey 3 bearing crown: 24 m parent + 13 m local top
  const height = 12.5;
  const depth = 4.2;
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
    survivingArcDegrees: [165, 375],
    southernSector: "excluded; no fourth-storey geometry generated",
    architecturalFeatures: "solid masonry band, flat pilasters, alternating small rectangular windows and shield relief panels, continuous projecting cornice, and velarium mast sockets"
  };
  parent.add(level);

  const stone = materials.pale;
  const wall = materials.tufa;
  const trim = materials.pale;
  const recess = new THREE.MeshStandardMaterial({ color: 0x342d25, roughness: 1 });
  const shieldMaterial = materials.brick;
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
  const bayCount = moduleAngles.length;
  for (let i = 0; i < moduleAngles.length; i++) {
    const angle = moduleAngles[i];
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step - 0.16;
    const windowBay = i % 2 === 0;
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
      addOrientedBox("Outer attic | solid shield-panel ashlar field", frame, 0, height / 2, 0,
        bayWidth, height, depth, wall);
      // A restrained low-relief shield plaque, not an extra opening or room.
      addOrientedBox("Outer attic | shield-panel backing", frame, 0, 6.05,
        -depth / 2 - 0.10, Math.min(1.8, bayWidth * 0.32), 2.2, 0.20, trim);
      addOrientedBox("Outer attic | shield-panel inset", frame, 0, 6.05,
        -depth / 2 - 0.22, Math.min(1.35, bayWidth * 0.24), 1.72, 0.08, shieldMaterial);
    }

    // Fine recessed ashlar joints break the attic's broad wall fields into
    // readable masonry courses. Bed joints remain clear of the window reveals;
    // staggered perpends stay outside each opening and shield plaque.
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
    addOrientedBox("Outer attic | flat travertine pilaster", frame, 0, height / 2,
      -depth / 2 - 0.17, pilasterWidth, height - 0.75, 0.34, stone);
    addOrientedBox("Outer attic | pilaster capital band", frame, 0, height - 0.52,
      -depth / 2 - 0.22, pilasterWidth + 0.34, 0.34, 0.46, trim);
    addOrientedBox("Outer attic | pilaster base band", frame, 0, 0.36,
      -depth / 2 - 0.22, pilasterWidth + 0.28, 0.28, 0.44, trim);
  }

  // Continuous cornice assembled as closely fitted curved bay stones. Its
  // two projecting courses form a strong cap above the solid attic wall.
  for (const angle of moduleAngles) {
    const frame = makeFrame(angle);
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const bayWidth = tangentRadius * step + 0.04;
    addOrientedBox("Outer attic | lower cornice fascia", frame, 0, height - 0.12,
      -depth / 2 - 0.12, bayWidth, 0.34, 0.56, corniceMaterial);
    addOrientedBox("Outer attic | projecting cornice coping", frame, 0, height + 0.18,
      -depth / 2 - 0.20, bayWidth, 0.28, 0.78, corniceMaterial);
  }

  // Velarium mast sockets: small stone blocks at a restrained, regular
  // interval along the outer cornice, without adding speculative rooms.
  for (let i = 2; i < pierAngles.length; i += 4) {
    const angle = pierAngles[i];
    const frame = makeFrame(angle);
    addOrientedBox("Outer attic | velarium mast socket", frame, 0, height + 0.53,
      -depth / 2 - 0.22, 0.46, 0.42, 0.48, stone);
    addOrientedBox("Outer attic | mast socket opening", frame, 0, height + 0.75,
      -depth / 2 - 0.22, 0.18, 0.06, 0.20, recess);
  }

  level.userData.generatedBays = bayCount;
  level.userData.pilasterCount = pierAngles.length;
  level.userData.moduleRegister = "integer bay axes; opening/window/shield centres match the lower arcade openings";
  level.userData.pilasterRegister = "half-bay axes; every attic pilaster aligns above a lower outer-arcade pier";
  level.userData.windowBays = Math.ceil(bayCount / 2);
  level.userData.shieldBays = Math.floor(bayCount / 2);
  return level;
}
