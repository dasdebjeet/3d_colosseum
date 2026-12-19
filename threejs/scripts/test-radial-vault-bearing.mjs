import assert from "node:assert/strict";
import * as THREE from "three";
import { buildInnerStructure } from "../src/inner-structure.js";
import { caveaRegisterBoundaryT } from "../src/cavea-datums.js";

const material=()=>new THREE.MeshStandardMaterial();
const mats={wood:material(),concrete:material(),pale:material(),tufa:material(),dark:material()};
const root=new THREE.Group();
buildInnerStructure(root,mats);
root.updateMatrixWorld(true);

const angularSteps=16,radialSteps=24,layerSize=(angularSteps+1)*(radialSteps+1);
const baseRx=46,baseRy=30,outerRx=91,outerRy=75;
let checkedEdges=0,checkedVertices=0;

root.traverse(web=>{
  const match=web.name.match(/^Radial vault T(\d+) \| bay \d+ \| double-curved masonry web$/);
  if(!match)return;
  const tier=Number(match[1]),lower=tier*12,upper=(tier+1)*12;
  const t0=caveaRegisterBoundaryT(lower),t1=caveaRegisterBoundaryT(upper);
  const rx0=baseRx+(outerRx-baseRx)*t0,ry0=baseRy+(outerRy-baseRy)*t0;
  const rx1=baseRx+(outerRx-baseRx)*t1,ry1=baseRy+(outerRy-baseRy)*t1;
  const parent=web.parent;
  const inner=parent.children.find(o=>o.isMesh&&o.name===`Radial vault T${tier} | inner annular springing course`);
  const outer=parent.children.find(o=>o.isMesh&&o.name===`Radial vault T${tier} | outer annular springing course`);
  assert.ok(inner&&outer,`T${tier}: both annular springing courses exist beside each vault web`);
  for(const course of [inner,outer])course.geometry.computeBoundingBox();
  const position=web.geometry.attributes.position;
  assert.equal(position.count,layerSize*2,`${web.name}: expected two complete curved-shell layers`);
  for(const [edge,base,course] of [
    [0,[rx0,ry0],inner],
    [radialSteps,[rx1,ry1],outer]
  ]){
    const bottom=course.localToWorld(new THREE.Vector3(0,course.geometry.boundingBox.min.y,0)).y;
    web.updateWorldMatrix(true,false);
    course.updateWorldMatrix(true,false);
    for(let ai=2;ai<angularSteps-1;ai+=2){
      const upperIndex=ai*(radialSteps+1)+edge;
      const lowerIndex=layerSize+upperIndex;
      const upperPoint=web.localToWorld(new THREE.Vector3().fromBufferAttribute(position,upperIndex));
      const lowerPoint=web.localToWorld(new THREE.Vector3().fromBufferAttribute(position,lowerIndex));
      const upperY=upperPoint.y;
      const lowerY=lowerPoint.y;
      assert.ok(upperY>=bottom-1e-4,
        `${web.name}: upper shell must reach into its ${edge===0?"inner":"outer"} springing course (upper=${upperY}, course bottom=${bottom})`);
      assert.ok(lowerY<=bottom+1e-4,
        `${web.name}: lower shell must reach below the springing-course bearing plane (lower=${lowerY}, course bottom=${bottom})`);
      for(const point of [upperPoint,lowerPoint]){
        // Test membership between the two concentric ellipse boundaries.
        // A polar-radius comparison is invalid here: the bearing rings are
        // elliptical, and their parameter angle is not the world polar angle.
        const insideOuter=Math.hypot(point.x/(base[0]+1.1),point.z/(base[1]+1.1));
        const outsideInner=Math.hypot(point.x/(base[0]-1.1),point.z/(base[1]-1.1));
        assert.ok(insideOuter<=1.04&&outsideInner>=.96,
          `${web.name}: springing vertex must lie within the annular bearing-course footprint`);
        checkedVertices++;
      }
    }
    checkedEdges++;
  }
});

assert.ok(checkedEdges>=100,`expected many validated vault-to-course interfaces, received ${checkedEdges}`);
console.log(`Radial vault bearing checks passed: ${checkedEdges} web edges and ${checkedVertices} transformed shell vertices intersect their inner/outer annular springing courses.`);
