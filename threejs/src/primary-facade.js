import * as THREE from "three";

// Blender builder parity constants. Coordinates are mapped from Blender Z-up
// to Three.js Y-up; plan coordinates remain X/Z.
// Present-day southern survival is clustered, not a sparse row of isolated
// posts. These bay runs preserve connected stretches of the lower arcade,
// with wider losses between groups and progressively fewer upper remnants.
// The open outer ambulatory sector itself remains absent.
const SURVIVORS = [
  [43,44,45,46,47,48,49,50,51,52,53,54,56,57,58,59,60,61,62,63,64,65,66,68,69,70,71,72,73,74,75,76],
  [44,45,46,47,48,49,50,51,52,57,58,59,60,61,62,63,64,69,70,71,72,73,74,75],
  [47,48,49,50,51,58,59,60,61,62,70,71,72,73],
  [58,59,60,70,71]
];
const BROKEN_ARCHES = [
  [44,47,50,53,57,60,63,66,69,72,75],
  [45,49,58,62,70,74],
  [48,60,71],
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


function engagedColumn(group,name,center,tangent,normal,level,y0,height,mats){
  // The preserved northern exterior uses the superposed Doric, Ionic and
  // Corinthian orders. Shafts are sunk into the pier face so they read as
  // engaged columns, not freestanding posts.
  const radius=[.62,.55,.49][level];
  const shaftBottom=y0+1.28, shaftTop=y0+height*.79;
  const shaftHeight=shaftTop-shaftBottom;
  const shaft=new THREE.Mesh(
    new THREE.CylinderGeometry(radius*.88,radius,shaftHeight,16,1,false),
    mats.travertine
  );
  shaft.name=name+" | engaged column shaft";
  shaft.position.set(center.x+normal.x*2.30,(shaftBottom+shaftTop)/2,center.z+normal.z*2.30);
  shaft.castShadow=true;shaft.receiveShadow=true;group.add(shaft);

  const baseY=y0+.82;
  const base=new THREE.Mesh(
    new THREE.CylinderGeometry(radius*1.48,radius*1.62,.48,16,1,false),
    mats.pale
  );
  base.name=name+" | column base";
  base.position.set(center.x+normal.x*2.30,baseY,center.z+normal.z*2.30);
  base.castShadow=true;base.receiveShadow=true;group.add(base);

  const neckY=shaftTop-.12;
  const neck=new THREE.Mesh(
    new THREE.CylinderGeometry(radius*1.04,radius*1.04,.24,16,1,false),
    mats.pale
  );
  neck.name=name+" | necking";
  neck.position.set(center.x+normal.x*2.30,neckY,center.z+normal.z*2.30);
  neck.castShadow=true;neck.receiveShadow=true;group.add(neck);

  const capitalY=shaftTop+.26;
  const echinus=new THREE.Mesh(
    new THREE.CylinderGeometry(radius*1.30,radius*1.06,.48,16,1,false),
    mats.pale
  );
  echinus.name=name+" | "+["Doric echinus","Ionic capital moulding","Corinthian capital basket"][level];
  echinus.position.set(center.x+normal.x*2.30,capitalY,center.z+normal.z*2.30);
  echinus.castShadow=true;echinus.receiveShadow=true;group.add(echinus);

  const abacus=center.clone();
  abacus.x+=normal.x*2.30;abacus.z+=normal.z*2.30;abacus.y=shaftTop+.58;
  const abacusWidth=radius*[2.85,2.95,3.05][level];
  orientedBlock(group,name+" | capital abacus",abacus,tangent,normal,
    abacusWidth,.72,abacusWidth*.82,mats.pale);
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
    // One continuous, uniform-width footing course beneath the entire
    // surviving northern outer façade. Individual pier plinths created
    // visible gaps and a scalloped/inconsistent outer edge in plan view.
    annularFloorSector(group,`L${level+1} | continuous north outer façade base`,
      ex-2.9,ez-2.9,ex+2.9,ez+2.9,y0+.92,1.08,start,end,mats.pale,640);
    const southBearingPoints=new Map();
    for(let i=0;i<bays;i++){
      const angle=2*Math.PI*(i+.5)/bays, deg=THREE.MathUtils.radToDeg(angle);
      const south=deg>=195&&deg<=345;
      // Keep the northern standing shell on its original continuous arc.
      // In the south, restore only the bay piers documented by the survivor
      // map; the absent bays remain open and the outer ambulatory is not rebuilt.
      // The southern outer arcade wall is intentionally removed for this
      // reconstruction phase. Keep the two historic end buttresses below;
      // expose the inner radial/annular structure instead of rebuilding a
      // perimeter shell from isolated piers and arches.
      if(south) continue;
      const survives=angle>=start&&angle<=end;
      if(!survives) continue;
      const p=ellipse(ex,ez,angle);
      const tangent=new THREE.Vector3(-ex*Math.sin(angle),0,ez*Math.cos(angle)).normalize();
      const normal=new THREE.Vector3(Math.cos(angle)/ex,0,Math.sin(angle)/ez).normalize();
      const spacing=2*Math.PI/bays*Math.hypot(ex*Math.sin(angle),ez*Math.cos(angle));
      const pierW=Math.max(1.95,spacing*.27);
      const continues=south&&level<3&&SURVIVORS[level+1].includes(i);
      const stump=.18+.52*(.5+.5*Math.sin(i*2.17+level*.8));
      const hasArch=south&&level<3;
      // Surviving arches must bear on actual pier heads. Raise the shorter
      // remnants to their springing datum; upper storeys remain irregular.
      const remnantH=south
        ? (continues?levels[level+1]-y0+.24:(hasArch?Math.max(h*stump,h*.59):h*stump))
        : h*.96;
      for(const side of [-1,1]){
        const center=p.clone().addScaledVector(tangent,side*spacing*.43);
        center.y=south?y0+remnantH*.5:y0+h*.48;
        orientedBlock(group,`L${level+1} bay ${i+1} | pier`,center,tangent,normal,pierW,6.4,remnantH,mats.travertine);
        if(south)southBearingPoints.set(`${i}:${side}`,{center:center.clone(),top:y0+remnantH});
        if(south&&hasArch){
          const bearing=center.clone();bearing.y=y0+remnantH-.28;
          orientedBlock(group,`South L${level+1} bay ${i+1} | arch springing cap`,
            bearing,tangent,normal,pierW*1.32,6.8,.56,mats.pale);
        }
        if(south && level===0){
          const footing=center.clone();footing.y=y0+.34;
          orientedBlock(group,`South bay ${i+1} | surviving pier footing`,footing,
            tangent,normal,pierW*1.58,7.2,.78,mats.pale);
        }
        if(!south){
          // Pier bases are carried by the continuous annular footing above.
          const cap=center.clone();cap.y=y0+h*.87;
          orientedBlock(group,`L${level+1} bay ${i+1} | capital`,cap,tangent,normal,pierW*1.48,5.9,1.12,mats.pale);
          const columnCenter=center.clone();
          if(level<3){
            engagedColumn(group,`North L${level+1} bay ${i+1} | ${["Doric","Ionic","Corinthian"][level]} order`,
              columnCenter,tangent,normal,level,y0,h,mats);
          }
        }
      }
      if(level<3&&!south){
        archRing(group,`L${level+1} bay ${i+1} | voussoir arch`,p,tangent,normal,spacing*.66,h*.34,y0+h*.55,5.2,mats.pale,20);
      } else if(level<3&&south){
        const spring=y0+h*.55;
        if(BROKEN_ARCHES[level].includes(i)){
          const fracturePhase=((i*7+level*11)%9)/8;
          const rightBreak=1.02+.24*fracturePhase;
          const leftBreak=1.40+.25*(1-fracturePhase);
          archRing(group,`Southern broken arch | L${level+1} bay ${i+1} | right surviving limb`,
            p,tangent,normal,spacing*.86,h*.34,spring,6.4,mats.pale,14,0,rightBreak);
          archRing(group,`Southern broken arch | L${level+1} bay ${i+1} | left surviving limb`,
            p,tangent,normal,spacing*.86,h*.34,spring,6.4,mats.pale,14,leftBreak,Math.PI);
        }else{
          archRing(group,`Southern surviving arcade | L${level+1} bay ${i+1} | voussoir arch`,
            p,tangent,normal,spacing*.86,h*.34,spring,6.4,mats.pale,18);
        }
      } else if(level===3&&!south){
        const panel=p.clone();panel.y=y0+h*.5;
        orientedBlock(group,`Attic | masonry bay ${i+1}`,panel,tangent,normal,spacing*.66,2.25,h*.78,mats.travertine);
        const inset=p.clone().addScaledVector(normal,1.1);inset.y=y0+h*.53;
        orientedBlock(group,`Attic | recessed window ${i+1}`,inset,tangent,normal,spacing*.34,.12,h*.38,mats.dark);
      }
    }
    // Annular bearing courses connect neighbouring piers into surviving
    // masonry runs. They terminate at mapped losses instead of closing the
    // southern perimeter or spanning unsupported gaps.
    for(let i=0;i<bays;i++){
      const next=(i+1)%bays;
      if(!SURVIVORS[level].includes(i)||!SURVIVORS[level].includes(next))continue;
      for(const side of [-1,1]){
        const left=southBearingPoints.get(`${i}:${side}`);
        const right=southBearingPoints.get(`${next}:${side}`);
        if(!left||!right)continue;
        const delta=right.center.clone().sub(left.center);
        const span=delta.length();
        if(span<.5)continue;
        const midpoint=left.center.clone().add(right.center).multiplyScalar(.5);
        midpoint.y=Math.min(left.top,right.top)-.58;
        const beamTangent=delta.normalize();
        const beamNormal=new THREE.Vector3(midpoint.x/(ex*ex),0,midpoint.z/(ez*ez)).normalize();
        orientedBlock(group,`South L${level+1} | annular tie course | bays ${i+1}-${next+1} | ${side<0?"left":"right"}`,
          midpoint,beamTangent,beamNormal,span+.65,6.6,1.16,mats.pale);
      }
    }
    sectorWall(group,`L${level+1} | surviving north cornice`,ex+1.5,ez+1.5,.85,y1-.65,y1,start,end,mats.pale,240);
    annularFloorSector(group,`L${level+1} | projecting fascia`,ex+.12,ez+.12,ex+1.43,ez+1.43,y1-.56,.28,start,end,mats.pale,240);
  }

  // The lost southern ambulatories terminate at two substantial nineteenth-
  // century masonry buttresses. Keep them as separate interventions at the
  // ends of the open southern sector; they are not a replacement outer ring.
  for (const [name, angleDeg, height, width, depth] of [
    ["Valadier", 195, 29.5, 10.8, 10.2],
    ["Stern", 345, 31.0, 11.4, 10.8]
  ]) {
    const angle=THREE.MathUtils.degToRad(angleDeg);
    const p=ellipse(rx,rz,angle);
    const tangent=new THREE.Vector3(-rx*Math.sin(angle),0,rz*Math.cos(angle)).normalize();
    const normal=new THREE.Vector3(Math.cos(angle)/rx,0,Math.sin(angle)/rz).normalize();
    const base=p.clone().addScaledVector(normal,2.8);
    base.y=.95;
    orientedBlock(group,`Southern ${name} buttress | battered stone plinth`,
      base,tangent,normal,width*1.24,depth*1.22,1.9,mats.pale);
    const lower=base.clone();lower.y=1.9+(height-4.2)*.43;
    orientedBlock(group,`Southern ${name} buttress | massive lower masonry core`,
      lower,tangent,normal,width,depth,height-4.2,mats.brick);
    const upper=base.clone().addScaledVector(normal,-.55);upper.y=height-1.4;
    orientedBlock(group,`Southern ${name} buttress | upper battered return`,
      upper,tangent,normal,width*.78,depth*.82,2.8,mats.brick);
    const cap=base.clone();cap.y=height+.25;
    orientedBlock(group,`Southern ${name} buttress | weathered cap course`,
      cap,tangent,normal,width*.92,depth*.94,.8,mats.pale);
  }
}
