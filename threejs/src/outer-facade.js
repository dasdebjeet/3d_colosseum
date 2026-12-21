import { buildInnerWallFirstStorey } from "./inner-wall-foundation.js";

// The monumental outer wall now starts from the exact finished inner-wall
// first-storey assembly. No legacy outer-wall bays, piers or decorative
// substitutes remain; the same first-storey geometry is rebuilt at the
// outer bearing ellipse, with the established southern collapse sector open.
const SURVIVING_ARC = Object.freeze([165, 375]);

export function buildOuterFacadeFirstStorey(parent, materials, receivingDatum) {
  const rx = receivingDatum.rx + 19.5;
  const ry = receivingDatum.ry + 19.5;
  return buildInnerWallFirstStorey(parent, materials, rx, ry, {
    name: "Outer wall | copied inner-wall first storey",
    survivingArc: SURVIVING_ARC
  });
}
