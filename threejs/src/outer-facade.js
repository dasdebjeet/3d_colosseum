import * as THREE from "three";
import { buildInnerWallFirstStorey } from "./inner-wall-foundation.js";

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
