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
 // Four sets of radial masonry partitions follow the actual four stone-seat
 // registers. The 3 m praecinctiones remain outside these bearing footprints.
 // Their raked upper edges track the underside of the 48 existing seat courses.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const seatRowDepth=(45-3*3)/48,aisleDepth=3,wallAngles=40,depth=1.55;
 for(let register=0;register<4;register++){
  const firstRow=register*12,lastRow=firstRow+11;
  const t0=(seatRowDepth*firstRow+aisleDepth*register)/45;
  const t1=(seatRowDepth*(lastRow+1)+aisleDepth*register)/45;
  const innerBottom=1.84+(24.66-.26-1.84)*firstRow/47;
  const outerBottom=1.84+(24.66-.26-1.84)*lastRow/47;
  const baseY=register===0?.25:innerBottom-5.30;
  const openingSpring=register===0?.32:baseY+2.45;
  const openingRise=register===0?.62:2.40;
  for(let i=0;i<wallAngles;i++){
   const angle=(i+.5)*Math.PI*2/wallAngles;
   const degrees=(angle*180/Math.PI+360)%360;
   if(degrees>=195&&degrees<=345)continue;
   // Preserve all four principal stair throats and both secondary vomitoria.
   const cardinalRoute=[0,Math.PI/2,Math.PI,3*Math.PI/2].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<7*Math.PI/180);
   if(cardinalRoute)continue;
   const secondaryRoute=[.62,2.50].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<Math.PI/wallAngles*1.35);
   if(secondaryRoute)continue;
   const rxA=rx0+(rx1-rx0)*t0,ryA=ry0+(ry1-ry0)*t0;
   const rxB=rx0+(rx1-rx0)*t1,ryB=ry0+(ry1-ry0)*t1;
   const pA=point(rxA,ryA,angle),pB=point(rxB,ryB,angle);
   const span=Math.hypot(pB[0]-pA[0],pB[1]-pA[1]);
   const shape=new THREE.Shape();
   shape.moveTo(-span/2,baseY);
   shape.lineTo(-span/2,innerBottom-.035);
   shape.lineTo(span/2,outerBottom-.035);
   shape.lineTo(span/2,baseY);
   shape.closePath();
   // The lowest register has only a shallow sub-seat zone; its low relieving
   // opening is intentionally not presented as a public passage. Upper
   // registers retain full-height arched ambulatory openings.
   const opening=new THREE.Path(),half=register===0?1.75:2.45;
   opening.moveTo(-half,baseY-.05);
   opening.lineTo(-half,openingSpring);
   opening.quadraticCurveTo(0,openingSpring+openingRise,half,openingSpring);
   opening.lineTo(half,baseY-.05);
   opening.closePath();shape.holes.push(opening);
   const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
   geometry.translate(0,0,-depth/2);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name='Cavea | radial masonry partition | register '+(register+1)+' | seat-soffit bearing | arched relief';
   mesh.position.set((pA[0]+pB[0])/2,0,(pA[1]+pB[1])/2);
   mesh.rotation.y=-angle;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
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
