import assert from "node:assert/strict";
import {
  CAVEA_RADIAL_SPAN,
  CAVEA_SEAT_ROW_DEPTH,
  CAVEA_AISLE_DEPTH,
  caveaRowStartT,
  caveaRowEndT,
  caveaRegisterBoundaryT
} from "../src/cavea-datums.js";

const close=(actual,expected,label)=>{
  assert.ok(Math.abs(actual-expected)<1e-12,`${label}: expected ${expected}, received ${actual}`);
};

assert.equal(CAVEA_RADIAL_SPAN,45);
close(CAVEA_SEAT_ROW_DEPTH,.75,"seat row depth");
for(const row of [0,12,24,36]){
  close(caveaRegisterBoundaryT(row),row/45,`register boundary ${row}`);
}
for(let row=0;row<48;row++){
  close(caveaRowEndT(row)-caveaRowStartT(row),.75/45,`row ${row} radial width`);
}
for(const [row,expected] of [[11,8.25/45],[12,12/45],[23,20.25/45],[24,24/45],[35,32.25/45],[36,36/45]]){
  close(caveaRowStartT(row),expected,`row ${row} start`);
}
for(const [lastRow,nextRow,gap] of [[11,12,3],[23,24,3],[35,36,3]]){
  close(caveaRowEndT(lastRow), (CAVEA_SEAT_ROW_DEPTH*(lastRow+1)+CAVEA_AISLE_DEPTH*Math.floor(lastRow/12))/CAVEA_RADIAL_SPAN, `row ${lastRow} end`);
  close(caveaRowStartT(nextRow)-caveaRowEndT(lastRow),gap/CAVEA_RADIAL_SPAN,`praecinctio after row ${lastRow}`);
}
for(const row of [-1,48,1.5]){
  assert.throws(()=>caveaRowStartT(row),RangeError);
  assert.throws(()=>caveaRowEndT(row),RangeError);
}
for(const row of [1,11,13,47]){
  assert.throws(()=>caveaRegisterBoundaryT(row),RangeError);
}
console.log("Cavea datum checks passed: 48 treads, three 3 m praecinctiones, four register boundaries.");
