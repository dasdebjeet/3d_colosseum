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
function ellipticalWallArcGeometry(ring,bottom,top,thickness,startAngle,endAngle,steps){
  const positions=[],indices=[],half=thickness/2;
  for(let i=0;i<=steps;i++){
    const a=startAngle+(endAngle-startAngle)*i/steps,c=Math.cos(a),s=Math.sin(a);
    const nx=c/ring.rx,nz=s/ring.rz,norm=Math.hypot(nx,nz);
    const ox=nx/norm*half,oz=nz/norm*half,x=ring.rx*c,z=ring.rz*s;
    positions.push(x-ox,bottom,z-oz,x-ox,top,z-oz,x+ox,bottom,z+oz,x+ox,top,z+oz);
  }
  const v=(i,k)=>i*4+k,quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    quad(v(i,0),v(i,1),v(i+1,1),v(i+1,0));
    quad(v(i,2),v(i+1,2),v(i+1,3),v(i,3));
    quad(v(i,1),v(i,3),v(i+1,3),v(i+1,1));
    quad(v(i,0),v(i+1,0),v(i+1,2),v(i,2));
  }
  quad(v(0,0),v(0,2),v(0,3),v(0,1));
  quad(v(steps,0),v(steps,1),v(steps,3),v(steps,2));
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  return geometry;
}
function buildConcentricHypogeumWalls(group,mats){
  // Three smooth, continuous curved masonry walls define the annular
  // circulation bands. Their portal gaps are cut in angular space.
  const rings=[
    {rx:35.2,rz:19.2,name:"outer"},
    {rx:30.0,rz:15.8,name:"middle"},
    {rx:24.8,rz:12.4,name:"inner"}
  ];
  const bottom=-5.08,top=-1.18,height=top-bottom,thickness=.62;
  const passageHalfWidth=1.48,spineHalfWidth=2.42;
  for(const ring of rings){
    const wall=new THREE.Group();
    wall.name="Hypogeum | "+ring.name+" concentric elliptical masonry wall";
    group.add(wall);
    const openings=[];
    for(const x of LIFT_XS){
      if(Math.abs(x)>=ring.rx)continue;
      const z=ring.rz*Math.sqrt(1-(x/ring.rx)**2);
      openings.push([x,z,passageHalfWidth],[x,-z,passageHalfWidth]);
    }
    openings.push([ring.rx,0,spineHalfWidth],[-ring.rx,0,spineHalfWidth]);
    const blocked=[];
    for(const [x,z,halfWidth] of openings){
      const angle=Math.atan2(z/ring.rz,x/ring.rx);
      const tangentRadius=Math.hypot(ring.rx*Math.sin(angle),ring.rz*Math.cos(angle));
      const halfAngle=Math.asin(Math.min(.999,halfWidth/tangentRadius));
      let lo=angle-halfAngle,hi=angle+halfAngle;
      while(lo<0){blocked.push([0,hi],[lo+Math.PI*2,Math.PI*2]);lo=0;hi=0;break;}
      while(hi>Math.PI*2){blocked.push([lo,Math.PI*2],[0,hi-Math.PI*2]);lo=Math.PI*2;hi=Math.PI*2;break;}
      if(hi>lo)blocked.push([lo,hi]);
    }
    blocked.sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const interval of blocked){
      const last=merged[merged.length-1];
      if(last&&interval[0]<=last[1]+1e-5)last[1]=Math.max(last[1],interval[1]);
      else merged.push([...interval]);
    }
    const visible=[];let cursor=0;
    for(const [lo,hi] of merged){if(lo>cursor+1e-5)visible.push([cursor,lo]);cursor=Math.max(cursor,hi);}
    if(cursor<Math.PI*2-1e-5)visible.push([cursor,Math.PI*2]);
    for(const [lo,hi] of visible){
      const steps=Math.max(16,Math.ceil((hi-lo)*Math.max(ring.rx,ring.rz)/.45));
      const mesh=new THREE.Mesh(ellipticalWallArcGeometry(ring,bottom,top,thickness,lo,hi,steps),mats.tufa);
      mesh.name="Hypogeum | "+ring.name+" continuous curved masonry arc";
      mesh.castShadow=true;mesh.receiveShadow=true;wall.add(mesh);
    }
    wall.userData={ellipse:[ring.rx,ring.rz],passageOpenings:openings.length,
      wallHeight:height,construction:"continuous curved masonry with clear portal gaps"};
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
  // The arena's timber deck is covered by a thin, removable-looking layer of
  // pale Roman sand: warm ivory limestone tones with quiet sandy variation.
  // The eight hoist openings remain clear and aligned below.
  const sandGeometry=new THREE.ShapeGeometry(shape,256);
  sandGeometry.rotateX(-Math.PI/2);
  // Repeat the fine granular map at human scale across the broad arena ellipse.
  const sandMaterial=mats.sand.clone();
  sandMaterial.color.set(0xd8ccb2);
  sandMaterial.roughness=1.0;
  for(const key of ["map","bumpMap"]){
    if(sandMaterial[key]){
      sandMaterial[key]=sandMaterial[key].clone();
      sandMaterial[key].repeat.set(24,16);
      sandMaterial[key].needsUpdate=true;
    }
  }
  sandMaterial.bumpScale=Math.max(sandMaterial.bumpScale||0,0.018);
  const sandSurface=new THREE.Mesh(sandGeometry,sandMaterial);
  sandSurface.name="Arena | pale ivory-beige granular sand wearing surface | eight lift openings";
  sandSurface.position.y=1.805;
  // The arena is an open-air surface: no overhead structure should cast
  // long, coarse shadow-map patterns across the sand. Keep the sand softly
  // lit and let the surrounding podium retain its normal contact shadows.
  sandSurface.receiveShadow=false;
  parent.add(sandSurface);
  deck.userData={arenaFootprint:[ARENA_RX,ARENA_RZ],walkingSurfaceY:1.80,liftOpenings:LIFT_XS.length,
    finish:"timber sub-deck with a thin warm-ivory sand wearing surface"};
  return deck;
}
function buildUnderstructure(parent,mats){
  const group=new THREE.Group();
  group.name="Arena substructure | integrated hypogeum and lift network";
  parent.add(group);
  const vaults=new THREE.Group();
  vaults.name="Hypogeum | barrel vaults";
  group.add(vaults);
  // A distinct, slightly wider earth-bearing plinth sits beneath the
  // structural raft. Its exposed perimeter makes the two foundation layers
  // legible as separate elements in section/inspection views.
  const earthBaseShape=new THREE.Shape();
  for(let i=0;i<=256;i++){
    const a=i/256*Math.PI*2,x=49.0*Math.cos(a),z=33.0*Math.sin(a);
    if(i===0)earthBaseShape.moveTo(x,z);else earthBaseShape.lineTo(x,z);
  }
  earthBaseShape.closePath();
  const earthBaseGeometry=new THREE.ExtrudeGeometry(earthBaseShape,{
    depth:.52,bevelEnabled:false,curveSegments:256
  });
  earthBaseGeometry.rotateX(-Math.PI/2);
  const earthBaseMaterial=mats.ground.clone();
  earthBaseMaterial.color.multiplyScalar(.82);
  earthBaseMaterial.roughness=.96;
  const earthBase=new THREE.Mesh(earthBaseGeometry,earthBaseMaterial);
  earthBase.name="Arena foundation | separate compacted earth bearing base";
  earthBase.position.y=-7.38;
  earthBase.castShadow=true;earthBase.receiveShadow=true;
  group.add(earthBase);

  // The structural raft is a separate stone/concrete layer above the wider
  // compacted-earth bearing plinth, with a narrow shadow reveal between them.
  // It remains below all service floors and vaults, preserving open circulation.
  const foundationShape=new THREE.Shape();
  for(let i=0;i<=256;i++){
    const a=i/256*Math.PI*2,x=47.2*Math.cos(a),z=31.2*Math.sin(a);
    if(i===0)foundationShape.moveTo(x,z);else foundationShape.lineTo(x,z);
  }
  foundationShape.closePath();
  const foundationGeometry=new THREE.ExtrudeGeometry(foundationShape,{
    depth:1.05,bevelEnabled:false,curveSegments:256
  });
  foundationGeometry.rotateX(-Math.PI/2);
  const foundation=new THREE.Mesh(foundationGeometry,mats.concrete);
  foundation.name="Arena foundation | full solid elliptical substructure raft";
  foundation.position.y=-6.78;
  foundation.castShadow=true;foundation.receiveShadow=true;
  group.add(foundation);

  // The perimeter bearing collar above the raft meets the inner annular
  // structure and carries the arena edge continuously.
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
    // North/south portals connect to the radial passages.
    for(const side of [-1,1]){
      for(const jambSide of [-1,1]){
        box(group,"Hypogeum lift "+(i+1)+" | north/south portal jamb",
          x+jambSide*(doorWidth/2+pierWidth/2),(wallBottom+doorTop)/2,
          side*(well/2-wall/2),pierWidth,doorTop-wallBottom,wall,mats.concrete);
      }
      box(group,"Hypogeum lift "+(i+1)+" | north/south portal lintel",
        x,(doorTop+top)/2,side*(well/2-wall/2),doorWidth,top-doorTop,wall,mats.concrete);
    }
    // East/west portals connect to the central spine. Each side is built once.
    for(const side of [-1,1]){
      for(const jambSide of [-1,1]){
        box(group,"Hypogeum lift "+(i+1)+" | east/west portal jamb",
          x+side*(well/2-wall/2),(wallBottom+doorTop)/2,
          jambSide*(doorWidth/2+pierWidth/2),wall,doorTop-wallBottom,pierWidth,mats.concrete);
      }
      box(group,"Hypogeum lift "+(i+1)+" | east/west portal lintel",
        x+side*(well/2-wall/2),(doorTop+top)/2,0,wall,top-doorTop,doorWidth,mats.concrete);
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
        x+dx,-2.72,dz,.20,4.2,.20,mats.wood);
    }
    for(const y of [-4.82,-.62]){
      box(group,"Hypogeum lift "+(i+1)+" | timber head tie",
        x,y,0,4.45,.22,.22,mats.wood);
    }
    const axle=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,3.15,16),mats.wood);
    axle.name="Hypogeum lift "+(i+1)+" | winding axle";
    axle.position.set(x,-.12,0);axle.rotation.z=Math.PI/2;axle.castShadow=true;group.add(axle);
    for(const dx of [-1.12,1.12]){
      const drum=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.22,20),mats.wood);
      drum.name="Hypogeum lift "+(i+1)+" | rope drum";
      drum.position.set(x+dx,-.12,0);drum.rotation.z=Math.PI/2;drum.castShadow=true;group.add(drum);
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.75,8),mats.dark);
      rope.name="Hypogeum lift "+(i+1)+" | hoist rope";
      rope.position.set(x+dx,-1.48,0);rope.castShadow=true;group.add(rope);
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
