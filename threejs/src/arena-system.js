import * as THREE from "three";

const ARENA_RX=43, ARENA_RZ=27;
const LIFT_XS=Array.from({length:8},(_,i)=>-28+i*8);
// One radial tunnel is centred on each lift shaft; the passage and shaft
// share the same x-axis so the route enters the actual lift doorway.
const PASSAGE_XS=LIFT_XS;

function box(group,name,x,y,z,sx,sy,sz,material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);
  mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
  group.add(mesh);return mesh;
}
function ellipseRing(group,name,outerRx,outerRz,innerRx,innerRz,y,depth,material){
  const shape=new THREE.Shape();
  for(let i=0;i<=192;i++){
    const a=i/192*Math.PI*2,x=outerRx*Math.cos(a),z=outerRz*Math.sin(a);
    if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  shape.closePath();
  const hole=new THREE.Path();
  for(let i=192;i>=0;i--){
    const a=i/192*Math.PI*2,x=innerRx*Math.cos(a),z=innerRz*Math.sin(a);
    if(i===192)hole.moveTo(x,z);else hole.lineTo(x,z);
  }
  hole.closePath();shape.holes.push(hole);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:192});
  geometry.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.y=y;
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
}
function buildConcentricHypogeumWalls(group,mats){
  // Three standing elliptical masonry walls form the hypogeum's annular
  // circulation bands. These are vertical walls, not floor-ring decoration.
  // Each lift-aligned radial passage cuts through all three walls on both
  // sides of the arena; the axial service spine remains open at both ends.
  const rings=[
    {rx:35.2,rz:19.2,name:"outer"},
    {rx:30.0,rz:15.8,name:"middle"},
    {rx:24.8,rz:12.4,name:"inner"}
  ];
  const bottom=-5.08,top=-1.18,height=top-bottom,thickness=.62;
  const passageHalfWidth=1.32,steps=384;
  for(const [ringIndex,ring] of rings.entries()){
    const wall=new THREE.Group();
    wall.name="Hypogeum | "+ring.name+" concentric elliptical masonry wall";
    group.add(wall);
    const openings=[];
    for(const x of LIFT_XS){
      if(Math.abs(x)>=ring.rx)continue;
      const ratio=x/ring.rx;
      const z=ring.rz*Math.sqrt(1-ratio*ratio);
      openings.push([x,z,passageHalfWidth],[x,-z,passageHalfWidth]);
    }
    // The long-axis spine crosses each elliptical wall at its two ends;
    // its wider opening matches the four-metre service corridor.
    openings.push([ring.rx,0,2.12],[-ring.rx,0,2.12]);
    for(let i=0;i<steps;i++){
      const a0=i/steps*Math.PI*2,a1=(i+1)/steps*Math.PI*2;
      const p0=new THREE.Vector3(ring.rx*Math.cos(a0),0,ring.rz*Math.sin(a0));
      const p1=new THREE.Vector3(ring.rx*Math.cos(a1),0,ring.rz*Math.sin(a1));
      const mid=p0.clone().add(p1).multiplyScalar(.5);
      if(openings.some(([ox,oz,halfWidth])=>Math.hypot(mid.x-ox,mid.z-oz)<halfWidth))continue;
      const dx=p1.x-p0.x,dz=p1.z-p0.z,length=Math.hypot(dx,dz)+.045;
      const segment=new THREE.Mesh(new THREE.BoxGeometry(length,height,thickness),mats.tufa);
      segment.name="Hypogeum | "+ring.name+" elliptical wall voussoir course";
      segment.position.set(mid.x,(bottom+top)/2,mid.z);
      segment.rotation.y=-Math.atan2(dz,dx);
      segment.castShadow=true;segment.receiveShadow=true;wall.add(segment);
    }
    wall.userData={ellipse:[ring.rx,ring.rz],passageOpenings:openings.length,wallHeight:height};
  }
}
function barrelVault(group,name,cx,cz,length,halfWidth,springY,rise,thickness,material,axis="x"){
  const alongSteps=Math.max(12,Math.ceil(length/1.2)),arcSteps=28;
  const vertices=[],indices=[];
  for(let shell=0;shell<2;shell++){
    const w=halfWidth+(shell===0?0:thickness);
    const h=rise+(shell===0?0:thickness);
    for(let j=0;j<=alongSteps;j++){
      const along=-length/2+length*j/alongSteps;
      for(let i=0;i<=arcSteps;i++){
        const a=Math.PI*i/arcSteps;
        vertices.push(axis==="x"?cx+along:cx+w*Math.cos(a),springY+h*Math.sin(a),axis==="x"?cz+w*Math.cos(a):cz+along);
      }
    }
  }
  const stride=arcSteps+1,layer=(alongSteps+1)*stride;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let shell=0;shell<2;shell++){
    const base=shell*layer;
    for(let j=0;j<alongSteps;j++)for(let i=0;i<arcSteps;i++){
      const a=base+j*stride+i,b=a+stride;
      if(shell===0)quad(a,a+1,b+1,b);else quad(a,b,b+1,a+1);
    }
  }
  for(let j=0;j<alongSteps;j++){
    const a=j*stride,b=a+stride,c=layer+a,d=layer+b;
    quad(a,b,d,c);
    const e=a+arcSteps,f=b+arcSteps,g=c+arcSteps,h=d+arcSteps;
    quad(e,g,h,f);
  }
  for(const j of [0,alongSteps]){
    const base=j*stride,inner=layer+base;
    for(let i=0;i<arcSteps;i++)quad(base+i,base+i+1,inner+i+1,inner+i);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const shellMaterial=material.clone();shellMaterial.side=THREE.DoubleSide;
  const mesh=new THREE.Mesh(geometry,shellMaterial);mesh.name=name;
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
}
function buildDeck(parent,mats){
  const shape=new THREE.Shape();
  for(let i=0;i<=256;i++){
    const a=i/256*Math.PI*2,x=ARENA_RX*Math.cos(a),z=ARENA_RZ*Math.sin(a);
    if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  shape.closePath();
  for(const x of LIFT_XS){
    const half=1.72,hole=new THREE.Path();
    hole.moveTo(x-half,-half);hole.lineTo(x-half,half);
    hole.lineTo(x+half,half);hole.lineTo(x+half,-half);hole.closePath();
    shape.holes.push(hole);
  }
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:false,curveSegments:256});
  geometry.rotateX(-Math.PI/2);
  const deck=new THREE.Mesh(geometry,mats.wood);
  deck.name="Arena | rebuilt elliptical timber deck | eight lift openings";
  deck.position.y=1.56;deck.castShadow=true;deck.receiveShadow=true;parent.add(deck);
  deck.userData={arenaFootprint:[ARENA_RX,ARENA_RZ],walkingSurfaceY:1.80,liftOpenings:LIFT_XS.length};
  return deck;
}
function buildUnderstructure(parent,mats){
  const group=new THREE.Group();
  group.name="Arena substructure | integrated hypogeum and lift network";
  parent.add(group);
  const vaults=new THREE.Group();
  vaults.name="Hypogeum | barrel vaults";
  group.add(vaults);
  // The bearing collar sits directly below the arena edge and meets the inner
  // annular structure. It replaces the isolated oversized basement raft.
  ellipseRing(group,"Arena foundation | continuous elliptical bearing collar",
    45.5,29.5,39.8,23.8,-5.72,.82,mats.concrete);
  ellipseRing(group,"Hypogeum | perimeter service ambulatory floor",
    39.6,23.6,36.6,20.6,-5.18,.16,mats.pale);
  buildConcentricHypogeumWalls(group,mats);

  // The central service spine is the primary distribution route. Its side
  // walls stop at every lift bay and every lateral passage mouth; no beam or
  // wall crosses those openings.
  const floorY=-5.20,wallBottom=-5.10,springY=-2.65;
  box(group,"Hypogeum | central spine floor",0,floorY,0,76,.16,4.0,mats.concrete);
  const openings=LIFT_XS.map(x=>({x,half:1.92}));
  const segments=[];let cursor=-38;
  for(const opening of openings){
    const lo=opening.x-opening.half,hi=opening.x+opening.half;
    if(lo>cursor)segments.push([cursor,lo]);
    cursor=Math.max(cursor,hi);
  }
  if(cursor<38)segments.push([cursor,38]);
  for(const [lo,hi] of segments){
    for(const side of [-1,1]){
      box(group,"Hypogeum | central spine masonry cheek",
        (lo+hi)/2,(wallBottom+springY)/2,side*2.12,
        hi-lo,springY-wallBottom,.42,mats.tufa);
    }
    barrelVault(vaults,"Hypogeum | central spine barrel-vault bay",
      (lo+hi)/2,0,hi-lo,1.92,springY,1.10,.28,mats.concrete);
  }

  // Eight lift-aligned lateral routes branch from the spine and discharge into the
  // curved perimeter service ambulatory. Their lengths follow the ellipse,
  // rather than terminating at an arbitrary rectangular basement wall.
  for(const x of PASSAGE_XS){
    // Stop exactly at the inner edge of the annular service gallery so each
    // passage floor and its cheek walls physically discharge into that route.
    const galleryEdgeZ=20.6*Math.sqrt(Math.max(.12,1-(x/36.6)**2));
    // Continue each route through the annular service ring to the inner face
    // of the first radial cavea register. The radial-support builder leaves
    // a matching lower-register portal at this exact elliptical coordinate.
    const structuralEdgeZ=30*Math.sqrt(Math.max(.12,1-(x/46)**2));
    for(const side of [-1,1]){
      const start=side*1.69,end=side*structuralEdgeZ,length=Math.abs(end-start);
      const mid=(start+end)/2,width=1.92,wall=.24,height=springY-wallBottom;
      for(const dx of [-1,1]){
        box(group,"Hypogeum | lift-aligned lateral passage cheek wall",
          x+dx*(width/2+wall/2),(wallBottom+springY)/2,mid,
          wall,height,length,mats.tufa);
      }
      // The gallery threshold is kept explicit in the mesh hierarchy while
      // the floor and vault continue through it into the radial masonry bay.
      box(group,"Hypogeum | lateral passage floor",x,floorY,mid,width,.16,length,mats.pale);
      box(group,"Hypogeum | passage-to-gallery threshold",x,floorY+.10,side*(galleryEdgeZ+.10),width,.12,.34,mats.pale);
      barrelVault(vaults,"Hypogeum | continuous lateral passage barrel vault",
        x,mid,length,width/2,springY,1.08,.26,mats.concrete,"z");
    }
  }

  // Eight shafts align exactly with the eight deck apertures. Their masonry
  // wells rise to a stone bearing frame immediately below the timber deck;
  // the frame transfers load around each opening without closing the shaft.
  // The timber machinery
  // remains inside each clear shaft, not suspended above the passage network.
  for(let i=0;i<LIFT_XS.length;i++){
    const x=LIFT_XS[i],well=3.62,wall=.24,top=1.48;
    // The shaft is entered directly from the central spine on both sides.
    // Build the end walls as jambs + lintel around a full-height access portal;
    // never place a solid wall across the passage-to-lift connection.
    const doorWidth=1.92,doorTop=-1.45,shaftWidth=well-wall;
    const pierWidth=(shaftWidth-doorWidth)/2;
    for(const side of [-1,1]){
      // Four-sided access: the z-facing portals connect the radial
      // passages, while the x-facing portals connect the axial service spine.
      // Never place a continuous shaft wall across any of these four doors.
      for(const jambSide of [-1,1]){
        box(group,"Hypogeum lift "+(i+1)+" | north/south portal jamb",
          x+jambSide*(doorWidth/2+pierWidth/2),(wallBottom+doorTop)/2,
          side*(well/2-wall/2),pierWidth,doorTop-wallBottom,wall,mats.concrete);
      }
      box(group,"Hypogeum lift "+(i+1)+" | north/south portal lintel",
        x,(doorTop+top)/2,side*(well/2-wall/2),
        doorWidth,top-doorTop,wall,mats.concrete);
      for(const jambSide of [-1,1]){
        box(group,"Hypogeum lift "+(i+1)+" | east/west portal jamb",
          x+side*(well/2-wall/2),(wallBottom+doorTop)/2,
          jambSide*(doorWidth/2+pierWidth/2),wall,doorTop-wallBottom,pierWidth,mats.concrete);
      }
      box(group,"Hypogeum lift "+(i+1)+" | east/west portal lintel",
        x+side*(well/2-wall/2),(doorTop+top)/2,0,
        wall,top-doorTop,doorWidth,mats.concrete);
      // All four openings remain unobstructed and align with the axial spine
      // and the two radial passage mouths.
    }
    const frameY=1.39,frameThickness=.22,frameOuter=4.28,frameInner=3.44;
    const frameHalf=(frameOuter-frameInner)/2;
    const frameOffset=(frameOuter+frameInner)/4;
    for(const side of [-1,1]){
      box(group,"Hypogeum lift "+(i+1)+" | deck bearing frame long side",
        x,frameY,side*frameOffset,frameOuter,frameThickness,frameHalf,mats.pale);
      box(group,"Hypogeum lift "+(i+1)+" | deck bearing frame short side",
        x+side*frameOffset,frameY,0,frameHalf,frameThickness,frameInner,mats.pale);
    }
    const postOffset=2.08;
    for(const dx of [-postOffset,postOffset])for(const dz of [-postOffset,postOffset]){
      box(group,"Hypogeum lift "+(i+1)+" | timber gantry post",
        x+dx,-1.88,dz,.20,6.0,.20,mats.wood);
    }
    for(const y of [-4.82,1.22]){
      box(group,"Hypogeum lift "+(i+1)+" | timber head tie",
        x,y,0,4.45,.22,.22,mats.wood);
    }
    const axle=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,3.15,16),mats.wood);
    axle.name="Hypogeum lift "+(i+1)+" | winding axle";
    axle.position.set(x,.42,0);axle.rotation.z=Math.PI/2;axle.castShadow=true;group.add(axle);
    for(const dx of [-1.12,1.12]){
      const drum=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.22,20),mats.wood);
      drum.name="Hypogeum lift "+(i+1)+" | rope drum";
      drum.position.set(x+dx,.42,0);drum.rotation.z=Math.PI/2;drum.castShadow=true;group.add(drum);
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.75,8),mats.dark);
      rope.name="Hypogeum lift "+(i+1)+" | hoist rope";
      rope.position.set(x+dx,-.98,0);rope.castShadow=true;group.add(rope);
    }
    box(group,"Hypogeum lift "+(i+1)+" | timber cage platform",x,-2.25,0,2.5,.18,2.5,mats.wood);
    for(let slat=0;slat<7;slat++){
      box(group,"Hypogeum lift "+(i+1)+" | cage platform slat",
        x,-2.13,-.9+slat*.30,2.3,.06,.10,mats.pale);
    }
  }
  group.userData={liftCount:8,lateralPassageCount:16,centralSpine:true,integratedBearingCollar:true};
  return group;
}
function buildAmbulatory(parent,mats){
  const group=new THREE.Group();group.name="Arena | podium threshold and inner ambulatory";
  parent.add(group);
  const shape=new THREE.Shape();
  for(let i=0;i<=256;i++){
    const a=i/256*Math.PI*2,x=46*Math.cos(a),z=30*Math.sin(a);
    if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  shape.closePath();
  const hole=new THREE.Path();
  for(let i=256;i>=0;i--){
    const a=i/256*Math.PI*2,x=43*Math.cos(a),z=27*Math.sin(a);
    if(i===256)hole.moveTo(x,z);else hole.lineTo(x,z);
  }
  hole.closePath();shape.holes.push(hole);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:false,curveSegments:256});
  geometry.rotateX(-Math.PI/2);
  const floor=new THREE.Mesh(geometry,mats.concrete);
  floor.name="Arena | continuous inner annular ambulatory";
  floor.position.y=1.68;floor.castShadow=true;floor.receiveShadow=true;group.add(floor);
  // Four threshold connections are flush between the deck and ambulatory.
  const rise=.30,run=3,midRadius=44.5;
  const gates=[
    {x:-midRadius,z:0,w:3,d:4.2,rz:-Math.atan(rise/run)},
    {x:midRadius,z:0,w:3,d:4.2,rz:Math.atan(rise/run)},
    {x:0,z:-28.5,w:4.2,d:3,rx:Math.atan(rise/run)},
    {x:0,z:28.5,w:4.2,d:3,rx:-Math.atan(rise/run)}
  ];
  for(const [i,g] of gates.entries()){
    const ramp=new THREE.Mesh(new THREE.BoxGeometry(g.w,.22,g.d),mats.pale);
    ramp.name="Arena | axial threshold "+(i+1)+" | deck-to-ambulatory connection";
    ramp.position.set(g.x,1.95,g.z);ramp.rotation.set(g.rx||0,0,g.rz||0);
    ramp.castShadow=true;ramp.receiveShadow=true;group.add(ramp);
  }
  return group;
}
export function buildArenaSystem(parent,mats){
  const deck=buildDeck(parent,mats);
  const hypogeum=buildUnderstructure(parent,mats);
  const podium=buildAmbulatory(parent,mats);
  return {deck,hypogeum,podium};
}
