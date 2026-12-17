import * as THREE from "three";

const ROWS=48, RISE=.48;
const CAVEA_INNER=[46,30], CAVEA_OUTER=[91,75];
const PASSAGE_INNER=[49,33], PASSAGE_OUTER=[87,71];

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
  const floorY=1.8+caveaT*(ROWS*RISE)+.04-2.50;
  return {center:new THREE.Vector3(x,0,z),tangent,floorY};
}
function makeContinuousCorridorFloor(group,lane,angle,material){
  // A continuous sloping ambulatory floor follows the same ellipse and
  // elevation profile as the passage walls. Its top overlaps the wall bases
  // by 100 mm so the walking surface and retaining masonry are bonded.
  const longitudinalSteps=112,transverseSteps=12;
  // Extend the floor beyond the vaulted corridor to the cavea's inner and
  // outer stair limits: passage t=-3/38 maps to radius 46 m, and t=42/38
  // maps to radius 91 m. This closes the 3 m / 4 m floor breaks at both ends.
  const startT=-3/38,endT=42/38;
  const layerSize=(longitudinalSteps+1)*(transverseSteps+1);
  const vertices=[],indices=[];
  for(let layer=0;layer<2;layer++){
    for(let longitudinal=0;longitudinal<=longitudinalSteps;longitudinal++){
      const t=startT+(endT-startT)*longitudinal/longitudinalSteps;
      const station=passageStation(t,angle);
      for(let transverse=0;transverse<=transverseSteps;transverse++){
        const u=transverse/transverseSteps;
        const offset=(u-.5)*4.10;
        const p=station.center.clone().addScaledVector(station.tangent,offset);
        const y=station.floorY+(layer===0?.10:-.65);
        vertices.push(p.x,y,p.z);
      }
    }
  }
  const ix=(layer,l,t)=>layer*layerSize+l*(transverseSteps+1)+t;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let l=0;l<longitudinalSteps;l++){
    for(let t=0;t<transverseSteps;t++){
      // Top faces wind upward; underside faces wind downward.
      quad(ix(0,l,t),ix(0,l,t+1),ix(0,l+1,t+1),ix(0,l+1,t));
      quad(ix(1,l,t),ix(1,l+1,t),ix(1,l+1,t+1),ix(1,l,t+1));
    }
    quad(ix(0,l,0),ix(1,l,0),ix(1,l+1,0),ix(0,l+1,0));
    quad(ix(0,l+1,transverseSteps),ix(1,l+1,transverseSteps),ix(1,l,transverseSteps),ix(0,l,transverseSteps));
  }
  for(const l of [0,longitudinalSteps]){
    for(let t=0;t<transverseSteps;t++){
      quad(ix(0,l,t),ix(0,l,t+1),ix(1,l,t+1),ix(1,l,t));
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const floor=addMesh(group,"Vomitoria | lane "+lane+" | continuous sloped corridor floor",geometry,material);
  floor.userData={walkingSurface:"continuous sloped annular-to-radial passage",width:4.1,slabThickness:.75,wallBaseOverlap:.10,innerLandingRadius:46,outerLandingRadius:91,landingConnection:"continuous to both cavea stair limits"};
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
function makeTransverseRib(group,name,station,angle,material){
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const tangent=station.tangent;
  const vertices=[],indices=[],steps=24;
  for(const side of [-1,1])for(const ring of [0,1]){
    const half=1.9+ring*.35,rise=.55+ring*.35;
    for(let i=0;i<=steps;i++){
      const a=Math.PI*i/steps;
      // Arch springings bear on the side-wall impost course. The former
      // +1.9 m spring line sat well below the wall heads and left a visible
      // unsupported gap at both ends of every transverse rib.
      const u=half*Math.cos(a),y=station.floorY+1.55+rise*Math.sin(a);
      const p=station.center.clone().addScaledVector(tangent,u).addScaledVector(radial,side*.42);
      vertices.push(p.x,y,p.z);
    }
  }
  const n=steps+1,layer=2*n,ix=(side,ring,i)=>side*layer+ring*n+i;
  const face=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    face(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i));
    face(ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1));
    face(ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1));
    face(ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i));
  }
  face(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0));
  face(ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps));
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  return addMesh(group,name,geometry,material);
}
function makeContinuousBarrelWeb(group,lane,angle,material){
  const longitudinalSteps=64,transverseSteps=24;
  // The barrel vault is interrupted exactly beneath the three 3 m
  // praecinctiones in cavea(). Convert the seating's radial coordinates
  // into this corridor's local 0..1 station range; the previous hard-coded
  // values were offset from the actual aisles and left the vault crossing
  // the seating exits, making the vomitoria read as projecting tubes.
  const radialSpan=45, aisleDepth=3, rows=ROWS;
  const rowDepth=(radialSpan-3*aisleDepth)/rows;
  const passageStart=(PASSAGE_INNER[0]-CAVEA_INNER[0])/radialSpan;
  const passageSpan=(PASSAGE_OUTER[0]-PASSAGE_INNER[0])/radialSpan;
  const aisleRanges=[12,24,36].map((row,index)=>{
    const caveaStart=(rowDepth*row+aisleDepth*index)/radialSpan;
    const caveaEnd=caveaStart+aisleDepth/radialSpan;
    return [(caveaStart-passageStart)/passageSpan,
      (caveaEnd-passageStart)/passageSpan];
  });
  const segments=[];
  let cursor=0;
  for(const [a,b] of aisleRanges){segments.push([cursor,a]);cursor=b;}
  segments.push([cursor,1]);
  for(let segment=0;segment<segments.length;segment++){
    const [startT,endT]=segments[segment];
    const layerSize=(longitudinalSteps+1)*(transverseSteps+1);
    const vertices=[],indices=[];
    for(let layer=0;layer<2;layer++){
      for(let longitudinal=0;longitudinal<=longitudinalSteps;longitudinal++){
        const t=startT+(endT-startT)*longitudinal/longitudinalSteps;
        const station=passageStation(t,angle);
        for(let transverse=0;transverse<=transverseSteps;transverse++){
          const theta=Math.PI*transverse/transverseSteps;
          const offset=-1.9*Math.cos(theta);
          const p=station.center.clone().addScaledVector(station.tangent,offset);
          const normal=station.tangent.clone().multiplyScalar(-Math.cos(theta))
            .add(new THREE.Vector3(0,Math.sin(theta),0)).normalize();
          p.addScaledVector(normal,layer===0?-.36:.36);
          vertices.push(p.x,station.floorY+1.55+.55*Math.sin(theta)+normal.y*(layer===0?-.36:.36),p.z);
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
    for(const l of [0,longitudinalSteps]){
      for(let t=0;t<transverseSteps;t++){
        quad(ix(0,l,t),ix(0,l,t+1),ix(1,l,t+1),ix(1,l,t));
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const web=addMesh(group,
      `Vomitoria | lane ${lane} | covered flight vault ${segment+1} of 4`,
      geometry,material);
    web.userData={floorDatum:"procedural wall-base profile; not a surveyed floor",
      springingDatum:"side-wall head +1.55 m",intradosRise:.55,shellThickness:.72,
      landingOpenings:3,segment:[startT,endT]};
  }
}
function makeVomitoriumLandingStairs(group,lane,angle,material){
  // The stair head is set at the centre of each praecinctio portal. Its
  // lower flight remains inside the recessed tunnel; the upper flight rises
  // through the vault interruption and meets the arched seating exit.
  const rowDepth=(45-3*3)/ROWS;
  const aisleDepth=3;
  const steps=12,stepRun=.46,flightRun=steps*stepRun;
  const radial=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  for(let index=0;index<3;index++){
    const row=[12,24,36][index];
    const caveaT=(rowDepth*row+aisleDepth*index+aisleDepth/2)/45;
    const passageT=(caveaT*45-3)/38;
    const station=passageStation(passageT,angle);
    const topY=2.14+row*RISE;
    // The flight begins 5.52 m inward from the portal. Use the actual
    // lower-end corridor datum, not the portal-centre datum: using the latter
    // made the first treads float above the sloping passage floor.
    const startT=Math.max(0,passageT-flightRun/(PASSAGE_OUTER[0]-PASSAGE_INNER[0]));
    const startStation=passageStation(startT,angle);
    const riseTotal=topY-startStation.floorY;
    const stepRise=riseTotal/steps;
    for(let i=0;i<steps;i++){
      const center=station.center.clone().addScaledVector(radial,(i+.5)*stepRun-flightRun);
      const step=new THREE.Mesh(new THREE.BoxGeometry(3.15,stepRise,stepRun+.035),material);
      step.name=`Vomitorium | lane ${lane} | enclosed landing stair | tier ${index+1} | step ${i+1}`;
      step.position.set(center.x,startStation.floorY+(i+.5)*stepRise,center.z);
      step.rotation.y=-(angle+Math.PI/2);
      step.castShadow=true;step.receiveShadow=true;group.add(step);
    }
    // A full-width threshold ties the final tread into the praecinctio floor.
    const thresholdCenter=station.center.clone().addScaledVector(radial,-.12);
    const threshold=new THREE.Mesh(new THREE.BoxGeometry(4.05,.32,1.05),material);
    threshold.name=`Vomitorium | lane ${lane} | tier ${index+1} | portal threshold`;
    threshold.position.set(thresholdCenter.x,topY-.16,thresholdCenter.z);
    threshold.rotation.y=-(angle+Math.PI/2);
    threshold.castShadow=true;threshold.receiveShadow=true;group.add(threshold);
  }
}

export function buildCirculation(group,mats){
  // Three surviving radial access routes. The southernmost passage is omitted
  // with the collapsed seating sector; no unsupported floor datum is invented.
  const lanes=[0,Math.PI/2,Math.PI];
  for(let index=0;index<lanes.length;index++){
    const angle=lanes[index],lane=index+1;
    makeContinuousCorridorFloor(group,lane,angle,mats.tufa);
    // Cavea geometry owns the stair flights and cheek walls; keep this
    // module focused on the connected corridor floor, walls and vault shell.
    makeCorridorWallFootings(group,lane,angle,mats.concrete);
    for(let segment=0;segment<8;segment++){
      const t=(segment+.5)/8,station=passageStation(t,angle);
      const next=passageStation(Math.min(1,t+.5/8),angle);
      const previous=passageStation(Math.max(0,t-.5/8),angle);
      const length=previous.center.distanceTo(next.center)*1.08;
      for(const side of [-1,1]){
        const p=station.center.clone().addScaledVector(station.tangent,side*2.05);
        const wall=new THREE.Mesh(new THREE.BoxGeometry(length,1.55,.85),mats.tufa);
        wall.name=`Vomitoria | lane ${lane} | side wall ${segment+1} | ${side<0?"left":"right"}`;
        wall.position.set(p.x,station.floorY+.775,p.z);
        wall.rotation.y=-angle;wall.castShadow=true;wall.receiveShadow=true;group.add(wall);
      }
      makeTransverseRib(group,`Vomitoria | lane ${lane} | transverse arch rib ${segment+1}`,station,angle,mats.concrete);
    }
    makeContinuousBarrelWeb(group,lane,angle,mats.concrete);
    makeVomitoriumLandingStairs(group,lane,angle,mats.pale);
    for(const t of [0,.25,.5,.75,1]){
      const station=passageStation(t,angle);
      for(const side of [-1,1]){
        const p=station.center.clone().addScaledVector(station.tangent,side*2.05);
        const block=new THREE.Mesh(new THREE.BoxGeometry(.95,.70,.90),mats.pale);
        block.name=`Vomitoria | lane ${lane} | springing impost ${t} | ${side}`;
        block.position.set(p.x,station.floorY+1.50,p.z);
        block.rotation.y=-angle;block.castShadow=true;block.receiveShadow=true;group.add(block);
      }
    }
  }
}
