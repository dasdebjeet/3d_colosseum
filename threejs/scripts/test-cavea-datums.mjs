import assert from "node:assert/strict";
import * as THREE from "three";
import { buildArenaSystem } from "../src/arena-system.js";
import {
  CAVEA_RADIAL_SPAN,
  CAVEA_SEAT_ROW_DEPTH,
  CAVEA_AISLE_DEPTH,
  caveaRowStartT,
  caveaRowEndT,
  caveaRegisterBoundaryT,
  cardinalStairLandingYaw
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

for(let lane=0;lane<4;lane++){
  const angle=lane*Math.PI/2;
  const yaw=cardinalStairLandingYaw(lane);
  const transverse=new THREE.Vector3(1,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
  const radialDepth=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
  const tangent=new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle));
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  close(transverse.dot(tangent),1,`lane ${lane+1} landing transverse axis`);
  close(Math.abs(radialDepth.dot(radial)),1,`lane ${lane+1} landing radial depth axis`);
}
assert.throws(()=>cardinalStairLandingYaw(-1),RangeError);
assert.throws(()=>cardinalStairLandingYaw(4),RangeError);
console.log("Cardinal stair landing checks passed: all four landing decks are transverse to their stair routes.");


const arenaRoot=new THREE.Group();
const material=()=>new THREE.MeshStandardMaterial();
const arenaMaterials={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const arena=buildArenaSystem(arenaRoot,arenaMaterials);
const passageXs=[-28,-20,-12,-4,4,12,20,28];
const passageRings=[
  ["Arena foundation | elliptical bearing collar with service openings","foundation collar"],
  ["Hypogeum | perimeter service ambulatory floor with lateral passage openings","perimeter service floor"]
];
for(const [name,label] of passageRings){
  const ring=arena.hypogeum.getObjectByName(name);
  assert.ok(ring,`active ${label} exists`);
  assert.equal(ring.userData.northSouthPassageCount,16,`${label}: eight lift-aligned routes open north and south`);
  assert.equal(ring.userData.passageOpenings,16,`${label}: all sixteen lateral passages have openings`);
  assert.equal(ring.userData.segmentedAroundServicePassages,true,`${label}: geometry is segmented around service routes`);
  assert.equal(ring.children.length,ring.userData.segmentCount,`${label}: all bearing/floor segments are present`);
  for(const segment of ring.children){
    segment.geometry.computeBoundingBox();
    const minX=segment.geometry.boundingBox.min.x;
    const maxX=segment.geometry.boundingBox.max.x;
    for(const x of passageXs){
      const openingMin=x-1.28,openingMax=x+1.28;
      assert.ok(maxX<=openingMin+1e-4||minX>=openingMax-1e-4,
        `${label} segment ${segment.name} must not cross passage opening at x=${x}`);
    }
  }
}
console.log("Arena service-route checks passed: all 16 north/south passages remain open through the foundation collar and perimeter floor.");

const axialRamps=arena.podium.children.filter(mesh=>mesh.name.includes("axial threshold"));
assert.equal(axialRamps.length,4,"four axial arena-to-ambulatory thresholds exist");
for(const ramp of axialRamps){
  ramp.updateMatrix();
  const positions=ramp.geometry.attributes.position;
  const normals=ramp.geometry.attributes.normal;
  const topYs=[];
  for(let i=0;i<positions.count;i++){
    if(normals.getY(i)>.999){
      const vertex=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(ramp.matrix);
      topYs.push(vertex.y);
    }
  }
  assert.equal(topYs.length,4,`${ramp.name}: four upper-face corners are present`);
  const low=Math.min(...topYs),high=Math.max(...topYs);
  assert.ok(Math.abs(low-1.80)<.002,`${ramp.name}: low end must meet the 1.80 m deck, received ${low}`);
  assert.ok(Math.abs(high-2.10)<.002,`${ramp.name}: high end must meet the 2.10 m ambulatory, received ${high}`);
}
console.log("Arena threshold checks passed: all four ramp upper faces meet the deck and ambulatory walking datums.");

