import assert from "node:assert/strict";
import * as THREE from "three";
import { buildInnerStructure } from "../src/inner-structure.js";

const material=()=>new THREE.MeshStandardMaterial();
const mats={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const root=new THREE.Group();
buildInnerStructure(root,mats);
root.updateMatrixWorld(true);

const porticoY=1.8+36*.48+.04+14.10+.86;
const plinths=[],buttresses=[];
root.traverse(object=>{
  if(!object.isMesh)return;
  if(/^Level 5 portico \| aligned column plinth \d+ \| existing radial buttress$/.test(object.name))plinths.push(object);
  if(/^Ambulacrum L3 \| floor-to-ring radial buttress \d+$/.test(object.name))buttresses.push(object);
});
assert.ok(plinths.length>=6,"expected surviving Level 5 portico columns, received "+plinths.length);
assert.ok(buttresses.length>=6,"expected surviving Level 3 radial buttresses, received "+buttresses.length);

const matched=new Set();
for(const plinth of plinths){
  const bottom=plinth.localToWorld(new THREE.Vector3(0,-.19,0));
  assert.ok(Math.abs(bottom.y-porticoY)<1e-4,plinth.name+": plinth underside must meet the Level 5 bearing-wall head");
  const candidates=buttresses.map(b=>{
    b.geometry.computeBoundingBox();
    const top=b.localToWorld(new THREE.Vector3(0,b.geometry.boundingBox.max.y,0));
    const center=b.getWorldPosition(new THREE.Vector3());
    return {b,topY:top.y,distance:Math.hypot(center.x-bottom.x,center.z-bottom.z)};
  }).filter(candidate=>Math.abs(candidate.topY-bottom.y)<1e-4)
    .sort((a,b)=>a.distance-b.distance);
  const bearing=candidates[0];
  assert.ok(bearing&&bearing.distance<1e-4,
    plinth.name+": plinth underside must meet the top of a vertically coincident Level 3 radial buttress");
  matched.add(bearing.b.uuid);
}
assert.equal(matched.size,plinths.length,"each Level 5 column must have its own distinct aligned radial buttress");
console.log("Upper-register support checks passed: "+plinths.length+" Level 5 plinths meet distinct Level 3 radial buttress heads at the same world-space elevation.");
