import assert from "node:assert/strict";
import * as THREE from "three";
import { buildArenaSystem } from "../src/arena-system.js";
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

const arenaRoot=new THREE.Group();
const material=()=>new THREE.MeshStandardMaterial();
const arenaMaterials={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const arena=buildArenaSystem(arenaRoot,arenaMaterials);
const collar=arena.hypogeum.getObjectByName("Arena foundation | elliptical bearing collar with service openings");
assert.ok(collar,"active arena foundation collar exists");
assert.equal(collar.userData.northSouthPassageCount,16,"eight lift-aligned routes open north and south");
assert.equal(collar.userData.passageOpenings,16,"all sixteen lateral passages have foundation openings");
assert.equal(collar.userData.segmentedAroundServicePassages,true,"collar is segmented around service routes");
assert.equal(collar.children.length,collar.userData.segmentCount,"all collar bearing segments are present");
const passageXs=[-28,-20,-12,-4,4,12,20,28];
for(const segment of collar.children){
  segment.geometry.computeBoundingBox();
  const minX=segment.geometry.boundingBox.min.x;
  const maxX=segment.geometry.boundingBox.max.x;
  for(const x of passageXs){
    const openingMin=x-1.28,openingMax=x+1.28;
    assert.ok(maxX<=openingMin+1e-4||minX>=openingMax-1e-4,
      `foundation segment ${segment.name} must not cross passage opening at x=${x}`);
  }
}
console.log("Arena foundation checks passed: all 16 north/south service passages remain open through the bearing collar.");
