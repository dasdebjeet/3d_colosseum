import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { scene } from '../core/scene.js';
import { stone, stoneMap, facadeMats, paleStone, shadowStone, innerStone, timber } from '../world/materials.js';

// Build the amphitheatre, seating bowl, hypogeum, arcades, and ruined shell.
// The returned geometry references are shared with the surrounding Roman site.
export function createColosseum() {
  const root = new THREE.Group(); scene.add(root);
const RX = 94, RZ = 78, wallH = 48.5, levels = 4, count = 80;
// Aim the ruined south-east quadrant toward the initial viewing position.
const brokenCenter = Math.atan2(190, 150);
const brokenWidthAt = level => .50 + level*.04;
function brokenAngle(a,level) { return Math.abs(Math.atan2(Math.sin(a - brokenCenter), Math.cos(a - brokenCenter))) < brokenWidthAt(level); }
function ellipsoidPoint(a, rx, rz, offset=0) { return new THREE.Vector3(Math.cos(a)*(rx+offset), 0, Math.sin(a)*(rz+offset)); }
const unitBox=new RoundedBoxGeometry(1,1,1,2,.012),boxBatches=new Map();
function addBox(parent, w,h,d, mat, x,y,z, rot=0) {
  // Structure is static: batch matching stone and timber blocks into instancing
  // groups to cut draw calls dramatically on integrated laptop GPUs.
  let byMaterial=boxBatches.get(parent);if(!byMaterial){byMaterial=new Map();boxBatches.set(parent,byMaterial);}
  let instances=byMaterial.get(mat);if(!instances){instances=[];byMaterial.set(mat,instances);}
  const transform=new THREE.Object3D();transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.y=rot;instances.push(transform);return transform;
}

function addMasonryPanel(angle, center, width, bottom, top, level, bayIndex) {
  // Lay individual, slightly bevelled ashlar blocks over the structural wall.
  // The wall remains a single instanced structural mass; these shallow courses
  // provide real geometric joints and edge highlights without external assets.
  const courseHeight=.46,coursePitch=.54,columns=Math.max(1,Math.ceil(width/1.12));
  const blockWidth=width/columns,rotation=Math.PI/2-angle;
  const tangentX=Math.cos(rotation),tangentZ=-Math.sin(rotation);
  const normalX=Math.sin(rotation),normalZ=Math.cos(rotation);
  let course=0;
  for(let y=bottom+courseHeight/2;y+courseHeight/2<top;y+=coursePitch,course++) {
    const stagger=course%2?blockWidth*.08:-blockWidth*.08;
    for(let column=0;column<columns;column++) {
      const localX=-width/2+(column+.5)*blockWidth+stagger;
      const variation=((bayIndex*17+level*11+course*7+column*3)%9)*.006;
      const x=center.x+tangentX*localX+normalX*2.59;
      const z=center.z+tangentZ*localX+normalZ*2.59;
      const material=facadeMats[(bayIndex+level*2+course+column)%facadeMats.length];
      addBox(root,Math.max(.22,blockWidth-.045),courseHeight-variation,.16,material,x,y,z,rotation);
    }
  }
}

function flushBoxBatches() {
  for(const [parent,byMaterial] of boxBatches) for(const [material,transforms] of byMaterial) {
    const mesh=new THREE.InstancedMesh(unitBox,material,transforms.length);
    transforms.forEach((transform,index)=>{transform.updateMatrix();mesh.setMatrixAt(index,transform.matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  boxBatches.clear();
}
const archBatches = new Map();
function archRing(_parent, cx, cy, cz, angle, radius, thickness, depth, mat, steps=10, radialPlane=false) {
  // A semicircular voussoir arch built as wedge stones around an open passage.
  for(let k=0;k<steps;k++) {
    const key=`${radius.toFixed(3)}:${thickness}:${depth}:${steps}:${k}`;
    let batch=archBatches.get(key);
    if(!batch) {
      const a0=Math.PI*k/steps, a1=Math.PI*(k+1)/steps, r0=radius, r1=radius+thickness;
      const shape=new THREE.Shape();
      shape.moveTo(Math.cos(a0)*r0,Math.sin(a0)*r0); shape.lineTo(Math.cos(a0)*r1,Math.sin(a0)*r1);
      shape.lineTo(Math.cos(a1)*r1,Math.sin(a1)*r1); shape.lineTo(Math.cos(a1)*r0,Math.sin(a1)*r0); shape.closePath();
      const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:2});
      geometry.translate(0,0,-depth/2);
      batch={geometry,material:mat,matrices:[]}; archBatches.set(key,batch);
    }
    const position=new THREE.Vector3(cx,cy,cz);
    const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),radialPlane?-angle:Math.PI/2-angle);
    batch.matrices.push(new THREE.Matrix4().compose(position,rotation,new THREE.Vector3(1,1,1)));
  }
}

// Low, continuous stone footing ties the elliptical shell to the plaza and its steps.
const footingShape=new THREE.Shape();footingShape.absellipse(0,0,RX+5,RZ+5,0,Math.PI*2,false,0);
const footingVoid=new THREE.Path();footingVoid.absellipse(0,0,44,35.8,0,Math.PI*2,true,0);footingShape.holes.push(footingVoid);
const footingGeo=new THREE.ExtrudeGeometry(footingShape,{depth:.56,bevelEnabled:false,curveSegments:128});footingGeo.rotateX(-Math.PI/2);
const footing=new THREE.Mesh(footingGeo,stone);footing.position.y=-.06;footing.castShadow=true;footing.receiveShadow=true;root.add(footing);
// Three broad, shallow courses read as a grounded Roman podium instead of a floating ring.
for(let i=0;i<3;i++) {
  const rx=RX+4-i*1.35, rz=RZ+4-i*1.35, mat=i%2?paleStone:stone;
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,128,1,true),mat);
  wall.scale.set(rx,.52,rz);wall.position.y=.26+i*.52;wall.castShadow=true;wall.receiveShadow=true;root.add(wall);
  const tread=new THREE.Mesh(new THREE.RingGeometry(1-1.35/rx,1,160),mat);
  tread.scale.set(rx,1,rz);tread.rotation.x=-Math.PI/2;tread.position.y=.52+i*.52+.018;tread.receiveShadow=true;root.add(tread);
}
// Arena floor with an actual opening over the exposed hypogeum.
const arenaShape=new THREE.Shape();arenaShape.absellipse(0,0,1,.78,0,Math.PI*2,false,0);
const arenaHole=new THREE.Path();arenaHole.moveTo(-.35,-.15);arenaHole.lineTo(-.35,.15);arenaHole.lineTo(.35,.15);arenaHole.lineTo(.35,-.15);arenaHole.closePath();arenaShape.holes.push(arenaHole);
const arena=new THREE.Mesh(new THREE.ShapeGeometry(arenaShape,96),new THREE.MeshStandardMaterial({color:0xbba783,roughness:1}));
arena.scale.set(38,29,1);arena.rotation.x=-Math.PI/2;arena.position.y=5.55;arena.receiveShadow=true;root.add(arena);
// Timber grates and the dark service corridors remain below the arena opening.

const hypogeumFloor=new THREE.Mesh(new THREE.PlaneGeometry(25.5,8.3),innerStone);
hypogeumFloor.rotation.x=-Math.PI/2;hypogeumFloor.position.set(0,3.62,0);hypogeumFloor.receiveShadow=true;root.add(hypogeumFloor);
for(let side of [-1,1]) addBox(root,26.5,1.85,.34,shadowStone,0,4.57,side*4.15);
for(let side of [-1,1]) addBox(root,.34,1.85,8.3,shadowStone,side*13.1,4.57,0);
for(let i=-5;i<=5;i++) addBox(root,25,.22,.32,timber,0,4.82,i*.74);
for(let i=-3;i<=3;i++) addBox(root,.32,.2,8.1,shadowStone,i*3.5,4.99,0);
// Low service partitions and four timber hoists make the hypogeum read as a// working system of rooms and lifts rather than a dark, empty rectangular pit.
for(let bay=-3;bay<=3;bay++) {
  const x=bay*3.45;
  for(const side of [-1,1]) addBox(root,.28,.92,2.45,shadowStone,x,4.08,side*2.75);
  if(bay<3) addBox(root,.26,.7,1.1,shadowStone,x+1.65,3.97,0);
}
for(const x of [-9,-3,3,9]) {
  for(const dx of [-1,1]) for(const z of [-.85,.85]) addBox(root,.2,1.05,.2,timber,x+dx*1.15,4.17,z);
  addBox(root,2.5,.2,.2,timber,x,4.68,-.85);addBox(root,2.5,.2,.2,timber,x,4.68,.85);
  addBox(root,.2,.18,1.75,timber,x-1.15,4.68,0);addBox(root,.2,.18,1.75,timber,x+1.15,4.68,0);
  const axle=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.9,12),timber);axle.rotation.x=Math.PI/2;axle.position.set(x,4.86,0);root.add(axle);
  for(const z of [-.92,.92]) {const wheel=new THREE.Mesh(new THREE.TorusGeometry(.48,.09,8,18),timber);wheel.position.set(x,4.86,z);wheel.rotation.y=Math.PI/2;root.add(wheel);}
}
// A close inner arcade and a continuous rake of stone tiers form a connected cavea.
const innerWall={rx:45,rz:36.6,y:5.6,h:8.1,count:72};
for(let i=0;i<innerWall.count;i++) {
  const a=2*Math.PI*i/innerWall.count,p=ellipsoidPoint(a,innerWall.rx,innerWall.rz),bay=2*Math.PI*innerWall.rx/innerWall.count;
  const open=Math.min(bay*.57,3.25),archR=Math.min(open*.46,2.1),spring=innerWall.y+innerWall.h*.62,mat=facadeMats[i%facadeMats.length];
  addBox(root,bay-open,innerWall.h*.62,4.6,mat,p.x,innerWall.y+innerWall.h*.31,p.z,Math.PI/2-a);
  archRing(root,p.x,spring,p.z,a,archR,.65,4.6,stone,12);
  const crown=spring+archR+.65,spandrelH=innerWall.y+innerWall.h-.28-crown;
  if(spandrelH>.1)addBox(root,bay-.1,spandrelH,4.6,mat,p.x,crown+spandrelH/2,p.z,Math.PI/2-a);
}
const bowlStart=47,bowlEnd=82,bowlRows=18,bowlDepth=(bowlEnd-bowlStart)/bowlRows,bowlRise=.76,bowlY=6.35;
const bowlGalleries=[
  {rx:55,rz:44.8,y:8.65,h:5.2,count:64,depth:4.2,gap:.48,rows:[3,4]},
  {rx:65,rz:52.9,y:12.45,h:7,count:72,depth:4.2,gap:.48,rows:[8,9]},
];
const galleryRows=new Set(bowlGalleries.flatMap(g=>g.rows));
for(let gi=0;gi<bowlGalleries.length;gi++) {
  const gallery=bowlGalleries[gi],bay=2*Math.PI*gallery.rx/gallery.count,open=Math.min(bay*.56,3.25),radius=Math.min(open*.45,gallery.h*.25),spring=gallery.y+gallery.h*.58;
  for(let i=0;i<gallery.count;i++) {
    const a=2*Math.PI*i/gallery.count;
    if(Math.abs(Math.atan2(Math.sin(a-brokenCenter),Math.cos(a-brokenCenter)))<gallery.gap)continue;
    const p=ellipsoidPoint(a,gallery.rx,gallery.rz),mat=facadeMats[(i+gi*3)%facadeMats.length],pier=bay-open;
    addBox(root,pier,gallery.h*.58,gallery.depth,mat,p.x,gallery.y+gallery.h*.29,p.z,Math.PI/2-a);
    archRing(root,p.x,spring,p.z,a,radius,.68,gallery.depth,stone,12);
    const crown=spring+radius+.68,fillH=Math.max(.5,gallery.y+gallery.h-.3-crown);
    addBox(root,bay-.1,fillH,gallery.depth,mat,p.x,crown+fillH/2,p.z,Math.PI/2-a);
  }
  const start=brokenCenter+gallery.gap,length=2*Math.PI-2*gallery.gap;
  const course=new THREE.Curve();
  course.getPoint=(t,target=new THREE.Vector3())=>{const a=start+length*t;return target.set((gallery.rx+1)*Math.cos(a),gallery.y+gallery.h-.2,(gallery.rz+1)*Math.sin(a));};
  const band=new THREE.Mesh(new THREE.TubeGeometry(course,160,.24,6,false),paleStone);band.castShadow=true;root.add(band);
}
const bowlCut=.63,bowlStartTheta=-(brokenCenter+bowlCut),bowlArc=2*Math.PI-2*bowlCut;
const riserMaterial=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xb9a889,roughness:1,side:THREE.DoubleSide});
function ellipseRiser(rx,rz,y,height) {
  const segments=160,positions=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const a=brokenCenter+bowlCut+(2*Math.PI-2*bowlCut)*i/segments,x=Math.cos(a)*rx,z=Math.sin(a)*rz;
    positions.push(x,y,z,x,y+height,z);
    if(i<segments){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,riserMaterial);mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);
}
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const inner=bowlStart+row*bowlDepth,outer=inner+bowlDepth-.035,y=bowlY+row*bowlRise;
  const tread=new THREE.Mesh(new THREE.RingGeometry(inner/outer,1,160,1,bowlStartTheta,bowlArc),row%3===0?paleStone:stone);
  tread.scale.set(outer,outer*RZ/RX,1);tread.rotation.x=-Math.PI/2;tread.position.y=y;tread.receiveShadow=true;root.add(tread);
  ellipseRiser(outer,outer*RZ/RX,y,bowlRise-.035);
}
// Narrow radial stair runs interrupt the rings, matching the access aisles in the ruin.
const aisleGeo=new THREE.BoxGeometry(bowlDepth-.12,.14,1.25),aisleMat=new THREE.MeshStandardMaterial({map:stoneMap,color:0xb6a486,roughness:1});
const aisleCount=18,aisleInstances=new THREE.InstancedMesh(aisleGeo,aisleMat,bowlRows*aisleCount);
const aislePosition=new THREE.Vector3(),aisleRotation=new THREE.Quaternion(),aisleScale=new THREE.Vector3(1,1,1),aisleMatrix=new THREE.Matrix4();
let aisleIndex=0;
for(let lane=0;lane<aisleCount;lane++) {
  const a=lane*Math.PI*2/aisleCount;
  for(let row=0;row<bowlRows;row++) {
    if(galleryRows.has(row))continue;
    const r=bowlStart+(row+.5)*bowlDepth,y=bowlY+row*bowlRise+.055;
    aislePosition.set(Math.cos(a)*r,y,Math.sin(a)*r*RZ/RX);
    aisleRotation.setFromAxisAngle(new THREE.Vector3(0,1,0),-a);
    aisleMatrix.compose(aislePosition,aisleRotation,aisleScale);aisleInstances.setMatrixAt(aisleIndex++,aisleMatrix);
  }
}
aisleInstances.castShadow=true;aisleInstances.receiveShadow=true;root.add(aisleInstances);
// Individual worn limestone bench slabs sit on the continuous seating tiers.
// One instanced draw keeps thousands of seat divisions inexpensive to render.
const seatGeo=new THREE.BoxGeometry(.88,.18,1.62),seatMat=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xcbb99b,roughness:1});
const seats=new THREE.InstancedMesh(seatGeo,seatMat,bowlRows*340),seatDummy=new THREE.Object3D();
let seatIndex=0;
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const radius=bowlStart+(row+.5)*bowlDepth, y=bowlY+row*bowlRise+.125;
  const samples=Math.floor((2*Math.PI*radius*.76)/1.72);
  for(let sample=0;sample<samples;sample++) {
    const a=bowlStartTheta+bowlArc*(sample+.5)/samples;
    const aisleGap=Math.abs(Math.atan2(Math.sin(a*aisleCount),Math.cos(a*aisleCount)))*radius/aisleCount;
    if(aisleGap<1.15)continue;
    seatDummy.position.set(Math.cos(a)*(radius+bowlDepth*.58),y,Math.sin(a)*(radius+bowlDepth*.58)*RZ/RX);
    seatDummy.rotation.set(0,-a,0);seatDummy.updateMatrix();seats.setMatrixAt(seatIndex,seatDummy.matrix);
    const wear=.88+Math.random()*.18;seats.setColorAt(seatIndex,new THREE.Color(wear,wear*.98,wear*.94));seatIndex++;
  }
}
seats.count=seatIndex;seats.instanceMatrix.needsUpdate=true;if(seats.instanceColor)seats.instanceColor.needsUpdate=true;seats.receiveShadow=true;root.add(seats);

// Repeated radial vaults join the concentric gallery rings without closing their passages.
const radialBays=[
  {start:47.3,end:53,spring:8.4,top:13.7},
  {start:57,end:63,spring:14.2,top:19.25},
  {start:68,end:74.6,spring:14.4,top:19.55},
  {start:75.4,end:82.2,spring:14.4,top:19.55},
];
const radialCount=48,radialDepth=2.0,radialPier=1.42;
for(let bayIndex=0;bayIndex<radialBays.length;bayIndex++) {
  const bay=radialBays[bayIndex],span=bay.end-bay.start,archR=(span-radialPier)/2,archTop=bay.spring+archR+.58,fillH=Math.max(.45,bay.top-archTop);
  for(let i=0;i<radialCount;i++) {
    const a=i*Math.PI*2/radialCount,mat=facadeMats[(i+bayIndex*2)%facadeMats.length],left=ellipsoidPoint(a,bay.start+radialPier/2,(RZ/RX)*(bay.start+radialPier/2)),right=ellipsoidPoint(a,bay.end-radialPier/2,(RZ/RX)*(bay.end-radialPier/2));
    const pierH=bay.spring-5.5;
    addBox(root,radialPier,pierH,radialDepth,mat,left.x,5.5+pierH/2,left.z,-a);
    addBox(root,radialPier,pierH,radialDepth,mat,right.x,5.5+pierH/2,right.z,-a);
    const mid=(bay.start+bay.end)/2,p=ellipsoidPoint(a,mid,(RZ/RX)*mid);
    archRing(root,p.x,bay.spring,p.z,a,archR,.58,radialDepth+.04,paleStone,12,true);
    addBox(root,span,fillH,radialDepth,mat,p.x,archTop+fillH/2,p.z,-a);
  }
}


function makeFlutedShaft(height, radius, flutes=20) {
  // A lathed profile with shallow periodic flutes gives the engaged shafts
  // carved vertical channels instead of a featureless cylinder.
  const points=[];
  for(const [y,r] of [[0,radius*.91],[.035*height,radius],[.10*height,radius*.98],[.88*height,radius*.82],[.96*height,radius*.84],[height,radius*.92]]) points.push(new THREE.Vector2(r,y));
  const geometry=new THREE.LatheGeometry(points,96);
  const position=geometry.attributes.position;
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    const angle=Math.atan2(z,x),fade=Math.min(1,Math.max(0,(y/height)*8),Math.max(0,(1-y/height)*8));
    const modulation=1-.025*fade*(.5+.5*Math.cos(angle*flutes));
    position.setXYZ(i,x*modulation,y,z*modulation);
  }
  geometry.computeVertexNormals();geometry.translate(0,-height/2,0);return geometry;
}
function makeDoricCapital() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(.34,0),new THREE.Vector2(.36,.07),new THREE.Vector2(.43,.12),
    new THREE.Vector2(.53,.19),new THREE.Vector2(.57,.23),new THREE.Vector2(.57,.28),
    new THREE.Vector2(.49,.32),new THREE.Vector2(.42,.34)
  ].map(p=>new THREE.Vector2(p.x*1.0,p.y)),48);
}
function makeIonicCapital() {
  return new THREE.LatheGeometry([
    new THREE.Vector2(.36,0),new THREE.Vector2(.4,.07),new THREE.Vector2(.48,.13),
    new THREE.Vector2(.58,.18),new THREE.Vector2(.61,.23),new THREE.Vector2(.55,.27),
    new THREE.Vector2(.42,.31)
  ],48);
}
function makeCorinthianCapital() {
  // Bell-shaped core and a stepped abacus; acanthus leaves are added as
  // repeated, curved relief blades around the bell in the facade pass.
  return new THREE.LatheGeometry([
    new THREE.Vector2(.34,0),new THREE.Vector2(.39,.06),new THREE.Vector2(.43,.14),
    new THREE.Vector2(.48,.23),new THREE.Vector2(.58,.31),new THREE.Vector2(.64,.38),
    new THREE.Vector2(.67,.42),new THREE.Vector2(.48,.46)
  ],64);
}
const orderParts={
  shaft:[[],[],[]],base:[[],[],[]],capital:[[],[],[]],ionicScroll:[[],[]],corinthianLeaf:[[],[],[],[],[],[],[],[]]
};
const orderGeometries={
  shaft:[makeFlutedShaft(6.5,.43,16),makeFlutedShaft(6.5,.39,20),makeFlutedShaft(6.5,.36,20)],
  base:new THREE.CylinderGeometry(.52,.56,.22,32),
  capital:[makeDoricCapital(),makeIonicCapital(),makeCorinthianCapital()],
  ionicScroll:new THREE.TorusGeometry(.17,.045,8,20),
  corinthianLeaf:new THREE.ConeGeometry(.105,.42,5,1)
};
function instanceMatrix(x,y,z,rotationY=0,scaleX=1,scaleY=1,scaleZ=1) {
  const object=new THREE.Object3D();object.position.set(x,y,z);object.rotation.y=rotationY;object.scale.set(scaleX,scaleY,scaleZ);object.updateMatrix();return object.matrix.clone();
}
function addOrderDetails(level, x, y, z, angle, shaftHeight) {
  // Collect shared transforms; the 240 decorative column assemblies are emitted
  // as a handful of instanced meshes rather than hundreds of separate draw calls.
  const radius=level===0?.43:level===1?.39:.36;
  const shaftScale=shaftHeight/6.5;
  orderParts.shaft[level].push(instanceMatrix(x,y+shaftHeight/2,z,0,1,shaftScale,1));
  orderParts.base[level].push(instanceMatrix(x,y+.11,z));
  orderParts.capital[level].push(instanceMatrix(x,y+shaftHeight-.03,z,0,1,1,1));
  if(level===1) for(const side of [-1,1]) {
    const sx=x+Math.cos(angle+Math.PI/2)*side*.38,sz=z+Math.sin(angle+Math.PI/2)*side*.38;
    orderParts.ionicScroll[side===-1?0:1].push(instanceMatrix(sx,y+shaftHeight+.13,sz,0,1,1,1));
  }
  if(level===2) for(let leaf=0;leaf<8;leaf++) {
    const a=leaf*Math.PI/4+angle;
    const lx=x+Math.cos(a)*.43,lz=z+Math.sin(a)*.43;
    orderParts.corinthianLeaf[leaf].push(instanceMatrix(lx,y+shaftHeight+.16,lz,-a,1,1,1));
  }
}
function flushOrderDetails() {
  const shaftMaterial=paleStone;
  for(let level=0;level<3;level++) {
    const shaft=new THREE.InstancedMesh(orderGeometries.shaft[level],shaftMaterial,orderParts.shaft[level].length);
    orderParts.shaft[level].forEach((m,i)=>shaft.setMatrixAt(i,m));shaft.castShadow=true;shaft.receiveShadow=true;root.add(shaft);
    const base=new THREE.InstancedMesh(orderGeometries.base,paleStone,orderParts.base[level].length);
    orderParts.base[level].forEach((m,i)=>base.setMatrixAt(i,m));base.castShadow=true;root.add(base);
    const capital=new THREE.InstancedMesh(orderGeometries.capital[level],paleStone,orderParts.capital[level].length);
    orderParts.capital[level].forEach((m,i)=>capital.setMatrixAt(i,m));capital.castShadow=true;capital.receiveShadow=true;root.add(capital);
  }
  for(let side=0;side<2;side++) {
    const scrolls=new THREE.InstancedMesh(orderGeometries.ionicScroll,paleStone,orderParts.ionicScroll[side].length);
    orderParts.ionicScroll[side].forEach((m,i)=>scrolls.setMatrixAt(i,m));scrolls.castShadow=true;root.add(scrolls);
  }
  const leaves=new THREE.InstancedMesh(orderGeometries.corinthianLeaf,paleStone,orderParts.corinthianLeaf.reduce((n,a)=>n+a.length,0));
  let index=0;
  for(const batch of orderParts.corinthianLeaf) for(const matrix of batch) leaves.setMatrixAt(index++,matrix);
  leaves.castShadow=true;root.add(leaves);
}

// The four-storey perimeter arcade: columns, shadowed arch openings, and continuous entablatures.
const levelHeights=[12.5,12.5,12.5,11];
let yBase=1.5;
for(let lev=0;lev<levels;lev++) {
  // The outside wall stays nearly vertical; upper arcades have only a slight setback.
  const h=levelHeights[lev], rx=RX-lev*.55, rz=RZ-lev*.45;
  const bayW=2*Math.PI*rx/count, openingW=bayW*.70, archR=Math.min(openingW*.47,h*.28);
  // Continuous shadowed inner arcade gives the shell real depth.
  for(let i=0;i<count;i++) {
    const a=2*Math.PI*i/count; if(brokenAngle(a,lev)) continue;
    const p=ellipsoidPoint(a,rx,rz);
    const facade=facadeMats[(i*7+lev*3)%facadeMats.length];
    if(lev<3) {
      const springY=yBase+h*.60;
      const pierW=Math.max(1.35,bayW-openingW);
      addBox(root,pierW,h*.60,5,facade,p.x,yBase+h*.30,p.z,Math.PI/2-a);
      addMasonryPanel(a,p,pierW,yBase+.05,springY-.08,lev,i);
      archRing(root,p.x,springY,p.z,a,archR,.82,5,stone,16);
      // A raised central keystone locks the voussoir ring and gives each arch
      // the characteristic Roman wedge-stone crown.
      addBox(root,.62,.82,.46,paleStone,p.x,springY+archR+.36,p.z,Math.PI/2-a);
      const columnX=p.x+Math.cos(a)*2.72,columnZ=p.z+Math.sin(a)*2.72;
      const shaftHeight=h*.54-.07;
      addOrderDetails(lev,columnX,yBase+.28,columnZ,Math.PI/2-a,shaftHeight);
      // Abacus slab above each capital supports the projecting entablature visually.
      addBox(root,.98,.22,.98,paleStone,columnX,springY-.12,columnZ,Math.PI/2-a);
      addBox(root,pierW*1.3,.85,5.8,paleStone,p.x,springY+.4,p.z,Math.PI/2-a);
      // Masonry above each arch closes the spandrel up to the next floor course.
      const spandrelBottom=springY+archR+.82;
      const spandrelHeight=Math.max(.5,yBase+h-.45-spandrelBottom);
      addBox(root,bayW-.12,spandrelHeight,5,facade,p.x,spandrelBottom+spandrelHeight/2,p.z,Math.PI/2-a);
      addMasonryPanel(a,p,bayW-.12,spandrelBottom,yBase+h-.42,lev+4,i);
    } else {
      // The fourth storey is an attic wall with small rectangular windows.
      addBox(root,bayW-.08,h-.55,5,facade,p.x,yBase+h/2,p.z,Math.PI/2-a);
      addMasonryPanel(a,p,bayW-.08,yBase+.22,yBase+h-.38,lev+8,i);
      // The attic changes from open arcades to a solid Corinthian-pilastered
      // register. Shallow flutes and a moulded cap articulate every pier.
      const pilasterX=p.x+Math.cos(a)*2.68,pilasterZ=p.z+Math.sin(a)*2.68;
      addBox(root,.66,h-.82,.42,paleStone,pilasterX,yBase+h/2,pilasterZ,Math.PI/2-a);
      for(let flute=-2;flute<=2;flute++) {
        const offset=flute*.105;
        addBox(root,.025,h-.98,.025,shadowStone,
          pilasterX+Math.cos(a+Math.PI/2)*offset,yBase+h/2,
          pilasterZ+Math.sin(a+Math.PI/2)*offset,Math.PI/2-a);
      }
      addBox(root,.94,.34,.58,paleStone,pilasterX,yBase+h-.58,pilasterZ,Math.PI/2-a);
      const wx=p.x+Math.cos(a)*2.56, wz=p.z+Math.sin(a)*2.56;
      const windowY=yBase+h*.52,windowWidth=.78,windowHeight=1.32;
      // Forty square attic windows alternate with solid bays, matching the
      // historic upper register rather than repeating a window in every bay.
      if(i%2===0) {
        addBox(root,windowWidth,windowHeight,.12,innerStone,wx,windowY,wz,Math.PI/2-a);
        for(const side of [-1,1])addBox(root,.14,windowHeight+.24,.2,paleStone,wx-Math.sin(a)*side*(windowWidth/2+.07),windowY,wz+Math.cos(a)*side*(windowWidth/2+.07),Math.PI/2-a);
        addBox(root,windowWidth+.28,.14,.2,paleStone,wx,windowY+windowHeight/2+.07,wz,Math.PI/2-a);
        addBox(root,windowWidth+.34,.18,.28,paleStone,wx,windowY-windowHeight/2-.08,wz,Math.PI/2-a);
      }
      // Three projecting travertine consoles between the pilasters carry the
      // sockets for the wooden velarium masts.
      for(let bracket=0;bracket<3;bracket++) {
        const bx=p.x+Math.cos(a)*(2.62+.18*bracket),bz=p.z+Math.sin(a)*(2.62+.18*bracket);
        addBox(root,.46,.34,.62,paleStone,bx,yBase+h-.82,bz,Math.PI/2-a);
        addBox(root,.24,.24,.42,shadowStone,bx,yBase+h-.56,bz,Math.PI/2-a);
      }
    }
  }
  // Belt courses stop at the collapsed end instead of drawing a stripe across the gap.
  const gapWidth=brokenWidthAt(lev),arcStart=brokenCenter+gapWidth,arcLength=Math.PI*2-2*gapWidth;
  const course=new THREE.Curve();
  course.getPoint=(t,target=new THREE.Vector3())=>{
    const a=arcStart+arcLength*t;
    return target.set((rx+1.1)*Math.cos(a),yBase+h-.25,(rz+1.1)*Math.sin(a));
  };
  // Multi-step cornice/entablature: fascia, projecting drip moulding and
  // narrow upper fillet. These continuous profiles separate the classical orders.
  for(const [height,radius,material] of [[yBase+h-.48,.20,stone],[yBase+h-.23,.34,paleStone],[yBase+h-.02,.15,paleStone]]) {
    const profile=new THREE.Curve();
    profile.getPoint=(t,target=new THREE.Vector3())=>{const a=arcStart+arcLength*t;return target.set((rx+1.1)*Math.cos(a),height,(rz+1.1)*Math.sin(a));};
    const moulding=new THREE.Mesh(new THREE.TubeGeometry(profile,144,radius,8,false),material);
    moulding.castShadow=true; moulding.receiveShadow=true;root.add(moulding);
  }
  yBase+=h;
}
// The inner arcade supports the stone seating bowl; this keeps the cutaway readable.
// Repeated voussoirs share geometry and render as instances for smooth interaction.
for(const batch of archBatches.values()) {
  const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
  batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
  mesh.castShadow=true; mesh.receiveShadow=true; root.add(mesh);
}
// Broken end: expose the interior and leave irregular stumps at either edge.
for (const side of [-1,1]) {
  for (let tier=0;tier<4;tier++) {
    const a=brokenCenter+side*(brokenWidthAt(tier)+.025);
    const p=ellipsoidPoint(a,RX-tier*.55,RZ-tier*.45);
    const levelBase=1.5+levelHeights.slice(0,tier).reduce((sum,value)=>sum+value,0);
    const h=5.5+Math.random()*3;
    const remnant=addBox(root,2.2+Math.random()*1.2,h,5.2,stone,p.x,levelBase+h/2,p.z,Math.PI/2-a);
    remnant.rotation.z=side*(.05+Math.random()*.1);
  }
}
flushBoxBatches();
flushOrderDetails();
// Fallen travertine blocks gather below the opening, without joining into a false wall.
for(let i=0;i<48;i++) {
  const a=brokenCenter+(Math.random()-.5)*brokenWidthAt(3)*1.5, r=RX+8+Math.random()*8, p=ellipsoidPoint(a,r,(RZ/RX)*r);
  const b=new THREE.Mesh(new THREE.DodecahedronGeometry(.9+Math.random()*.6,0),Math.random()<.6?stone:paleStone);
  b.scale.set(.75+Math.random(),.45+Math.random()*.75,.7+Math.random());
  b.position.set(p.x,.45+Math.random()*.5,p.z);b.rotation.set(Math.random()*.4,Math.random()*Math.PI,Math.random()*.3);b.castShadow=true;b.receiveShadow=true;root.add(b);
}

  return { root, RX, RZ, ellipsoidPoint };
}
