import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const viewport = document.querySelector("#viewport");
const status = document.querySelector("#model-status");
const loading = document.querySelector("#loading");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#24231f");
scene.fog = new THREE.Fog("#24231f", 260, 620);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1400);
camera.position.set(205, 155, 205);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.target.set(0, 18, 0);
controls.minDistance = 80;
controls.maxDistance = 520;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight(0xf4e7cf, 0x4c4030, 2.0));
const sun = new THREE.DirectionalLight(0xffe2b4, 3.1);
sun.position.set(-150, 230, 120);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb5c6e0, 0.75);
fill.position.set(140, 90, -160); scene.add(fill);

const architecture = new THREE.Group(); architecture.name = "Colosseum architecture";
const seating = new THREE.Group(); seating.name = "Cavea seating";
const structural = new THREE.Group(); structural.name = "Structural system";
scene.add(architecture, seating, structural);

const mats = {
  travertine: new THREE.MeshStandardMaterial({ color: 0xb89a6b, roughness: 0.88 }),
  pale: new THREE.MeshStandardMaterial({ color: 0xd0b68a, roughness: 0.82 }),
  tufa: new THREE.MeshStandardMaterial({ color: 0x766653, roughness: 0.96 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x655744, roughness: 0.94 }),
  brick: new THREE.MeshStandardMaterial({ color: 0x98583c, roughness: 0.94 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x30271d, roughness: 1 }),
  ground: new THREE.MeshStandardMaterial({ color: 0x625039, roughness: 1 })
};

const P = {
  outerRx: 99, outerRy: 83, arenaRx: 43, arenaRy: 27,
  bays: 80, facadeDepth: 4.2, facadeLevels: [0, 12, 24, 36],
  levelHeights: [12, 12, 12, 12.5],
  caveaRows: 48, seatStart: 12, seatEnd: 36, seatRadialSpan: 11.25,
  seatStartSoffit: 7.75, seatEndTop: 16.13, seatRows: 24,
  ringWall1Crown: 7.30, ringWall2Head: 17.21,
  ringWallSpacingExtra: 1.25
};

function ellipsePoint(rx, ry, a, y=0) {
  return new THREE.Vector3(rx * Math.cos(a), y, ry * Math.sin(a));
}
function addMesh(group, geometry, material, name, position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) mesh.position.copy(position);
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh); return mesh;
}
function box(group, name, x, y, z, sx, sy, sz, material) {
  const mesh = addMesh(group, new THREE.BoxGeometry(sx, sy, sz), material, name);
  mesh.position.set(x, y, z); return mesh;
}
function annularWall(group, name, rx, ry, thickness, z0, z1, material, segments=640) {
  const shape = new THREE.Shape();
  for (let i=0;i<=segments;i++) {
    const a = i/segments*Math.PI*2;
    const x=rx*Math.cos(a), z=ry*Math.sin(a);
    if (!i) shape.moveTo(x,z); else shape.lineTo(x,z);
  }
  const hole = new THREE.Path();
  for (let i=segments;i>=0;i--) {
    const a=i/segments*Math.PI*2;
    const x=(rx-thickness)*Math.cos(a), z=(ry-thickness)*Math.sin(a);
    if (i===segments) hole.moveTo(x,z); else hole.lineTo(x,z);
  }
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape,{depth:z1-z0,bevelEnabled:false,curveSegments:segments});
  geometry.rotateX(-Math.PI/2);
  const mesh=addMesh(group,geometry,material,name);
  mesh.position.y=z0;
  return mesh;
}
function makeArch(group, name, center, tangent, normal, width, rise, springY, depth, material, steps=24) {
  const verts=[], indices=[];
  const half=width/2;
  for (const d of [-depth/2,depth/2]) {
    for (const r of [0,1]) {
      const hw=half+r*0.48, h=rise+r*0.48;
      for(let i=0;i<=steps;i++){
        const a=Math.PI*i/steps, u=hw*Math.cos(a);
        const v=springY+h*Math.sin(a);
        verts.push(center.x+tangent.x*u+normal.x*d,v,center.z+tangent.z*u+normal.z*d);
      }
    }
  }
  const n=steps+1, layer=n*2;
  for(let side=0;side<2;side++){
    const base=side*layer;
    for(let i=0;i<steps;i++){
      const a=base+i,b=a+1,c=base+n+i+1,d=base+n+i;
      indices.push(a,b,c,a,c,d);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return addMesh(group,geometry,material,name);
}
function facade() {
  // Eighty structural bays around the elliptical perimeter; the lower three
  // registers are arcaded and the attic is a continuous masonry register.
  const rx=P.outerRx, ry=P.outerRy, count=P.bays;
  const bayWidth=2*Math.PI*Math.sqrt((rx*rx+ry*ry)/2)/count;
  for(let level=0;level<3;level++){
    const base=P.facadeLevels[level], height=P.levelHeights[level];
    for(let i=0;i<count;i++){
      const a=(i+.5)*Math.PI*2/count;
      const p=ellipsePoint(rx,ry,a);
      const tangent=new THREE.Vector3(-rx*Math.sin(a),0,ry*Math.cos(a)).normalize();
      const normal=new THREE.Vector3(Math.cos(a),0,Math.sin(a)).normalize();
      const pierW=Math.max(1.45,bayWidth*.19);
      const pierD=P.facadeDepth;
      for(const side of [-1,1]){
        const offset=side*(bayWidth*.31);
        const q=p.clone().addScaledVector(tangent,offset);
        box(architecture, `Facade L${level+1} bay ${i+1} pier`,q.x,base+height*.5,q.z,pierW,height,pierD,mats.travertine);
      }
      const archCenter=p.clone();
      makeArch(architecture,`Facade L${level+1} bay ${i+1} arch`,archCenter,tangent,normal,bayWidth*.64,height*.48,base+height*.42,pierD,mats.pale,18);
      box(architecture,`Facade L${level+1} continuous entablature`,p.x,base+height*.94,p.z,bayWidth,height*.12,pierD,mats.pale);
    }
  }
  // Attic massing and cornice bands.
  const atticY=36, atticH=12.5;
  annularWall(architecture,"Upper attic continuous wall",rx,ry,P.facadeDepth,atticY,atticY+atticH,mats.travertine,640);
  for(const y of [atticY,atticY+atticH]){
    const torus= new THREE.Mesh(new THREE.TorusGeometry(1,.35,8,320),mats.pale);
    torus.scale.set(rx,1,ry); torus.position.y=y; architecture.add(torus);
  }
}
function innerRings() {
  const ring1=[61,49], ring2=[72,60], ring3=[83,71];
  annularWall(structural,"Ring Wall 1",ring1[0],ring1[1],2.4,1.8,7.3,mats.tufa);
  annularWall(structural,"Ring Wall 2",ring2[0],ring2[1],2.6,1.8,17.21,mats.concrete);
  annularWall(structural,"Ring Wall 3",ring3[0],ring3[1],2.8,1.8,25.4,mats.tufa);
}
function cavea() {
  const rx=56, ry=44, rows=P.seatRows;
  const startTop=P.seatStartSoffit+.26;
  for(let i=0;i<rows;i++){
    const t=i/(rows-1);
    const top=startTop+(P.seatEndTop-startTop)*t;
    const innerRx=rx+i*.47, innerRy=ry+i*.36;
    const outerRx=innerRx+P.seatRadialSpan/rows, outerRy=innerRy+P.seatRadialSpan/rows*.78;
    const geometry=new THREE.RingGeometry(0.01,1,4);
    geometry.dispose();
    // Four quadrant tread strips are generated as curved trapezoid bands.
    for(let q=0;q<4;q++){
      const a0=q*Math.PI/2+.035, a1=(q+1)*Math.PI/2-.035;
      const shape=new THREE.Shape();
      shape.moveTo(innerRx*Math.cos(a0),innerRy*Math.sin(a0));
      shape.lineTo(outerRx*Math.cos(a0),outerRy*Math.sin(a0));
      shape.lineTo(outerRx*Math.cos(a1),outerRy*Math.sin(a1));
      shape.lineTo(innerRx*Math.cos(a1),innerRy*Math.sin(a1));
      shape.closePath();
      const mesh=addMesh(seating,new THREE.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:false}),i%5===0?mats.pale:mats.travertine,`Cavea row ${i+1} quadrant ${q+1}`);
      mesh.rotation.x=-Math.PI/2; mesh.position.y=top-.26;
    }
  }
}
function radialSupports() {
  // Six paired radial support walls are explicit and inspectable.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const x=Math.cos(a), z=Math.sin(a);
    for(const side of [-1,1]){
      const r0=48, r1=70, width=1.8;
      const cx=x*(r0+r1)/2-side*z*2.2, cz=z*(r0+r1)/2+side*x*2.2;
      const wall=box(structural,`Paired radial stair support ${i+1} / ${side}`,cx,10,cz,width,12,r1-r0,mats.tufa);
      wall.rotation.y=-a;
    }
  }
}
function site() {
  const ground=new THREE.Mesh(new THREE.CircleGeometry(180,160),mats.ground);
  ground.rotation.x=-Math.PI/2; ground.position.y=-.2; ground.receiveShadow=true; architecture.add(ground);
  facade(); innerRings(); cavea(); radialSupports();
  const arena=new THREE.Mesh(new THREE.CircleGeometry(27,96),mats.dark);
  arena.rotation.x=-Math.PI/2; arena.position.y=1.8; architecture.add(arena);
  const podium=new THREE.Mesh(new THREE.TorusGeometry(1,1.3,12,240),mats.pale);
  podium.scale.set(43,1,27); podium.rotation.x=Math.PI/2; podium.position.y=2; architecture.add(podium);
}
site();

const allMaterials=[];
scene.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];allMaterials.push(...ms);}});
const defaults=allMaterials.map(m=>m.wireframe);
document.querySelector("#toggle-wireframe").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active));
  allMaterials.forEach(m=>m.wireframe=active);
});
document.querySelector("#toggle-seating").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active)); seating.visible=active;
});
document.querySelector("#toggle-structure").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active)); structural.visible=active;
});
const initial={position:camera.position.clone(),target:controls.target.clone()};
document.querySelector("#reset-view").addEventListener("click",()=>{
  camera.position.copy(initial.position); controls.target.copy(initial.target); controls.update();
});
const full=document.querySelector("#fullscreen");
full.addEventListener("click",async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await viewport.requestFullscreen();}
  catch(error){status.textContent="Full-screen unavailable in this browser";}
});
document.addEventListener("fullscreenchange",()=>{full.textContent=document.fullscreenElement?"Exit full screen":"Full screen";resize();});
function resize(){
  const w=viewport.clientWidth,h=viewport.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
new ResizeObserver(resize).observe(viewport);resize();
loading.remove();
status.textContent="Initial Three.js geometry loaded · parity work in progress";
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}
animate();
