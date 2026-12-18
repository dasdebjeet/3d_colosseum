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
 // Match the seating builder's exact 48-row / three-landing radial map.
 // Each row has a flat underside, so the bearing profile is stepped rather
 // than a straight slope. The 3 m praecinctiones remain clear between blocks.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const seatRadialSpan=45,aisleDepth=3,seatRowDepth=(seatRadialSpan-3*aisleDepth)/ROWS;
 const seatBottom=row=>1.84+(24.66-.26-1.84)*row/(ROWS-1);
 const rowT0=row=>(seatRowDepth*row+aisleDepth*Math.floor(row/12))/seatRadialSpan;
 const rowT1=row=>(seatRowDepth*(row+1)+aisleDepth*Math.floor(row/12))/seatRadialSpan;
 const wallAngles=80,depth=1.55;
 for(let register=0;register<4;register++){
  const firstRow=register*12,lastRow=firstRow+11;
  const t0=rowT0(firstRow),t1=rowT1(lastRow);
  const baseY=seatBottom(firstRow)-5.30;
  const rxA=rx0+(rx1-rx0)*t0,ryA=ry0+(ry1-ry0)*t0;
  const rxB=rx0+(rx1-rx0)*t1,ryB=ry0+(ry1-ry0)*t1;
  for(let i=0;i<wallAngles;i++){
   const angle=(i+.5)*Math.PI*2/wallAngles;
   // Remove only the outermost (fourth) radial partition in the southern
   // sector; retain the three inner registers and all other orientations.
   if(register===3&&angle>THREE.MathUtils.degToRad(195)&&angle<THREE.MathUtils.degToRad(345))continue;
   // Use the exact row-dependent collapse envelope and wear variation used
   // by the seating courses. A partition is omitted if any row it supports
   // is absent at this angle.
   let collapsed=false;
   for(let row=firstRow;row<=lastRow;row++){
    const damageT=row/Math.max(1,ROWS-1);
    const wear=2.6*Math.sin(row*1.71)+1.4*Math.sin(row*.63+1.2);
    const collapseStart=THREE.MathUtils.degToRad(195);
    const collapseEnd=THREE.MathUtils.degToRad(345);
    // Reference 23 shows the radial bay system continuing through the
    // southern half. The perimeter arcade is absent there, but the inner
    // radial partitions remain exposed as the primary structural fabric.
    if(false && angle>collapseStart&&angle<collapseEnd){collapsed=true;break;}
   }
   if(collapsed)continue;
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
   const cardinalRoute=[0,Math.PI/2,Math.PI,3*Math.PI/2].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<7*Math.PI/180);
   if(cardinalRoute)continue;
   const secondaryRoute=[.62,2.50].some(a=>
    Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a)))<Math.PI/wallAngles*1.35);
   if(secondaryRoute)continue;
   const pA=point(rxA,ryA,angle),pB=point(rxB,ryB,angle);
   const span=Math.hypot(pB[0]-pA[0],pB[1]-pA[1]);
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
   shape.closePath();
   // Relief opening remains below the stepped bearing ledges. The lowest
   // register retains a shallow relief; upper registers retain arched reliefs.
   const opening=new THREE.Path(),half=register===0?1.75:2.45;
   const openingSpring=register===0?baseY+.32:baseY+2.45;
   const openingRise=register===0?.62:2.40;
   opening.moveTo(-half,baseY-.05);
   opening.lineTo(-half,openingSpring);
   opening.quadraticCurveTo(0,openingSpring+openingRise,half,openingSpring);
   opening.lineTo(half,baseY-.05);
   opening.closePath();shape.holes.push(opening);
   const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
   geometry.translate(0,0,-depth/2);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name='Cavea | radial masonry partition | register '+(register+1)+' | stepped seat-soffit bearing | arched relief';
   mesh.position.set((pA[0]+pB[0])/2,0,(pA[1]+pB[1])/2);
   mesh.rotation.y=-angle;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
 }
}
function buildSouthernRadialPartitionLinks(group,material){
 // Reference 23: in the southern half, the first three radial masonry
 // registers are not isolated spokes. Short transverse masonry arches tie
 // neighbouring partitions together, producing repeated connected bays.
 // Each link overlaps the existing radial walls at both ends; it is not a
 // detached beam and does not bridge the outermost (fourth) register.
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 const wallAngles=80,stations=[.145,.385,.625];
 const seatBottom=row=>1.84+(24.66-.26-1.84)*row/(ROWS-1);
 const angleStep=2*Math.PI/wallAngles,depth=1.75;
 for(let station=0;station<stations.length;station++){
  const t=stations[station],row=Math.round(t*(ROWS-1));
  const top=seatBottom(row)-.08,bottom=top-2.95;
  for(let i=0;i<wallAngles;i++){
   const a0=(i+.5)*angleStep,a1=(i+1.5)*angleStep,mid=(a0+a1)/2;
   if(mid<THREE.MathUtils.degToRad(195)||mid>THREE.MathUtils.degToRad(345))continue;
   // Preserve the cardinal stair throats and the secondary vomitoria.
   const routeBlocked=[0,Math.PI/2,Math.PI,3*Math.PI/2].some(a=>
    Math.abs(Math.atan2(Math.sin(mid-a),Math.cos(mid-a)))<7*Math.PI/180);
   const secondaryBlocked=[.62,2.50].some(a=>
    Math.abs(Math.atan2(Math.sin(mid-a),Math.cos(mid-a)))<Math.PI/wallAngles*1.6);
   if(routeBlocked||secondaryBlocked)continue;
   const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
   const p0=point(rx,ry,a0),p1=point(rx,ry,a1);
   const dx=p1[0]-p0[0],dz=p1[1]-p0[1],span=Math.hypot(dx,dz);
   if(span<1.4)continue;
   const shape=new THREE.Shape();
   shape.moveTo(-span/2-.9,0);
   shape.lineTo(-span/2-.9,top-bottom);
   shape.lineTo(span/2+.9,top-bottom);
   shape.lineTo(span/2+.9,0);
   shape.closePath();
   // Leave a generous arched passage through every transverse tie.
   const opening=new THREE.Path(),half=Math.min(1.0,span*.27);
   const spring=1.72,rise=.78;
   opening.moveTo(-half, -.04);
   opening.lineTo(-half,spring);
   opening.quadraticCurveTo(0,spring+rise,half,spring);
   opening.lineTo(half,-.04);
   opening.closePath();shape.holes.push(opening);
   const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:20});
   geometry.translate(0,0,-depth/2);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.name=`South | Reference 23 | integrated transverse partition link | register ${station+1} | bay ${i+1}`;
   const center=new THREE.Vector3((p0[0]+p1[0])/2,bottom,(p0[1]+p1[1])/2);
   mesh.position.copy(center);
   const tangent=new THREE.Vector3(dx,0,dz).normalize();
   const normal=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
   mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent,new THREE.Vector3(0,1,0),normal));
   mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
 }
}
function radialPier(group,name,angle,t,rx0,ry0,rx1,ry1,side,lift,material){
 const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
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
 arch.rotation.y=-angle;
 arch.castShadow=true;arch.receiveShadow=true;group.add(arch);
}
export function buildRadialSupports(group,mats){
 const rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
 buildCaveaRadialMasonry(group,mats.tufa);
 // Tie the first three southern radial registers into the repeated 1910-plan bay pattern.
 buildSouthernRadialPartitionLinks(group,mats.tufa);
 // Keep the southern radial support lane as exposed structure: unlike the
 // intact north/east/west lanes, its paired pier lines are joined by sloped
 // masonry ties that remain visible through the collapsed outer perimeter.
 const lanes=[0,Math.PI/2,Math.PI,Math.PI*1.5],segments=72,thickness=1.35,halfWidth=8.2;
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
    if(lane===3){
     // The southern radial members descend from the outer pier toward the
     // arena-side pier. Build each span in 3D so the fall is visible in an
     // oblique/side view, not merely implied by the plan geometry.
     const inner=piers[i],outer=piers[i+1];
     const dx=outer.x-inner.x,dy=outer.top-inner.top,dz=outer.z-inner.z;
     const length=Math.hypot(dx,dy,dz);
     const beam=new THREE.Mesh(new THREE.BoxGeometry(length+.55,.88,1.95),mats.tufa);
     beam.name=`Southern radial support | sloped tie beam ${i+1} | outer pier down to arena-side pier | ${side<0?"left":"right"}`;
     beam.position.set((inner.x+outer.x)/2,(inner.top+outer.top)/2,(inner.z+outer.z)/2);
     beam.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(dx,dy,dz).normalize());
     beam.castShadow=true;beam.receiveShadow=true;group.add(beam);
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
