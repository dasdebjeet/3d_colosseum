import assert from "node:assert/strict";
import * as THREE from "three";
import { buildRadialSupports } from "../src/radial-supports.js";

const material=()=>new THREE.MeshStandardMaterial();
const mats={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const root=new THREE.Group();
buildRadialSupports(root,mats);
root.updateMatrixWorld(true);

const all=[];
root.traverse(object=>{
  if(object.isMesh&&object.name.startsWith("Radial stair support | "))all.push(object);
});
const radialPiers=all.filter(o=>/masonry pier \d+$/.test(o.name));
const caps=all.filter(o=>/bearing capstone$/.test(o.name));
const shoes=all.filter(o=>/continuous foundation shoe$/.test(o.name));
const crossheads=all.filter(o=>/integrated gallery cross-head row \d+$/.test(o.name));
const bridges=all.filter(o=>/relieving arch \d+$/.test(o.name));

assert.equal(radialPiers.length,32,"four lanes × two sides × four piers");
assert.equal(caps.length,32,"every radial pier has one discrete bearing capstone");
assert.equal(shoes.length,8,"each lane/side has one continuous foundation shoe");
assert.equal(crossheads.length,24,"three gallery levels × four lanes × two sides");
assert.equal(bridges.length,18,"three intact lanes × two sides × three pier-to-pier relieving arches");

const bounds=object=>new THREE.Box3().setFromObject(object);
const overlaps=(a,b)=>bounds(a).intersectsBox(bounds(b));
const key=name=>{
  const match=name.match(/lane (\d+) \| (left|right)/);
  assert.ok(match,"expected lane and side in "+name);
  return match[1]+"|"+match[2];
};
const index=name=>{
  const match=name.match(/(?:masonry pier|pier|relieving arch) (\d+)(?: \| bearing capstone)?$/);
  assert.ok(match,"expected indexed support member in "+name);
  return Number(match[1]);
};
const groups=objects=>{
  const result=new Map();
  for(const object of objects){
    const k=key(object.name);
    if(!result.has(k))result.set(k,[]);
    result.get(k).push(object);
  }
  return result;
};
const pierGroups=groups(radialPiers);
const shoeGroups=groups(shoes);
const capGroups=new Map();
for(const cap of caps){
  const match=cap.name.match(/lane (\d+) \| pier (\d+) \| bearing capstone$/);
  assert.ok(match,"expected lane and pier index in capstone name: "+cap.name);
  const k=match[1]+"|"+match[2];
  if(!capGroups.has(k))capGroups.set(k,[]);
  capGroups.get(k).push(cap);
}

// Capstone names intentionally omit left/right. Pair each capstone to the
// nearest still-unmatched pier with the same lane and pier index instead of
// inventing a side label that the active geometry builder does not emit.
const center=object=>bounds(object).getCenter(new THREE.Vector3());
const usedCaps=new Set();
for(const pier of radialPiers){
  const laneSide=key(pier.name),lane=laneSide.split("|")[0],i=index(pier.name);
  const candidates=capGroups.get(lane+"|"+i)||[];
  const available=candidates.filter(cap=>!usedCaps.has(cap));
  assert.ok(available.length>0,pier.name+": missing unmatched capstone for this lane/pier index");
  const pc=center(pier);
  available.sort((a,b)=>center(a).distanceToSquared(pc)-center(b).distanceToSquared(pc));
  const cap=available[0];
  usedCaps.add(cap);
  assert.ok(overlaps(pier,cap),pier.name+": capstone must physically overlap the pier head");
  const shoe=shoeGroups.get(laneSide)?.[0];
  assert.ok(shoe&&overlaps(pier,shoe),pier.name+": pier footing must meet its continuous foundation shoe");
}
assert.equal(usedCaps.size,32,"all capstones must be paired to exactly one pier");

for(const crosshead of crossheads){
  const match=crosshead.name.match(/lane (\\d+) \\| (left|right) \\| integrated gallery cross-head row (12|24|36)$/);
  assert.ok(match,"expected gallery cross-head lane, side and row: "+crosshead.name);
  const lane=Number(match[1]),row=Number(match[3]);
  const lift=lane===2?-.30:0;
  const t=row/48;
  const webTop=1.8+t*(48*.48)+lift-.02;
  const gallery=1.8+row*.48+.04+lift;
  const expectedBottom=webTop-.20;
  const expectedTop=gallery+.25;
  const box=bounds(crosshead);
  assert.ok(Math.abs(box.min.y-expectedBottom)<1e-4,
    crosshead.name+`: cross-head underside ${box.min.y.toFixed(5)} must meet radial web datum ${expectedBottom.toFixed(5)} (lane ${lane}, lift ${lift})`);
  assert.ok(Math.abs(box.max.y-expectedTop)<1e-4,
    crosshead.name+": cross-head top must meet its gallery datum");
}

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
