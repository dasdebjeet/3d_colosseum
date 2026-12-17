import * as THREE from "three";

const BAYS=80, ROWS=48, OUTER=[99,83], ARENA=[43,27];
const SPACING=1.25, BEARING=.72, RISE=.48;
const BASE_Z=1.84, STORY_PITCH=9.61;
const mat=(m)=>m;

function mesh(group,name,vertices,indices,material){
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const o=new THREE.Mesh(g,material);o.name=name;o.castShadow=true;o.receiveShadow=true;group.add(o);return o;
}
function ellipse(rx,ry,a,y=0){return new THREE.Vector3(rx*Math.cos(a),y,ry*Math.sin(a));}
function ringRadii(row){
  const t=row/ROWS,rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
  const offset=row===12?-SPACING:row===24?0:SPACING;
  return [rx0+(rx1-rx0)*t+offset,ry0+(ry1-ry0)*t+offset];
}
function normalAt(rx,ry,a){
  const n=new THREE.Vector3(Math.cos(a)/rx,0,Math.sin(a)/ry);return n.normalize();
}
function tangentAt(rx,ry,a){
  return new THREE.Vector3(-rx*Math.sin(a),0,ry*Math.cos(a)).normalize();
}
function addBlock(group,name,center,tangent,normal,w,d,h,material){
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.name=name;
  o.position.copy(center);o.rotation.y=Math.atan2(-tangent.z,tangent.x);
  o.castShadow=true;o.receiveShadow=true;group.add(o);return o;
}
function annularFloor(group,name,rx0,ry0,rx1,ry1,y,thickness,material,segments=640){
  const v=[],idx=[],stride=segments+1;
  for(const yy of [y-thickness,y]){
    for(const [rx,ry] of [[rx0,ry0],[rx1,ry1]]){
      for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;v.push(rx*Math.cos(a),yy,ry*Math.sin(a));}
    }
  }
  const f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  for(let i=0;i<segments;i++){const j=i+1;
    f(i,j,stride+j,stride+i);f(2*stride+i,2*stride+j,3*stride+j,3*stride+i);
    f(i,2*stride+i,2*stride+j,j);f(stride+j,3*stride+j,3*stride+i,stride+i);
  }
  f(0,stride,3*stride,2*stride);const e=segments;f(e,2*stride+e,3*stride+e,stride+e);
  return mesh(group,name,v,idx,material);
}
function annularWall(group,name,rx,ry,innerOffset,outerOffset,z0,z1,material,segments=640){
  const v=[],idx=[],loops=[[innerOffset,z0],[outerOffset,z0],[innerOffset,z1],[outerOffset,z1]];
  for(const [offset,z] of loops)for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2,n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,offset);
    v.push(p.x,z,p.z);
  }
  const s=segments+1,f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  for(let i=0;i<segments;i++){const j=i+1;
    f(i,j,s+j,s+i);f(2*s+i,3*s+i,3*s+j,2*s+j);
    f(i,2*s+i,2*s+j,j);f(s+j,3*s+j,3*s+i,s+i);
  }
  f(0,s,3*s,2*s);const e=segments;f(e,2*s+e,3*s+e,s+e);
  return mesh(group,name,v,idx,material);
}
function archRing(group,name,center,tangent,normal,width,rise,spring,depth,material,steps=16){
  const v=[],idx=[],half=width/2;
  for(const side of [-1,1])for(const r of [0,1]){
    const hw=half+r*.55,h=rise+r*.55;
    for(let i=0;i<=steps;i++){
      const a=Math.PI*i/steps,u=hw*Math.cos(a),z=spring+h*Math.sin(a);
      v.push(center.x+tangent.x*u+normal.x*side*depth/2,z,center.z+tangent.z*u+normal.z*side*depth/2);
    }
  }
  const n=steps+1,L=2*n,ix=(side,r,i)=>side*L+r*n+i,f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    f(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i));
    f(ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1));
    f(ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1));
    f(ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i));
  }
  f(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0));
  f(ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps));
  return mesh(group,name,v,idx,material);
}
function buildArcadeStory(group,level,offsetY,mats){
  const row=level*12, [rx,ry]=ringRadii(row);
  // Each arcade storey is tied to its own 12-row structural datum.
  // Keep the independent stacked-story offset separate and apply it once.
  const storeyBase=(level-1)*12*RISE+offsetY;
  const galleryZ=1.8+row*RISE+.04+offsetY;
  const spring=galleryZ-3, floorTop=1.84+storeyBase;
  annularFloor(group,`Ambulacrum L${level} | full annular bearing floor`,
    rx+BEARING-1.55,ry+BEARING-1.55,rx+BEARING+1.55,ry+BEARING+1.55,
    floorTop,1.06,mats.tufa,Math.max(640,BAYS*8));
  const wallBottom=galleryZ-1.10+.75+.21;
  // Keep the annular masonry above the arcade as a low parapet/bearing curb.
  // The former 3.85 m upstand buried the springing zone and visually read as
  // a continuous opaque slab, obscuring the radial vaults and gallery arches.
  const wallTop=galleryZ+.86;
  annularWall(group,`Ambulacrum L${level} | continuous 360° wall`,rx,ry,BEARING-.8,BEARING+.8,
    wallBottom,wallTop,mats.tufa,Math.max(640,BAYS*8));
  for(let i=0;i<BAYS;i++){
    const a=2*Math.PI*i/BAYS,t=tangentAt(rx,ry,a),n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,BEARING);
    const pierTop=spring+.15,pierBase=floorTop-.30;
    const pierCenter=new THREE.Vector3(p.x,(pierTop+pierBase)/2,p.z);
    addBlock(group,`Ambulacrum L${level} | shared pier ${i+1}`,pierCenter,t,n,1.35,1.74,pierTop-pierBase,mats.tufa);
    const aa=2*Math.PI*(i+.5)/BAYS,tt=tangentAt(rx,ry,aa),nn=normalAt(rx,ry,aa),c=ellipse(rx,ry,aa).addScaledVector(nn,BEARING);
    const spacing=2*Math.PI/BAYS*Math.hypot(rx*Math.sin(aa),ry*Math.cos(aa));
    const gap=Math.min(.95,Math.max(.35,spacing-1.35)),width=spacing-gap;
    archRing(group,`Ambulacrum L${level} | bay ${i+1} | arch`,c,tt,nn,width,2.15,spring,1.6,mats.concrete,16);
    const crown=spring+2.70,wallB=galleryZ-1.10+.75+.21;
    const sb=crown-.04,st=wallB+.12;
    const blockCenter=c.clone();blockCenter.y=(sb+st)/2;
    addBlock(group,`Ambulacrum L${level} | bay ${i+1} | spandrel`,blockCenter,tt,nn,spacing-.55,1.9,st-sb,mats.tufa);
  }
  for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16,n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,BEARING);
    const t=tangentAt(rx,ry,a),c=new THREE.Vector3(p.x,(wallBottom+wallTop)/2,p.z);
    addBlock(group,`Ambulacrum L${level} | radial wall return ${i+1}`,c,t,n,1.2,1.8,wallTop-wallBottom,mats.tufa);
  }
}
function buildVaultTier(group,tier,mats){
  const lower=tier*12,upper=(tier+1)*12;
  const [rx0,ry0]=ringRadii(lower),[rx1,ry1]=ringRadii(upper);
  const bearing=(rx,ry,a)=>ellipse(rx,ry,a).addScaledVector(normalAt(rx,ry,a),BEARING);
  // The three ambulacra share a normalized first-storey bearing datum.
  // Radial ribs span horizontally between their concentric bearing rings.
  const galleryDatum=1.8+lower*RISE+.04;
  const spring=galleryDatum-1.10;
  const meanRibRise=.20,junctionOverlap=.95;
  for(let i=0;i<BAYS;i++){
    const a0=2*Math.PI*(i+.5)/BAYS,a1=2*Math.PI*(i+1.5)/BAYS;
    // Ribs sit on the shared bay boundaries, not through the middle of a web.
    // This makes both adjacent web edges land on the same voussoir rib.
    const ribAngle=a0;
    const p0=bearing(rx0,ry0,ribAngle),p1=bearing(rx1,ry1,ribAngle);
    const chord=new THREE.Vector3(p1.x-p0.x,0,p1.z-p0.z);
    const span=chord.length(),axis=chord.normalize();
    const depthAxis=new THREE.Vector3(-axis.z,0,axis.x);
    const center=p0.clone().add(p1).multiplyScalar(.5);
    const meshWidth=span+2*junctionOverlap;
    archRing(group,`Radial vault T${tier} | bay ${i+1} | keyed voussoir rib`,
      center,axis,depthAxis,meshWidth,meanRibRise,spring,2.2,mats.concrete,24);
  }
  // Double-curved intrados panels close each bay between neighbouring ribs.
  // Their edge profile is sampled from the same mean rib curve so the webs
  // merge into the voussoir ribs instead of ending as independent sheets.
  const angularSteps=16,radialSteps=24;
  const layerSize=(angularSteps+1)*(radialSteps+1);
  for(let i=0;i<BAYS;i++){
    const a0=2*Math.PI*(i+.5)/BAYS,a1=2*Math.PI*(i+1.5)/BAYS;
    const lo0=bearing(rx0,ry0,a0),lo1=bearing(rx0,ry0,a1);
    const hi0=bearing(rx1,ry1,a0),hi1=bearing(rx1,ry1,a1);
    const vertices=[],indices=[];
    const surfacePoint=(u,t)=>{
      const low=lo0.clone().lerp(lo1,u);
      const high=hi0.clone().lerp(hi1,u);
      const p=low.lerp(high,t);
      const radialProfile=Math.sqrt(Math.max(0,1-(2*t-1)**2));
      const bayProfile=Math.sqrt(Math.max(0,1-(2*u-1)**2));
      const radialRib=meanRibRise*radialProfile;
      const radialCrown=.60*radialProfile*bayProfile;
      const crossBayCrown=.80*radialProfile*bayProfile;
      return new THREE.Vector3(p.x,spring+radialRib+radialCrown+crossBayCrown,p.z);
    };
    // Offset the extrados along the actual curved-shell normal, not vertically.
    // This keeps the concrete web a consistent 720 mm thick through its crown
    // and springing transitions instead of producing a leaning sheet edge.
    for(let layer=0;layer<2;layer++){
      for(let ai=0;ai<=angularSteps;ai++){
        const u=ai/angularSteps;
        for(let ri=0;ri<=radialSteps;ri++){
          const t=ri/radialSteps;
          const p=surfacePoint(u,t);
          const du=surfacePoint(Math.min(1,u+.001),t).sub(surfacePoint(Math.max(0,u-.001),t));
          const dt=surfacePoint(u,Math.min(1,t+.001)).sub(surfacePoint(u,Math.max(0,t-.001)));
          const normal=du.cross(dt).normalize();
          if(normal.y<0)normal.negate();
          p.addScaledVector(normal,layer===0?.36:-.36);
          vertices.push(p.x,p.y,p.z);
        }
      }
    }
    const ix=(layer,a,r)=>layer*layerSize+a*(radialSteps+1)+r;
    for(let a=0;a<angularSteps;a++)for(let r=0;r<radialSteps;r++){
      indices.push(ix(0,a,r),ix(0,a,r+1),ix(0,a+1,r+1),ix(0,a,r+1),ix(0,a+1,r+1),ix(0,a+1,r));
      indices.push(ix(1,a,r),ix(1,a+1,r),ix(1,a+1,r+1),ix(1,a,r),ix(1,a+1,r+1),ix(1,a,r+1));
    }
    for(let r=0;r<radialSteps;r++){
      indices.push(ix(0,0,r),ix(1,0,r),ix(1,0,r+1),ix(0,0,r),ix(1,0,r+1),ix(0,0,r+1));
      indices.push(ix(0,angularSteps,r+1),ix(1,angularSteps,r+1),ix(1,angularSteps,r),ix(0,angularSteps,r+1),ix(1,angularSteps,r),ix(0,angularSteps,r));
    }
    for(let a=0;a<angularSteps;a++){
      indices.push(ix(0,a+1,0),ix(1,a+1,0),ix(1,a,0),ix(0,a+1,0),ix(1,a,0),ix(0,a,0));
      indices.push(ix(0,a,radialSteps),ix(1,a,radialSteps),ix(1,a+1,radialSteps),ix(0,a,radialSteps),ix(1,a+1,radialSteps),ix(0,a+1,radialSteps));
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const web=new THREE.Mesh(geometry,mats.concrete);
    web.name=`Radial vault T${tier} | bay ${i+1} | double-curved masonry web`;
    web.castShadow=true;web.receiveShadow=true;group.add(web);
  }
  // Continuous annular bearing course receives the outer springing of every web.
  annularFloor(group,`Radial vault T${tier} | continuous upper bearing course`,
    rx1-1.1,ry1-1.1,rx1+1.1,ry1+1.1,galleryDatum-.34,.74,mats.tufa,640);
}
function bridgeStackedRingWall(group,level,lowerOffset,upperOffset,mats){
  const row=level*12,[rx,ry]=ringRadii(row);
  const galleryAt=(offset)=>1.8+row*RISE+.04+offset;
  const lowerTop=galleryAt(lowerOffset)+.86;
  const upperBottom=galleryAt(upperOffset)-1.10+.75+.21;
  if(upperBottom<=lowerTop)return;
  // The repeated upper arcade stories share the same annular radius as the
  // lower story. Close the otherwise exposed 8.61 m vertical discontinuity
  // with load-bearing ring masonry, tying the stacked wall courses together.
  annularWall(group,
    `Ambulacrum L${level} | continuous stacked ring-wall connector | ${lowerOffset.toFixed(2)}-${upperOffset.toFixed(2)} m`,
    rx,ry,BEARING-.8,BEARING+.8,lowerTop,upperBottom,mats.tufa,Math.max(640,BAYS*8));
}
export function buildInnerStructure(group,mats){
  buildArcadeStory(group,1,0,mats);
  buildArcadeStory(group,2,0,mats);
  buildArcadeStory(group,3,0,mats);
  buildArcadeStory(group,2,STORY_PITCH,mats);
  buildArcadeStory(group,3,STORY_PITCH,mats);
  buildArcadeStory(group,3,STORY_PITCH*2,mats);
  // Close the tall breaks between vertically stacked ring-wall courses.
  // These connectors share the exact elliptical bearing footprint of each
  // arcade wall, so the rings become continuous masonry rather than floating
  // horizontal bands separated by open vertical gaps.
  bridgeStackedRingWall(group,2,0,STORY_PITCH,mats);
  bridgeStackedRingWall(group,3,0,STORY_PITCH,mats);
  bridgeStackedRingWall(group,3,STORY_PITCH,STORY_PITCH*2,mats);
  buildVaultTier(group,1,mats);
  buildVaultTier(group,2,mats);
  // The upper Ring 2–3 radial vault course is stacked with the third arcade story.
  const upper=new THREE.Group();upper.name="Stacked radial vault | Ring 2-3 | story 2";upper.position.y=STORY_PITCH;group.add(upper);
  buildVaultTier(upper,2,mats);
}
