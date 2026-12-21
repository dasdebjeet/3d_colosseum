import { buildInnerWallFirstStorey, buildWallSecondStorey } from "./inner-wall-foundation.js";

// The monumental outer wall starts from the exact finished inner-wall
// first-storey assembly. Its source 210° arc is rotated with the shared
// outerFacade parent, placing the complete wall on project north (+Z).
const SURVIVING_ARC = Object.freeze([165, 375]);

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
    standardOpeningRatio: 0.52,
    storeyLabel: "outer-first-storey"
  });
  wall.userData.orientationCorrection = "inherits 180-degree outerFacade parent rotation; complete 210-degree arc faces project north (+Z)";
  return wall;
}

export function buildOuterFacadeSecondStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  return buildWallSecondStorey(parent, materials, rx, ry, {
    name: "Outer wall | monumental second arcade storey",
    materialStyle: "outer-facade",
    columnOrder: "ionic",
    pierWidth: 2.25,
    standardOpeningRatio: 0.58,
    storeyLabel: "outer-second-storey",
    columnLabel: "Outer wall | second order"
  });
}
