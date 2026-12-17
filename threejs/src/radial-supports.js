import * as THREE from "three";

const OUTER=[99,83],ARENA=[43,27],ROWS=48,RISE=.48;
function addClosedMesh(group,name,vertices,faces,material){
 const indices=[];for(const f of faces){for(let i=1;i<f.length-1;i++)indices.push(f[0],f[i],f[i+1]);}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
}
function box(group,name,x,y,z,sx,sy,sz,angle,material){
 const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sz,sy),material);m.name=name;
 m.position.set(x,z,y);m.rotation.y=-angle;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
}
function point(rx,ry,a){return [rx*Math.cos(a),ry*Math.sin(a)];}
function structuralBand(group,name,a,side,halfWidth,yBottom,yTop,material){
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const segments=72,verts=[],faces=[],tangent=[-Math.sin(a),Math.cos(a)];
 for(let i=0;i<=segments;i++){
  const t=.055+.945*i/segments,rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t,[x,z]=point(rx,ry,a);
  const tx=-rx*Math.sin(a),tz=ry*Math.cos(a),len=Math.hypot(tx,tz),ux=tx/len,uz=tz/len;
  const cx=x+ux*side*8.2,cz=z+uz*side*8.2;
  const bottom=typeof yBottom==="function"?yBottom(t):yBottom;
  const top=typeof yTop==="function"?yTop(t):yTop;
  for(const off of [-halfWidth,halfWidth]){
   const px=cx+ux*off,pz=cz+uz*off;
   verts.push(px,bottom,pz,px,top,pz);
  }
 }
 for(let i=0;i<segments;i++){
  const q=i*4,n=q+4;
  faces.push([q,n,n+2,q+2],[q+1,q+3,n+3,n+1],[q,q+1,n+1,n],[q+2,n+2,n+3,q+3]);
 }
 faces.push([0,2,3,1],[segments*4,segments*4+1,segments*4+3,segments*4+2]);
 return addClosedMesh(group,name,verts,faces,material);
}
function buildCaveaRadialMasonry(group,material){
 // The radial buttress webs are full-depth masonry supports with arched
 // ambulatory openings. Their upper bearing edge follows the 24 seat soffits.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const t0=.25,t1=.25+11.25/(rx1-rx0),baseY=7.30,innerTop=7.75,outerTop=15.87;
 const wallAngles=40,depth=1.55;
 for(let i=0;i<wallAngles;i++){
  const angle=(i+.5)*Math.PI*2/wallAngles;
  if(angle>Math.PI*1.11&&angle<Math.PI*1.89)continue;
  // Keep the four principal stair corridors completely free of diagonal
  // radial buttress webs. The neighbouring 9-degree web bays intruded into
  // the widened 4.32 m flights at their inner ends, despite missing the
  // exact cardinal centre-lines. The 7-degree exclusion also accounts for
  // the 1.55 m web depth and preserves a clear structural reveal each side.
  const cardinalRoute=[0,Math.PI/2,Math.PI,3*Math.PI/2].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<7*Math.PI/180);
  if(cardinalRoute)continue;
  // These two radial bearing webs coincide with the secondary vomitorium
  // axes. The vaulted passage cheeks replace the interrupted web locally;
  // leaving the full web in place would bury the circulation route.
  const secondaryRoute=[.62,2.50].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<Math.PI/wallAngles*1.35);
  if(secondaryRoute)continue;
  const rxA=rx0+(rx1-rx0)*t0,ryA=ry0+(ry1-ry0)*t0;
  const rxB=rx0+(rx1-rx0)*t1,ryB=ry0+(ry1-ry0)*t1;
  const pA=point(rxA,ryA,angle),pB=point(rxB,ryB,angle);
  const dx=pB[0]-pA[0],dz=pB[1]-pA[1],span=Math.hypot(dx,dz);
  const shape=new THREE.Shape();
  shape.moveTo(-span/2,baseY);shape.lineTo(-span/2,innerTop);
  // A continuous raked masonry/concrete backing supports the underside
  // of the individual stone seating slabs. The seat blocks above provide
  // the visible tread-and-riser rhythm; repeating that rhythm here created
  // a second set of exposed stripes and obscured the actual cavea.
  shape.lineTo(span/2,outerTop);
  shape.lineTo(span/2,baseY);
  shape.closePath();
  const opening=new THREE.Path(),half=2.45,spring=baseY+2.45,rise=2.55;
  opening.moveTo(-half,baseY-.05);opening.lineTo(-half,spring);
  opening.quadraticCurveTo(0,spring+rise,half,spring);
  opening.lineTo(half,baseY-.05);opening.closePath();shape.holes.push(opening);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
  geometry.translate(0,0,-depth/2);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Cavea | radial buttress web '+(i+1)+' | 24 stepped bearing ledges | arched ambulatory opening';
  mesh.position.set((pA[0]+pB[0])/2,0,(pA[1]+pB[1])/2);
  mesh.rotation.y=-angle;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
}

function radialPier(group,name,angle,t,rx0,ry0,rx1,ry1,side,lift,material){
 const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
 const x=rx*Math.cos(angle),z=ry*Math.sin(angle);
 const tx=-rx*Math.sin(angle),tz=ry*Math.cos(angle),len=Math.hypot(tx,tz);
 const ux=tx/len,uz=tz/len;
 const cx=x+ux*side*8.2,cz=z+uz*side*8.2;
 const bottom=1.8+lift,top=1.8+t*(ROWS*RISE)+lift-.02;
 const geometry=new THREE.BoxGeometry(2.2,top-bottom,1.65);
 const pier=new THREE.Mesh(geometry,material);
 pier.name=name;pier.position.set(cx,(bottom+top)/2,cz);pier.rotation.y=-angle;
 pier.castShadow=true;pier.receiveShadow=true;group.add(pier);
 return {x:cx,z:cz,top,t};
}
function connectExistingSupports(group,name,start,end,tangent,width,depth,material){
 const axis=end.clone().sub(start),length=axis.length();
 if(length<.01)return null;
 axis.normalize();
 const side=tangent.clone().addScaledVector(axis,-tangent.dot(axis)).normalize();
 const normal=side.clone().cross(axis).normalize();
 const basis=new THREE.Matrix4().makeBasis(side,axis,normal);
 const beam=new THREE.Mesh(new THREE.BoxGeometry(width,length,depth),material);
 beam.name=name;
 beam.position.copy(start).add(end).multiplyScalar(.5);
 beam.quaternion.setFromRotationMatrix(basis);
 beam.castShadow=true;beam.receiveShadow=true;group.add(beam);
 return beam;
}
function radialArchBridge(group,name,angle,side,left,right,material){
 const half=Math.max(1.15,Math.hypot(right.x-left.x,right.z-left.z)/2+.12);
 const inner=half-.38,outer=half+.08;
 // The relieving arch must start inside the pier heads. A 0.72 m
 // downward offset left a clear daylight gap between each arch and pier.
 const spring=Math.min(left.top,right.top)-.18;
 const shape=new THREE.Shape();
 shape.moveTo(-outer,0);
 shape.quadraticCurveTo(0,outer*.95,outer,0);
 shape.lineTo(inner,0);
 shape.quadraticCurveTo(0,inner*.95,-inner,0);
 shape.closePath();
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:1.35,bevelEnabled:false,curveSegments:20});
 geometry.translate(0,0,-.675);
 const arch=new THREE.Mesh(geometry,material);
 arch.name=name;
 arch.position.set((left.x+right.x)/2,spring,(left.z+right.z)/2);
 arch.rotation.y=-angle;
 arch.castShadow=true;arch.receiveShadow=true;group.add(arch);
}
export function buildRadialSupports(group,mats){
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 buildCaveaRadialMasonry(group,mats.tufa);
 const lanes=[0,Math.PI/2,Math.PI],segments=72,thickness=1.35,halfWidth=8.2;
 for(let lane=0;lane<lanes.length;lane++){
  const a=lanes[lane],lift=lane===1?-.30:0,tangent=[-Math.sin(a),Math.cos(a)];
  for(const side of [-1,1]){
   const supportCount=4,firstT=.10,lastT=.90;
   const piers=[];
   for(let i=0;i<supportCount;i++){
    const t=firstT+(lastT-firstT)*(i+.5)/supportCount;
    piers.push(radialPier(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | masonry pier ${i+1}`,
     a,t,rx0,ry0,rx1,ry1,side,lift,mats.tufa));
   }
   for(let i=0;i<piers.length-1;i++){
    radialArchBridge(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | relieving arch ${i+1}`,
     a,side,piers[i],piers[i+1],mats.concrete);
   }
   structuralBand(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | continuous foundation shoe`,a,side,1.12,1.80,2.30,mats.concrete);
   // Discrete capstones bear directly over the piers instead of a
   // continuous sloping strip that reads as a detached slab.
   for(let i=0;i<piers.length;i++){
    const p=piers[i],cap=new THREE.Mesh(new THREE.BoxGeometry(2.5,.38,1.9),mats.pale);
    cap.name=`Radial stair support | lane ${lane+1} | pier ${i+1} | bearing capstone`;
    cap.position.set(p.x,p.top+.15,p.z);cap.rotation.y=-a;
    cap.castShadow=true;cap.receiveShadow=true;group.add(cap);
   }
   // Connect existing Level 3 seating-pier heads to the actual existing
   // heavy radial buttresses of the stacked Level 4 and Level 5 ring walls.
   // Endpoints are derived from the same ring geometry used to create those
   // buttresses; only tie beams are added, never columns or new supports.
   const seat=piers[piers.length-1];
   const ringRow=36,ringT=ringRow/ROWS;
   const ringRx=rx0+(rx1-rx0)*ringT+1.25,ringRy=ry0+(ry1-ry0)*ringT+1.25;
   const passageAngles=[0,Math.PI/2,Math.PI,3*Math.PI/2,.62,2.50];
   const ringSupportAngles=Array.from({length:16},(_,i)=>i*Math.PI/8).filter(angle=>{
    const localRadius=Math.hypot(ringRx*Math.sin(angle),ringRy*Math.cos(angle));
    const throat=Math.asin(Math.min(.99,3.10/localRadius));
    return !passageAngles.some(p=>Math.abs(Math.atan2(Math.sin(angle-p),Math.cos(angle-p)))<throat+.05);
   });
   const seatAngle=Math.atan2(seat.z/ringRy,seat.x/ringRx);
   const ringAngle=ringSupportAngles.reduce((best,value)=>
    Math.abs(Math.atan2(Math.sin(value-seatAngle),Math.cos(value-seatAngle)))<
    Math.abs(Math.atan2(Math.sin(best-seatAngle),Math.cos(best-seatAngle)))?value:best,ringSupportAngles[0]);
   const nx=Math.cos(ringAngle)/ringRx,nz=Math.sin(ringAngle)/ringRy,nLen=Math.hypot(nx,nz);
   const ringX=ringRx*Math.cos(ringAngle)+(nx/nLen)*.72;
   const ringZ=ringRy*Math.sin(ringAngle)+(nz/nLen)*.72;
   const upperLevels=[{label:"Level 4",offset:13.24},{label:"Level 5",offset:19.86}];
   for(const upper of upperLevels){
    const galleryY=1.8+ringRow*.48+.04+upper.offset;
    const ringPierTop=galleryY-3+.15;
    const start=new THREE.Vector3(seat.x,seat.top+.34,seat.z);
    const end=new THREE.Vector3(ringX,ringPierTop,ringZ);
    connectExistingSupports(group,
     `Tie beam | existing Level 3 seating pier to existing ${upper.label} ring-wall buttress | lane ${lane+1} | ${side<0?"left":"right"}`,
     start,end,new THREE.Vector3(tangent[0],0,tangent[1]),2.25,1.35,mats.tufa);
   }
   for(const row of [12,24,36]){
    const t=row/ROWS,rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t,[x,z]=point(rx,ry,a);
    const cx=x+tangent[0]*side*halfWidth,cz=z+tangent[1]*side*halfWidth;
    const gallery=1.8+row*.48+.04+lift,webTop=1.8+t*(ROWS*RISE)+lift-.02;
    const bottom=webTop-.20,top=gallery+.25;
    box(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | integrated gallery cross-head row ${row}`,
      cx,cz,(bottom+top)/2,3.4,4.4,top-bottom,a,mats.tufa);
   }
  }
 }
}
