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
function removeDegenerateTriangles(geometry){
 const position=geometry.getAttribute("position");
 if(!position||geometry.index||position.count%3!==0)return geometry;
 const retainedVertices=[];
 let removed=0;
 for(let i=0;i<position.count;i+=3){
  const ax=position.getX(i),ay=position.getY(i),az=position.getZ(i);
  const bx=position.getX(i+1),by=position.getY(i+1),bz=position.getZ(i+1);
  const cx=position.getX(i+2),cy=position.getY(i+2),cz=position.getZ(i+2);
  const abx=bx-ax,aby=by-ay,abz=bz-az;
  const acx=cx-ax,acy=cy-ay,acz=cz-az;
  const nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx;
  const area2=nx*nx+ny*ny+nz*nz;
  if(area2<1e-16){removed++;continue;}
  retainedVertices.push(i,i+1,i+2);
 }
 if(!removed)return geometry;
 const cleaned=new THREE.BufferGeometry();
 for(const [name,attribute] of Object.entries(geometry.attributes)){
  const itemSize=attribute.itemSize;
  const source=attribute.array;
  const values=new source.constructor(retainedVertices.length*itemSize);
  for(let out=0;out<retainedVertices.length;out++){
   const sourceOffset=retainedVertices[out]*itemSize;
   const targetOffset=out*itemSize;
   for(let component=0;component<itemSize;component++){
    values[targetOffset+component]=source[sourceOffset+component];
   }
  }
  const next=new THREE.BufferAttribute(values,itemSize,attribute.normalized);
  next.name=attribute.name;
  if(attribute.usage!==undefined)next.setUsage(attribute.usage);
  cleaned.setAttribute(name,next);
 }
 cleaned.userData={...geometry.userData,removedDegenerateTriangles:removed};
 // This builder uses one material for both extrusion groups, so the filtered
 // geometry can safely use one draw range. Keep UVs and all other attributes.
 geometry.dispose();
 cleaned.computeVertexNormals();
 cleaned.computeBoundingBox();
 cleaned.computeBoundingSphere();
 return cleaned;
}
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
 // Match the seating builder's exact 48-row / three-landing radial map.
 // Each row has a flat underside, so the bearing profile is stepped rather
 // than a straight slope. The 3 m praecinctiones remain clear between blocks.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const seatRadialSpan=45,aisleDepth=3,seatRowDepth=(seatRadialSpan-3*aisleDepth)/ROWS;
 const seatBottom=row=>1.84+(24.66-.26-1.84)*row/(ROWS-1);
 const rowT0=row=>(seatRowDepth*row+aisleDepth*Math.floor(row/12))/seatRadialSpan;
 const rowT1=row=>(seatRowDepth*(row+1)+aisleDepth*Math.floor(row/12))/seatRadialSpan;
 const wallAngles=80,depth=1.90;
 for(let register=0;register<4;register++){
  const firstRow=register*12,lastRow=firstRow+11;
  const t0=rowT0(firstRow),t1=rowT1(lastRow);
  const baseY=seatBottom(firstRow)-5.30;
  const rxA=rx0+(rx1-rx0)*t0,ryA=ry0+(ry1-ry0)*t0;
  const rxB=rx0+(rx1-rx0)*t1,ryB=ry0+(ry1-ry0)*t1;
  for(let i=0;i<wallAngles;i++){
   const angle=(i+.5)*Math.PI*2/wallAngles;
   // Southern sector: remove radial partition registers 1 and 3,
   // counted outward from the arena; retain registers 2 and 4.
   const inSouthernSector=angle>THREE.MathUtils.degToRad(195)&&angle<THREE.MathUtils.degToRad(345);
   if(inSouthernSector&&(register===0||register===2))continue;
   // Keep the fourth radial partition register through the southern
   // collapse sector: the outer perimeter arcade is absent there, but the
   // inner radial bay system remains as exposed structural fabric. The
   // first and third registers were already filtered above; no further
   // row-by-row collapse test applies to the retained registers.
   // The lowest cavea register opens into the fourteen hypogeum routes.
   // Each portal is aligned to the inner elliptical face of the radial
   // masonry (46 x 30 m); upper registers remain continuous to carry seating.
   const hypogeumPortal=register===0&&[...[-28,-20,-12,-4,4,12,20,28].flatMap(x=>{
    const a=Math.acos(THREE.MathUtils.clamp(x/46,-1,1));
    return [a,Math.PI*2-a];
   })].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<THREE.MathUtils.degToRad(2.8));
   if(hypogeumPortal)continue;
   // Keep the four principal stair throats and the two secondary vomitoria
   // clear; these are existing circulation routes, not bearing locations.
   // Keep the complete 4.42 m stair clear width plus partition thickness
   // and a small construction margin free of radial masonry. The transverse
   // ellipse radius differs by axis, so east/west needs a wider angular cut.
   const cardinalRoute=[0,Math.PI/2,Math.PI,3*Math.PI/2].some(axis=>{
    const transverseRadius=(axis===0||axis===Math.PI)?ryA:rxA;
    const clearHalf=2.85+depth/2+.25;
    const clearance=Math.asin(Math.min(.99,clearHalf/transverseRadius));
    const delta=Math.atan2(Math.sin(angle-axis),Math.cos(angle-axis));
    return Math.abs(delta)<clearance;
   });
   if(cardinalRoute)continue;
   const secondaryRoute=[.62,2.50].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<Math.PI/wallAngles*1.35);
   if(secondaryRoute)continue;
   const pA=point(rxA,ryA,angle),pB=point(rxB,ryB,angle);
   const span=Math.hypot(pB[0]-pA[0],pB[1]-pA[1]);
   // The arched relief opens through the lower edge of the partition. Model
   // it as a true concave notch in the outline rather than a Shape hole that
   // crosses the outline by 5 cm; the intersecting contours create degenerate
   // triangles in ExtrudeGeometry even though the visible opening looks right.
   const half=register===0?1.75:2.45;
   const openingSpring=register===0?baseY+.32:baseY+2.45;
   const openingRise=register===0?.62:2.40;
   const shape=new THREE.Shape();
   shape.moveTo(-span/2,baseY);
   shape.lineTo(-span/2,seatBottom(firstRow)-.035);
   // Each horizontal bearing ledge follows one actual seat-course underside.
   // The vertical transitions occur at the exact radial row boundaries.
   for(let row=firstRow;row<=lastRow;row++){
    const rowStartT=rowT0(row),rowEndT=rowT1(row);
    const x0=-span/2+span*(rowStartT-t0)/(t1-t0);
    const x1=-span/2+span*(rowEndT-t0)/(t1-t0);
    if(row>firstRow)shape.lineTo(x0,seatBottom(row)-.035);
    shape.lineTo(x1,seatBottom(row)-.035);
   }
   shape.lineTo(span/2,baseY);
   shape.lineTo(half,baseY);
   shape.lineTo(half,openingSpring);
   shape.quadraticCurveTo(0,openingSpring+openingRise,-half,openingSpring);
   shape.lineTo(-half,baseY);
   shape.closePath();
   const rawGeometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
   rawGeometry.translate(0,0,-depth/2);
   // Earcut can emit zero-area cap triangles where the stepped bearing
   // profile's collinear tread corners meet. They have no visible surface;
   // remove them while retaining every UV/normal attribute and the exact outline.
   const geometry=removeDegenerateTriangles(rawGeometry);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name='Cavea | radial masonry partition | register '+(register+1)+' | stepped seat-soffit bearing | arched relief';
   mesh.position.set((pA[0]+pB[0])/2,0,(pA[1]+pB[1])/2);
   mesh.rotation.y=-angle;mesh.castShadow=true;mesh.receiveShadow=true;
   if(geometry.userData.removedDegenerateTriangles){
    mesh.userData.removedDegenerateTriangles=geometry.userData.removedDegenerateTriangles;
   }
   group.add(mesh);
  }
 }
}
function radialPier(group,name,angle,t,rx0,ry0,rx1,ry1,side,lift,material,bearingOffset=0){
 // Match the corresponding annular bearing ring's radial offset. The
 // ringRadii() register shifts rows 12/24/36 by -1.25/0/+1.25 m;
 // leaving the piers on the unshifted seat interpolation moves their heads
 // off the centreline of the masonry course they are meant to support.
 const rx=rx0+(rx1-rx0)*t+bearingOffset,ry=ry0+(ry1-ry0)*t+bearingOffset;
 const x=rx*Math.cos(angle),z=ry*Math.sin(angle);
 const tx=-rx*Math.sin(angle),tz=ry*Math.cos(angle),len=Math.hypot(tx,tz);
 const ux=tx/len,uz=tz/len;
 const cx=x+ux*side*8.2,cz=z+uz*side*8.2;
 // Continue each existing stair-support pier to the actual site footing.
 const bottom=-.2,top=1.8+t*(ROWS*RISE)+lift-.02;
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
 // The arch spans between the left/right piers across the stair's
 // tangent axis; its local X axis must follow the same basis as the treads.
 arch.rotation.y=-(angle+Math.PI/2);
 arch.castShadow=true;arch.receiveShadow=true;group.add(arch);
}
export function buildRadialSupports(group,mats){
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 buildCaveaRadialMasonry(group,mats.tufa);
 // Keep the southern radial support lane as exposed structure: unlike the
 // intact north/east/west lanes, its paired pier lines are joined by sloped
 // masonry ties that remain visible through the collapsed outer perimeter.
 const lanes=[0,Math.PI/2,Math.PI,Math.PI*1.5],segments=72,thickness=1.35,halfWidth=8.2;
 // Put the three principal stair-support columns directly beneath the three
 // annular bearing courses (rows 12, 24 and 36). The former quarter-span
 // positions sat between those courses, leaving the columns disconnected
 // from the ring bases and relying on nearby cross-heads to bridge the gap.
 const bearingRows=[12,24,36];
 for(let lane=0;lane<lanes.length;lane++){
  const a=lanes[lane],lift=0,tangent=[-Math.sin(a),Math.cos(a)];
  for(const side of [-1,1]){
   const piers=[];
   for(let i=0;i<bearingRows.length;i++){
    const row=bearingRows[i],t=row/ROWS;
    const bearingOffset=row===12?-1.25:row===24?0:1.25;
    piers.push(radialPier(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | masonry pier ${i+1}`,
     a,t,rx0,ry0,rx1,ry1,side,lift,mats.tufa,bearingOffset));
   }
   for(let i=0;i<piers.length-1;i++){
    if(lane===3){
     // The southern collapse is represented by the connected radial masonry
     // panels built in southern-interior.js. Do not add a separate row of
     // narrow sloping tie beams across this lane.
    }else if(lane===1){
     // North: keep the full-height radial piers and their bearing capstones,
     // but omit the secondary relieving arches between them. Those arches
     // intersect the northern radial-partition arch profiles; the primary
     // bottom-up supports remain continuous and the partition arches stay.
    }else{
     radialArchBridge(group,
      `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | relieving arch ${i+1}`,
      a,side,piers[i],piers[i+1],mats.concrete);
    }
   }
   // The existing connecting shoe is the ground-level tie between these piers.
   structuralBand(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | continuous foundation shoe`,a,side,1.12,-.2,.3,mats.concrete);
   // Discrete capstones bear directly over the piers instead of a
   // continuous sloping strip that reads as a detached slab.
   for(let i=0;i<piers.length;i++){
    const p=piers[i],cap=new THREE.Mesh(new THREE.BoxGeometry(2.5,.38,1.9),mats.pale);
    cap.name=`Radial stair support | lane ${lane+1} | pier ${i+1} | bearing capstone`;
    cap.position.set(p.x,p.top+.15,p.z);cap.rotation.y=-a;
    cap.castShadow=true;cap.receiveShadow=true;group.add(cap);
   }
   for(const row of [12,24,36]){
    const t=row/ROWS,bearingOffset=row===12?-1.25:row===24?0:1.25;
    const rx=rx0+(rx1-rx0)*t+bearingOffset,ry=ry0+(ry1-ry0)*t+bearingOffset,[x,z]=point(rx,ry,a);
    const cx=x+tangent[0]*side*halfWidth,cz=z+tangent[1]*side*halfWidth;
    const gallery=1.8+row*.48+.04+lift,webTop=1.8+t*(ROWS*RISE)+lift-.02;
    const bottom=webTop-.20,top=gallery+.25;
    box(group,`Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | integrated gallery cross-head row ${row}`,
      cx,cz,(bottom+top)/2,3.4,4.4,top-bottom,a,mats.tufa);
   }
  }
 }
}
