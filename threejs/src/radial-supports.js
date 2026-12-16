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
 // Closely spaced radial masonry webs carry the stepped cavea independently
 // of the circulation-side stair cheeks. Each web is a real closed solid, with
 // a sloping crown following the underside of the seating rather than a broad
 // uninterrupted diaphragm across the section.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const t0=.25,t1=.50,baseY=7.30,innerTop=7.75,outerTop=15.87;
 const halfWidth=.52,wallAngles=80;
 for(let i=0;i<wallAngles;i++){
  const angle=(i+.5)*Math.PI*2/wallAngles;
  // The southern cavea is collapsed; do not reconstruct supports in that void.
  if(angle>Math.PI*1.11&&angle<Math.PI*1.89)continue;
  const station=(t)=>{
   const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
   const p=point(rx,ry,angle);
   const tx=-rx*Math.sin(angle),tz=ry*Math.cos(angle),length=Math.hypot(tx,tz);
   return {x:p[0],z:p[1],tx:tx/length,tz:tz/length};
  };
  const a=station(t0),b=station(t1);
  const vertices=[
   a.x-a.tx*halfWidth,baseY,a.z-a.tz*halfWidth,
   a.x+a.tx*halfWidth,baseY,a.z+a.tz*halfWidth,
   b.x+b.tx*halfWidth,baseY,b.z+b.tz*halfWidth,
   b.x-b.tx*halfWidth,baseY,b.z-b.tz*halfWidth,
   a.x-a.tx*halfWidth,innerTop,a.z-a.tz*halfWidth,
   a.x+a.tx*halfWidth,innerTop,a.z+a.tz*halfWidth,
   b.x+b.tx*halfWidth,outerTop,b.z+b.tz*halfWidth,
   b.x-b.tx*halfWidth,outerTop,b.z-b.tz*halfWidth
  ];
  addClosedMesh(group,'Cavea | radial masonry retaining wall '+(i+1)+' | sloping seat-soffit bearing',
   vertices,[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],material);
 }
}
function radialPier(group,name,angle,t,rx0,ry0,rx1,ry1,side,material){
 const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
 const x=rx*Math.cos(angle),z=ry*Math.sin(angle);
 const tx=-rx*Math.sin(angle),tz=ry*Math.cos(angle),len=Math.hypot(tx,tz);
 const ux=tx/len,uz=tz/len;
 const cx=x+ux*side*8.2,cz=z+uz*side*8.2;
 const bottom=1.8,top=1.8+t*(ROWS*RISE)-.02;
 const geometry=new THREE.BoxGeometry(1.8,top-bottom,1.35);
 const pier=new THREE.Mesh(geometry,material);
 pier.name=name;pier.position.set(cx,(bottom+top)/2,cz);pier.rotation.y=-angle;
 pier.castShadow=true;pier.receiveShadow=true;group.add(pier);
 return {x:cx,z:cz,top,t};
}
function radialArchBridge(group,name,angle,side,left,right,material){
 const half=Math.max(1.15,Math.hypot(right.x-left.x,right.z-left.z)/2+.12);
 const inner=half-.38,outer=half+.08;
 const spring=Math.min(left.top,right.top)-1.52;
 const shape=new THREE.Shape();
 shape.moveTo(-outer,0);
 shape.quadraticCurveTo(0,outer*2,outer,0);
 shape.lineTo(inner,0);
 shape.quadraticCurveTo(0,inner*2,-inner,0);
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
   const supportCount=10,firstT=.07,lastT=.93;
   const piers=[];
   for(let i=0;i<supportCount;i++){
    const t=firstT+(lastT-firstT)*(i+.5)/supportCount;
    piers.push(radialPier(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | masonry pier ${i+1}`,
     a,t,rx0,ry0,rx1,ry1,side,mats.tufa));
   }
   for(let i=0;i<piers.length-1;i++){
    radialArchBridge(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | relieving arch ${i+1}`,
     a,side,piers[i],piers[i+1],mats.concrete);
   }
   structuralBand(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | continuous foundation shoe`,a,side,1.12,1.80,2.30,mats.concrete);
   structuralBand(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | sloping stone coping`,a,side,.82,
     t=>1.8+t*(ROWS*RISE)+lift-.20,
     t=>1.8+t*(ROWS*RISE)+lift+.06,mats.pale);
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
