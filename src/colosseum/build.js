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

// Continuous foundation slab and stepped travertine crepidine. The old podium
// used three hollow cylinder skins with narrow ring treads; the open centres and
// mismatched radii made the outer arcade appear detached from its base.
const footingShape=new THREE.Shape();
footingShape.absellipse(0,0,RX+5,RZ+5,0,Math.PI*2,false,0);
const footingVoid=new THREE.Path();
footingVoid.absellipse(0,0,44,35.8,0,Math.PI*2,true,0);
footingShape.holes.push(footingVoid);
const footingGeo=new THREE.ExtrudeGeometry(footingShape,{depth:.56,bevelEnabled:false,curveSegments:160});
footingGeo.rotateX(-Math.PI/2);
const footing=new THREE.Mesh(footingGeo,stone);
footing.position.y=-.06;footing.castShadow=true;footing.receiveShadow=true;root.add(footing);

// The two-tier crepidine is a solid elliptical annulus directly beneath the
// first arcade. Its outer and inner radii deliberately overlap the arcade's
// five-metre-deep piers, removing the visible daylight seam at the wall foot.
const podiumShape=new THREE.Shape();
podiumShape.absellipse(0,0,RX+4.6,RZ+4.6,0,Math.PI*2,false,0);
const podiumVoid=new THREE.Path();
podiumVoid.absellipse(0,0,RX-5.6,RZ-5.6,0,Math.PI*2,true,0);
podiumShape.holes.push(podiumVoid);
const podiumGeo=new THREE.ExtrudeGeometry(podiumShape,{depth:1.08,bevelEnabled:false,curveSegments:160});
podiumGeo.rotateX(-Math.PI/2);
const podium=new THREE.Mesh(podiumGeo,new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xb9a98c,roughness:1}));
podium.position.y=.48;podium.castShadow=true;podium.receiveShadow=true;root.add(podium);

// Travertine ledges finish both edges of the crepidine and create a clear,
// continuous bearing course under every exterior pier.
for(const [rx,rz,width,y,material] of [
  [RX+4.65,RZ+4.65,.62,1.55,paleStone],
  [RX-5.55,RZ-5.55,.48,1.56,stone]
]) {
  const ledge=new THREE.Mesh(new THREE.RingGeometry(1-width/rx,1,192),material);
  ledge.scale.set(rx,1,rz);ledge.rotation.x=-Math.PI/2;
  ledge.position.y=y;ledge.receiveShadow=true;root.add(ledge);
}

// Large, staggered ashlar blocks articulate the visible outer face of the
// podium. They are shallow reliefs on a continuous core, not floating blocks.
for(let course=0;course<2;course++) {
  for(let bay=0;bay<count;bay++) {
    const a=(bay+.5)*Math.PI*2/count,p=ellipsoidPoint(a,RX+4.56,RZ+4.56);
    const width=2*Math.PI*(RX+4.56)/count*.96;
    addBox(root,width,.47,.18,facadeMats[(bay+course*5)%facadeMats.length],
      p.x, .78+course*.5, p.z, Math.PI/2-a);
  }
}
// Arena floor with an actual opening over the exposed hypogeum.
const arenaShape=new THREE.Shape();arenaShape.absellipse(0,0,1,.78,0,Math.PI*2,false,0);
const arenaHole=new THREE.Path();arenaHole.moveTo(-.5,-.45);arenaHole.lineTo(-.5,.45);arenaHole.lineTo(.5,.45);arenaHole.lineTo(.5,-.45);arenaHole.closePath();arenaShape.holes.push(arenaHole);
const arena=new THREE.Mesh(new THREE.ShapeGeometry(arenaShape,96),new THREE.MeshStandardMaterial({color:0xbba783,roughness:1}));
arena.scale.set(38,29,1);arena.rotation.x=-Math.PI/2;arena.position.y=5.82;arena.receiveShadow=true;root.add(arena);
// The hypogeum is reconstructed as a true network of parallel vaulted
// service corridors beneath the removable arena deck, not a single rectangular pit.
const hypogeumFloorY=3.55,springY=4.82,lateralRadius=.64,centralRadius=1.02;
const corridorLength=35.5,corridorHalf=corridorLength/2;
const hypogeumWidth=25.4;
const hypogeumFloor=new THREE.Mesh(new THREE.PlaneGeometry(corridorLength+1,hypogeumWidth),innerStone);
hypogeumFloor.rotation.x=-Math.PI/2;hypogeumFloor.position.set(0,hypogeumFloorY,-.1);hypogeumFloor.receiveShadow=true;root.add(hypogeumFloor);
const vaultMaterial=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.045,color:0x9d896e,roughness:1,side:THREE.DoubleSide});
function makeBarrelVault(centerZ,radius,spring,material) {
  // Continuous semicylindrical masonry soffit. Ribs added below articulate
  // each bay and cast the deep repeating shadows of Roman corridor vaults.
  const along=48,around=20,positions=[],indices=[];
  for(let i=0;i<=along;i++) {
    const x=-corridorHalf+corridorLength*i/along;
    for(let j=0;j<=around;j++) {
      const angle=Math.PI*j/around;
      positions.push(x,spring+Math.sin(angle)*radius,centerZ+Math.cos(angle)*radius);
      if(i<along&&j<around) {
        const a=i*(around+1)+j,b=a+around+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const vault=new THREE.Mesh(geometry,material);
  vault.castShadow=true;vault.receiveShadow=true;root.add(vault);
}
const corridorCenters=[0];
for(let i=0;i<7;i++) {
  const offset=1.95+i*1.48;
  corridorCenters.push(-offset,offset);
}
corridorCenters.sort((a,b)=>a-b);
const corridorSpecs=corridorCenters.map(centerZ=>({
  centerZ,
  radius:centerZ===0?centralRadius:lateralRadius,
  width:centerZ===0?2.08:1.28,
  spring:centerZ===0?4.70:springY
}));
const corridorBounds=corridorSpecs.map(c=>({left:c.centerZ-c.width/2,right:c.centerZ+c.width/2}));
for(let i=0;i<corridorSpecs.length;i++) {
  const corridor=corridorSpecs[i],{centerZ,width,radius,spring}=corridor;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(corridorLength,width),innerStone);
  floor.rotation.x=-Math.PI/2;floor.position.set(0,hypogeumFloorY+.012,centerZ);floor.receiveShadow=true;root.add(floor);
  makeBarrelVault(centerZ,radius,spring,vaultMaterial);
  // Repeated stone transverse ribs visually divide the long barrel vault into bays.
  for(let x=-15;x<=15;x+=5) archRing(root,x,spring,centerZ,0,radius-.015,.13,width+.12,paleStone,14);
  // Outer side walls are continuous; shared party walls are segmented around
  // four arched cross-passages so the underground network remains connected.
  const wallHeight=spring-hypogeumFloorY;
  for(const side of [-1,1]) {
    const boundary=centerZ+side*width/2;
    const hasNeighbour=corridorSpecs.some((other,j)=>j!==i&&Math.abs(other.centerZ-boundary-other.width/2)<.08||j!==i&&Math.abs(other.centerZ+other.width/2-boundary)<.08);
    const wallThickness=.2;
    const doorCenters=hasNeighbour?[-12,-4,4,12]:[];
    let cursor=-corridorHalf;
    for(const doorX of doorCenters) {
      const gap=1.12,left=doorX-gap/2,right=doorX+gap/2;
      if(left>cursor) addBox(root,left-cursor,wallHeight,wallThickness,(i%2)?shadowStone:stone,(left+cursor)/2,(spring+hypogeumFloorY)/2,boundary);
      // Stone lintel and a semicircular voussoir arch define each cross-passage.
      addBox(root,gap,.24,wallThickness,paleStone,doorX,spring-.12,boundary);
      archRing(root,doorX,spring-.22,boundary,Math.PI/2,.43,.13,wallThickness+.04,paleStone,10);
      cursor=right;
    }
    if(cursor<corridorHalf) addBox(root,corridorHalf-cursor,wallHeight,wallThickness,(i%2)?shadowStone:stone,(cursor+corridorHalf)/2,(spring+hypogeumFloorY)/2,boundary);
  }
  // End portals open toward the axial service galleries and expose the depth of
  // each passage in the cutaway. Short returns frame the corridor mouths.
  for(const endX of [-corridorHalf,corridorHalf]) {
    for(const side of [-1,1]) addBox(root,.34,wallHeight*.62,.22,stone,endX,(hypogeumFloorY+spring)/2,centerZ+side*(width/2+.11));
  }
}
// Main axial passage has broader piers and a higher vault than the side corridors.
for(const side of [-1,1]) addBox(root,corridorLength,.3,.34,paleStone,0,5.52,side*1.22);
// Timber arena bearers bridge the hypogeum at intervals, with removable deck panels.
for(let x=-16;x<=16;x+=2.4) {
  addBox(root,.24,.22,hypogeumWidth,timber,x,5.68,0);
  for(let z=-11.5;z<=11.5;z+=2.3) addBox(root,2.15,.12,2.12,timber,x,5.78,z);
}
// Twenty-eight compact freight lifts: paired stations in each of the fourteen
// lateral corridors, with timber cages, guide posts, capstan axles and winding wheels.
const liftWheelGeometry=new THREE.TorusGeometry(.42,.075,8,20);
const liftAxleGeometry=new THREE.CylinderGeometry(.075,.075,1.35,12);
const liftWheelMatrices=[],liftAxleMatrices=[];
const liftDummy=new THREE.Object3D();
for(let corridorIndex=0;corridorIndex<corridorSpecs.length;corridorIndex++) {
  const corridor=corridorSpecs[corridorIndex];if(corridor.centerZ===0)continue;
  for(const x of [-9,9]) {
    const z=corridor.centerZ,platformY=3.86,cageW=.78,cageD=.78;
    addBox(root,1.18,.16,1.12,timber,x,platformY,z);
    for(const dx of [-1,1])for(const dz of [-1,1]) addBox(root,.12,1.18,.12,timber,x+dx*cageW/2,4.51,z+dz*cageD/2);
    addBox(root,1.02,.12,.12,timber,x,5.10,z-cageD/2);
    addBox(root,1.02,.12,.12,timber,x,5.10,z+cageD/2);
    addBox(root,.12,.12,.9,timber,x-cageW/2,5.10,z);
    addBox(root,.12,.12,.9,timber,x+cageW/2,5.10,z);
    // The capstan shaft runs across the cage mouth; paired wheels are aligned
    // with the axle and kept as instanced geometry for a modest draw-call cost.
    liftDummy.position.set(x,5.24,z);liftDummy.rotation.set(Math.PI/2,0,0);liftDummy.scale.set(1,1,1);liftDummy.updateMatrix();liftAxleMatrices.push(liftDummy.matrix.clone());
    for(const side of [-1,1]) {
      liftDummy.position.set(x,5.24,z+side*.72);liftDummy.rotation.set(Math.PI/2,0,0);liftDummy.updateMatrix();liftWheelMatrices.push(liftDummy.matrix.clone());
      addBox(root,.045,1.15,.045,timber,x+side*.22,4.62,z);
    }
    addBox(root,.92,.08,.08,timber,x,4.95,z);
    // A slatted cage floor and corner braces make the lift legible from above.
    for(let slat=-2;slat<=2;slat++) addBox(root,.08,.06,.82,timber,x+slat*.18,3.97,z);
  }
}
const liftWheels=new THREE.InstancedMesh(liftWheelGeometry,timber,liftWheelMatrices.length);
liftWheelMatrices.forEach((matrix,i)=>liftWheels.setMatrixAt(i,matrix));liftWheels.castShadow=true;root.add(liftWheels);
const liftAxles=new THREE.InstancedMesh(liftAxleGeometry,timber,liftAxleMatrices.length);
liftAxleMatrices.forEach((matrix,i)=>liftAxles.setMatrixAt(i,matrix));liftAxles.castShadow=true;root.add(liftAxles);
// Darkened threshold stones and numbered bay markers distinguish service access points.
for(let i=0;i<14;i++) {
  const corridor=corridorSpecs.filter(c=>c.centerZ!==0)[i];
  addBox(root,.28,.16,corridor.width-.12,shadowStone,-17.65,3.64,corridor.centerZ);
  addBox(root,.28,.16,corridor.width-.12,shadowStone,17.65,3.64,corridor.centerZ);
}
// A close inner arcade and a continuous rake of stone tiers form a connected cavea.
const innerWall={rx:45,rz:36.6,y:5.6,h:8.1,count:72};
// The lower inner arcade piers must continue down to the arena-side substructure.
// Previously their visible masonry began at y=5.6 with no lower bearing mass,
// making the inner ring read as a row of columns suspended above the arena.
const innerPierFootingY=1.56;
const innerPierFootingHeight=innerWall.y-innerPierFootingY;
const innerPierFootingMaterial=new THREE.MeshStandardMaterial({
  map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xa9977b,roughness:1
});
for(let i=0;i<innerWall.count;i++) {
  const a=2*Math.PI*i/innerWall.count;
  if(brokenAngle(a,3))continue;
  const p=ellipsoidPoint(a,innerWall.rx,innerWall.rz);
  const bay=2*Math.PI*innerWall.rx/innerWall.count;
  const opening=Math.min(bay*.57,3.25);
  const pierWidth=bay-opening;
  // Deep masonry piers are aligned with the upper arcade piers and overlap
  // their foot by a small amount, creating a continuous vertical load path.
  addBox(root,pierWidth+.18,innerPierFootingHeight,4.95,
    innerPierFootingMaterial,p.x,
    innerPierFootingY+innerPierFootingHeight/2,p.z,Math.PI/2-a);
  // A broad impost/plinth at floor level spreads the pier load onto the
  // hypogeum/arena substructure and visually removes the daylight seam.
  addBox(root,pierWidth+.48,.34,5.35,paleStone,
    p.x,innerPierFootingY+.17,p.z,Math.PI/2-a);
}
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

  // Annular gallery floor: a continuous elliptical ambulacrum, rather than
  // isolated balcony fragments between the radial supports.
  const floorInner=(gallery.rx-gallery.depth/2)/(gallery.rx+gallery.depth/2);
  const floor=new THREE.Mesh(
    new THREE.RingGeometry(floorInner,1,256,1,start,length),
    new THREE.MeshStandardMaterial({map:stoneMap,color:0xbcae92,roughness:1,side:THREE.DoubleSide})
  );
  floor.scale.set(gallery.rx+gallery.depth/2,1,(gallery.rz+gallery.depth/2));
  floor.rotation.x=-Math.PI/2;floor.position.y=gallery.y+.025;
  floor.receiveShadow=true;root.add(floor);

  // A true annular barrel vault spans the width of the ambulacrum. Its
  // curved soffit follows the ellipse and stops at the open ruined sector.
  const along=192,across=24,positions=[],indices=[];
  const vaultSpring=gallery.y+gallery.h*.56,vaultRadius=gallery.depth*.48;
  for(let i=0;i<=along;i++) {
    const a=start+length*i/along;
    for(let j=0;j<=across;j++) {
      const phi=Math.PI*j/across,radialOffset=Math.cos(phi)*vaultRadius;
      const x=(gallery.rx+radialOffset)*Math.cos(a);
      const z=(gallery.rz+radialOffset)*Math.sin(a);
      positions.push(x,vaultSpring+Math.sin(phi)*vaultRadius,z);
      if(i<along&&j<across) {
        const n=i*(across+1)+j;
        indices.push(n,n+across+1,n+1,n+1,n+across+1,n+across+2);
      }
    }
  }
  const vaultGeometry=new THREE.BufferGeometry();
  vaultGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  vaultGeometry.setIndex(indices);vaultGeometry.computeVertexNormals();
  const annularVault=new THREE.Mesh(vaultGeometry,vaultMaterial);
  annularVault.material= vaultMaterial;
  annularVault.castShadow=true;annularVault.receiveShadow=true;root.add(annularVault);

  // Transverse ribs articulate the concrete vault at regular structural bays.
  for(let i=0;i<gallery.count;i++) {
    const a=i*2*Math.PI/gallery.count;
    if(Math.abs(Math.atan2(Math.sin(a-brokenCenter),Math.cos(a-brokenCenter)))<gallery.gap)continue;
    const p=ellipsoidPoint(a,gallery.rx,gallery.rz);
    archRing(root,p.x,vaultSpring,p.z,a,gallery.depth*.47,.16,gallery.depth,paleStone,14,true);
  }
}
const bowlCut=.63,bowlStartTheta=-(brokenCenter+bowlCut),bowlArc=2*Math.PI-2*bowlCut;
const aisleCount=18;
const riserMaterial=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xb9a889,roughness:1,side:THREE.DoubleSide});
function ellipseRiser(rx,rz,y,height,cutAisles=true) {
  const segments=720,positions=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const a=brokenCenter+bowlCut+(2*Math.PI-2*bowlCut)*i/segments,x=Math.cos(a)*rx,z=Math.sin(a)*rz;
    positions.push(x,y,z,x,y+height,z);
    if(i<segments) {
      const mid=brokenCenter+bowlCut+(2*Math.PI-2*bowlCut)*(i+.5)/segments;
      const laneAngle=Math.round(mid/(Math.PI*2/aisleCount))*(Math.PI*2/aisleCount);
      const laneGap=Math.abs(Math.atan2(Math.sin(mid-laneAngle),Math.cos(mid-laneAngle)));
      if(!cutAisles||laneGap>.95/rx) {
        const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,riserMaterial);
  mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);
}
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const inner=bowlStart+row*bowlDepth,outer=inner+bowlDepth-.035,y=bowlY+row*bowlRise;
  const tread=new THREE.Mesh(new THREE.RingGeometry(inner/outer,1,160,1,bowlStartTheta,bowlArc),row%3===0?paleStone:stone);
  tread.scale.set(outer,outer*RZ/RX,1);tread.rotation.x=-Math.PI/2;tread.position.y=y;tread.receiveShadow=true;root.add(tread);
  ellipseRiser(outer,outer*RZ/RX,y,bowlRise-.035);
}
// Radial stair flights are built as individual treads and risers, with
// low stone cheek walls. Their lanes are also cut out of the circular seat
// risers so each stair genuinely connects the arena-side podium to upper tiers.
const stairMaterial=new THREE.MeshStandardMaterial({map:stoneMap,color:0xb6a486,roughness:1});
for(let lane=0;lane<aisleCount;lane++) {
  const a=lane*Math.PI*2/aisleCount;
  if(brokenAngle(a,3))continue;
  for(let row=0;row<bowlRows;row++) {
    if(galleryRows.has(row))continue;
    const inner=bowlStart+row*bowlDepth;
    const y=bowlY+row*bowlRise;
    const centerRadius=inner+bowlDepth/2;
    addBox(root,bowlDepth-.06,.17,1.62,stairMaterial,
      Math.cos(a)*centerRadius,y+.09,Math.sin(a)*centerRadius*RZ/RX,-a);
    // The vertical riser closes the step above the tread below it.
    addBox(root,.13,bowlRise-.08,1.62,paleStone,
      Math.cos(a)*(inner+bowlDepth-.08),y+bowlRise/2,Math.sin(a)*(inner+bowlDepth-.08)*RZ/RX,-a);
    for(const side of [-1,1]) {
      const sideRadius=inner+bowlDepth/2;
      const sideOffset=side*.91;
      const x=Math.cos(a)*sideRadius+Math.sin(a)*sideOffset;
      const z=Math.sin(a)*sideRadius*RZ/RX-Math.cos(a)*sideOffset;
      addBox(root,bowlDepth-.08,.48,.14,paleStone,x,y+.31,z,-a);
    }
  }
}
// Individual worn limestone bench slabs sit on the continuous seating tiers.
// One instanced draw keeps thousands of seat divisions inexpensive to render.
const seatGeo=new THREE.BoxGeometry(.88,.18,1.62);
const seatMat=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xcbb99b,roughness:1});
const timberSeatMat=new THREE.MeshStandardMaterial({color:0x76583a,roughness:.92});
const seats=new THREE.InstancedMesh(seatGeo,seatMat,bowlRows*340);
const timberSeats=new THREE.InstancedMesh(seatGeo,timberSeatMat,bowlRows*340);
const seatDummy=new THREE.Object3D();
let seatIndex=0,timberSeatIndex=0;
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const radius=bowlStart+(row+.5)*bowlDepth, y=bowlY+row*bowlRise+.125;
  const samples=Math.floor((2*Math.PI*radius*.76)/1.72);
  for(let sample=0;sample<samples;sample++) {
    const a=bowlStartTheta+bowlArc*(sample+.5)/samples;
    const aisleGap=Math.abs(Math.atan2(Math.sin(a*aisleCount),Math.cos(a*aisleCount)))*radius/aisleCount;
    if(aisleGap<1.15)continue;
    seatDummy.position.set(Math.cos(a)*(radius+bowlDepth*.58),y,Math.sin(a)*(radius+bowlDepth*.58)*RZ/RX);
    seatDummy.rotation.set(0,-a,0);seatDummy.updateMatrix();
    // The highest seating register is represented with timber benches,
    // reflecting the maenianum summum in ligneis beneath the upper colonnade.
    if(row>=14) timberSeats.setMatrixAt(timberSeatIndex++,seatDummy.matrix);
    else {
      seats.setMatrixAt(seatIndex,seatDummy.matrix);
      const wear=.88+Math.random()*.18;
      seats.setColorAt(seatIndex,new THREE.Color(wear,wear*.98,wear*.94));
      seatIndex++;
    }
  }
}
seats.count=seatIndex;seats.instanceMatrix.needsUpdate=true;
if(seats.instanceColor)seats.instanceColor.needsUpdate=true;
seats.receiveShadow=true;root.add(seats);
timberSeats.count=timberSeatIndex;timberSeats.instanceMatrix.needsUpdate=true;
timberSeats.receiveShadow=true;root.add(timberSeats);

// Four marble podium tiers reserved for the senatorial and highest-status seats.
// Their shallow radial rise separates the podium from the broader cavea.
for(let row=0;row<4;row++) {
  const inner=39.7+row*1.55,outer=inner+1.48,y=6.12+row*.24;
  const tread=new THREE.Mesh(
    new THREE.RingGeometry(inner/outer,1,160,1,bowlStartTheta,bowlArc),
    row%2===0?paleStone:stone
  );
  tread.scale.set(outer,outer*RZ/RX,1);
  tread.rotation.x=-Math.PI/2;tread.position.y=y;
  tread.receiveShadow=true;root.add(tread);
  ellipseRiser(outer,outer*RZ/RX,y,.20);
}
// Low balteus/parapet defines the upper edge of the podium without obscuring
// sightlines from the first cavea rows.
ellipseRiser(46.15,46.15*RZ/RX,6.28,.52);
 
// Elliptical praecinctiones are the horizontal circulation walks separating
// the seating sectors. They remain continuous around the bowl except at the
// intentionally ruined cutaway.
for(const [radius,y,width] of [[54.5,10.55,2.15],[64.6,16.25,2.15]]) {
  const outer=radius+width/2,inner=radius-width/2;
  const walkway=new THREE.Mesh(
    new THREE.RingGeometry(inner/outer,1,192,1,bowlStartTheta,bowlArc),
    new THREE.MeshStandardMaterial({map:stoneMap,color:0xc8b99e,roughness:1})
  );
  walkway.scale.set(outer,outer*RZ/RX,1);
  walkway.rotation.x=-Math.PI/2;walkway.position.y=y;
  walkway.receiveShadow=true;root.add(walkway);
}

// Vomitoria now open from the annular circulation walks into the radial
// stair aisles. The portal thresholds are set to the ambulatory floor datum;
// the passage beyond them descends inward beneath a matching inclined vault.
for(const gallery of [
  {radius:53.2,y:10.55,opening:.92},
  {radius:63.2,y:16.25,opening:1.02}
]) {
  for(let lane=0;lane<aisleCount;lane++) {
    const a=lane*Math.PI*2/aisleCount;
    if(brokenAngle(a,3))continue;
    const p=ellipsoidPoint(a,gallery.radius,gallery.radius*RZ/RX);
    const spring=gallery.y+2.35;
    archRing(root,p.x,spring,p.z,a,gallery.opening,.22,2.35,paleStone,14,true);
    const normalX=Math.cos(a),normalZ=Math.sin(a);
    for(const side of [-1,1]) {
      const tangentX=Math.sin(a)*side*(gallery.opening+.20);
      const tangentZ=Math.cos(a)*side*(gallery.opening+.20);
      addBox(root,.34,2.35,2.35,paleStone,
        p.x+tangentX,spring-1.18,p.z+tangentZ,-a);
      addBox(root,.46,.18,2.55,paleStone,
        p.x+tangentX,gallery.y+.04,p.z+tangentZ,-a);
    }
    // A dark recessed throat remains behind the arch, but its base is aligned
    // to the walkway rather than suspended at the old arbitrary spring height.
    addBox(root,1.55,1.9,.10,innerStone,
      p.x+normalX*.92,gallery.y+.95,p.z+normalZ*.92,-a);
  }
}


 
// Radial entrance tunnels intersect the annular galleries. Their semicircular
// soffits are modelled as continuous barrel-vault surfaces, not flat arch decals.
// Together with the ring vaults above, these form the characteristic groin-like
// transitions at the radial/annular circulation junctions.
const passageVaultMaterial=new THREE.MeshStandardMaterial({
  map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xc1b49a,
  roughness:1,side:THREE.DoubleSide
});
function addRadialPassageVault(startRadius,endRadius,startSpring,endSpring,angle,halfWidth) {
  // The vomitorium soffit follows the same incline as its stair flight. Keeping
  // a constant headroom above the sloping floor avoids the old level tunnel
  // that visually floated across the cavea instead of descending into it.
  const along=48,across=18,positions=[],indices=[];
  for(let i=0;i<=along;i++) {
    const t=i/along,r=startRadius+(endRadius-startRadius)*t;
    const spring=startSpring+(endSpring-startSpring)*t;
    for(let j=0;j<=across;j++) {
      const phi=Math.PI*j/across;
      const tangent=Math.cos(phi)*halfWidth;
      const x=Math.cos(angle)*r-Math.sin(angle)*tangent;
      const z=(Math.sin(angle)*r+Math.cos(angle)*tangent)*(RZ/RX);
      positions.push(x,spring+Math.sin(phi)*halfWidth,z);
      if(i<along&&j<across) {
        const n=i*(across+1)+j;
        indices.push(n,n+across+1,n+1,n+1,n+across+1,n+across+2);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const vault=new THREE.Mesh(geometry,passageVaultMaterial);
  vault.castShadow=true;vault.receiveShadow=true;root.add(vault);
}
const radialPassageLevels=[
  // Each passage descends inward from its annular ambulatory toward the arena.
  // Values are floor elevations; the vault spring is kept 2.35 m above them.
  {start:53.2,end:47.7,startFloor:10.55,endFloor:8.35,halfWidth:.92},
  {start:63.2,end:57.0,startFloor:16.25,endFloor:12.55,halfWidth:.92}
];
for(const passage of radialPassageLevels) {
  for(let lane=0;lane<aisleCount;lane++) {
    const a=lane*Math.PI*2/aisleCount;
    if(brokenAngle(a,3))continue;
    const startSpring=passage.startFloor+2.35,endSpring=passage.endFloor+2.35;
    addRadialPassageVault(passage.start,passage.end,startSpring,endSpring,a,passage.halfWidth);

    // Individual stone steps descend inward through the vomitorium. The upper
    // tread begins flush with the ambulatory and the last tread lands at the
    // lower seating aisle; each riser is visible in the cutaway.
    const steps=8,radialLength=(passage.start-passage.end)/steps;
    for(let step=0;step<steps;step++) {
      const t=(step+.5)/steps;
      const radius=passage.start+(passage.end-passage.start)*t;
      const floorY=passage.startFloor+(passage.endFloor-passage.startFloor)*t;
      const treadDepth=radialLength+.035;
      addBox(root,treadDepth,.18,passage.halfWidth*2,
        step%2===0?paleStone:stone,
        Math.cos(a)*radius,floorY-.09,
        Math.sin(a)*radius*(RZ/RX),-a);

      // Low cheek walls retain the stepped passage and tie its sloping sides
      // into the adjacent radial masonry instead of leaving floating treads.
      for(const side of [-1,1]) {
        const offset=side*(passage.halfWidth+.12);
        const x=Math.cos(a)*radius+Math.sin(a)*offset;
        const z=(Math.sin(a)*radius-Math.cos(a)*offset)*(RZ/RX);
        addBox(root,treadDepth,.78,.22,facadeMats[(lane+step)%facadeMats.length],
          x,floorY+.30,z,-a);
      }
    }

    // Inclined side returns and voussoir portals articulate both ends. Their
    // spring heights differ, so the entrance arches visibly follow the slope.
    for(const [radius,spring] of [[passage.start,startSpring],[passage.end,endSpring]]) {
      const p=ellipsoidPoint(a,radius,(RZ/RX)*radius);
      archRing(root,p.x,spring,p.z,a,passage.halfWidth,.15,2.0,paleStone,14,true);
    }
  }
}

// White-marble parapets flank the vomitoria at each praecinctio. Each short
// balustrade has a continuous coping and individually spaced balusters, keeping
// the stair mouths legible without closing the central circulation route.
for(const gallery of [
  {radius:53.5,y:9.15},
  {radius:63.6,y:14.95}
]) {
  for(let lane=0;lane<aisleCount;lane++) {
    const a=lane*Math.PI*2/aisleCount;
    if(brokenAngle(a,3))continue;
    for(const side of [-1,1]) {
      const offset=side*1.16;
      const x=Math.cos(a)*gallery.radius+Math.sin(a)*offset;
      const z=(Math.sin(a)*gallery.radius-Math.cos(a)*offset)*(RZ/RX);
      addBox(root,.18,.72,2.05,paleStone,x,gallery.y+.36,z,-a);
      addBox(root,.28,.16,2.18,paleStone,x,gallery.y+.78,z,-a);
      for(let baluster=0;baluster<4;baluster++) {
        const along=-.78+baluster*.52;
        const bx=x+Math.cos(a)*along;
        const bz=z+Math.sin(a)*along*(RZ/RX);
        addBox(root,.13,.48,.13,paleStone,bx,gallery.y+.60,bz,-a);
      }
    }
  }
}

// Interpretive service/holding bays at selected hypogeum corridor termini.
// The archaeological record confirms underground animal and performer holding
// spaces; these compact gated bays are a legible reconstruction, not a claim
// that every pen occupied this exact position in every phase of the monument.
const holdingMasonry=new THREE.MeshStandardMaterial({map:stoneMap,color:0xa9977b,roughness:1});
const holdingPlaster=new THREE.MeshStandardMaterial({color:0xd8cbb2,roughness:1});
const holdingDado=new THREE.MeshStandardMaterial({color:0x873e32,roughness:1});
const holdingIron=new THREE.MeshStandardMaterial({color:0x292722,metalness:.48,roughness:.72});
const holdingCenters=corridorSpecs.filter((corridor,index)=>corridor.centerZ!==0&&index%3===1);
for(const corridor of holdingCenters) {
  for(const side of [-1,1]) {
    const x=side*19.0,z=corridor.centerZ,w=2.25,d=2.05,baseY=hypogeumFloorY;
    // Floor slab and two plastered side walls form a shallow chamber beyond
    // the corridor mouth; a red dado reproduces the documented lower wall band.
    addBox(root,w,.16,d,innerStone,x,baseY+.08,z);
    for(const flank of [-1,1]) {
      const wallZ=z+flank*(d/2-.08);
      addBox(root,w,1.95,.16,holdingMasonry,x,baseY+1.135,wallZ);
      addBox(root,w,.62,.025,holdingDado,x,baseY+.39,wallZ+flank*.09);
      addBox(root,w,1.12,.025,holdingPlaster,x,baseY+1.23,wallZ+flank*.09);
    }
    addBox(root,.16,1.95,d,holdingMasonry,side*20.08,baseY+1.135,z);
    // A barred timber/iron gate makes the holding bay readable from the
    // hypogeum's longitudinal service route.
    for(let bar=0;bar<6;bar++) {
      const barZ=z-d*.42+bar*(d*.84/5);
      addBox(root,.075,1.68,.075,holdingIron,side*17.92,baseY+.92,barZ);
    }
    addBox(root,.10,.14,d,holdingMasonry,side*17.92,baseY+1.82,z);
    // Shallow stone feeding/water trough at the rear of the chamber.
    addBox(root,.72,.28,.42,holdingMasonry,side*19.72,baseY+.22,z);
  }
}

// The upper wooden maenianum is capped by a light colonnade, not a solid stone
// seating wall. The posts support the inner edge of the upper covered gallery.
const upperColumnGeometry=new THREE.CylinderGeometry(.22,.29,4.2,12);
const upperColumnBase=new THREE.CylinderGeometry(.38,.42,.22,16);
const upperColumnCapital=new THREE.BoxGeometry(.72,.24,.72);
const upperColumnCount=48,upperColumnMatrices=[],upperBaseMatrices=[],upperCapitalMatrices=[];
const upperDummy=new THREE.Object3D();
for(let i=0;i<upperColumnCount;i++) {
  const a=i*Math.PI*2/upperColumnCount;
  if(Math.abs(Math.atan2(Math.sin(a-brokenCenter),Math.cos(a-brokenCenter)))<bowlCut)continue;
  const p=ellipsoidPoint(a,82.2,82.2*RZ/RX);
  upperDummy.position.set(p.x,21.45,p.z);upperDummy.rotation.set(0,-a,0);upperDummy.updateMatrix();upperColumnMatrices.push(upperDummy.matrix.clone());
  upperDummy.position.y=19.45;upperDummy.updateMatrix();upperBaseMatrices.push(upperDummy.matrix.clone());
  upperDummy.position.y=23.55;upperDummy.updateMatrix();upperCapitalMatrices.push(upperDummy.matrix.clone());
}
const upperColumns=new THREE.InstancedMesh(upperColumnGeometry,paleStone,upperColumnMatrices.length);
upperColumnMatrices.forEach((matrix,i)=>upperColumns.setMatrixAt(i,matrix));
upperColumns.castShadow=true;upperColumns.receiveShadow=true;root.add(upperColumns);
const upperBases=new THREE.InstancedMesh(upperColumnBase,paleStone,upperBaseMatrices.length);
upperBaseMatrices.forEach((matrix,i)=>upperBases.setMatrixAt(i,matrix));upperBases.castShadow=true;root.add(upperBases);
const upperCapitals=new THREE.InstancedMesh(upperColumnCapital,paleStone,upperCapitalMatrices.length);
upperCapitalMatrices.forEach((matrix,i)=>upperCapitals.setMatrixAt(i,matrix));upperCapitals.castShadow=true;root.add(upperCapitals);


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
    // Continue each radial gallery pier down to the same structural datum as
    // the inner arcade. The former 5.5m-high start left these internal supports
    // visibly detached from the arena-side foundation when viewed in cutaway.
    const supportBottom=1.56,supportHeight=bay.spring-supportBottom;
    addBox(root,radialPier,supportHeight,radialDepth+.28,mat,
      left.x,supportBottom+supportHeight/2,left.z,-a);
    addBox(root,radialPier,supportHeight,radialDepth+.28,mat,
      right.x,supportBottom+supportHeight/2,right.z,-a);
    // Seat the radial supports on broad travertine bearing blocks.
    addBox(root,radialPier+.62,.36,radialDepth+.62,paleStone,
      left.x,supportBottom+.18,left.z,-a);
    addBox(root,radialPier+.62,.36,radialDepth+.62,paleStone,
      right.x,supportBottom+.18,right.z,-a);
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

// The four-storey perimeter arcade is generated from one shared bay grid.
// Arch centres sit at bay midpoints; the load-bearing piers and engaged columns
// sit on the bay boundaries. This is the critical alignment rule for the facade.
const levelHeights=[12.5,12.5,12.5,11];
const bayStep=Math.PI*2/count;
let yBase=1.5;
for(let lev=0;lev<levels;lev++) {
  const h=levelHeights[lev],rx=RX-lev*.55,rz=RZ-lev*.45;
  const bayW=2*Math.PI*rx/count;
  const openingW=bayW*.70;
  const pierW=bayW-openingW;
  const archR=Math.min(openingW*.49,h*.29);
  const springY=yBase+h*.60;
  const facadeAt=i=>facadeMats[(i*7+lev*3)%facadeMats.length];

  if(lev<3) {
    // First build the 80 structural piers. Each pier is shared by the two
    // adjacent bays, so columns cannot drift away from their supporting mass.
    for(let i=0;i<count;i++) {
      const a=i*bayStep;
      if(brokenAngle(a,lev)) continue;
      const p=ellipsoidPoint(a,rx,rz);
      const facade=facadeAt(i);
      addBox(root,pierW,h*.60,5,facade,p.x,yBase+h*.30,p.z,Math.PI/2-a);
      addMasonryPanel(a,p,pierW,yBase+.05,springY-.08,lev,i);

      // Engaged half-columns are centred on the pier axis, not the arch axis.
      const columnX=p.x+Math.cos(a)*2.72,columnZ=p.z+Math.sin(a)*2.72;
      const shaftHeight=springY-(yBase+.28)-.58;
      addOrderDetails(lev,columnX,yBase+.28,columnZ,Math.PI/2-a,shaftHeight);
      addBox(root,1.02,.22,1.02,paleStone,columnX,springY-.12,columnZ,Math.PI/2-a);
    }

    // Each opening is centred halfway between its two supporting piers.
    for(let i=0;i<count;i++) {
      const a=(i+.5)*bayStep;
      if(brokenAngle(a,lev)) continue;
      const p=ellipsoidPoint(a,rx,rz);
      const facade=facadeAt(i);
      archRing(root,p.x,springY,p.z,a,archR,.88,5,stone,20);

      // The keystone is aligned to the arch crown; adjacent voussoirs form
      // a continuous radial load path back into the flanking piers.
      addBox(root,.58,.72,.48,paleStone,p.x,springY+archR+.32,p.z,Math.PI/2-a);

      // Solid spandrel masonry closes the bay above the arch and meets the
      // continuous storey entablature without leaving rectangular voids.
      const spandrelBottom=springY+archR+.72;
      const spandrelTop=yBase+h-.52;
      const spandrelHeight=Math.max(.25,spandrelTop-spandrelBottom);
      addBox(root,bayW+.06,spandrelHeight,5,facade,p.x,spandrelBottom+spandrelHeight/2,p.z,Math.PI/2-a);
      addMasonryPanel(a,p,bayW-.08,spandrelBottom,spandrelTop,lev+4,i);
    }
  } else {
    // The attic is a continuous solid register. Its pilasters continue the
    // same pier grid from the three lower arcades; windows occupy alternating
    // bays between them.
    for(let i=0;i<count;i++) {
      const a=(i+.5)*bayStep;
      if(brokenAngle(a,lev)) continue;
      const p=ellipsoidPoint(a,rx,rz);
      // The attic wall is built around a genuine small aperture in every
      // second bay (40 openings around the complete perimeter), rather than
      // placing a dark rectangle on an otherwise solid wall.
      if(i%2===0) {
        const windowWidth=.48,windowHeight=.72;
        const sideWidth=(bayW+.04-windowWidth)/2;
        const windowY=yBase+h*.52;
        const tangentX=Math.sin(a),tangentZ=Math.cos(a);
        const outerX=Math.cos(a)*2.56,outerZ=Math.sin(a)*2.56;
        for(const side of [-1,1]) {
          const offset=side*(windowWidth/2+sideWidth/2);
          addBox(root,sideWidth,h-.5,5,facadeAt(i),
            p.x+tangentX*offset,yBase+h/2,p.z+tangentZ*offset,Math.PI/2-a);
        }
        const lowerHeight=windowY-windowHeight/2-(yBase+.22);
        const upperHeight=(yBase+h-.34)-(windowY+windowHeight/2);
        addBox(root,bayW+.04,lowerHeight,5,facadeAt(i),p.x,yBase+.22+lowerHeight/2,p.z,Math.PI/2-a);
        addBox(root,bayW+.04,upperHeight,5,facadeAt(i),p.x,windowY+windowHeight/2+upperHeight/2,p.z,Math.PI/2-a);

        // Deep jambs, sill and lintel make the opening legible from both the
        // exterior and the cavea, with a recessed dark reveal behind it.
        const wx=p.x+outerX,wz=p.z+outerZ;
        addBox(root,windowWidth-.08,windowHeight-.08,.08,innerStone,
          p.x+Math.cos(a)*2.38,windowY,p.z+Math.sin(a)*2.38,Math.PI/2-a);
        for(const side of [-1,1]) {
          const sx=wx-Math.sin(a)*side*(windowWidth/2+.025);
          const sz=wz+Math.cos(a)*side*(windowWidth/2+.025);
          addBox(root,.055,windowHeight+.10,.34,paleStone,sx,windowY,sz,Math.PI/2-a);
        }
        addBox(root,windowWidth+.12,.07,.34,paleStone,wx,windowY+windowHeight/2+.035,wz,Math.PI/2-a);
        addBox(root,windowWidth+.16,.09,.38,paleStone,wx,windowY-windowHeight/2-.045,wz,Math.PI/2-a);
      } else {
        addBox(root,bayW+.04,h-.5,5,facadeAt(i),p.x,yBase+h/2,p.z,Math.PI/2-a);
      }

      // Three stone consoles are distributed across each attic bay for the
      // velarium support system, rather than being mistaken for pilasters.
      for(let bracket=0;bracket<3;bracket++) {
        const tangentOffset=(bracket-1)*bayW*.27;
        const bx=p.x+Math.sin(a)*tangentOffset+Math.cos(a)*2.66;
        const bz=p.z-Math.cos(a)*tangentOffset+Math.sin(a)*2.66;
        addBox(root,.42,.32,.58,paleStone,bx,yBase+h-.78,bz,Math.PI/2-a);
        addBox(root,.22,.2,.4,shadowStone,bx,yBase+h-.53,bz,Math.PI/2-a);
      }
    }

    // Corinthian pilasters align exactly above the lower-storey piers.
    for(let i=0;i<count;i++) {
      const a=i*bayStep;
      if(brokenAngle(a,lev)) continue;
      const p=ellipsoidPoint(a,rx,rz);
      const px=p.x+Math.cos(a)*2.68,pz=p.z+Math.sin(a)*2.68;
      addBox(root,.68,h-.82,.44,paleStone,px,yBase+h/2,pz,Math.PI/2-a);
      for(let flute=-2;flute<=2;flute++) {
        const offset=flute*.105;
        addBox(root,.025,h-.98,.025,shadowStone,
          px+Math.sin(a)*offset,yBase+h/2,pz-Math.cos(a)*offset,Math.PI/2-a);
      }
      addBox(root,.98,.34,.62,paleStone,px,yBase+h-.58,pz,Math.PI/2-a);
    }
  }

  // Continuous, concentric entablature profiles bind every bay into one
  // elliptical storey. They stop only at the deliberately ruined sector.
  const gapWidth=brokenWidthAt(lev),arcStart=brokenCenter+gapWidth,arcLength=Math.PI*2-2*gapWidth;
  for(const [height,radius,material] of [
    [yBase+h-.48,.2,stone],
    [yBase+h-.23,.34,paleStone],
    [yBase+h-.02,.15,paleStone]
  ]) {
    const profile=new THREE.Curve();
    profile.getPoint=(t,target=new THREE.Vector3())=>{
      const a=arcStart+arcLength*t;
      return target.set((rx+1.1)*Math.cos(a),height,(rz+1.1)*Math.sin(a));
    };
    const moulding=new THREE.Mesh(new THREE.TubeGeometry(profile,192,radius,8,false),material);
    moulding.castShadow=true;moulding.receiveShadow=true;root.add(moulding);
  }
  yBase+=h;
}
// Batch all repeated voussoirs after every storey has contributed its arches.
for(const batch of archBatches.values()) {
  const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
  batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
  mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
}
// All arch batches were emitted once immediately above; do not duplicate their meshes.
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
