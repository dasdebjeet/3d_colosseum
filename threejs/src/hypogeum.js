import * as THREE from "three";

function addBox(group, name, x, y, z, sx, sy, sz, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addRod(group, name, start, end, radius, material, segments=10) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const delta = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), segments), material);
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addArch(group, name, center, tangent, normal, width, rise, springY, depth, material, steps=18) {
  const vertices = [], indices = [], half = width / 2;
  for (const d of [-depth / 2, depth / 2]) {
    for (const ring of [0, 1]) {
      const halfWidth = half + ring * .42, archRise = rise + ring * .42;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps, u = halfWidth * Math.cos(a);
        const y = springY + archRise * Math.sin(a);
        vertices.push(center.x + tangent.x * u + normal.x * d, y,
          center.z + tangent.z * u + normal.z * d);
      }
    }
  }
  const stride = steps + 1, layer = 2 * stride;
  const ix = (d, r, i) => d * layer + r * stride + i;
  for (let i = 0; i < steps; i++) {
    indices.push(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i),
      ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1),
      ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1),
      ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i));
  }
  indices.push(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0),
    ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addEllipseSlab(group, name, rx, rz, y, thickness, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, thickness, 128), material);
  mesh.name = name;
  mesh.scale.set(rx, 1, rz);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addEllipseRingFloor(group, name, outerRx, outerRz, innerRx, innerRz, y, material) {
  const shape = new THREE.Shape();
  for (let i=0;i<=160;i++) {
    const a=i/160*Math.PI*2, x=outerRx*Math.cos(a), z=outerRz*Math.sin(a);
    if (i===0) shape.moveTo(x,z); else shape.lineTo(x,z);
  }
  const hole = new THREE.Path();
  for (let i=160;i>=0;i--) {
    const a=i/160*Math.PI*2, x=innerRx*Math.cos(a), z=innerRz*Math.sin(a);
    if (i===160) hole.moveTo(x,z); else hole.lineTo(x,z);
  }
  shape.holes.push(hole);
  const geometry = new THREE.ShapeGeometry(shape,160);
  geometry.rotateX(-Math.PI/2);
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = name;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addBarrelVault(group, name, axis, centerX, centerZ, length, halfWidth, springY, rise, thickness, material) {
  const geometry = new THREE.BufferGeometry();
  const vertices = [], indices = [];
  const alongSteps = Math.max(8, Math.ceil(length / 1.25)), arcSteps = 32;
  for (let shell=0; shell<2; shell++) {
    const w = halfWidth + (shell===0 ? thickness : 0);
    const h = rise + (shell===0 ? thickness : 0);
    for (let j=0;j<=alongSteps;j++) {
      const along = -length/2 + length*j/alongSteps;
      for (let i=0;i<=arcSteps;i++) {
        const a=Math.PI*i/arcSteps;
        const cross=w*Math.cos(a), y=springY+h*Math.sin(a);
        const x=axis==="x" ? centerX+along : centerX+cross;
        const z=axis==="x" ? centerZ+cross : centerZ+along;
        vertices.push(x,y,z);
      }
    }
  }
  const stride=arcSteps+1, layer=(alongSteps+1)*stride;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let shell=0;shell<2;shell++){
    const base=shell*layer;
    for(let j=0;j<alongSteps;j++)for(let i=0;i<arcSteps;i++){
      const a=base+j*stride+i,b=a+stride;
      if(shell===0)quad(a,a+1,b+1,b); else quad(a,b,b+1,a+1);
    }
  }
  for(let j=0;j<alongSteps;j++){
    const a=j*stride,b=a+stride,c=layer+a,d=layer+b;
    quad(a,b,d,c);
    const e=a+arcSteps,f=b+arcSteps,g=c+arcSteps,h=d+arcSteps;
    quad(e,g,h,f);
  }
  for(const j of [0,alongSteps]){
    const base=j*stride, inner=layer+base;
    for(let i=0;i<arcSteps;i++)quad(base+i,base+i+1,inner+i+1,inner+i);
  }
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const shellMaterial=material.clone();shellMaterial.side=THREE.DoubleSide;
  const mesh=new THREE.Mesh(geometry,shellMaterial);
  mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  return mesh;
}

export function buildHypogeum(parent, mats) {
  const group = new THREE.Group();
  group.name = "Hypogeum | service spine, lateral passages and lift machinery";
  parent.add(group);

  const timber = mats.wood || mats.brick;
  const floorY = -5.22, wallBottom = -5.12, wallTop = -1.92;
  const wallHeight = wallTop - wallBottom;
  const passageWidth = 2.35;
  const passageSpringY = -3.98;
  const passageWallHeight = passageSpringY - wallBottom;
  const vaults = new THREE.Group();
  vaults.name = "Hypogeum | barrel vaults";
  group.add(vaults);

  // The underground footprint follows the arena's long elliptical plan rather
  // than a detached rectangular basement. Keep the masonry below the arena datum.
  addEllipseSlab(group, "Hypogeum | elliptical foundation raft", 39, 21.5, -5.62, .72, mats.concrete);
  addEllipseSlab(group, "Hypogeum | continuous service floor", 38.2, 20.7, -5.20, .16, mats.tufa);
  addEllipseRingFloor(group, "Hypogeum | curved perimeter service-route paving",
    37.0, 19.7, 33.8, 17.2, -5.105, mats.pale);

  // A continuous long-axis backstage spine links the lift bays. Its two cheek
  // walls are interrupted at each lift and lateral-passage junction.
  const passageStations = [-24,-16,-8,0,8,16,24];
  const liftXs = Array.from({length:8},(_,i)=>-28+i*8);
  // Open the spine cheeks at both the fourteen lateral passage mouths and
  // every lift bay. The former uninterrupted cheek-wall runs looked like
  // two long beams laid across the tops of the lift machinery in plan view.
  const spineOpenings = [
    ...passageStations.map(x => ({x, half: passageWidth/2 + .18})),
    ...liftXs.map(x => ({x, half: 1.80}))
  ].sort((a,b)=>a.x-b.x);
  const spineSegments = [];
  let spineCursor = -38;
  for (const opening of spineOpenings) {
    const gapStart = opening.x - opening.half;
    const gapEnd = opening.x + opening.half;
    if (gapStart > spineCursor) spineSegments.push([spineCursor,gapStart]);
    spineCursor = Math.max(spineCursor,gapEnd);
  }
  if (spineCursor < 38) spineSegments.push([spineCursor,38]);
  for (const [a,b] of spineSegments) {
    for (const side of [-1,1]) {
      addBox(group, "Hypogeum | axial service-spine cheek wall",
        (a+b)/2, wallBottom+passageWallHeight/2, side*2.05, b-a, passageWallHeight, .48, mats.tufa);
    }
  }
  addBox(group, "Hypogeum | axial service-spine paving", 0, floorY, 0, 75.5, .18, 3.25, mats.concrete);
  // Barrel vaults cover the axial spine in independent bays. Openings are
  // deliberately left at every lateral junction and every lift shaft.
  for (const [a,b] of spineSegments) {
    let pieces=[[a,b]];
    for (const liftX of liftXs) {
      pieces=pieces.flatMap(([lo,hi])=>{
        const cut0=liftX-1.62,cut1=liftX+1.62,out=[];
        if(cut0>lo)out.push([lo,Math.min(cut0,hi)]);
        if(cut1<hi)out.push([Math.max(cut1,lo),hi]);
        return out.filter(([x0,x1])=>x1-x0>.35);
      });
    }
    for(const [lo,hi] of pieces) addBarrelVault(vaults,
      "Hypogeum | axial spine barrel vault bay", "x", (lo+hi)/2, 0,
      hi-lo, 1.625, passageSpringY, 1.42, .30, mats.concrete);
  }

  // Fourteen lateral passages, seven to either side of the main service spine.
  // Their arched mouths open directly into the spine; the outer ends connect to
  // holding bays against the curved perimeter service route.
  for (const x of passageStations) {
    for (const side of [-1,1]) {
      const z0 = side*2.0, z1 = side*15.0, midZ = (z0+z1)/2;
      for (const dx of [-1,1]) {
        addBox(group, "Hypogeum | lateral passage cheek",
          x+dx*passageWidth/2, wallBottom+passageWallHeight/2, midZ,
          .48, passageWallHeight, Math.abs(z1-z0), mats.tufa);
      }
      addBox(group, "Hypogeum | lateral passage paving", x, floorY, midZ,
        passageWidth, .16, Math.abs(z1-z0), mats.pale);
      addArch(group, "Hypogeum | axial-spine lateral passage arch",
        {x,z:side*2.05}, {x:1,z:0}, {x:0,z:1},
        passageWidth, 1.12, -3.98, .62, mats.concrete);
      addArch(group, "Hypogeum | outer lateral passage arch",
        {x,z:side*15.0}, {x:1,z:0}, {x:0,z:1},
        passageWidth, 1.12, passageSpringY, .62, mats.concrete);
      addBarrelVault(vaults, "Hypogeum | lateral passage barrel vault",
        "z", x, side*8.5, 13.0, passageWidth/2, passageSpringY, 1.12, .28, mats.concrete);
      // Low holding bay at the outer end, with an open arched connection.
      addBox(group, "Hypogeum | lateral holding bay floor", x, floorY, side*17.0,
        5.6, .16, 3.2, mats.dark);
      for (const dx of [-3.0,3.0]) {
        addBox(group, "Hypogeum | holding bay return wall", x+dx,
          wallBottom+passageWallHeight/2, side*17.0, .45, passageWallHeight, 3.0, mats.tufa);
      }
    }
  }

  // Curved perimeter service route. Short tangent wall segments follow the
  // ellipse and leave openings at the lateral-passage discharge points.
  const perimeterStations = 96;
  for (let i=0;i<perimeterStations;i++) {
    const a=(i+.5)/perimeterStations*Math.PI*2;
    const x=36.2*Math.cos(a), z=18.7*Math.sin(a);
    const nearest = passageStations.some(px => Math.abs(px-x)<2.2) &&
      Math.abs(Math.abs(z)-15.0)<3.0;
    if (nearest) continue;
    const tangent = new THREE.Vector3(-36.2*Math.sin(a),0,18.7*Math.cos(a)).normalize();
    const length = Math.hypot(36.2*Math.sin(a),18.7*Math.cos(a))*Math.PI*2/perimeterStations;
    const segment = addBox(group, "Hypogeum | curved perimeter retaining wall",
      x, wallBottom+wallHeight/2, z, length+.12, wallHeight, .62, mats.tufa);
    segment.rotation.y = -Math.atan2(tangent.z,tangent.x);
  }
  // The curved perimeter circulation route remains open to the service bays.


  // Eight arena trapdoors already exist in the deck. Each shaft is centred
  // precisely below one opening; masonry sides stop at the arena underside.
  // Open faces are retained for cage travel and access from the service spine.
  for (let i=0;i<liftXs.length;i++) {
    const x=liftXs[i], shaftW=2.62, shaftDepth=2.62, shaftTop=1.48;
    for (const side of [-1,1]) {
      addBox(group, "Hypogeum lift "+(i+1)+" | shaft side masonry",
        x+side*(shaftW/2-.10), (wallBottom+shaftTop)/2, 0,
        .20, shaftTop-wallBottom, shaftDepth, mats.concrete);
      addBox(group, "Hypogeum lift "+(i+1)+" | shaft end masonry",
        x, (wallBottom+shaftTop)/2, side*(shaftDepth/2-.10),
        shaftW-.20, shaftTop-wallBottom, .20, mats.concrete);
    }
    // Stone guide cheeks and timber runners guide the cage without filling the shaft.
    for (const side of [-1,1]) {
      addBox(group, "Hypogeum lift "+(i+1)+" | stone guide cheek",
        x+side*1.05, -1.82, 0, .16, 6.5, .18, mats.pale);
      addBox(group, "Hypogeum lift "+(i+1)+" | timber cage runner",
        x+side*1.17, -1.78, 0, .10, 6.25, .10, timber);
    }
    // Four upright posts and two transverse head beams form a braced-by-joinery
    // timber gantry. No diagonal struts are added.
    for (const dx of [-1.48,1.48]) {
      for (const dz of [-1.48,1.48]) {
        addBox(group, "Hypogeum lift "+(i+1)+" | timber gantry upright",
          x+dx, -1.88, dz, .22, 6.40, .22, timber);
      }
    }
    for (const y of [-4.95,1.25]) {
      addBox(group, "Hypogeum lift "+(i+1)+" | timber gantry crossbeam",
        x, y, 0, 3.18, .22, 3.18, timber);
    }
    // Winding axle, twin rope drums and handwheel sit below the arena deck underside.
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,3.05,16), timber);
    axle.name = "Hypogeum lift "+(i+1)+" | winding axle";
    axle.position.set(x,.55,0); axle.rotation.z=Math.PI/2;
    axle.castShadow=true; group.add(axle);
    for (const dx of [-1.12,1.12]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,20), timber);
      drum.name = "Hypogeum lift "+(i+1)+" | rope drum";
      drum.position.set(x+dx,.55,0); drum.rotation.z=Math.PI/2;
      drum.castShadow=true; group.add(drum);
      addRod(group, "Hypogeum lift "+(i+1)+" | hemp hoist rope",
        [x+dx,.44,0],[x+dx,-2.05,0],.045,mats.dark,10);
    }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.62,.06,8,28), timber);
    wheel.name = "Hypogeum lift "+(i+1)+" | handwheel rim";
    wheel.position.set(x+1.92,.55,0); wheel.rotation.y=Math.PI/2;
    wheel.castShadow=true; group.add(wheel);
    addRod(group,"Hypogeum lift "+(i+1)+" | handwheel hub",
      [x+1.76,.55,0],[x+2.08,.55,0],.13,timber,12);
    for(let spoke=0;spoke<8;spoke++){
      const a=spoke*Math.PI/4;
      addRod(group,"Hypogeum lift "+(i+1)+" | handwheel spoke",
        [x+1.92,.55,0],
        [x+1.92,.55+Math.cos(a)*.58,Math.sin(a)*.58],
        .045,mats.pale,8);
    }

    // Open timber cage with a slatted platform and perimeter rails.
    addBox(group,"Hypogeum lift "+(i+1)+" | movable platform",
      x,-2.15,0,2.18,.20,2.18,timber);
    for(let slat=0;slat<7;slat++){
      addBox(group,"Hypogeum lift "+(i+1)+" | platform deck slat",
        x,-2.02,-.88+slat*.293,2.06,.07,.10,mats.pale);
    }
    for(const dx of [-.98,.98]){
      for(const dz of [-.98,.98]){
        addBox(group,"Hypogeum lift "+(i+1)+" | cage upright",
          x+dx,-.92,dz,.12,2.28,.12,timber);
      }
    }
    for(const y of [-1.95,-.12]){
      addBox(group,"Hypogeum lift "+(i+1)+" | cage side rail",
        x,y,0,2.02,.12,.12,mats.pale);
      addBox(group,"Hypogeum lift "+(i+1)+" | cage end rail",
        x,y,0,.12,.12,2.02,mats.pale);
    }
    addBox(group,"Hypogeum lift "+(i+1)+" | trapdoor stone curb",
      x,1.43,0,3.05,.16,3.05,mats.concrete);
  }

  // Service niches and tool recesses are kept on the outer retaining wall,
  // outside the clear width of the fourteen passages.
  for (const side of [-1,1]) {
    for (const x of [-30,-20,-10,10,20,30]) {
      addBox(group,"Hypogeum | service niche recess",x,-3.65,side*18.15,
        1.65,1.55,.12,mats.dark);
    }
  }

  return group;
}
