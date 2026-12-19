// Shared radial datum for the 48-row cavea and its three 3 m praecinctiones.
// The 45 m envelope contains 36 m of seating (0.75 m per row) plus 9 m of aisles.
export const CAVEA_ROWS = 48;
export const CAVEA_RADIAL_SPAN = 45;
export const CAVEA_AISLE_DEPTH = 3;
export const CAVEA_REGISTER_ROWS = 12;
export const CAVEA_SEAT_ROW_DEPTH =
  (CAVEA_RADIAL_SPAN - 3 * CAVEA_AISLE_DEPTH) / CAVEA_ROWS;

function validateRow(row) {
  if (!Number.isInteger(row) || row < 0 || row >= CAVEA_ROWS) {
    throw new RangeError(`Cavea row must be an integer from 0 to ${CAVEA_ROWS - 1}; received ${row}`);
  }
}

export function caveaRowStartT(row) {
  validateRow(row);
  const register = Math.floor(row / CAVEA_REGISTER_ROWS);
  return (CAVEA_SEAT_ROW_DEPTH * row + CAVEA_AISLE_DEPTH * register) /
    CAVEA_RADIAL_SPAN;
}

export function caveaRowEndT(row) {
  validateRow(row);
  const register = Math.floor(row / CAVEA_REGISTER_ROWS);
  return (CAVEA_SEAT_ROW_DEPTH * (row + 1) + CAVEA_AISLE_DEPTH * register) /
    CAVEA_RADIAL_SPAN;
}

export function caveaRegisterBoundaryT(row) {
  if (![0, 12, 24, 36].includes(row)) {
    throw new RangeError(`Cavea register boundary must be 0, 12, 24 or 36; received ${row}`);
  }
  return row === 0 ? 0 : caveaRowStartT(row);
}

 
// Landing decks use the same orientation as the stair treads: local X is
// transverse to the radial route, local Z runs along the radial route.
export function cardinalStairLandingYaw(lane) {
  if (!Number.isInteger(lane) || lane < 0 || lane > 3) {
    throw new RangeError(`Cardinal stair lane must be 0, 1, 2 or 3; received ${lane}`);
  }
  return -(lane * Math.PI / 2 + Math.PI / 2);
}
