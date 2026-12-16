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
export function buildRadialSupports(group,material){
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const lanes=[0,Math.PI/2,Math.PI],segments=72,thickness=1.35,halfWidth=8.2;
 for(let lane=0;lane<lanes.length;lane++){
  const a=lanes[lane],lift=lane===1?-.30:0;
  for(const side of [-1,1]){
   const verts=[],faces=[],tangent=[-Math.sin(a),Math.cos(a)];
   for(let i=0;i<=segments;i++){
    const t=.055+.945*i/segments,rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t,[x,z]=point(rx,ry,a);
    const cx=x+tangent[0]*side*halfWidth,cz=z+tangent[1]*side*halfWidth;
    const top=1.8+t*(ROWS*RISE)+lift-.02;
    for(const off of [-thickness/2,thickness/2]){
     const px=cx+tangent[0]*off,pz=cz+tangent[1]*off;
     verts.push(px,1.8,pz,px,top,pz);
    }
   }
   for(let i=0;i<segments;i++){
    const q=i*4,n=q+4;
    faces.push([q,n,n+2,q+2],[q+1,q+3,n+3,n+1],[q,q+1,n+1,n],[q+2,n+2,n+3,q+3]);
   }
   faces.push([0,2,3,1],[segments*4,segments*4+1,segments*4+3,segments*4+2]);
   addClosedMesh(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | full-height retaining web`,verts,faces,material);
   for(const row of [12,24,36]){
    const t=row/ROWS,rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t,[x,z]=point(rx,ry,a);
    const cx=x+tangent[0]*side*halfWidth,cz=z+tangent[1]*side*halfWidth;
    const gallery=1.8+row*.48+.04+lift,webTop=1.8+t*(ROWS*RISE)+lift-.02;
    const bottom=webTop-.20,top=gallery+.25;
    box(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | integrated gallery cross-head row ${row}`,
      cx,cz,(bottom+top)/2,3.4,4.4,top-bottom,a,material);
   }
  }
 }
}
