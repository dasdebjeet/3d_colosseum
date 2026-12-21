import { buildInnerWallFirstStorey } from "./inner-wall-foundation.js";

// The monumental outer wall starts from the exact finished inner-wall
// first-storey assembly. Its complete surviving section is shifted 180
// degrees around the Colosseum so it occupies the northern side in the
// top-view reference; the southern side remains the open ruin.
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
    standardOpeningRatio: 0.52,
    storeyLabel: "outer-first-storey"
  });
  wall.rotation.y = Math.PI;
  wall.userData.orientationCorrection = "180-degree plan rotation to align intact outer wall with northern Colosseum infrastructure";
  return wall;
}
