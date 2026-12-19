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

const byIndex=(objects,pattern)=>{
  const map=new Map();
  for(const object of objects){
    const match=object.name.match(pattern);
    if(match)map.set(Number(match[1]),object);
  }
  return map;
};
const shafts=[],capitals=[],architraves=[];
root.traverse(object=>{
  if(!object.isMesh)return;
  if(/^Level 5 portico \\| upper colonnade shaft \\d+ \\| over existing buttress$/.test(object.name))shafts.push(object);
  if(/^Level 5 portico \\| column capital \\d+$/.test(object.name))capitals.push(object);
  if(/^Level 5 portico \\| curved architrave span \\d+ \\| voussoir \\d+$/.test(object.name))architraves.push(object);
});
const shaftByIndex=byIndex(shafts,/upper colonnade shaft (\\d+)/);
const capitalByIndex=byIndex(capitals,/column capital (\\d+)/);
const bounds=object=>{
  object.geometry.computeBoundingBox();
  return {
    bottom:object.localToWorld(new THREE.Vector3(0,object.geometry.boundingBox.min.y,0)),
    top:object.localToWorld(new THREE.Vector3(0,object.geometry.boundingBox.max.y,0))
  };
};
assert.equal(shafts.length,plinths.length,"every portico plinth must carry one column shaft");
assert.equal(capitals.length,plinths.length,"every portico shaft must carry one capital");
assert.ok(architraves.length>0,"the upper colonnade must have a continuous architrave run");
for(const plinth of plinths){
  const index=Number(plinth.name.match(/plinth (\\d+)/)[1]);
  const shaft=shaftByIndex.get(index),capital=capitalByIndex.get(index);
  assert.ok(shaft&&capital,plinth.name+": missing shaft or capital");
  const pb=bounds(plinth),sb=bounds(shaft),cb=bounds(capital);
  assert.ok(Math.abs(pb.top.y-sb.bottom.y)<1e-4,plinth.name+": plinth top must meet shaft base");
  assert.ok(Math.abs(sb.top.y-cb.bottom.y)<1e-4,plinth.name+": shaft top must meet capital underside");
  const center=capital.getWorldPosition(new THREE.Vector3());
  const nearest=architraves.map(segment=>{
    const p=segment.getWorldPosition(new THREE.Vector3());
    return {segment,distance:Math.hypot(p.x-center.x,p.z-center.z)};
  }).sort((a,b)=>a.distance-b.distance)[0];
  assert.ok(nearest&&nearest.distance<5,
    plinth.name+": a curved architrave voussoir must span over the capital");
  const beamBottom=bounds(nearest.segment).bottom;
  assert.ok(Math.abs(cb.top.y-beamBottom.y)<1e-4,
    plinth.name+": capital top must meet the architrave underside");
}

console.log("Upper-register portico stack checks passed: "+plinths.length+" Level 5 plinths meet distinct Level 3 radial buttress heads at the same world-space elevation.");
