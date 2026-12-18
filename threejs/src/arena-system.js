import * as THREE from "three";

const ARENA_RX=43, ARENA_RZ=27;
const LIFT_XS=Array.from({length:8},(_,i)=>-28+i*8);
// One radial tunnel is centred on each lift shaft; the passage and shaft\n// share the same x-axis so the route enters the actual lift doorway.\nconst PASSAGE_XS=LIFT_XS;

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

  // The central service spine is the primary distribution route. Its side
  // walls stop at every lift bay and every lateral passage mouth; no beam or
  // wall crosses those openings.
  const floorY=-5.20,wallBottom=-5.10,springY=-2.65;
  box(group,"Hypogeum | central spine floor",0,floorY,0,76,.16,4.0,mats.concrete);
  const openings=[
    ...PASSAGE_XS.map(x=>({x,half:1.48})),
    ...LIFT_XS.map(x=>({x,half:1.92}))
  ].sort((a,b)=>a.x-b.x);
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

  // Fourteen lateral routes branch from the spine and discharge into the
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
      const start=side*2.0,end=side*structuralEdgeZ,length=Math.abs(end-start);
      const mid=(start+end)/2,width=2.72,height=springY-wallBottom;
      for(const dx of [-1,1]){
        box(group,"Hypogeum | lateral passage cheek wall",
          x+dx*(width/2+.18),(wallBottom+springY)/2,mid,
          .36,height,length,mats.tufa);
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
    const doorWidth=1.92,doorTop=-2.72,shaftWidth=well-wall;
    const pierWidth=(shaftWidth-doorWidth)/2;
    for(const side of [-1,1]){
      box(group,"Hypogeum lift "+(i+1)+" | shaft side wall",
        x+side*(well/2-wall/2),(wallBottom+top)/2,0,
        wall,top-wallBottom,well,mats.concrete);
      for(const jambSide of [-1,1]){
        box(group,"Hypogeum lift "+(i+1)+" | access portal jamb",
          x+jambSide*(doorWidth/2+pierWidth/2),(wallBottom+doorTop)/2,
          side*(well/2-wall/2),pierWidth,doorTop-wallBottom,wall,mats.concrete);
      }
      box(group,"Hypogeum lift "+(i+1)+" | access portal lintel",
        x,(doorTop+top)/2,side*(well/2-wall/2),
        doorWidth,top-doorTop,wall,mats.concrete);
      // Two leaves are hinged open against the shaft interior, leaving the
      // entire doorway clear for the passage and the lift cage.
      for(const hingeSide of [-1,1]){
        const leaf=new THREE.Mesh(new THREE.BoxGeometry(.94,2.18,.10),mats.wood);
        leaf.name="Hypogeum lift "+(i+1)+" | open access door leaf";
        leaf.position.set(x+hingeSide*(doorWidth/2-.04),doorTop-1.09,
          side*(well/2-wall/2-.48));
        leaf.rotation.y=side*hingeSide*Math.PI/2;
        leaf.castShadow=true;leaf.receiveShadow=true;group.add(leaf);
        const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.20,10),mats.dark);
        hinge.name="Hypogeum lift "+(i+1)+" | open door hinge";
        hinge.position.set(x+hingeSide*(doorWidth/2-.04),doorTop-1.09,
          side*(well/2-wall/2-.48));
        hinge.castShadow=true;group.add(hinge);
      }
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
