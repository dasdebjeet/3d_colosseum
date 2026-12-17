import * as THREE from "three";

const ROWS=48, RISE=.48;
const CAVEA_INNER=[46,30], CAVEA_OUTER=[91,75];
// Extend the three main radial routes to the inner ambulatory and upper cavea
// edge so the annular galleries and small seating branches form one network.
const PASSAGE_INNER=[46,30], PASSAGE_OUTER=[91,75];

function addMesh(group,name,geometry,material){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  return mesh;
}
function passageStation(t,angle){
  const rx=PASSAGE_INNER[0]+(PASSAGE_OUTER[0]-PASSAGE_INNER[0])*t;
  const rz=PASSAGE_INNER[1]+(PASSAGE_OUTER[1]-PASSAGE_INNER[1])*t;
  const x=rx*Math.cos(angle),z=rz*Math.sin(angle);
  const tx=-rx*Math.sin(angle),tz=rz*Math.cos(angle);
  const tangentLength=Math.hypot(tx,tz);
  const tangent=new THREE.Vector3(tx/tangentLength,0,tz/tangentLength);
  const caveaT=(PASSAGE_INNER[0]-CAVEA_INNER[0]+t*(PASSAGE_OUTER[0]-PASSAGE_INNER[0]))/
    (CAVEA_OUTER[0]-CAVEA_INNER[0]);
  // Shared cavea datum: each 12-row seating register rises 5.76 m over
  // 9 m of radial depth, followed by a 3 m level praecinctio.
  const caveaRadial=45*t;
  const register=Math.min(3,Math.floor(caveaRadial/12));
  const within=caveaRadial-register*12;
  // Match the existing cardinal stairways: one 480 mm rise per 750 mm
  // seating-row pitch, with each 3 m praecinctio held level.
  const rowWithin=Math.min(11,Math.floor(within/.75));
  const floorY=within<9
    ? 2.10+(register*12+rowWithin)*RISE
    : register===3
      ? 2.10+47*RISE
      : 2.10+(register+1)*12*RISE;
  return {center:new THREE.Vector3(x,0,z),tangent,floorY};
}
function makeSteppedCorridorFloor(group,lane,angle,material){
  // One broad tread per structural row, matching the original four cardinal
  // stairways exactly. The 3 m praecinctiones remain level landing slabs.
  const treadDepth=.98, width=4.10, slab=.42;
  for(let row=0;row<ROWS;row++){
    const register=Math.floor(row/12);
    const radialStart=row*.75+register*3;
    if(radialStart<3||radialStart+.75>42)continue;
    const radialCenter=radialStart+.375;
    const t=radialCenter/45;
    const station=passageStation(t,angle);
    const topY=2.10+row*RISE;
    const tread=new THREE.Mesh(new THREE.BoxGeometry(width,slab,treadDepth),material);
    tread.name=`Vomitoria | lane ${lane} | aligned stair tread | row ${row+1}`;
    tread.position.set(station.center.x,topY-slab/2,station.center.z);
    tread.rotation.y=-(angle+Math.PI/2);
    tread.castShadow=true;tread.receiveShadow=true;group.add(tread);
  }
  // Inner and outer level aprons connect the radial flight to the
  // annular circulation system at both ends of the cavea.
  for(const [label,radialCenter,topY] of [["inner ambulatory",1.5,2.10],["upper gallery",43.5,2.10+47*RISE]]){
    const station=passageStation(radialCenter/45,angle);
    const landing=new THREE.Mesh(new THREE.BoxGeometry(width,.42,3.02),material);
    landing.name=`Vomitoria | lane ${lane} | ${label} connection landing`;
    landing.position.set(station.center.x,topY-.21,station.center.z);
    landing.rotation.y=-(angle+Math.PI/2);
    landing.castShadow=true;landing.receiveShadow=true;group.add(landing);
  }
  // Three broad, genuinely level landings at the register breaks.
  for(let register=1;register<=3;register++){
    const radialStart=register*12-3, radialCenter=radialStart+1.5;
    const t=radialCenter/45, station=passageStation(t,angle);
    const topY=2.10+register*12*RISE;
    const landing=new THREE.Mesh(new THREE.BoxGeometry(width,slab,3.02),material);
    landing.name=`Vomitoria | lane ${lane} | level praecinctio landing ${register}`;
    landing.position.set(station.center.x,topY-slab/2,station.center.z);
    landing.rotation.y=-(angle+Math.PI/2);
    landing.castShadow=true;landing.receiveShadow=true;group.add(landing);
  }
}
function makeCorridorWallFootings(group,lane,angle,material){
  // Continuous foundation shoes sit directly beneath both corridor walls.
  // Their top is exactly the wall-base datum; their underside meets the
  // corridor slab underside, forming a closed masonry support section.
  const longitudinalSteps=96,acrossSteps=4,layerSize=(longitudinalSteps+1)*(acrossSteps+1)*2;
  const vertices=[],indices=[];
  for(let layer=0;layer<2;layer++){
    for(let longitudinal=0;longitudinal<=longitudinalSteps;longitudinal++){
      const t=longitudinal/longitudinalSteps,station=passageStation(t,angle);
      for(let across=0;across<=acrossSteps;across++){
        const lateral=(across/acrossSteps-.5)*1.35;
        const y=station.floorY-(layer===0?0:.65);
        for(const side of [-1,1]){
          const p=station.center.clone().addScaledVector(station.tangent,side*2.05+lateral);
          vertices.push(p.x,y,p.z);
        }
      }
    }
  }
  const stride=(acrossSteps+1)*2;
  const ix=(layer,l,a,side)=>layer*layerSize+l*stride+a*2+(side>0?1:0);
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let l=0;l<longitudinalSteps;l++){
    for(let a=0;a<acrossSteps;a++)for(const side of [-1,1]){
      quad(ix(0,l,a,side),ix(0,l,a+1,side),ix(0,l+1,a+1,side),ix(0,l+1,a,side));
      quad(ix(1,l,a,side),ix(1,l+1,a,side),ix(1,l+1,a+1,side),ix(1,l,a+1,side));
    }
    for(const a of [0,acrossSteps])for(const side of [-1,1]){
      quad(ix(0,l,a,side),ix(1,l,a,side),ix(1,l+1,a,side),ix(0,l+1,a,side));
    }
  }
  // Close only the two exposed longitudinal ends; intermediate cross-sections
  // remain internal to the continuous footing and are not duplicated.
  for(const lEnd of [0,longitudinalSteps]){
    for(const side of [-1,1]){
      for(let a=0;a<acrossSteps;a++){
        quad(ix(0,lEnd,a,side),ix(0,lEnd,a+1,side),ix(1,lEnd,a+1,side),ix(1,lEnd,a,side));
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const shoe=addMesh(group,"Vomitoria | lane "+lane+" | continuous wall foundation shoes",geometry,material);
  shoe.userData={width:1.35,depth:.65,wallCenterOffset:2.05,topDatum:"side-wall base",bottomDatum:"corridor slab underside"};
}
function makeContinuousSideWall(group,lane,angle,side,material){
  // The cheek wall is interrupted at each praecinctio so the vomitorium
  // opens laterally into the annular gallery. The arched masonry portal
  // panels below occupy these exact gaps; no doorway is placed across the
  // walking axis where it would block the radial passage.
  const longitudinalSteps=192, vertices=[], indices=[];
  const halfThickness=.425, height=2.75, offset=2.05;
  const landings=[1,2,3].map(register=>{
    const radialCenter=register*12;
    const t=radialCenter/45;
    const halfGap=1.55/45;
    return [t-halfGap,t+halfGap];
  });
  for(let i=0;i<=longitudinalSteps;i++){
    const t=i/longitudinalSteps, station=passageStation(t,angle);
    const center=station.center.clone().addScaledVector(station.tangent,side*offset);
    const y0=station.floorY-.02, y1=station.floorY+height;
    for(const lateral of [-halfThickness,halfThickness]){
      const p=center.clone().addScaledVector(station.tangent,lateral);
      vertices.push(p.x,y0,p.z,p.x,y1,p.z);
    }
  }
  const stride=4;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<longitudinalSteps;i++){
    const mid=(i+.5)/longitudinalSteps;
    if(landings.some(([a,b])=>mid>=a&&mid<=b))continue;
    const a=i*stride,b=(i+1)*stride;
    quad(a,a+1,b+1,b);
    quad(a+2,b+2,b+3,a+3);
    quad(a+1,a+3,b+3,b+1);
    quad(a+2,a,b,b+2);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const wall=addMesh(group,`Vomitoria | lane ${lane} | continuous ${side<0?"left":"right"} cheek wall with gallery openings`,geometry,material);
  wall.userData={continuous:true,wallHeight:height,wallThickness:halfThickness*2,
    galleryDoorwayGaps:landings.length,stations:longitudinalSteps+1};
}
function makeSideGalleryPortal(group,lane,angle,side,register,material){
  // A true arched opening through the passage sidewall. Its width follows
  // the radial axis, its normal faces the annular gallery, and its sill is
  // flush with the level praecinctio floor.
  const radialCenter=register*12;
  const t=radialCenter/45, station=passageStation(t,angle);
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const normal=station.tangent.clone().multiplyScalar(side);
  const center=station.center.clone().addScaledVector(station.tangent,side*2.05);
  center.y=station.floorY;
  const width=3.10,height=2.75,depth=.85,clearWidth=2.20,jamb=1.85,rise=.65;
  const shape=new THREE.Shape();
  shape.moveTo(-width/2,0);shape.lineTo(width/2,0);
  shape.lineTo(width/2,height);shape.lineTo(-width/2,height);shape.closePath();
  const opening=new THREE.Path();
  opening.moveTo(-clearWidth/2,0);opening.lineTo(-clearWidth/2,jamb);
  for(let i=0;i<=48;i++){
    const a=Math.PI-i*Math.PI/48;
    opening.lineTo(clearWidth/2*Math.cos(a),jamb+rise*Math.sin(a));
  }
  opening.lineTo(clearWidth/2,0);opening.closePath();shape.holes.push(opening);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:48});
  geometry.translate(0,0,-depth/2);
  geometry.applyMatrix4(new THREE.Matrix4().makeBasis(radial,new THREE.Vector3(0,1,0),normal));
  geometry.translate(center.x,center.y,center.z);
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const portal=addMesh(group,`Vomitoria | lane ${lane} | small seating doorway | register ${register} | side ${side}`,geometry,material);
  portal.userData={opening:"arched lateral passage through cheek wall",clearWidth,clearHeight:jamb+rise,
    register,connectsTo:"annular praecinctio",notAcrossPassage:true};
}
function makeTransverseRib(group,name,station,angle,material){
  // One solid portal arch, extruded through the same radial thickness as the
  // barrel shell. Its springings terminate on the cheek-wall centre-lines;
  // there is no second, smaller arch profile nested inside the opening.
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const tangent=station.tangent;
  const vertices=[],indices=[],steps=96,half=2.05,rise=1.15,depth=.84;
  for(const side of [-1,1]){
    for(let i=0;i<=steps;i++){
      const a=Math.PI*i/steps;
      const u=half*Math.cos(a);
      const y=station.floorY+2.75+rise*Math.sin(a);
      const p=station.center.clone().addScaledVector(tangent,u)
        .addScaledVector(radial,side*depth/2);
      vertices.push(p.x,y,p.z);
    }
  }
  const n=steps+1;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    quad(i,i+1,n+i+1,n+i);
  }
  // Close the two arch springings, forming one extruded arch web.
  indices.push(0,n,n+steps,0,n+steps,steps);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const arch=addMesh(group,name,geometry,material);
  arch.userData={singleProfile:true,clearSpan:4.10,rise:rise,radialDepth:depth,
    springingDatum:"cheek-wall head +2.75 m"};
  return arch;
}
function makeContinuousBarrelWeb(group,lane,angle,material){
  // One continuous barrel-vault shell runs from the inner portal to the
  // outer portal. It deliberately continues over all three level
  // praecinctiones: the walking floor changes level, but the roof never
  // breaks into four disconnected flight covers.
  const longitudinalSteps=192,transverseSteps=64;
  const layerSize=(longitudinalSteps+1)*(transverseSteps+1);
  const vertices=[],indices=[];
  for(let layer=0;layer<2;layer++){
    for(let longitudinal=0;longitudinal<=longitudinalSteps;longitudinal++){
      const t=longitudinal/longitudinalSteps;
      const station=passageStation(t,angle);
      for(let transverse=0;transverse<=transverseSteps;transverse++){
        const theta=Math.PI*transverse/transverseSteps;
        const offset=-2.05*Math.cos(theta);
        const normal=station.tangent.clone().multiplyScalar(-Math.cos(theta))
          .add(new THREE.Vector3(0,Math.sin(theta),0)).normalize();
        const p=station.center.clone().addScaledVector(station.tangent,offset)
          .addScaledVector(normal,layer===0?-.36:.36);
        const y=station.floorY+2.75+1.15*Math.sin(theta)+normal.y*(layer===0?-.36:.36);
        vertices.push(p.x,y,p.z);
      }
    }
  }
  const ix=(layer,longitudinal,transverse)=>layer*layerSize+
    longitudinal*(transverseSteps+1)+transverse;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let l=0;l<longitudinalSteps;l++){
    for(let t=0;t<transverseSteps;t++){
      quad(ix(0,l,t),ix(0,l+1,t),ix(0,l+1,t+1),ix(0,l,t+1));
      quad(ix(1,l,t+1),ix(1,l+1,t+1),ix(1,l+1,t),ix(1,l,t));
    }
    for(const t of [0,transverseSteps]){
      quad(ix(0,l,t),ix(1,l,t),ix(1,l+1,t),ix(0,l+1,t));
    }
  }
  // Close only the two actual portals; there are no roof breaks at landings.
  for(const l of [0,longitudinalSteps]){
    for(let t=0;t<transverseSteps;t++){
      quad(ix(0,l,t),ix(0,l,t+1),ix(1,l,t+1),ix(1,l,t));
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const web=addMesh(group,
    `Vomitoria | lane ${lane} | continuous full-length barrel vault`,
    geometry,material);
  web.userData={floorDatum:"stepped passage floor with three level praecinctiones",
    springingDatum:"continuous raised side-wall head +2.75 m",intradosRise:1.15,
    shellThickness:.72,clearSpan:4.10,continuous:true,landingRoofBreaks:0,
    radialExtent:[0,1]};
}
function makePassageStairTreads(group,lane,angle,material){
  // Three modest risers per seating-row pitch (160 mm each), following the
  // stepped cavea profile. The three praecinctiones remain level landings.
  for(let row=0;row<ROWS;row++){
    const register=Math.floor(row/12);
    const rowStart=row*.75+register*3;
    for(let sub=0;sub<3;sub++){
      const caveaStart=rowStart+sub*.25;
      if(caveaStart<3||caveaStart+.25>41)continue;
      const t=(caveaStart+.125)/45;
      const station=passageStation(t,angle);
      const topY=2.10+row*RISE+(sub+1)*.16;
      const tread=new THREE.Mesh(new THREE.BoxGeometry(4.05,.16,.275),material);
      tread.name=`Vomitorium | lane ${lane} | internal stair | row ${row+1} | riser ${sub+1}`;
      tread.position.set(station.center.x,topY-.08,station.center.z);
      tread.rotation.y=-(angle+Math.PI/2);
      tread.castShadow=true;tread.receiveShadow=true;group.add(tread);
    }
  }
}

function makeInnerAnnularAmbulatory(group,material){
  // The lower ends of the first-register vomitoria open onto this continuous
  // ring. It joins the inner mouths of all three radial routes without a dead end.
  const shape=new THREE.Shape();
  for(let i=0;i<=192;i++){
    const a=i/192*Math.PI*2,x=46*Math.cos(a),z=30*Math.sin(a);
    if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  shape.closePath();
  const inner=new THREE.Path();
  for(let i=192;i>=0;i--){
    const a=i/192*Math.PI*2,x=43*Math.cos(a),z=27*Math.sin(a);
    if(i===192)inner.moveTo(x,z);else inner.lineTo(x,z);
  }
  inner.closePath();shape.holes.push(inner);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:false,curveSegments:192});
  geometry.rotateX(-Math.PI/2);
  const floor=addMesh(group,"Inner annular ambulatory | continuous lower vomitoria connection",geometry,material);
  floor.position.y=1.68;
  floor.userData={outerEllipse:[46,30],innerEllipse:[43,27],walkingSurfaceY:2.10,
    connectsTo:"three radial access routes and first-register small vomitoria"};
}

export function buildCirculation(group,mats){
  // Three continuous radial access routes run from the inner ambulatory to
  // the upper gallery. Their side portals open onto the annular praecinctiones,
  // which in turn feed the small stepped branches into the seating.
  makeInnerAnnularAmbulatory(group,mats.concrete);
  const lanes=[0,Math.PI/2,Math.PI];
  for(let index=0;index<lanes.length;index++){
    const angle=lanes[index],lane=index+1;
    makeSteppedCorridorFloor(group,lane,angle,mats.tufa);
    // Cavea geometry owns the stair flights and cheek walls; keep this
    // module focused on the connected corridor floor, walls and vault shell.
    makeCorridorWallFootings(group,lane,angle,mats.concrete);
    for(const side of [-1,1]){
      makeContinuousSideWall(group,lane,angle,side,mats.tufa);
      for(const register of [1,2,3]){
        makeSideGalleryPortal(group,lane,angle,side,register,mats.tufa);
      }
    }
    // End portals frame the actual openings where the passage enters and
    // exits the cavea; intermediate ribs remain inside the covered flight.
    for(const [label,t] of [["inner portal",0],["outer portal",1]]){
      const station=passageStation(t,angle);
      makeTransverseRib(group,`Vomitoria | lane ${lane} | ${label} arch`,station,angle,mats.concrete);
    }
    // No repeated transverse arch frames inside the passage: the continuous
    // barrel web is the single uninterrupted vault surface. Only the two
    // entrance/exit portal arches remain to frame the openings.
    makeContinuousBarrelWeb(group,lane,angle,mats.concrete);
    for(const t of [0,.25,.5,.75,1]){
      const station=passageStation(t,angle);
      for(const side of [-1,1]){
        const p=station.center.clone().addScaledVector(station.tangent,side*2.05);
        const block=new THREE.Mesh(new THREE.BoxGeometry(.95,.70,.90),mats.pale);
        block.name=`Vomitoria | lane ${lane} | springing impost ${t} | ${side}`;
        block.position.set(p.x,station.floorY+2.75,p.z);
        block.rotation.y=-angle;block.castShadow=true;block.receiveShadow=true;group.add(block);
      }
    }
  }
}
