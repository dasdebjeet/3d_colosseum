import * as THREE from "three";

// Blender builder parity constants. Coordinates are mapped from Blender Z-up
// to Three.js Y-up; plan coordinates remain X/Z.
const SURVIVORS = [
  [43,44,46,48,49,52,53,56,58,59,62,64,65,68,70,71,73,75,76],
  [44,49,53,58,62,68,73,76],
  [49,58,68,76],
  [58,76]
];
const BROKEN_ARCHES = [
  [44,49,53,58,62,68,73,76],
  [49,58,68,73,76],
  [58,68,76],
  []
];

function addMesh(group, name, vertices, indices, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function ellipse(rx, rz, angle) {
  return new THREE.Vector3(rx * Math.cos(angle), 0, rz * Math.sin(angle));
}

function sectorWall(group, name, rx, rz, thickness, y0, y1, start, end, material, segments=160) {
  const vertices = [];
  const indices = [];
  const loops = [
    [rx, rz, y0], [rx-thickness, rz-thickness, y0],
    [rx, rz, y1], [rx-thickness, rz-thickness, y1]
  ];
  for (const [ax, az, y] of loops) {
    for (let i=0; i<=segments; i++) {
      const a = start + (end-start)*i/segments;
      vertices.push(ax*Math.cos(a), y, az*Math.sin(a));
    }
  }
  const stride = segments+1;
  const face = (a,b,c,d) => indices.push(a,b,c,a,c,d);
  for(let i=0;i<segments;i++){
    const j=i+1;
    face(i,j,stride+j,stride+i);
    face(2*stride+i,3*stride+i,3*stride+j,2*stride+j);
    face(i,2*stride+i,2*stride+j,j);
    face(stride+j,3*stride+j,3*stride+i,stride+i);
  }
  face(0,stride,3*stride,2*stride);
  const e=segments;
  face(e,2*stride+e,3*stride+e,stride+e);
  return addMesh(group,name,vertices,indices,material);
}

function annularFloorSector(group,name,rx0,rz0,rx1,rz1,y,thickness,start,end,material,segments=160){
  const vertices=[],indices=[],stride=segments+1;
  for(const yy of [y-thickness,y]){
    for(const [rx,rz] of [[rx0,rz0],[rx1,rz1]]){
      for(let i=0;i<=segments;i++){
        const a=start+(end-start)*i/segments;
        vertices.push(rx*Math.cos(a),yy,rz*Math.sin(a));
      }
    }
  }
  const face=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<segments;i++){
    const j=i+1;
    face(i,j,stride+j,stride+i);
    face(2*stride+i,2*stride+j,3*stride+j,3*stride+i);
    face(i,2*stride+i,2*stride+j,j);
    face(stride+j,3*stride+j,3*stride+i,stride+i);
  }
  face(0,stride,3*stride,2*stride);
  const e=segments;
  face(e,2*stride+e,3*stride+e,stride+e);
  return addMesh(group,name,vertices,indices,material);
}

function orientedBlock(group,name,center,tangent,normal,width,depth,height,material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
  mesh.name=name;
  mesh.position.set(center.x,center.y,center.z);
  // Box local X follows the ellipse tangent; local Z follows the true normal.
  mesh.rotation.y=Math.atan2(-tangent.z,tangent.x);
  mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh);
  return mesh;
}

function archRing(group,name,center,tangent,normal,width,rise,springY,depth,material,steps=20,angleStart=0,angleEnd=Math.PI){
  const vertices=[],indices=[];
  const outerWidth=width/2+0.55, innerWidth=width/2;
  const outerRise=rise+0.55, innerRise=rise;
  for(const side of [-1,1]){
    for(const ring of [0,1]){
      const half=ring===0?innerWidth:outerWidth;
      const height=ring===0?innerRise:outerRise;
      for(let i=0;i<=steps;i++){
        const a=angleStart+(angleEnd-angleStart)*i/steps;
        const u=half*Math.cos(a);
        const v=springY+height*Math.sin(a);
        vertices.push(center.x+tangent.x*u+normal.x*side*depth/2,v,
                      center.z+tangent.z*u+normal.z*side*depth/2);
      }
    }
  }
  const n=steps+1, layer=2*n;
  const idx=(side,ring,i)=>side*layer+ring*n+i;
  const face=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    face(idx(0,0,i),idx(0,0,i+1),idx(0,1,i+1),idx(0,1,i));
    face(idx(1,0,i+1),idx(1,0,i),idx(1,1,i),idx(1,1,i+1));
    face(idx(0,0,i),idx(1,0,i),idx(1,0,i+1),idx(0,0,i+1));
    face(idx(0,1,i+1),idx(1,1,i+1),idx(1,1,i),idx(0,1,i));
  }
  face(idx(0,0,0),idx(0,1,0),idx(1,1,0),idx(1,0,0));
  face(idx(0,0,steps),idx(1,0,steps),idx(1,1,steps),idx(0,1,steps));
  return addMesh(group,name,vertices,indices,material);
}

export function buildPrimaryFacade(group, mats) {
  const rx=99, rz=83, bays=80, levels=[0,12,24,36], heights=[12,12,12,12.5];
  for(let level=0;level<4;level++){
    const y0=levels[level], h=heights[level], y1=y0+h;
    const scale=1-level*0.006, ex=rx*scale, ez=rz*scale;
    const start=0.035+THREE.MathUtils.degToRad([1,4,9,16][level]);
    const end=Math.PI-0.035-THREE.MathUtils.degToRad([2,6,12,8][level]);
    sectorWall(group,`L${level+1} | surviving north spandrel`,ex-1,ez-1,2.2,y0+h*.90,y1,start,end,mats.travertine,240);
    annularFloorSector(group,`L${level+1} | surviving north gallery`,ex-4,ez-4,ex+1.2,ez+1.2,y0+h*.18,.62,start,end,mats.pale,240);
    for(let i=0;i<bays;i++){
      const angle=2*Math.PI*(i+.5)/bays, deg=THREE.MathUtils.radToDeg(angle);
      const south=deg>=195&&deg<=345;
      const survives=south?SURVIVORS[level].includes(i):angle>=start&&angle<=end;
      if(!survives) continue;
      const p=ellipse(ex,ez,angle);
      const tangent=new THREE.Vector3(-ex*Math.sin(angle),0,ez*Math.cos(angle)).normalize();
      const normal=new THREE.Vector3(Math.cos(angle)/ex,0,Math.sin(angle)/ez).normalize();
      const spacing=2*Math.PI/bays*Math.hypot(ex*Math.sin(angle),ez*Math.cos(angle));
      const pierW=Math.max(1.65,spacing*.22);
      const continues=south&&level<3&&SURVIVORS[level+1].includes(i);
      const stump=.18+.52*(.5+.5*Math.sin(i*2.17+level*.8));
      const remnantH=south?(continues?levels[level+1]-y0+.24:h*stump):h*.96;
      for(const side of [-1,1]){
        const center=p.clone().addScaledVector(tangent,side*spacing*.43);
        center.y=south?y0+remnantH*.5:y0+h*.48;
        orientedBlock(group,`L${level+1} bay ${i+1} | pier`,center,tangent,normal,pierW,5.2,remnantH,mats.travertine);
        if(!south){
          const base=center.clone();base.y=y0+.38;
          orientedBlock(group,`L${level+1} bay ${i+1} | base`,base,tangent,normal,pierW*1.42,5.8,1.08,mats.pale);
          const cap=center.clone();cap.y=y0+h*.87;
          orientedBlock(group,`L${level+1} bay ${i+1} | capital`,cap,tangent,normal,pierW*1.48,5.9,1.12,mats.pale);
        }
      }
      if(level<3&&!south){
        archRing(group,`L${level+1} bay ${i+1} | voussoir arch`,p,tangent,normal,spacing*.66,h*.34,y0+h*.55,5.2,mats.pale,20);
      } else if(level<3&&south&&BROKEN_ARCHES[level].includes(i)){
        archRing(group,`Southern broken arch | L${level+1} bay ${i+1} | right limb`,p,tangent,normal,spacing*.66,h*.34,y0+h*.55,5.2,mats.pale,12,0,1.18);
        archRing(group,`Southern broken arch | L${level+1} bay ${i+1} | left limb`,p,tangent,normal,spacing*.66,h*.34,y0+h*.55,5.2,mats.pale,12,1.48,Math.PI);
      } else if(level===3&&!south){
        const panel=p.clone();panel.y=y0+h*.5;
        orientedBlock(group,`Attic | masonry bay ${i+1}`,panel,tangent,normal,spacing*.66,2.25,h*.78,mats.travertine);
        const inset=p.clone().addScaledVector(normal,1.1);inset.y=y0+h*.53;
        orientedBlock(group,`Attic | recessed window ${i+1}`,inset,tangent,normal,spacing*.34,.12,h*.38,mats.dark);
      }
    }
    sectorWall(group,`L${level+1} | surviving north cornice`,ex+1.5,ez+1.5,.85,y1-.65,y1,start,end,mats.pale,240);
    annularFloorSector(group,`L${level+1} | projecting fascia`,ex+.12,ez+.12,ex+1.43,ez+1.43,y1-.56,.28,start,end,mats.pale,240);
  }
}
