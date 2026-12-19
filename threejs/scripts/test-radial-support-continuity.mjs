import assert from "node:assert/strict";
import * as THREE from "three";
import { buildRadialSupports } from "../src/radial-supports.js";

const material=()=>new THREE.MeshStandardMaterial();
const mats={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const root=new THREE.Group();
buildRadialSupports(root,mats);
root.updateMatrixWorld(true);

const named=prefix=>{
  const found=[];
  root.traverse(object=>{if(object.isMesh&&object.name.startsWith(prefix))found.push(object);});
  return found;
};
const piers=named("Radial stair support | ");
const radialPiers=piers.filter(o=>/masonry pier \\d+$/.test(o.name));
const caps=named("Radial stair support | ").filter(o=>/bearing capstone$/.test(o.name));
const shoes=named("Radial stair support | ").filter(o=>/continuous foundation shoe$/.test(o.name));
const crossheads=named("Radial stair support | ").filter(o=>/integrated gallery cross-head row \\d+$/.test(o.name));
const bridges=named("Radial stair support | ").filter(o=>/relieving arch \\d+$/.test(o.name));

assert.equal(radialPiers.length,32,"four lanes × two sides × four piers");
assert.equal(caps.length,32,"every radial pier has one discrete bearing capstone");
assert.equal(shoes.length,8,"each lane/side has one continuous foundation shoe");
assert.equal(crossheads.length,24,"three gallery levels × four lanes × two sides");
assert.equal(bridges.length,18,"three intact lanes × two sides × three pier-to-pier relieving arches");

const bounds=object=>new THREE.Box3().setFromObject(object);
const overlaps=(a,b)=>bounds(a).intersectsBox(bounds(b));
const key=name=>{
  const match=name.match(/lane (\\d+) \\| (left|right)/);
  assert.ok(match,"expected lane and side in "+name);
  return match[1]+"|"+match[2];
};
const index=name=>{
  const match=name.match(/(?:pier|masonry pier|bearing capstone|relieving arch) (\\d+)$/);
  assert.ok(match,"expected indexed support member in "+name);
  return Number(match[1]);
};
const byLaneSide=(objects)=>new Map(objects.map(o=>[key(o.name),objects.filter(p=>key(p.name)===key(o.name))]));
const pierGroups=byLaneSide(radialPiers);
const shoeGroups=byLaneSide(shoes);
const capByKey=new Map(caps.map(o=>[key(o.name)+"|"+index(o.name),o]));

for(const pier of radialPiers){
  const laneSide=key(pier.name),i=index(pier.name);
  const cap=capByKey.get(laneSide+"|"+i);
  assert.ok(cap,pier.name+": missing matching capstone");
  assert.ok(overlaps(pier,cap),pier.name+": capstone must physically overlap the pier head");
  const shoe=shoeGroups.get(laneSide)?.[0];
  assert.ok(shoe&&overlaps(pier,shoe),pier.name+": pier footing must meet its continuous foundation shoe");
}

for(const crosshead of crossheads){
  const candidates=pierGroups.get(key(crosshead.name))||[];
  assert.ok(candidates.some(pier=>overlaps(crosshead,pier)),
    crosshead.name+": gallery cross-head must physically intersect a pier in its lane/side support line");
}

const bridgeGroups=byLaneSide(bridges);
for(const bridge of bridges){
  const candidates=pierGroups.get(key(bridge.name))||[];
  const i=index(bridge.name);
  const left=candidates.find(p=>index(p.name)===i);
  const right=candidates.find(p=>index(p.name)===i+1);
  assert.ok(left&&right,bridge.name+": both adjacent pier heads must exist");
  assert.ok(overlaps(bridge,left),bridge.name+": relieving arch must overlap its first pier head");
  assert.ok(overlaps(bridge,right),bridge.name+": relieving arch must overlap its second pier head");
}

console.log("Radial stair support checks passed: 32 pier-to-capstone and pier-to-foundation-shoe contacts, 24 gallery cross-head-to-pier contacts, and 18 paired relieving-arch contacts.");
