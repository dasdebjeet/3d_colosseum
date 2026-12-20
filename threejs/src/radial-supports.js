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
 const wallAngles=80,depth=1.90;
 for(let register=0;register<4;register++){
  const firstRow=register*12,lastRow=firstRow+11;
  const t0=rowT0(firstRow),t1=rowT1(lastRow);
  // The first radial register meets the visible site/foundation datum.
  // Dropping it to the generic soffit offset left buried masonry projecting
  // below grade; with the ground hidden in inspection views those ends read
  // as detached fragments beneath the inner arcade legs. Upper registers
  // retain their original deep bearing drop.
  const baseY=register===0?-.2:seatBottom(firstRow)-5.30;
  const rxA=rx0+(rx1-rx0)*t0,ryA=ry0+(ry1-ry0)*t0;
  const rxB=rx0+(rx1-rx0)*t1,ryB=ry0+(ry1-ry0)*t1;
  for(let i=0;i<wallAngles;i++){
   const angle=(i+.5)*Math.PI*2/wallAngles;
   // Southern sector: remove radial partition registers 1 and 3,
   // counted outward from the arena; retain registers 2 and 4.
   const inSouthernSector=angle>THREE.MathUtils.degToRad(195)&&angle<THREE.MathUtils.degToRad(345);
   if(inSouthernSector&&(register===0||register===2))continue;
   // Keep the fourth radial partition register through the southern
   // collapse sector: Reference 23 shows the inner radial bay system
   // surviving even where the outer perimeter arcade is lost.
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
function radialPier(group,name,angle,t,rx0,ry0,rx1,ry1,side,lift,material){
 const rx=rx0+(rx1-rx0)*t,ry=ry0+(ry1-ry0)*t;
 const x=rx*Math.cos(angle),z=ry*Math.sin(angle);
 const tx=-rx*Math.sin(angle),tz=ry*Math.cos(angle),len=Math.hypot(tx,tz);
 const ux=tx/len,uz=tz/len;
 const cx=x+ux*side*8.2,cz=z+uz*side*8.2;
 // Continue each existing stair-support pier to the actual site footing.
 const bottom=-.2,top=1.8+t*(ROWS*RISE)+lift-.02;
 // Build the shaft as full-depth ashlar courses rather than one featureless
 // slab. The small joints and restrained tone changes describe Roman masonry
 // without turning a load-bearing pier into a decorative classical column.
 const footingHeight=.34,footingMaterial=material.clone();
 if(footingMaterial.color)footingMaterial.color.multiplyScalar(1.055);
 const footing=new THREE.Mesh(
  new THREE.BoxGeometry(2.48,footingHeight,1.92),footingMaterial
 );
 footing.name=name+" | travertine footing course";
 footing.position.set(cx,bottom+footingHeight/2,cz);
 footing.rotation.y=-angle;footing.castShadow=true;footing.receiveShadow=true;
 footing.userData={type:"load-bearing pier footing",construction:"slightly enlarged travertine bearing plinth"};
 group.add(footing);

 const shaftBottom=bottom+footingHeight,shaftHeight=top-shaftBottom;
 const courseCount=8,courseGap=.028,courseHeight=shaftHeight/courseCount;
 for(let courseIndex=0;courseIndex<courseCount;courseIndex++){
  const courseMaterial=material.clone();
  if(courseMaterial.color)courseMaterial.color.multiplyScalar(courseIndex%2===0?.975:1.025);
  const course=new THREE.Mesh(
   new THREE.BoxGeometry(2.2,courseHeight-courseGap,1.65),courseMaterial
  );
  course.name=name+` | ashlar shaft course ${courseIndex+1}`;
  course.position.set(cx,shaftBottom+courseIndex*courseHeight+courseHeight/2,cz);
  course.rotation.y=-angle;course.castShadow=true;course.receiveShadow=true;
  course.userData={
   type:"radial structural pier ashlar course",
   construction:"individual full-depth masonry block with narrow mortar joint",
   course:courseIndex+1,courseCount
  };
  group.add(course);
 }
 return {x:cx,z:cz,top,t};
}
function radialArchBridge(group,name,angle,side,left,right,material,keystoneMaterial){
 const half=Math.max(1.15,Math.hypot(right.x-left.x,right.z-left.z)/2+.12);
 const inner=half-1.40,outer=half+.10;
 // The radial piers rise with the seating profile, so their heads are not
 // level. Give the arch a matching sloped springing line between both heads
 // instead of using the lower pier's elevation for both ends (which left the
 // upper foot embedded in the side of its pier rather than seated on its cap).
 const springAt=(u)=>THREE.MathUtils.lerp(left.top+.30,right.top+.30,(u+1)/2);
 const segments=14,joint=.012;
 const archHeight=(radius,u)=>radius*.475*(1-u*u);
 const intrados=(radius,u)=>springAt(u)+archHeight(radius,u);
 const extrados=(radius,u)=>springAt(u)+archHeight(radius,u)+1.40;
 for(let i=0;i<segments;i++){
  const step=2/segments;
  const u0=-1+i*step+joint/2;
  const u1=-1+(i+1)*step-joint/2;
  const shape=new THREE.Shape();
  shape.moveTo(outer*u0,extrados(outer,u0));
  shape.lineTo(outer*u1,extrados(outer,u1));
  shape.lineTo(inner*u1,intrados(inner,u1));
  shape.lineTo(inner*u0,intrados(inner,u0));
  shape.closePath();
  const archDepth=2.80;
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:archDepth,bevelEnabled:false,curveSegments:2});
  geometry.translate(0,0,-archDepth/2);
  const materialForBlock=i===Math.floor(segments/2)?keystoneMaterial:material;
  const voussoir=new THREE.Mesh(geometry,materialForBlock);
  voussoir.name=name+` | voussoir ${i+1}`;
  voussoir.position.set((left.x+right.x)/2,0,(left.z+right.z)/2);
  voussoir.rotation.y=-angle;
  voussoir.castShadow=true;voussoir.receiveShadow=true;
  voussoir.userData={
   type:"radial relieving arch voussoir",
   construction:"individual fitted wedge block in a 1.5 m thick, 2.8 m deep load-bearing arch ring, seated on both sloped masonry pier-cap springings",
   segment:i+1,segmentCount:segments
  };
  group.add(voussoir);
 }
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
    const t=bearingRows[i]/ROWS;
    piers.push(radialPier(group,
     `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | masonry pier ${i+1}`,
     a,t,rx0,ry0,rx1,ry1,side,lift,mats.tufa));
   }
   for(let i=0;i<piers.length-1;i++){
    if(lane===3){
     // The southern collapse is represented by the connected radial masonry
     // panels built in southern-interior.js. Do not add a separate row of
     // narrow sloping tie beams across this lane.
    }else{
     // North, east and west retain the same deep relieving-arch treatment.
     // The northern bridge geometry is now full-depth and fitted to the pier
     // heads, so it no longer needs the previous omission.
     radialArchBridge(group,
      `Radial stair support | lane ${lane+1} | ${side<0?"left":"right"} | relieving arch ${i+1}`,
      a,side,piers[i],piers[i+1],mats.concrete,mats.pale);
    }
   }
   // Keep the radial support piers independent at grade. The former
   // transverse foundation shoe crossed the inner arcade wall and appeared
   // as detached stone fragments beneath its arch legs.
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
