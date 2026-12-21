// Shared geometry register for the outermost cavea radial-partition register.
// These equations intentionally mirror buildCaveaRadialMasonry in radial-supports.js.
export const WALL_REGISTER = Object.freeze({
  bays: 80,
  rows: 48,
  arena: Object.freeze([43, 27]),
  outer: Object.freeze([99, 83]),
  seatRadialSpan: 45,
  aisleDepth: 3,
  seatStartY: 1.84,
  seatEndY: 24.66,
  soffitOffset: 0.26,
  partitionBaseDrop: 5.30,
  wallDepth: 2.8,
  partitionDepth: 1.90,
  southernLossStartDeg: 15,
  southernLossEndDeg: 165
});

// Shared doorway register: every wall layer uses the same 4.5-degree bay grid.
// Openings sit on integer bay axes; load-bearing piers sit halfway between them.
export const WALL_BAY_ANGLE = Math.PI * 2 / WALL_REGISTER.bays;
export const DOORWAY_AXES = Object.freeze([
  0,
  Math.PI / 2,
  Math.PI,
  Math.PI * 1.5
]);
export const WALL_PIER_OFFSET_BAYS = 0.5;

// This register stores the source-coordinate 150° loss sector (15°–165°).
// The middle and monumental outer walls are children of outerFacade, whose
// 180° parent rotation maps that source loss to project south (-Z) and places
// their complete 210° surviving arc on project north (+Z). Keep the source
// angles unchanged; apply the shared parent correction rather than rotating
// individual wall builders independently.
export function isInSouthernLossSector(angle) {
  const degrees = (angle * 180 / Math.PI % 360 + 360) % 360;
  return degrees > WALL_REGISTER.southernLossStartDeg &&
    degrees < WALL_REGISTER.southernLossEndDeg;
}

export function survivingWallArcs() {
  const start = WALL_REGISTER.southernLossEndDeg * Math.PI / 180;
  const end = (WALL_REGISTER.southernLossStartDeg + 360) * Math.PI / 180;
  return [[start, end]];
}

export function seatBottom(row) {
  const r = WALL_REGISTER;
  return r.seatStartY + (r.seatEndY - r.soffitOffset - r.seatStartY) * row / (r.rows - 1);
}

export function rowT1(row) {
  const r = WALL_REGISTER;
  const seatRowDepth = (r.seatRadialSpan - 3 * r.aisleDepth) / r.rows;
  return (seatRowDepth * (row + 1) + r.aisleDepth * Math.floor(row / 12)) / r.seatRadialSpan;
}

export function radialRegisterEnd(register) {
  if (!Number.isInteger(register) || register < 0 || register > 3) {
    throw new RangeError("Radial register must be an integer from 0 to 3.");
  }
  const firstRow = register * 12;
  const lastRow = firstRow + 11;
  const t = rowT1(lastRow);
  const r = WALL_REGISTER;
  const rx0 = r.arena[0] + 3;
  const ry0 = r.arena[1] + 3;
  const rx1 = r.outer[0] - 8;
  const ry1 = r.outer[1] - 8;
  return Object.freeze({
    register: register + 1,
    firstRow,
    lastRow,
    t,
    rx: rx0 + (rx1 - rx0) * t,
    ry: ry0 + (ry1 - ry0) * t,
    baseY: seatBottom(firstRow) - r.partitionBaseDrop,
    topY: seatBottom(lastRow) - 0.035
  });
}

// The new receiving wall keys into the outside end face of register 4.
// The end is exactly the row-derived endpoint, not an independently guessed ellipse.
export const OUTER_RECEIVING_DATUM = radialRegisterEnd(3);
