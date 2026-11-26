import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#a8cee0', 340, 1250);
const skyCanvas=document.createElement('canvas');skyCanvas.width=768;skyCanvas.height=384;
const skyCtx=skyCanvas.getContext('2d');
const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;
scene.background=new THREE.Color('#172238');
const DAY_LENGTH=160;
const skyFrames=[
  {p:0,top:'#101d35',upper:'#253651',horizon:'#53667c',lower:'#697282'},
  {p:.16,top:'#304765',upper:'#7a8290',horizon:'#e3a47d',lower:'#c9a17e'},
  {p:.24,top:'#4d789e',upper:'#a0c4dc',horizon:'#f4c49b',lower:'#dac0a0'},
  {p:.42,top:'#2774b4',upper:'#61a8dd',horizon:'#d2efff',lower:'#b9dced'},
  {p:.62,top:'#2774b4',upper:'#61a8dd',horizon:'#d2efff',lower:'#b9dced'},
  {p:.72,top:'#5a718e',upper:'#b88b81',horizon:'#f2a16f',lower:'#d6ad8e'},
  {p:.81,top:'#3d506d',upper:'#696c7b',horizon:'#b77b70',lower:'#93807b'},
  {p:.89,top:'#172238',upper:'#303b54',horizon:'#50505e',lower:'#71685f'},
  {p:1,top:'#172238',upper:'#303b54',horizon:'#50505e',lower:'#71685f'},
];
const skyStars=Array.from({length:150},()=>({x:Math.random()*768,y:Math.random()*175,r:.35+Math.random()*1.15,a:.3+Math.random()*.7}));
let skyLastPaint=-1;
function smoothstep(a,b,x){const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function dayState(minutes){
  const phase=(minutes/1440)%1,sunAltitude=Math.sin((phase-.25)*Math.PI*2);
  const daylight=smoothstep(-.19,.15,sunAltitude),golden=daylight*(1-smoothstep(.12,.82,Math.abs(sunAltitude)));
  return {phase,sunAltitude,daylight,golden,night:1-daylight};
}
function skyColor(key,phase) {
  let index=0;while(index<skyFrames.length-2&&skyFrames[index+1].p<phase)index++;
  const a=skyFrames[index],b=skyFrames[index+1],amount=THREE.MathUtils.clamp((phase-a.p)/(b.p-a.p),0,1);
  const color=new THREE.Color(a[key]).lerp(new THREE.Color(b[key]),amount);
  return `#${color.getHexString()}`;
}
function paintSky(time,phase,cloudiness,daylight,sunAltitude) {
  const gradient=skyCtx.createLinearGradient(0,0,0,384);
  gradient.addColorStop(0,skyColor('top',phase));gradient.addColorStop(.34,skyColor('upper',phase));
  gradient.addColorStop(.49,skyColor('horizon',phase));gradient.addColorStop(.61,skyColor('lower',phase));gradient.addColorStop(1,skyColor('lower',phase));
  skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,768,384);
  const nightAlpha=(1-daylight)*.82;
  skyCtx.fillStyle='#fff5dc';
  for(const star of skyStars){skyCtx.globalAlpha=nightAlpha*star.a;skyCtx.beginPath();skyCtx.arc(star.x,star.y,star.r,0,Math.PI*2);skyCtx.fill();}
  skyCtx.globalAlpha=1;
  if(sunAltitude>-.08&&phase>.16&&phase<.84) {
    const path=THREE.MathUtils.clamp((phase-.25)/.5,0,1),x=30+path*708,y=192-Math.max(-.02,sunAltitude)*145;
    const glow=skyCtx.createRadialGradient(x,y,3,x,y,45);glow.addColorStop(0,'rgba(255,232,187,.85)');glow.addColorStop(.22,'rgba(255,207,145,.38)');glow.addColorStop(1,'rgba(255,184,120,0)');
    skyCtx.fillStyle=glow;skyCtx.fillRect(x-48,y-48,96,96);skyCtx.beginPath();skyCtx.arc(x,y,9,0,Math.PI*2);skyCtx.fillStyle='#fff0c7';skyCtx.fill();
  } else if(sunAltitude<-.02) {
    const moonPhase=(phase+.5)%1,x=30+moonPhase*708,y=112+Math.sin(moonPhase*Math.PI*2)*25;
    skyCtx.beginPath();skyCtx.arc(x,y,7,0,Math.PI*2);skyCtx.fillStyle=`rgba(230,234,235,${nightAlpha})`;skyCtx.fill();
    skyCtx.beginPath();skyCtx.arc(x+3,y-2,6,0,Math.PI*2);skyCtx.fillStyle=skyColor('top',phase);skyCtx.fill();
  }
  for(let i=0;i<6;i++) {
    const speed=3.4+(i%4)*.75,x=((i*157+time*speed)%940)-86,y=48+(i%4)*18,w=100+(i%3)*30;
    const alpha=(.4+cloudiness*.18)*(i%3===0?1:.8),cloudTone=daylight<.08?'165,177,194':goldenTint(phase);
    for(let puff=0;puff<3;puff++) {
      const px=x+(puff-1)*w*.25,py=y+(puff===1?-4:4),r=w*(puff===1?.36:.3);
      const cloud=skyCtx.createRadialGradient(px,py,1,px,py,r);
      cloud.addColorStop(0,`rgba(${cloudTone},${alpha})`);cloud.addColorStop(.52,`rgba(${cloudTone},${alpha*.65})`);cloud.addColorStop(1,`rgba(${cloudTone},0)`);
      skyCtx.fillStyle=cloud;skyCtx.fillRect(px-r,py-r,2*r,2*r);
    }
  }
  skyTexture.needsUpdate=true;skyLastPaint=time;
}
function goldenTint(phase){return phase>.66&&phase<.82?'247,187,153':'235,239,238';}
const initialDay=dayState(660);paintSky(0,initialDay.phase,.11,initialDay.daylight,initialDay.sunAltitude);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 1.5, 1900);
// A slightly elevated three-quarter view reveals the city fabric around the oval.
camera.position.set(245, 360, 182);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.querySelector('#app').appendChild(renderer.domElement);
// A camera-centered UV dome keeps the procedural weather panorama live while orbiting.
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(1500,48,32),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
skyDome.frustumCulled=false;skyDome.renderOrder=-1;scene.add(skyDome);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 24, 0); controls.enableDamping = true; controls.dampingFactor = .055;
controls.minDistance = 78; controls.maxDistance = 560; controls.maxPolarAngle = Math.PI * .49;

const hemisphere=new THREE.HemisphereLight(0xe9eff4,0x6e5a48,1.05);scene.add(hemisphere);
const sun = new THREE.DirectionalLight(0xffdfbd, 2.15);
sun.position.set(-120, 180, 90); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -150; sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
sun.shadow.bias = -.0001;sun.shadow.normalBias=.025;sun.target.position.y=5.5;scene.add(sun);
const moonFill=new THREE.DirectionalLight(0x9bb7e4,0);moonFill.position.set(90,170,-120);scene.add(moonFill);
const clearSun=new THREE.Color('#fff0d8'),goldSun=new THREE.Color('#ff9c5c'),cloudySun=new THREE.Color('#bdcbd7');
const clearFog=new THREE.Color('#a8cee0'),dawnFog=new THREE.Color('#c49a80'),nightFog=new THREE.Color('#465064');

// Warm travertine with subtle, locally generated stone variation.
const texCanvas = document.createElement('canvas'); texCanvas.width = texCanvas.height = 512;
const ctx = texCanvas.getContext('2d');
ctx.fillStyle = '#b7a487'; ctx.fillRect(0, 0, 512, 512);
// Large, irregular ashlar blocks with softened mortar and age staining.
let masonryY=-18, row=0;
while(masonryY<530) {
  const rowH=30+Math.random()*17, offset=row%2?0:38;
  for(let x=-110+offset;x<620;) {
    const w=54+Math.random()*56, shade=Math.round(Math.random()*24-12), y=masonryY+Math.random()*2;
    const g=ctx.createLinearGradient(x,y,x+w,y+rowH);
    g.addColorStop(0,`rgb(${207+shade},${192+shade},${164+shade})`);
    g.addColorStop(.55,`rgb(${194+shade},${178+shade},${149+shade})`);
    g.addColorStop(1,`rgb(${174+shade},${157+shade},${130+shade})`);
    ctx.fillStyle=g;ctx.fillRect(x+1,y+1,w-2,rowH-2);
    ctx.fillStyle='rgba(72,58,43,.22)';ctx.fillRect(x,y,w,1.25);ctx.fillRect(x,y,1.1,rowH);
    ctx.fillStyle='rgba(255,238,207,.16)';ctx.fillRect(x+2,y+2,w-4,1);
    if(Math.random()<.28) {
      ctx.beginPath();ctx.moveTo(x+8+Math.random()*(w-16),y+5);
      ctx.lineTo(x+10+Math.random()*(w-20),y+rowH*.52);
      ctx.lineTo(x+5+Math.random()*(w-10),y+rowH-4);
      ctx.strokeStyle='rgba(93,69,48,.18)';ctx.lineWidth=.8;ctx.stroke();
    }
    x+=w;
  }
  masonryY+=rowH;row++;
}
// Fine mineral grain and soot-like mottling keep the stone from reading as clean tile.
for(let i=0;i<18000;i++) {
  const v=Math.random()<.52?48:255, alpha=.025+Math.random()*.08;
  ctx.fillStyle=`rgba(${v},${v===48?39:244},${v===48?27:224},${alpha})`;
  ctx.fillRect(Math.random()*512,Math.random()*512,.5+Math.random()*2,.5+Math.random()*2);
}
const stoneMap = new THREE.CanvasTexture(texCanvas); stoneMap.colorSpace = THREE.SRGBColorSpace;
stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping; stoneMap.repeat.set(2.4, 2.4);
const stone = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .06, color: 0xd7c4a5, roughness: .98 });
const facadeMats=[0xd7c4a5,0xc8b394,0xe0ceb0,0xcdbb9c].map(color=>new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.055,color,roughness:.98}));
const paleStone = new THREE.MeshStandardMaterial({ map:stoneMap,bumpMap:stoneMap,bumpScale:.045,color:0xe4d4b9,roughness:.96 });
const shadowStone = new THREE.MeshStandardMaterial({ map:stoneMap,bumpMap:stoneMap,bumpScale:.05,color:0x88745d,roughness:.98 });
const innerStone = new THREE.MeshStandardMaterial({ color: 0x74604d, roughness: 1 });
const grassCanvas=document.createElement('canvas');grassCanvas.width=grassCanvas.height=512;
const grassCtx=grassCanvas.getContext('2d');grassCtx.fillStyle='#84916a';grassCtx.fillRect(0,0,512,512);
for(let i=0;i<24000;i++) {
  const light=Math.random()<.54,alpha=.025+Math.random()*.12;
  grassCtx.fillStyle=light?`rgba(188,180,129,${alpha})`:`rgba(37,57,40,${alpha})`;
  grassCtx.beginPath();grassCtx.ellipse(Math.random()*512,Math.random()*512,.6+Math.random()*2.6,.35+Math.random()*1.5,Math.random()*Math.PI,0,Math.PI*2);grassCtx.fill();
}
const grassMap=new THREE.CanvasTexture(grassCanvas);grassMap.colorSpace=THREE.SRGBColorSpace;grassMap.wrapS=grassMap.wrapT=THREE.RepeatWrapping;grassMap.repeat.set(270,270);
const groundMat = new THREE.MeshStandardMaterial({ map:grassMap,color:0xd1d0b3,roughness:1 });

const root = new THREE.Group(); scene.add(root);
const RX = 86, RZ = 70, wallH = 58, levels = 4, count = 80;
// Aim the ruined south-east quadrant toward the initial viewing position.
const brokenCenter = Math.atan2(190, 150);
const brokenWidthAt = level => .50 + level*.04;
function brokenAngle(a,level) { return Math.abs(Math.atan2(Math.sin(a - brokenCenter), Math.cos(a - brokenCenter))) < brokenWidthAt(level); }
function ellipsoidPoint(a, rx, rz, offset=0) { return new THREE.Vector3(Math.cos(a)*(rx+offset), 0, Math.sin(a)*(rz+offset)); }
const unitBox=new THREE.BoxGeometry(1,1,1),boxBatches=new Map();
function addBox(parent, w,h,d, mat, x,y,z, rot=0) {
  // Structure is static: batch matching stone and timber blocks into instancing
  // groups to cut draw calls dramatically on integrated laptop GPUs.
  let byMaterial=boxBatches.get(parent);if(!byMaterial){byMaterial=new Map();boxBatches.set(parent,byMaterial);}
  let instances=byMaterial.get(mat);if(!instances){instances=[];byMaterial.set(mat,instances);}
  const transform=new THREE.Object3D();transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.y=rot;instances.push(transform);return transform;
}
function flushBoxBatches() {
  for(const [parent,byMaterial] of boxBatches) for(const [material,transforms] of byMaterial) {
    const mesh=new THREE.InstancedMesh(unitBox,material,transforms.length);
    transforms.forEach((transform,index)=>{transform.updateMatrix();mesh.setMatrixAt(index,transform.matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  boxBatches.clear();
}
const archBatches = new Map();
function archRing(_parent, cx, cy, cz, angle, radius, thickness, depth, mat, steps=10, radialPlane=false) {
  // A semicircular voussoir arch built as wedge stones around an open passage.
  for(let k=0;k<steps;k++) {
    const key=`${radius.toFixed(3)}:${thickness}:${depth}:${steps}:${k}`;
    let batch=archBatches.get(key);
    if(!batch) {
      const a0=Math.PI*k/steps, a1=Math.PI*(k+1)/steps, r0=radius, r1=radius+thickness;
      const shape=new THREE.Shape();
      shape.moveTo(Math.cos(a0)*r0,Math.sin(a0)*r0); shape.lineTo(Math.cos(a0)*r1,Math.sin(a0)*r1);
      shape.lineTo(Math.cos(a1)*r1,Math.sin(a1)*r1); shape.lineTo(Math.cos(a1)*r0,Math.sin(a1)*r0); shape.closePath();
      const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:2});
      geometry.translate(0,0,-depth/2);
      batch={geometry,material:mat,matrices:[]}; archBatches.set(key,batch);
    }
    const position=new THREE.Vector3(cx,cy,cz);
    const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),radialPlane?-angle:Math.PI/2-angle);
    batch.matrices.push(new THREE.Matrix4().compose(position,rotation,new THREE.Vector3(1,1,1)));
  }
}

// Low, continuous stone footing ties the elliptical shell to the plaza and its steps.
const footingShape=new THREE.Shape();footingShape.absellipse(0,0,RX+5,RZ+5,0,Math.PI*2,false,0);
const footingVoid=new THREE.Path();footingVoid.absellipse(0,0,44,35.8,0,Math.PI*2,true,0);footingShape.holes.push(footingVoid);
const footingGeo=new THREE.ExtrudeGeometry(footingShape,{depth:.56,bevelEnabled:false,curveSegments:128});footingGeo.rotateX(-Math.PI/2);
const footing=new THREE.Mesh(footingGeo,stone);footing.position.y=-.06;footing.castShadow=true;footing.receiveShadow=true;root.add(footing);
// Three broad, shallow courses read as a grounded Roman podium instead of a floating ring.
for(let i=0;i<3;i++) {
  const rx=RX+4-i*1.35, rz=RZ+4-i*1.35, mat=i%2?paleStone:stone;
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,128,1,true),mat);
  wall.scale.set(rx,.52,rz);wall.position.y=.26+i*.52;wall.castShadow=true;wall.receiveShadow=true;root.add(wall);
  const tread=new THREE.Mesh(new THREE.RingGeometry(1-1.35/rx,1,160),mat);
  tread.scale.set(rx,1,rz);tread.rotation.x=-Math.PI/2;tread.position.y=.52+i*.52+.018;tread.receiveShadow=true;root.add(tread);
}
// Arena floor with an actual opening over the exposed hypogeum.
const arenaShape=new THREE.Shape();arenaShape.absellipse(0,0,1,.78,0,Math.PI*2,false,0);
const arenaHole=new THREE.Path();arenaHole.moveTo(-.35,-.15);arenaHole.lineTo(-.35,.15);arenaHole.lineTo(.35,.15);arenaHole.lineTo(.35,-.15);arenaHole.closePath();arenaShape.holes.push(arenaHole);
const arena=new THREE.Mesh(new THREE.ShapeGeometry(arenaShape,96),new THREE.MeshStandardMaterial({color:0xbba783,roughness:1}));
arena.scale.set(38,29,1);arena.rotation.x=-Math.PI/2;arena.position.y=5.55;arena.receiveShadow=true;root.add(arena);
// Timber grates and the dark service corridors remain below the arena opening.
const timber=new THREE.MeshStandardMaterial({color:0x69513a,roughness:.94});
const hypogeumFloor=new THREE.Mesh(new THREE.PlaneGeometry(25.5,8.3),innerStone);
hypogeumFloor.rotation.x=-Math.PI/2;hypogeumFloor.position.set(0,3.62,0);hypogeumFloor.receiveShadow=true;root.add(hypogeumFloor);
for(let side of [-1,1]) addBox(root,26.5,1.85,.34,shadowStone,0,4.57,side*4.15);
for(let side of [-1,1]) addBox(root,.34,1.85,8.3,shadowStone,side*13.1,4.57,0);
for(let i=-5;i<=5;i++) addBox(root,25,.22,.32,timber,0,4.82,i*.74);
for(let i=-3;i<=3;i++) addBox(root,.32,.2,8.1,shadowStone,i*3.5,4.99,0);
// Low service partitions and four timber hoists make the hypogeum read as a
// working system of rooms and lifts rather than a dark, empty rectangular pit.
for(let bay=-3;bay<=3;bay++) {
  const x=bay*3.45;
  for(const side of [-1,1]) addBox(root,.28,.92,2.45,shadowStone,x,4.08,side*2.75);
  if(bay<3) addBox(root,.26,.7,1.1,shadowStone,x+1.65,3.97,0);
}
for(const x of [-9,-3,3,9]) {
  for(const dx of [-1,1]) for(const z of [-.85,.85]) addBox(root,.2,1.05,.2,timber,x+dx*1.15,4.17,z);
  addBox(root,2.5,.2,.2,timber,x,4.68,-.85);addBox(root,2.5,.2,.2,timber,x,4.68,.85);
  addBox(root,.2,.18,1.75,timber,x-1.15,4.68,0);addBox(root,.2,.18,1.75,timber,x+1.15,4.68,0);
  const axle=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.9,12),timber);axle.rotation.x=Math.PI/2;axle.position.set(x,4.86,0);root.add(axle);
  for(const z of [-.92,.92]) {const wheel=new THREE.Mesh(new THREE.TorusGeometry(.48,.09,8,18),timber);wheel.position.set(x,4.86,z);wheel.rotation.y=Math.PI/2;root.add(wheel);}
}
// A close inner arcade and a continuous rake of stone tiers form a connected cavea.
const innerWall={rx:45,rz:36.6,y:5.6,h:8.1,count:72};
for(let i=0;i<innerWall.count;i++) {
  const a=2*Math.PI*i/innerWall.count,p=ellipsoidPoint(a,innerWall.rx,innerWall.rz),bay=2*Math.PI*innerWall.rx/innerWall.count;
  const open=Math.min(bay*.57,3.25),archR=Math.min(open*.46,2.1),spring=innerWall.y+innerWall.h*.62,mat=facadeMats[i%facadeMats.length];
  addBox(root,bay-open,innerWall.h*.62,4.6,mat,p.x,innerWall.y+innerWall.h*.31,p.z,Math.PI/2-a);
  archRing(root,p.x,spring,p.z,a,archR,.65,4.6,stone,12);
  const crown=spring+archR+.65,spandrelH=innerWall.y+innerWall.h-.28-crown;
  if(spandrelH>.1)addBox(root,bay-.1,spandrelH,4.6,mat,p.x,crown+spandrelH/2,p.z,Math.PI/2-a);
}
const bowlStart=47,bowlEnd=82,bowlRows=18,bowlDepth=(bowlEnd-bowlStart)/bowlRows,bowlRise=.76,bowlY=6.35;
const bowlGalleries=[
  {rx:55,rz:44.8,y:8.65,h:5.2,count:64,depth:4.2,gap:.48,rows:[3,4]},
  {rx:65,rz:52.9,y:12.45,h:7,count:72,depth:4.2,gap:.48,rows:[8,9]},
];
const galleryRows=new Set(bowlGalleries.flatMap(g=>g.rows));
for(let gi=0;gi<bowlGalleries.length;gi++) {
  const gallery=bowlGalleries[gi],bay=2*Math.PI*gallery.rx/gallery.count,open=Math.min(bay*.56,3.25),radius=Math.min(open*.45,gallery.h*.25),spring=gallery.y+gallery.h*.58;
  for(let i=0;i<gallery.count;i++) {
    const a=2*Math.PI*i/gallery.count;
    if(Math.abs(Math.atan2(Math.sin(a-brokenCenter),Math.cos(a-brokenCenter)))<gallery.gap)continue;
    const p=ellipsoidPoint(a,gallery.rx,gallery.rz),mat=facadeMats[(i+gi*3)%facadeMats.length],pier=bay-open;
    addBox(root,pier,gallery.h*.58,gallery.depth,mat,p.x,gallery.y+gallery.h*.29,p.z,Math.PI/2-a);
    archRing(root,p.x,spring,p.z,a,radius,.68,gallery.depth,stone,12);
    const crown=spring+radius+.68,fillH=Math.max(.5,gallery.y+gallery.h-.3-crown);
    addBox(root,bay-.1,fillH,gallery.depth,mat,p.x,crown+fillH/2,p.z,Math.PI/2-a);
  }
  const start=brokenCenter+gallery.gap,length=2*Math.PI-2*gallery.gap;
  const course=new THREE.Curve();
  course.getPoint=(t,target=new THREE.Vector3())=>{const a=start+length*t;return target.set((gallery.rx+1)*Math.cos(a),gallery.y+gallery.h-.2,(gallery.rz+1)*Math.sin(a));};
  const band=new THREE.Mesh(new THREE.TubeGeometry(course,160,.24,6,false),paleStone);band.castShadow=true;root.add(band);
}
const bowlCut=.63,bowlStartTheta=-(brokenCenter+bowlCut),bowlArc=2*Math.PI-2*bowlCut;
const riserMaterial=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xb9a889,roughness:1,side:THREE.DoubleSide});
function ellipseRiser(rx,rz,y,height) {
  const segments=160,positions=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const a=brokenCenter+bowlCut+(2*Math.PI-2*bowlCut)*i/segments,x=Math.cos(a)*rx,z=Math.sin(a)*rz;
    positions.push(x,y,z,x,y+height,z);
    if(i<segments){const n=i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,riserMaterial);mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);
}
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const inner=bowlStart+row*bowlDepth,outer=inner+bowlDepth-.035,y=bowlY+row*bowlRise;
  const tread=new THREE.Mesh(new THREE.RingGeometry(inner/outer,1,160,1,bowlStartTheta,bowlArc),row%3===0?paleStone:stone);
  tread.scale.set(outer,outer*RZ/RX,1);tread.rotation.x=-Math.PI/2;tread.position.y=y;tread.receiveShadow=true;root.add(tread);
  ellipseRiser(outer,outer*RZ/RX,y,bowlRise-.035);
}
// Narrow radial stair runs interrupt the rings, matching the access aisles in the ruin.
const aisleGeo=new THREE.BoxGeometry(bowlDepth-.12,.14,1.25),aisleMat=new THREE.MeshStandardMaterial({map:stoneMap,color:0xb6a486,roughness:1});
const aisleCount=18,aisleInstances=new THREE.InstancedMesh(aisleGeo,aisleMat,bowlRows*aisleCount);
const aislePosition=new THREE.Vector3(),aisleRotation=new THREE.Quaternion(),aisleScale=new THREE.Vector3(1,1,1),aisleMatrix=new THREE.Matrix4();
let aisleIndex=0;
for(let lane=0;lane<aisleCount;lane++) {
  const a=lane*Math.PI*2/aisleCount;
  for(let row=0;row<bowlRows;row++) {
    if(galleryRows.has(row))continue;
    const r=bowlStart+(row+.5)*bowlDepth,y=bowlY+row*bowlRise+.055;
    aislePosition.set(Math.cos(a)*r,y,Math.sin(a)*r*RZ/RX);
    aisleRotation.setFromAxisAngle(new THREE.Vector3(0,1,0),-a);
    aisleMatrix.compose(aislePosition,aisleRotation,aisleScale);aisleInstances.setMatrixAt(aisleIndex++,aisleMatrix);
  }
}
aisleInstances.castShadow=true;aisleInstances.receiveShadow=true;root.add(aisleInstances);
// Individual worn limestone bench slabs sit on the continuous seating tiers.
// One instanced draw keeps thousands of seat divisions inexpensive to render.
const seatGeo=new THREE.BoxGeometry(.88,.18,1.62),seatMat=new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xcbb99b,roughness:1});
const seats=new THREE.InstancedMesh(seatGeo,seatMat,bowlRows*340),seatDummy=new THREE.Object3D();
let seatIndex=0;
for(let row=0;row<bowlRows;row++) {
  if(galleryRows.has(row))continue;
  const radius=bowlStart+(row+.5)*bowlDepth, y=bowlY+row*bowlRise+.125;
  const samples=Math.floor((2*Math.PI*radius*.76)/1.72);
  for(let sample=0;sample<samples;sample++) {
    const a=bowlStartTheta+bowlArc*(sample+.5)/samples;
    const aisleGap=Math.abs(Math.atan2(Math.sin(a*aisleCount),Math.cos(a*aisleCount)))*radius/aisleCount;
    if(aisleGap<1.15)continue;
    seatDummy.position.set(Math.cos(a)*(radius+bowlDepth*.58),y,Math.sin(a)*(radius+bowlDepth*.58)*RZ/RX);
    seatDummy.rotation.set(0,-a,0);seatDummy.updateMatrix();seats.setMatrixAt(seatIndex,seatDummy.matrix);
    const wear=.88+Math.random()*.18;seats.setColorAt(seatIndex,new THREE.Color(wear,wear*.98,wear*.94));seatIndex++;
  }
}
seats.count=seatIndex;seats.instanceMatrix.needsUpdate=true;if(seats.instanceColor)seats.instanceColor.needsUpdate=true;seats.receiveShadow=true;root.add(seats);

// Repeated radial vaults join the concentric gallery rings without closing their passages.
const radialBays=[
  {start:47.3,end:53,spring:8.4,top:13.7},
  {start:57,end:63,spring:14.2,top:19.25},
  {start:68,end:74.6,spring:14.4,top:19.55},
  {start:75.4,end:82.2,spring:14.4,top:19.55},
];
const radialCount=48,radialDepth=2.0,radialPier=1.42;
for(let bayIndex=0;bayIndex<radialBays.length;bayIndex++) {
  const bay=radialBays[bayIndex],span=bay.end-bay.start,archR=(span-radialPier)/2,archTop=bay.spring+archR+.58,fillH=Math.max(.45,bay.top-archTop);
  for(let i=0;i<radialCount;i++) {
    const a=i*Math.PI*2/radialCount,mat=facadeMats[(i+bayIndex*2)%facadeMats.length],left=ellipsoidPoint(a,bay.start+radialPier/2,(RZ/RX)*(bay.start+radialPier/2)),right=ellipsoidPoint(a,bay.end-radialPier/2,(RZ/RX)*(bay.end-radialPier/2));
    const pierH=bay.spring-5.5;
    addBox(root,radialPier,pierH,radialDepth,mat,left.x,5.5+pierH/2,left.z,-a);
    addBox(root,radialPier,pierH,radialDepth,mat,right.x,5.5+pierH/2,right.z,-a);
    const mid=(bay.start+bay.end)/2,p=ellipsoidPoint(a,mid,(RZ/RX)*mid);
    archRing(root,p.x,bay.spring,p.z,a,archR,.58,radialDepth+.04,paleStone,12,true);
    addBox(root,span,fillH,radialDepth,mat,p.x,archTop+fillH/2,p.z,-a);
  }
}

// The four-storey perimeter arcade: columns, shadowed arch openings, and continuous entablatures.
const levelHeights=[12.5,12.5,12.5,11];
let yBase=1.5;
for(let lev=0;lev<levels;lev++) {
  // The outside wall stays nearly vertical; upper arcades have only a slight setback.
  const h=levelHeights[lev], rx=RX-lev*.55, rz=RZ-lev*.45;
  const bayW=2*Math.PI*rx/count, openingW=bayW*.70, archR=Math.min(openingW*.47,h*.28);
  // Continuous shadowed inner arcade gives the shell real depth.
  for(let i=0;i<count;i++) {
    const a=2*Math.PI*i/count; if(brokenAngle(a,lev)) continue;
    const p=ellipsoidPoint(a,rx,rz);
    const facade=facadeMats[(i*7+lev*3)%facadeMats.length];
    if(lev<3) {
      const springY=yBase+h*.60;
      const pierW=Math.max(1.35,bayW-openingW);
      addBox(root,pierW,h*.60,5,facade,p.x,yBase+h*.30,p.z,Math.PI/2-a);
      archRing(root,p.x,springY,p.z,a,archR,.82,5,stone,10);
      const pilaster=new THREE.Mesh(new THREE.CylinderGeometry(.32,.4,h*.54,16,1),paleStone);
      pilaster.position.set(p.x+Math.cos(a)*2.72,yBase+h*.29,p.z+Math.sin(a)*2.72);
      pilaster.castShadow=true;pilaster.receiveShadow=true;root.add(pilaster);
      const columnX=p.x+Math.cos(a)*2.72,columnZ=p.z+Math.sin(a)*2.72;
      const base=new THREE.Mesh(new THREE.CylinderGeometry(.48,.52,.28,16),paleStone);
      base.position.set(columnX,yBase+.16,columnZ);base.castShadow=true;root.add(base);
      const capital=new THREE.Mesh(new THREE.CylinderGeometry(.39,.48,.28,16),paleStone);
      capital.position.set(columnX,springY-.18,columnZ);capital.castShadow=true;root.add(capital);
      addBox(root,.92,.26,.92,paleStone,columnX,springY-.36,columnZ,Math.PI/2-a);
      addBox(root,pierW*1.3,.85,5.8,paleStone,p.x,springY+.4,p.z,Math.PI/2-a);
      // Masonry above each arch closes the spandrel up to the next floor course.
      const spandrelBottom=springY+archR+.82;
      const spandrelHeight=Math.max(.5,yBase+h-.45-spandrelBottom);
      addBox(root,bayW-.12,spandrelHeight,5,facade,p.x,spandrelBottom+spandrelHeight/2,p.z,Math.PI/2-a);
    } else {
      // The fourth storey is an attic wall with small rectangular windows.
      addBox(root,bayW-.08,h-.55,5,facade,p.x,yBase+h/2,p.z,Math.PI/2-a);
      const wx=p.x+Math.cos(a)*2.56, wz=p.z+Math.sin(a)*2.56;
      const windowY=yBase+h*.52,windowWidth=.78,windowHeight=1.32;
      addBox(root,windowWidth,windowHeight,.12,innerStone,wx,windowY,wz,Math.PI/2-a);
      for(const side of [-1,1])addBox(root,.14,windowHeight+.24,.2,paleStone,wx-Math.sin(a)*side*(windowWidth/2+.07),windowY,wz+Math.cos(a)*side*(windowWidth/2+.07),Math.PI/2-a);
      addBox(root,windowWidth+.28,.14,.2,paleStone,wx,windowY+windowHeight/2+.07,wz,Math.PI/2-a);
      addBox(root,windowWidth+.34,.18,.28,paleStone,wx,windowY-windowHeight/2-.08,wz,Math.PI/2-a);
    }
  }
  // Belt courses stop at the collapsed end instead of drawing a stripe across the gap.
  const gapWidth=brokenWidthAt(lev),arcStart=brokenCenter+gapWidth,arcLength=Math.PI*2-2*gapWidth;
  const course=new THREE.Curve();
  course.getPoint=(t,target=new THREE.Vector3())=>{
    const a=arcStart+arcLength*t;
    return target.set((rx+1.1)*Math.cos(a),yBase+h-.25,(rz+1.1)*Math.sin(a));
  };
  const ring=new THREE.Mesh(new THREE.TubeGeometry(course,144,.26,6,false),lev===3?paleStone:stone);
  ring.castShadow=true;root.add(ring);
  yBase+=h;
}
// The inner arcade supports the stone seating bowl; this keeps the cutaway readable.
// Repeated voussoirs share geometry and render as instances for smooth interaction.
for(const batch of archBatches.values()) {
  const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
  batch.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
  mesh.castShadow=true; mesh.receiveShadow=true; root.add(mesh);
}
// Broken end: expose the interior and leave irregular stumps at either edge.
for (const side of [-1,1]) {
  for (let tier=0;tier<4;tier++) {
    const a=brokenCenter+side*(brokenWidthAt(tier)+.025);
    const p=ellipsoidPoint(a,RX-tier*.55,RZ-tier*.45);
    const levelBase=1.5+levelHeights.slice(0,tier).reduce((sum,value)=>sum+value,0);
    const h=5.5+Math.random()*3;
    const remnant=addBox(root,2.2+Math.random()*1.2,h,5.2,stone,p.x,levelBase+h/2,p.z,Math.PI/2-a);
    remnant.rotation.z=side*(.05+Math.random()*.1);
  }
}
flushBoxBatches();
// Fallen travertine blocks gather below the opening, without joining into a false wall.
for(let i=0;i<48;i++) {
  const a=brokenCenter+(Math.random()-.5)*brokenWidthAt(3)*1.5, r=RX+8+Math.random()*8, p=ellipsoidPoint(a,r,(RZ/RX)*r);
  const b=new THREE.Mesh(new THREE.DodecahedronGeometry(.9+Math.random()*.6,0),Math.random()<.6?stone:paleStone);
  b.scale.set(.75+Math.random(),.45+Math.random()*.75,.7+Math.random());
  b.position.set(p.x,.45+Math.random()*.5,p.z);b.rotation.set(Math.random()*.4,Math.random()*Math.PI,Math.random()*.3);b.castShadow=true;b.receiveShadow=true;root.add(b);
}

// Surrounding archaeological ground, paving, low walls, and cypress silhouettes.
const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.34;ground.receiveShadow=true;scene.add(ground);
const pavingCanvas=document.createElement('canvas');pavingCanvas.width=pavingCanvas.height=256;
const paveCtx=pavingCanvas.getContext('2d');paveCtx.fillStyle='#a7a296';paveCtx.fillRect(0,0,256,256);
for(let y=0;y<256;y+=32) for(let x=0;x<256;x+=48) {
  const px=x+(y%64?0:24),tone=Math.round(Math.random()*16-8);
  paveCtx.fillStyle=`rgb(${166+tone},${161+tone},${148+tone})`;paveCtx.fillRect(px+1,y+1,46,30);
  paveCtx.strokeStyle='rgba(67,63,56,.36)';paveCtx.lineWidth=1;paveCtx.strokeRect(px+.5,y+.5,47,31);
}
const pavingMap=new THREE.CanvasTexture(pavingCanvas);pavingMap.colorSpace=THREE.SRGBColorSpace;pavingMap.wrapS=pavingMap.wrapT=THREE.RepeatWrapping;pavingMap.repeat.set(44,44);
const plazaMat=new THREE.MeshStandardMaterial({map:pavingMap,color:0xd0c8b7,roughness:1});
const sidewalkMap=pavingMap.clone();sidewalkMap.repeat.set(28,1.4);sidewalkMap.needsUpdate=true;
const sidewalkMat=new THREE.MeshStandardMaterial({map:sidewalkMap,color:0xd0c8b7,roughness:1});
const plaza=new THREE.Mesh(new THREE.CylinderGeometry(98,98,.3,128),plazaMat);plaza.scale.set(1,1,RZ/RX);plaza.position.y=-.15;plaza.receiveShadow=true;scene.add(plaza);
const walkShape=new THREE.Shape();walkShape.absellipse(0,0,145,145,0,Math.PI*2,false,0);
const walkHole=new THREE.Path();walkHole.absellipse(0,0,128,128,0,Math.PI*2,true,0);walkShape.holes.push(walkHole);
const parkWalk=new THREE.Mesh(new THREE.ExtrudeGeometry(walkShape,{depth:.18,bevelEnabled:false,curveSegments:160}),plazaMat);parkWalk.scale.set(1,RZ/RX,1);parkWalk.rotation.x=-Math.PI/2;parkWalk.position.y=-.34;parkWalk.receiveShadow=true;scene.add(parkWalk);
// A quiet Roman access road loops around the park beyond the pedestrian paths.
const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=asphaltCanvas.height=256;
const asphaltCtx=asphaltCanvas.getContext('2d');asphaltCtx.fillStyle='#494844';asphaltCtx.fillRect(0,0,256,256);
for(let i=0;i<13000;i++){const v=74+Math.random()*48;asphaltCtx.fillStyle=`rgba(${v},${v},${v-3},${.025+Math.random()*.075})`;asphaltCtx.fillRect(Math.random()*256,Math.random()*256,.7+Math.random()*2,.7+Math.random()*2);}
const asphaltMap=new THREE.CanvasTexture(asphaltCanvas);asphaltMap.colorSpace=THREE.SRGBColorSpace;asphaltMap.wrapS=asphaltMap.wrapT=THREE.RepeatWrapping;asphaltMap.repeat.set(24,3);
const roadMat=new THREE.MeshStandardMaterial({map:asphaltMap,color:0xb6b4ae,roughness:1});
// A locally painted facade atlas and clay roof atlas give the distant Roman
// city believable windows and roof grain without external image assets.
const cityCanvas=document.createElement('canvas');cityCanvas.width=cityCanvas.height=512;
const cityCtx=cityCanvas.getContext('2d');cityCtx.fillStyle='#c7b295';cityCtx.fillRect(0,0,512,512);
for(let i=0;i<9500;i++){const v=Math.random()<.5?75:255;cityCtx.fillStyle=`rgba(${v},${v===75?58:242},${v===75?42:222},${.025+Math.random()*.07})`;cityCtx.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*3,1+Math.random()*3);}
for(let floor=0;floor<4;floor++) {
  const y=62+floor*111;cityCtx.fillStyle='rgba(103,77,56,.32)';cityCtx.fillRect(0,y+47,512,5);
  for(let col=0;col<5;col++) {
    const x=25+col*98+Math.random()*5,w=43+Math.random()*7,h=56+Math.random()*8;
    cityCtx.fillStyle='rgba(92,65,47,.5)';cityCtx.fillRect(x-4,y-4,w+8,h+8);
    const glass=cityCtx.createLinearGradient(x,y,x+w,y+h);glass.addColorStop(0,'#4d5a5a');glass.addColorStop(.55,'#303c3d');glass.addColorStop(1,'#685d4c');
    cityCtx.fillStyle=glass;cityCtx.fillRect(x,y,w,h);cityCtx.fillStyle='#e2d3b8';cityCtx.fillRect(x+w*.46,y,w*.08,h);cityCtx.fillRect(x,y+h*.57,w,4);
    if((floor+col)%3!==0){cityCtx.fillStyle='#805b42';cityCtx.fillRect(x-7,y+6,6,h-4);cityCtx.fillRect(x+w+1,y+6,6,h-4);}
  }
}
for(const y of [55,166,277,388,499]){cityCtx.fillStyle='rgba(237,220,191,.55)';cityCtx.fillRect(0,y,512,7);}
const cityMap=new THREE.CanvasTexture(cityCanvas);cityMap.colorSpace=THREE.SRGBColorSpace;cityMap.wrapS=cityMap.wrapT=THREE.RepeatWrapping;
const cityWallMat=new THREE.MeshStandardMaterial({map:cityMap,color:0xffffff,roughness:.98});
const roofCanvas=document.createElement('canvas');roofCanvas.width=roofCanvas.height=256;
const roofCtx=roofCanvas.getContext('2d');roofCtx.fillStyle='#9d563c';roofCtx.fillRect(0,0,256,256);
for(let row=0;row<16;row++)for(let col=0;col<12;col++){
  const x=col*22+(row%2)*11,y=row*16,tone=Math.floor(Math.random()*25-12);
  roofCtx.fillStyle=`rgb(${163+tone},${88+tone*.55},${60+tone*.4})`;roofCtx.fillRect(x+1,y+1,20,14);
  roofCtx.strokeStyle='rgba(81,48,36,.45)';roofCtx.lineWidth=1;roofCtx.beginPath();roofCtx.moveTo(x+2,y+14);roofCtx.lineTo(x+2,y+4);roofCtx.lineTo(x+11,y+2);roofCtx.lineTo(x+20,y+4);roofCtx.lineTo(x+20,y+14);roofCtx.stroke();
}
const roofMap=new THREE.CanvasTexture(roofCanvas);roofMap.colorSpace=THREE.SRGBColorSpace;roofMap.wrapS=roofMap.wrapT=THREE.RepeatWrapping;
const cityRoofMat=new THREE.MeshStandardMaterial({map:roofMap,color:0xffffff,roughness:.92}),cityBaseMat=new THREE.MeshStandardMaterial({color:0x9d9483,roughness:1});
const roadShape=new THREE.Shape();roadShape.absellipse(0,0,126,126,0,Math.PI*2,false,0);
const roadHole=new THREE.Path();roadHole.absellipse(0,0,100,100,0,Math.PI*2,true,0);roadShape.holes.push(roadHole);
const road=new THREE.Mesh(new THREE.ExtrudeGeometry(roadShape,{depth:.16,bevelEnabled:false,curveSegments:192}),roadMat);road.scale.set(1,RZ/RX,1);road.rotation.x=-Math.PI/2;road.position.y=-.34;road.receiveShadow=true;scene.add(road);
const laneMat=new THREE.MeshStandardMaterial({color:0xd5d0c4,roughness:.9});
const ellipseCurveAt=radius=>{const curve=new THREE.Curve();curve.getPoint=(t,target=new THREE.Vector3())=>{const a=t*Math.PI*2;return target.set(Math.cos(a)*radius,0,Math.sin(a)*radius*RZ/RX);};return curve;};
const loopDashGeo=new THREE.BoxGeometry(.14,.04,5.5),loopDashes=new THREE.InstancedMesh(loopDashGeo,laneMat,240),loopDummy=new THREE.Object3D();let loopDashIndex=0;
for(const r of [106.25,119.75])for(let i=0;i<240;i+=5){
  const a=i*Math.PI*2/240,p=ellipsoidPoint(a,r,(RZ/RX)*r);loopDummy.position.set(p.x,-.145,p.z);loopDummy.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a)*(RZ/RX));loopDummy.updateMatrix();loopDashes.setMatrixAt(loopDashIndex++,loopDummy.matrix);
}
loopDashes.count=loopDashIndex;loopDashes.instanceMatrix.needsUpdate=true;scene.add(loopDashes);
for(const r of [100.7,112.35,113.65,125.3]){const stripe=new THREE.Mesh(new THREE.RingGeometry(r-.075,r+.075,256),laneMat);stripe.scale.set(1,RZ/RX,1);stripe.rotation.x=-Math.PI/2;stripe.position.y=-.145;scene.add(stripe);}
// Small cars follow the loop at a slow city pace, visible as the day changes.
const traffic=[],headlampMats=[];
const carPaints=[0x777c78,0x9a8064,0x5e676d,0x8a5040,0xaaa496].map(color=>new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.12}));
const windowMat=new THREE.MeshStandardMaterial({color:0x303a3d,roughness:.34,metalness:.12}),tireMat=new THREE.MeshStandardMaterial({color:0x252624,roughness:.94});
const wheelGeo=new THREE.CylinderGeometry(.34,.34,.22,12);wheelGeo.rotateZ(Math.PI/2);
for(let i=0;i<5;i++) {
  const car=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(1.9,.62,4.05),carPaints[i]);body.position.y=.68;body.castShadow=true;car.add(body);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.62,.67,1.85),carPaints[i]);cabin.position.set(0,1.26,-.08);cabin.castShadow=true;car.add(cabin);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(1.5,.48,1.72),windowMat);glass.position.set(0,1.3,-.08);car.add(glass);
  for(const x of [-.96,.96])for(const z of [-1.25,1.25]){const wheel=new THREE.Mesh(wheelGeo,tireMat);wheel.position.set(x,.36,z);car.add(wheel);}
  const lampMat=new THREE.MeshStandardMaterial({color:0xf9e6bb,emissive:0xffc874,emissiveIntensity:0,roughness:.45});
  for(const x of [-.58,.58]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.28,.13,.05),lampMat);lamp.position.set(x,.72,2.04);car.add(lamp);}
  car.position.y=-.20;scene.add(car);headlampMats.push(lampMat);
  traffic.push({node:car,angle:i*Math.PI*2/5,speed:(i%2?-.0085:.0085)+i*.00018,radius:i%2?120.1:106.1,ratio:RZ/RX});
}
const radialWalkGeo=new THREE.BoxGeometry(50,.12,4.1);
for(const a of [.18,2.22,5.1]) {
  const p=ellipsoidPoint(a,151,(RZ/RX)*151),walk=new THREE.Mesh(radialWalkGeo,sidewalkMat);
  walk.position.set(p.x,-.2,p.z);walk.rotation.y=-Math.atan2((RZ/RX)*Math.sin(a),Math.cos(a));walk.receiveShadow=true;scene.add(walk);
}
// A few uneven Roman arterials meet the access road and run around the park.
// This avoids the spoke-and-ring look of a miniature display base.
function makeRoadRibbon(curve,width,material,offset=0,topY=-.18,baseY=-.34,segments=120) {
  const positions=[],uvs=[],indices=[];
  for(let i=0;i<=segments;i++) {
    const t=i/segments,p=curve.getPointAt(t),tangent=curve.getTangentAt(t),length=Math.hypot(tangent.x,tangent.z)||1,nx=tangent.z/length,nz=-tangent.x/length;
    const cx=p.x+nx*offset,cz=p.z+nz*offset;
    positions.push(cx+nx*width/2,topY,cz+nz*width/2,cx-nx*width/2,topY,cz-nz*width/2);
    positions.push(cx+nx*width/2,baseY,cz+nz*width/2,cx-nx*width/2,baseY,cz-nz*width/2);
    uvs.push(t,0,t,1,t,0,t,1);
    if(i<segments){const b=i*4,n=b+4;indices.push(b,b+1,n,b+1,n+1,n,b+2,n+2,b+3,b+3,n+2,n+3,b,n,b+2,n,n+2,b+2,b+1,b+3,n+1,b+3,n+3,n+1);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
const urbanRoadCurves=[],urbanRoadWidths=[];
const avenueSpecs=[
  {points:[[-68,73],[-97,104],[-115,123],[-155,177],[-245,285],[-330,345],[-420,420]],width:14},
  {points:[[43,-85],[61,-120],[72,-143],[110,-190],[200,-265],[260,-350],[330,-455],[390,-510]],width:17},
  {points:[[111,16],[157,23],[187,28],[220,45],[270,120],[315,200],[365,300],[450,420]],width:11},
];
for(const spec of avenueSpecs) {
  const points=spec.points.map(([x,z])=>new THREE.Vector3(x,0,z));
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');urbanRoadCurves.push(curve);urbanRoadWidths.push(spec.width);
  makeRoadRibbon(curve,spec.width,roadMat,0,-.17,-.34,180);
  for(const side of [-1,1])makeRoadRibbon(curve,1.7,sidewalkMat,side*(spec.width/2+1.1),-.13,-.34,180);
}
function roadClearance(x,z) {
  let closest=Infinity;
  for(const curve of urbanRoadCurves)for(let t=.005;t<=.995;t+=.015){const p=curve.getPointAt(t);closest=Math.min(closest,Math.hypot(x-p.x,z-p.z));}
  return closest;
}
const avenueDashGeo=new THREE.BoxGeometry(.15,.035,6.2),avenueDashes=new THREE.InstancedMesh(avenueDashGeo,laneMat,180),avenueDummy=new THREE.Object3D();let avenueDashIndex=0;
for(let c=0;c<urbanRoadCurves.length;c++) {
  const curve=urbanRoadCurves[c],count=c===1?52:c===0?44:20;
  for(let i=1;i<count-1;i+=2) {
    const t=i/(count-1),p=curve.getPointAt(t),tangent=curve.getTangentAt(t);avenueDummy.position.set(p.x,-.145,p.z);avenueDummy.rotation.y=Math.atan2(tangent.x,tangent.z);avenueDummy.updateMatrix();avenueDashes.setMatrixAt(avenueDashIndex++,avenueDummy.matrix);
  }
}
avenueDashes.count=avenueDashIndex;avenueDashes.instanceMatrix.needsUpdate=true;scene.add(avenueDashes);
// Short cross streets create a loose city grid beyond the park, with openings
// left in the western green belt and around the landmark.
function addCityStreet(points,width=8) {
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');urbanRoadCurves.push(curve);
  makeRoadRibbon(curve,width,roadMat,0,-.17,-.34,100);
  for(const side of [-1,1])makeRoadRibbon(curve,1.25,sidewalkMat,side*(width/2+.9),-.13,-.34,100);
}
for(const z of [-430,-345,345,430]) {
  if(z===345) addCityStreet([[-80,z],[-8,z],[500,z]],7);
  else if(z===-345) addCityStreet([[-500,z],[-165,z]],7);
  else addCityStreet([[-500,z],[500,z]],8);
}
for(const x of [-430,-345,345,430]) {
  if(x===-345) addCityStreet([[x,-480],[x,-350],[x,-300]],7);
  else addCityStreet([[x,-480],[x,480]],7);
}
// Narrow paved paths wander through the grove and link it to the approach roads.
const parkPathCurves=[];
for(const points of [
  [[-205,-56],[-275,-28],[-350,8],[-402,70],[-397,145],[-330,205]],
  [[-347,20],[-303,68],[-270,116],[-253,166]],
]) {
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
  parkPathCurves.push(curve);urbanRoadCurves.push(curve);
  makeRoadRibbon(curve,3.6,plazaMat,0,-.085,-.34,100);
}
// A handful of cars follow the two main avenues at a steady, low speed.
const urbanTraffic=[];
for(let i=0;i<5;i++) {
  const route=urbanRoadCurves[i%2],node=traffic[i].node.clone(true),direction=i%2===0?1:-1;
  node.scale.setScalar(.85);scene.add(node);
  urbanTraffic.push({node,route,progress:(i*.19)%(1.7),direction,speed:.012+(i%3)*.0015});
}
// Zebra bars stretch across the ring road and step along its curved direction.
const crossingMat=new THREE.MeshStandardMaterial({color:0xe1ddd0,roughness:.95}),crossingGeo=new THREE.BoxGeometry(1,.035,.68),crossingMarks=new THREE.InstancedMesh(crossingGeo,crossingMat,27),crossingDummy=new THREE.Object3D();let crossingIndex=0;
for(const a of [.18,2.22,5.1]) {
  const roadRadius=113,center=ellipsoidPoint(a,roadRadius,(RZ/RX)*roadRadius);
  const ratio=RZ/RX,tangentLength=Math.hypot(Math.sin(a),ratio*Math.cos(a));
  const tangent=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)*ratio).normalize(),yaw=Math.atan2(tangent.x,tangent.z);
  const crosswalkLength=26*ratio/tangentLength;
  for(let stripe=-4;stripe<=4;stripe++) {
    const point=new THREE.Vector3(center.x,-.145,center.z).addScaledVector(tangent,stripe*1.22);
    crossingDummy.position.copy(point);crossingDummy.rotation.y=yaw;crossingDummy.scale.set(crosswalkLength,1,1);crossingDummy.updateMatrix();crossingMarks.setMatrixAt(crossingIndex++,crossingDummy.matrix);
  }
}
crossingMarks.count=crossingIndex;crossingMarks.instanceMatrix.needsUpdate=true;scene.add(crossingMarks);
// On straight and curved approaches, each bar spans the road perpendicular to
// its local tangent and the full set sits just beyond the ring-road junction.
const avenueCrossingGeo=new THREE.BoxGeometry(1,.035,.62),avenueCrossings=new THREE.InstancedMesh(avenueCrossingGeo,crossingMat,27);let avenueCrossingIndex=0;
const entranceAngles=[2.22,5.1,.18];
for(let roadIndex=0;roadIndex<3;roadIndex++) {
  const curve=urbanRoadCurves[roadIndex],roadWidth=urbanRoadWidths[roadIndex];
  // Put the approach zebra where the curving road actually meets the radial
  // pedestrian path, instead of guessing a fixed fraction from the junction.
  const target=ellipsoidPoint(entranceAngles[roadIndex],151,(RZ/RX)*151);
  let t=.025,bestDistance=Infinity;
  for(let sample=0;sample<=200;sample++) {
    const candidateT=sample/200,p=curve.getPointAt(candidateT),distance=Math.hypot(p.x-target.x,p.z-target.z);
    if(distance<bestDistance){bestDistance=distance;t=candidateT;}
  }
  const p=curve.getPointAt(t),tangent=curve.getTangentAt(t),yaw=Math.atan2(tangent.x,tangent.z);
  for(let stripe=-4;stripe<=4;stripe++){const point=p.clone().addScaledVector(tangent,stripe*.92);crossingDummy.position.set(point.x,-.145,point.z);crossingDummy.rotation.y=yaw;crossingDummy.scale.set(roadWidth,1,1);crossingDummy.updateMatrix();avenueCrossings.setMatrixAt(avenueCrossingIndex++,crossingDummy.matrix);}
}
avenueCrossings.count=avenueCrossingIndex;
avenueCrossings.instanceMatrix.needsUpdate=true;scene.add(avenueCrossings);
// Benches sit along the park loop, facing the monument.
const benchStone=new THREE.MeshStandardMaterial({color:0x695b49,roughness:.92});
for(let i=0;i<8;i++) {
  const a=i*Math.PI/4,p=ellipsoidPoint(a,137,(RZ/RX)*137),bench=new THREE.Group();
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.8,.22,.48),benchStone);seat.position.y=.72;bench.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.8,.75,.18),benchStone);back.position.set(0,1.1,-.2);bench.add(back);
  for(const x of [-1.05,1.05]) {const leg=new THREE.Mesh(new THREE.BoxGeometry(.16,.68,.36),shadowStone);leg.position.set(x,.34,0);bench.add(leg);}
  bench.position.set(p.x,-.1,p.z);bench.rotation.y=-Math.atan2((RZ/RX)*Math.sin(a),Math.cos(a))+Math.PI/2;scene.add(bench);
}
// Small shaded rest courts add individual chairs and tables beside the visitor walk.
const chairWood=new THREE.MeshStandardMaterial({color:0x66523e,roughness:.9}),chairLeg=new THREE.MeshStandardMaterial({color:0x393b38,metalness:.38,roughness:.7});
const chairSeatGeo=new THREE.BoxGeometry(.82,.13,.76),chairBackGeo=new THREE.BoxGeometry(.82,.82,.13),chairLegGeo=new THREE.BoxGeometry(.09,.45,.09);
const tableTopGeo=new THREE.CylinderGeometry(.78,.78,.13,24),tableStemGeo=new THREE.CylinderGeometry(.07,.1,.87,12),tableFootGeo=new THREE.CylinderGeometry(.32,.32,.12,16);
for(const a of [.25,2.35,4.45]) {
  const court=ellipsoidPoint(a,134,(RZ/RX)*134),pad=new THREE.Mesh(new THREE.CircleGeometry(5.5,32),plazaMat);pad.scale.set(1,RZ/RX,1);pad.rotation.x=-Math.PI/2;pad.position.set(court.x,-.075,court.z);pad.receiveShadow=true;scene.add(pad);
  const table=new THREE.Group();
  const top=new THREE.Mesh(tableTopGeo,paleStone);top.position.y=1.04;table.add(top);
  const stem=new THREE.Mesh(tableStemGeo,chairLeg);stem.position.y=.57;table.add(stem);
  const foot=new THREE.Mesh(tableFootGeo,chairLeg);foot.position.y=.13;table.add(foot);
  table.position.set(court.x,-.09,court.z);scene.add(table);
  for(let i=0;i<4;i++) {
    const direction=a+i*Math.PI/2,chair=new THREE.Group(),distance=2.35;
    const seat=new THREE.Mesh(chairSeatGeo,chairWood);seat.position.y=.52;chair.add(seat);
    const back=new THREE.Mesh(chairBackGeo,chairWood);back.position.set(0,.97,-.32);chair.add(back);
    for(const x of [-.3,.3])for(const z of [-.27,.27]){const leg=new THREE.Mesh(chairLegGeo,chairLeg);leg.position.set(x,.22,z);chair.add(leg);}
    chair.position.set(court.x+Math.cos(direction)*distance,-.09,court.z+Math.sin(direction)*distance);
    chair.rotation.y=Math.atan2(-Math.cos(direction),-Math.sin(direction));scene.add(chair);
  }
}
const parkLamps=[],lampGlowMats=[];
const lampMetal=new THREE.MeshStandardMaterial({color:0x373735,metalness:.58,roughness:.62});
for(let i=0;i<12;i++) {
  const a=i*Math.PI/6,p=ellipsoidPoint(a,138,(RZ/RX)*138),post=new THREE.Mesh(new THREE.CylinderGeometry(.11,.17,4.7,12),lampMetal);
  post.position.set(p.x,2.2,p.z);post.castShadow=true;scene.add(post);
  const glowMat=new THREE.MeshStandardMaterial({color:0xffd28a,emissive:0xffa93e,emissiveIntensity:0,roughness:.4});
  const lantern=new THREE.Mesh(new THREE.SphereGeometry(.27,12,8),glowMat);lantern.position.set(p.x,4.75,p.z);scene.add(lantern);lampGlowMats.push(glowMat);
  const light=new THREE.PointLight(0xffc878,0,36,2);light.position.set(p.x,4.75,p.z);scene.add(light);parkLamps.push(light);
}
// Roman pines and slender cypresses define a quiet archaeological park around the oval.
const barkMat=new THREE.MeshStandardMaterial({color:0x594b3a,roughness:1});
const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=256;const leafCtx=leafCanvas.getContext('2d');
leafCtx.fillStyle='#d4d8bd';leafCtx.fillRect(0,0,256,256);
for(let i=0;i<10000;i++){const x=Math.random()*256,y=Math.random()*256,w=1+Math.random()*4,h=.6+Math.random()*2.2;leafCtx.fillStyle=Math.random()<.56?'rgba(43,73,38,.22)':'rgba(255,248,204,.27)';leafCtx.beginPath();leafCtx.ellipse(x,y,w,h,Math.random()*Math.PI,0,Math.PI*2);leafCtx.fill();}
const leafMap=new THREE.CanvasTexture(leafCanvas);leafMap.colorSpace=THREE.SRGBColorSpace;leafMap.wrapS=leafMap.wrapT=THREE.RepeatWrapping;
const leafMats=[0x53634a,0x657052,0x485943,0x707759].map(color=>new THREE.MeshStandardMaterial({map:leafMap,color,roughness:1}));
const cypressProfile=[new THREE.Vector2(0,0),new THREE.Vector2(.45,0),new THREE.Vector2(.72,2),new THREE.Vector2(.95,5),new THREE.Vector2(1.02,8),new THREE.Vector2(.86,12),new THREE.Vector2(.68,16),new THREE.Vector2(.42,20),new THREE.Vector2(.18,23),new THREE.Vector2(0,24)];
const cypressGeometry=new THREE.LatheGeometry(cypressProfile,36),foliageGeometry=new THREE.SphereGeometry(1,24,16),treeCanopies=[];
for(let i=0;i<96;i++) {
  const near=i<72,localIndex=near?i%36:i-72;
  let a=near?localIndex*Math.PI*2/36+(i>=36?Math.PI/36:0)+(Math.random()-.5)*.11:1.82+localIndex*.055+(Math.random()-.5)*.13;
  const r=near?(i<36?148+(i%4)*7:169+(i%5)*7):246+(i%5)*18;
  for(let attempt=0;attempt<6;attempt++){const candidate=ellipsoidPoint(a,r,(RZ/RX)*r);if(roadClearance(candidate.x,candidate.z)>12)break;a+=.19;}
  const p=ellipsoidPoint(a,r,(RZ/RX)*r),tree=new THREE.Group();
  tree.position.set(p.x,-.34,p.z);
  if(i%4===0) {
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.38,.62,9,16),barkMat);trunk.position.y=4.5;trunk.castShadow=true;tree.add(trunk);
    const crown=new THREE.Group();crown.position.y=6.7;
    const top=new THREE.Mesh(foliageGeometry,leafMats[i%leafMats.length]);top.scale.set(7.1,3.8,6.8);top.position.y=4.5;top.castShadow=true;crown.add(top);
    for(const side of [-1,1]) {const branch=new THREE.Mesh(foliageGeometry,leafMats[(i+1)%leafMats.length]);branch.scale.set(4.2,3,4.0);branch.position.set(side*3.2,4.2,side*.5);branch.castShadow=true;crown.add(branch);}
    tree.add(crown);treeCanopies.push({node:crown,phase:i*.73,amount:.012});
  } else if(i%4===1) {
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.3,.5,6.6,14),barkMat);trunk.position.y=3.3;trunk.castShadow=true;tree.add(trunk);
    const crown=new THREE.Group();crown.position.y=4.8;
    for(const [x,y,z,sx,sy,sz] of [[0,2.3,0,4.9,3.6,4.5],[-2,1.7,.8,3.5,2.8,3.3],[2,1.8,-.6,3.7,2.8,3.4],[0,4.4,0,3.2,2.6,3.1]]) {
      const leaf=new THREE.Mesh(foliageGeometry,leafMats[(i+Math.round(x+2))%leafMats.length]);leaf.position.set(x,y,z);leaf.scale.set(sx,sy,sz);leaf.castShadow=true;leaf.receiveShadow=true;crown.add(leaf);
    }
    tree.add(crown);treeCanopies.push({node:crown,phase:i*.61,amount:.02});
  } else {
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.24,.42,8,14),barkMat);trunk.position.y=4;trunk.castShadow=true;tree.add(trunk);
    const crown=new THREE.Group();crown.position.y=3.6;
    const foliage=new THREE.Mesh(cypressGeometry,leafMats[i%leafMats.length]);foliage.castShadow=true;foliage.receiveShadow=true;crown.add(foliage);
    tree.add(crown);treeCanopies.push({node:crown,phase:i*.91,amount:.006});
  }
  scene.add(tree);
}
const shrubGeo=new THREE.SphereGeometry(1,12,8),shrubMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
const shrubColors=[0x435b3b,0x536944,0x61734a,0x728054],shrubInstances=new THREE.InstancedMesh(shrubGeo,shrubMat,384),shrubDummy=new THREE.Object3D();let shrubIndex=0;
for(let i=0;i<128;i++) {
  let a=Math.random()*Math.PI*2;const r=146+Math.random()*40;
  for(let attempt=0;attempt<8;attempt++){const candidate=ellipsoidPoint(a,r,(RZ/RX)*r);if(roadClearance(candidate.x,candidate.z)>12)break;a+=.27;}
  const p=ellipsoidPoint(a,r,(RZ/RX)*r),size=.8+Math.random()*1.65;
  for(let lobe=0;lobe<3;lobe++) {
    shrubDummy.position.set(p.x+(Math.random()-.5)*size*.8,-.34+size*(.5+Math.random()*.08),p.z+(Math.random()-.5)*size*.8);
    shrubDummy.scale.set(size*(.62+Math.random()*.28),size*(.46+Math.random()*.22),size*(.62+Math.random()*.28));shrubDummy.rotation.set(0,Math.random()*Math.PI,0);shrubDummy.updateMatrix();
    shrubInstances.setMatrixAt(shrubIndex,shrubDummy.matrix);shrubInstances.setColorAt(shrubIndex,new THREE.Color(shrubColors[(i+lobe)%shrubColors.length]));shrubIndex++;
  }
}
shrubInstances.count=shrubIndex;shrubInstances.instanceMatrix.needsUpdate=true;shrubInstances.castShadow=true;shrubInstances.receiveShadow=true;scene.add(shrubInstances);
// Dense, staggered groves fill the broad green park quadrants between avenues.
// Shared instanced trunks and crowns keep the lush canopy affordable to render.
const groveCount=620,groveTrunkGeo=new THREE.CylinderGeometry(.32,.52,1,12),groveTrunks=new THREE.InstancedMesh(groveTrunkGeo,barkMat,groveCount);
const groveLeafMat=new THREE.MeshStandardMaterial({map:leafMap,color:0xffffff,roughness:1});
const groveLeaves=new THREE.InstancedMesh(foliageGeometry,groveLeafMat,groveCount*4),groveCypresses=new THREE.InstancedMesh(cypressGeometry,groveLeafMat,groveCount);
const groveDummy=new THREE.Object3D(),grovePalette=[0x476b39,0x5a793f,0x6d8747,0x7d9252,0x456538];let groveLeafIndex=0,groveCypressIndex=0;
function setGroveLeaf(mesh,index,x,y,z,sx,sy,sz,color){groveDummy.position.set(x,y,z);groveDummy.scale.set(sx*1.12,sy*1.04,sz*1.12);groveDummy.rotation.set(0,Math.random()*Math.PI*2,0);groveDummy.updateMatrix();mesh.setMatrixAt(index,groveDummy.matrix);mesh.setColorAt(index,new THREE.Color(color).multiplyScalar(.88+Math.random()*.22));}
for(let i=0;i<groveCount;i++) {
  // A broad, irregular park fills the western side; the last quarter of trees
  // is scattered around smaller gardens elsewhere in the city.
  let x,z;
  if(i<groveCount*.76) {
    const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random());
    x=-270+Math.cos(a)*205*d;z=78+Math.sin(a)*305*d;
  } else {
    const a=Math.random()*Math.PI*2,r=180+Math.random()*180;x=Math.cos(a)*r;z=Math.sin(a)*r*(RZ/RX);
  }
  let p=new THREE.Vector3(x,0,z);
  for(let attempt=0;attempt<12&&(roadClearance(p.x,p.z)<18||Math.hypot(p.x,p.z)<160);attempt++) {
    const a=Math.random()*Math.PI*2,d=.28+Math.random()*.7;
    if(i<groveCount*.76){p.set(-270+Math.cos(a)*205*d,0,78+Math.sin(a)*305*d);}
    else {const r=180+Math.random()*180;p.set(Math.cos(a)*r,0,Math.sin(a)*r*(RZ/RX));}
  }
  const type=i%3,trunkHeight=type===0?7:type===1?8.5:8.5;
  groveDummy.position.set(p.x,-.34+trunkHeight/2,p.z);groveDummy.scale.set(1,trunkHeight,1);groveDummy.rotation.set(0,0,0);groveDummy.updateMatrix();groveTrunks.setMatrixAt(i,groveDummy.matrix);
  const color=grovePalette[i%grovePalette.length];
  if(type===0) {
    for(const [x,y,z,sx,sy,sz] of [[0,6.8,0,5.4,3.8,5.2],[-3,6.4,.8,3.9,3.1,3.8],[3.1,6.7,-.7,4.1,3.2,4],[0,9.7,0,3.4,3.1,3.5]])setGroveLeaf(groveLeaves,groveLeafIndex++,p.x+x,-.34+y,p.z+z,sx,sy,sz,color);
  } else if(type===1) {
    for(const [y,sx,sy,sz] of [[7.8,6.1,2.7,5.8],[10.2,5.0,2.8,4.9],[12.3,3.2,2.4,3.2]])setGroveLeaf(groveLeaves,groveLeafIndex++,p.x,-.34+y,p.z,sx,sy,sz,color);
  } else setGroveLeaf(groveCypresses,groveCypressIndex++,p.x,-.34+4.4,p.z,.78,.68,.78,color);
}
groveTrunks.instanceMatrix.needsUpdate=true;groveTrunks.computeBoundingSphere();groveTrunks.castShadow=true;groveTrunks.receiveShadow=true;scene.add(groveTrunks);
groveLeaves.count=groveLeafIndex;groveLeaves.instanceMatrix.needsUpdate=true;groveLeaves.instanceColor.needsUpdate=true;groveLeaves.computeBoundingSphere();groveLeaves.castShadow=false;scene.add(groveLeaves);
groveCypresses.count=groveCypressIndex;groveCypresses.instanceMatrix.needsUpdate=true;groveCypresses.instanceColor.needsUpdate=true;groveCypresses.computeBoundingSphere();groveCypresses.castShadow=false;scene.add(groveCypresses);
// Low-rise Roman blocks sit in broken, irregular rows beyond the park.
const cityWallGeo=new THREE.BoxGeometry(1,1,1),cityRoofShape=new THREE.Shape();
cityRoofShape.moveTo(-.5,0);cityRoofShape.lineTo(0,.23);cityRoofShape.lineTo(.5,0);cityRoofShape.lineTo(.5,-.045);cityRoofShape.lineTo(-.5,-.045);cityRoofShape.closePath();
const cityRoofGeo=new THREE.ExtrudeGeometry(cityRoofShape,{depth:1,bevelEnabled:false,steps:1});cityRoofGeo.translate(0,0,-.5);
const cityBaseGeo=new THREE.CylinderGeometry(.5,.53,1,10),cityCount=140;
const cityWalls=new THREE.InstancedMesh(cityWallGeo,cityWallMat,cityCount),cityRoofs=new THREE.InstancedMesh(cityRoofGeo,cityRoofMat,cityCount),cityBases=new THREE.InstancedMesh(cityBaseGeo,cityBaseMat,cityCount);
const cityDummy=new THREE.Object3D(),cityColors=[0xcbb99a,0xd4c3a1,0xbba487,0xd9c7a6,0xc2b094,0xb49a7e];let cityIndex=0;
const cityLots=[];
for(let row=0;row<13;row++)for(let col=0;col<13;col++) {
    const x=-510+col*82+(Math.random()-.5)*19,z=-485+row*82+(Math.random()-.5)*21;
    // Leave the archaeological center open and let the western park reach the
    // monument instead of surrounding it with a circular wall of houses.
    if(Math.hypot(x,z)<245)continue;
    if(x< -125&&z> -90&&x> -500&&z<410)continue;
    if(roadClearance(x,z)<20)continue;
    cityLots.push({x,z});
}
for(const {x,z} of cityLots) {
    if(cityIndex>=cityCount)break;
    const w=20+Math.random()*13,d=19+Math.random()*12,h=12+Math.random()*15,turn=(Math.random()<.5?0:Math.PI/2)+(Math.random()-.5)*.07;
    if(roadClearance(x,z)<Math.max(w,d)*.7+4)continue;
    cityDummy.position.set(x,-.34+h/2,z);cityDummy.rotation.set(0,turn,0);cityDummy.scale.set(w,h,d);cityDummy.updateMatrix();cityWalls.setMatrixAt(cityIndex,cityDummy.matrix);
    cityWalls.setColorAt(cityIndex,new THREE.Color(cityColors[cityIndex%cityColors.length]).multiplyScalar(.94+Math.random()*.13));
    cityDummy.position.set(x,-.14,z);cityDummy.rotation.set(0,turn,0);cityDummy.scale.set(w+1,.42,d+1);cityDummy.updateMatrix();cityBases.setMatrixAt(cityIndex,cityDummy.matrix);
    cityDummy.position.set(x,-.34+h,z);cityDummy.rotation.set(0,turn,0);cityDummy.scale.set(w+1,5.3,d+1);cityDummy.updateMatrix();cityRoofs.setMatrixAt(cityIndex,cityDummy.matrix);
    cityIndex++;
}
for(const buildings of [cityWalls,cityRoofs,cityBases]){buildings.count=cityIndex;buildings.instanceMatrix.needsUpdate=true;buildings.computeBoundingSphere();buildings.castShadow=false;buildings.receiveShadow=true;scene.add(buildings);}
// A loose flock of tiny birds crosses the open sky above the rim.
const birds=[],birdInk=new THREE.LineBasicMaterial({color:0x293943,transparent:true,opacity:.88});
for(let i=0;i<9;i++) {
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,0,.15,0,0,.15,0,1,0,0]),3));
  const wings=new THREE.LineSegments(geometry,birdInk),node=new THREE.Group();node.add(wings);node.scale.setScalar(1.8+Math.random()*.65);scene.add(node);
  birds.push({node,wings,phase:i*1.7,angle:i*Math.PI*2/9,radius:112+(i%3)*9,speed:.038+(i%4)*.006});
}
// Soft procedural cloud cards drift above the tree line with feathered alpha edges.
const cloudCanvas=document.createElement('canvas');cloudCanvas.width=512;cloudCanvas.height=256;
const cloudCtx=cloudCanvas.getContext('2d');
const cloudBlobs=[[58,150,58,40,.52],[113,124,67,48,.62],[177,145,72,50,.58],[244,122,68,47,.62],[310,146,74,51,.59],[382,129,69,48,.61],[447,151,58,39,.5]];
for(const [x,y,rx,ry,alpha] of cloudBlobs){const haze=cloudCtx.createRadialGradient(x,y,rx*.05,x,y,rx);haze.addColorStop(0,`rgba(255,255,255,${alpha})`);haze.addColorStop(.58,`rgba(255,255,255,${alpha*.78})`);haze.addColorStop(1,'rgba(255,255,255,0)');cloudCtx.fillStyle=haze;cloudCtx.beginPath();cloudCtx.ellipse(x,y,rx,ry,0,0,Math.PI*2);cloudCtx.fill();}
const cloudTexture=new THREE.CanvasTexture(cloudCanvas);cloudTexture.colorSpace=THREE.SRGBColorSpace;
const skyClouds=[],dayCloudColor=new THREE.Color(0xf6fbff),nightCloudColor=new THREE.Color(0x818da0),sunsetCloudColor=new THREE.Color(0xf5bd96);
for(let i=0;i<7;i++) {
  const material=new THREE.SpriteMaterial({map:cloudTexture,color:0xffffff,transparent:true,opacity:.62,depthWrite:false,fog:false,toneMapped:false});
  const sprite=new THREE.Sprite(material);sprite.scale.set(46+(i%3)*5,23+(i%2)*3,1);sprite.renderOrder=1;scene.add(sprite);
  material.rotation=(Math.random()-.5)*.12;
  skyClouds.push({group:sprite,material,angle:i*Math.PI*2/7,radius:275+(i%3)*28,height:93+(i%4)*4,phase:i*1.3,speed:.018+(i%3)*.0025});
}

// Small groups walk along the arena arcade and the surrounding park paths.
const visitors=[],parkPeople=[];
const colors=[0x9b4734,0x48586a,0xd7c7a7,0x586849,0x4d3e38,0xc58b51,0x7d7770,0x74634f,0x667c83,0x916f55,0xb4a688,0x504f59];
const bodyGeometry=new THREE.CapsuleGeometry(.28,.72,3,8),headGeometry=new THREE.SphereGeometry(.22,12,8),legGeometry=new THREE.CapsuleGeometry(.085,.48,2,6),armGeometry=new THREE.CapsuleGeometry(.075,.43,2,6);
function makePerson(index) {
  const g=new THREE.Group(),shirt=new THREE.MeshStandardMaterial({color:colors[index%colors.length],roughness:.84});
  const body=new THREE.Mesh(bodyGeometry,shirt);body.position.y=.95;g.add(body);
  const head=new THREE.Mesh(headGeometry,new THREE.MeshStandardMaterial({color:[0xc99c75,0xb98565,0xd6b08e][index%3],roughness:.86}));head.position.y=1.62;g.add(head);
  const limbMat=new THREE.MeshStandardMaterial({color:index%3===0?0x55483d:0x817563,roughness:.95}),legs=[],arms=[];
  for(const side of [-1,1]) {
    const leg=new THREE.Mesh(legGeometry,limbMat);leg.position.set(side*.13,.37,0);g.add(leg);legs.push(leg);
    const arm=new THREE.Mesh(armGeometry,shirt);arm.position.set(side*.34,1.02,0);arm.rotation.z=side*.12;g.add(arm);arms.push(arm);
  }
  return {g,legs,arms};
}
for(let i=0;i<40;i++) {
  const {g,legs,arms}=makePerson(i);
  const angle=Math.random()*Math.PI*2, radius=RX-5+Math.random()*3;
  g.position.set(Math.cos(angle)*radius,5.55,Math.sin(angle)*radius*(RZ/RX));root.add(g);
  visitors.push({g,legs,arms,angle,radius,speed:(Math.random()*.12+.035)*(Math.random()<.5?-1:1),phase:Math.random()*6,y:5.55,ratio:RZ/RX});
}
for(let i=0;i<72;i++) {
  const {g,legs,arms}=makePerson(i+2),angle=Math.random()*Math.PI*2,radius=130+Math.random()*22;
  g.scale.setScalar(.92+Math.random()*.2);g.position.set(Math.cos(angle)*radius,-.2,Math.sin(angle)*radius*(RZ/RX));scene.add(g);
  parkPeople.push({g,legs,arms,angle,radius,speed:(.045+Math.random()*.07)*(Math.random()<.5?-1:1),phase:Math.random()*6,y:-.2,ratio:RZ/RX});
}

// Minimal unobtrusive labels and interaction hint.
const hud=document.createElement('div');hud.className='hud';hud.innerHTML='<div class="eyebrow"><span></span> ROMA · ITALIA</div><h1>The<br><em>Colosseum</em></h1><p>FLAVIAN AMPHITHEATRE · c. 80 AD</p><div class="rule"></div><div class="hint">DRAG TO EXPLORE <b>·</b> SCROLL TO APPROACH</div><div class="credit">AN IMMERSIVE RECONSTRUCTION</div>';
document.querySelector('#app').appendChild(hud);
const weatherBadge=document.createElement('section');weatherBadge.className='weather';weatherBadge.setAttribute('aria-label','Rome weather and time of day');
weatherBadge.innerHTML='<div class="weather-top"><span class="weather-mark"></span><div class="weather-copy"><strong>ROME · WEATHER</strong><small>CLEAR · HIGH CLOUDS</small></div><time class="clock-time">11:00</time></div><div class="weather-controls"><input class="time-dial" type="range" min="0" max="1439" step="1" value="660" aria-label="Time of day"><button class="cycle-toggle" type="button">PAUSE</button></div><div class="time-labels"><span>00:00</span><span>12:00</span><span>24:00</span></div>';
document.querySelector('#app').appendChild(weatherBadge);
const weatherStatus=weatherBadge.querySelector('small');
const timeDial=weatherBadge.querySelector('.time-dial'),clockReadout=weatherBadge.querySelector('.clock-time'),cycleToggle=weatherBadge.querySelector('.cycle-toggle');
let dayMinute=660,cyclePlaying=true,lastFrameTime=0;
const formatClock=minutes=>`${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(Math.floor(minutes)%60).padStart(2,'0')}`;
timeDial.addEventListener('input',()=>{dayMinute=Number(timeDial.value);cyclePlaying=false;cycleToggle.textContent='PLAY';clockReadout.textContent=formatClock(dayMinute);});
cycleToggle.addEventListener('click',()=>{cyclePlaying=!cyclePlaying;cycleToggle.textContent=cyclePlaying?'PAUSE':'PLAY';});
const clock=new THREE.Clock();
const movingPeople=[...visitors,...parkPeople];
// Keep static shadow maps between slow sun updates to preserve ordinary-laptop frame rates.
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
let lastWeatherLabel='',lastSunUpdate=0;
function animate(){
  requestAnimationFrame(animate); const t=clock.getElapsedTime();
  skyDome.position.copy(camera.position);
  const dt=Math.min(.1,t-lastFrameTime);lastFrameTime=t;
  if(cyclePlaying)dayMinute=(dayMinute+dt*1440/DAY_LENGTH)%1440;
  timeDial.value=String(Math.floor(dayMinute));clockReadout.textContent=formatClock(dayMinute);
  const day=dayState(dayMinute),cloudiness=.075+.065*(.5+.5*Math.sin(t*.018));
  if(t-skyLastPaint>.016)paintSky(t,day.phase,cloudiness,day.daylight,day.sunAltitude);
  const sunAzimuth=day.phase*Math.PI*2;
  sun.intensity=(.035+day.daylight*1.95+day.golden*.46)*(1-cloudiness*.34);
  sun.color.copy(clearSun).lerp(cloudySun,cloudiness*.5).lerp(goldSun,day.golden*.88);
  hemisphere.intensity=.14+day.daylight*.8+day.night*.38+day.golden*.1;
  moonFill.intensity=day.night*.72;
  scene.fog.color.copy(nightFog).lerp(clearFog,day.daylight).lerp(dawnFog,day.golden*.45);
  // Align the sun path to the Roman south-west sky so late-morning light grazes
  // the principal facade instead of leaving the visitor-facing arc in shade.
  const facadeAzimuth=sunAzimuth-2.25;
  sun.position.set(Math.cos(facadeAzimuth)*320,Math.max(-35,24+day.sunAltitude*245),Math.sin(facadeAzimuth)*320);
  if(t-lastSunUpdate>.14) {sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;lastSunUpdate=t;}
  for(let i=0;i<parkLamps.length;i++){parkLamps[i].intensity=day.night*15;lampGlowMats[i].emissiveIntensity=day.night*2.8;}
  for(const lamp of headlampMats)lamp.emissiveIntensity=day.night*1.1;
  const phaseName=day.phase<.20||day.phase>=.84?'NIGHT':day.phase<.25?'DAWN':day.phase<.34?'SUNRISE':day.phase<.66?'DAYLIGHT':day.phase<.77?'SUNSET':'DUSK';
  const weatherName=cloudiness<.125?'CLEAR · FEW CLOUDS':'CLEAR · HIGH CLOUDS';
  const weatherLabel=`${phaseName} · ${weatherName}`;
  if(weatherLabel!==lastWeatherLabel){weatherStatus.textContent=weatherLabel;lastWeatherLabel=weatherLabel;}
  for(const tree of treeCanopies){tree.node.rotation.z=Math.sin(t*.55+tree.phase)*tree.amount;tree.node.rotation.x=Math.cos(t*.42+tree.phase)*tree.amount*.55;}
  for(const bird of birds){bird.angle=(bird.angle+bird.speed*dt)%(Math.PI*2);bird.node.position.set(Math.cos(bird.angle)*bird.radius,63+Math.sin(t*.8+bird.phase)*2,Math.sin(bird.angle)*bird.radius*(RZ/RX));bird.node.rotation.y=Math.atan2(-Math.sin(bird.angle),Math.cos(bird.angle)*(RZ/RX));const wing=bird.wings.geometry.attributes.position.array,flap=Math.sin(t*10+bird.phase)*.27;wing[1]=flap;wing[4]=0;wing[7]=0;wing[10]=flap;bird.wings.geometry.attributes.position.needsUpdate=true;}
  for(const cloud of skyClouds){cloud.angle=(cloud.angle+cloud.speed*dt)%(Math.PI*2);cloud.group.position.set(Math.cos(cloud.angle)*cloud.radius,cloud.height+Math.sin(t*.2+cloud.phase)*1.4,Math.sin(cloud.angle)*cloud.radius*(RZ/RX));cloud.group.rotation.y=-cloud.angle;cloud.material.color.copy(dayCloudColor).lerp(nightCloudColor,day.night*.68).lerp(sunsetCloudColor,day.golden*.74);cloud.material.opacity=.76-day.night*.25;}
  for(const car of traffic){car.angle=(car.angle+car.speed*dt+Math.PI*2)%(Math.PI*2);const x=Math.cos(car.angle)*car.radius,z=Math.sin(car.angle)*car.radius*car.ratio;car.node.position.x=x;car.node.position.z=z;car.node.rotation.y=Math.atan2(-Math.sin(car.angle),Math.cos(car.angle)*car.ratio)+(car.speed<0?Math.PI:0);}
  for(const car of urbanTraffic) {
    car.progress+=car.speed*dt*car.direction;
    if(car.progress>1){car.progress=2-car.progress;car.direction=-1;}
    else if(car.progress<0){car.progress=-car.progress;car.direction=1;}
    const p=car.route.getPointAt(car.progress),tangent=car.route.getTangentAt(car.progress).multiplyScalar(car.direction);
    car.node.position.set(p.x,-.2,p.z);car.node.rotation.y=Math.atan2(tangent.x,tangent.z);
  }
  for(const v of movingPeople){v.angle+=v.speed*dt*.12;v.g.position.x=Math.cos(v.angle)*v.radius;v.g.position.z=Math.sin(v.angle)*v.radius*v.ratio;v.g.rotation.y=-v.angle+Math.PI/2;v.g.position.y=v.y;
    const gait=t*3+v.phase;v.legs[0].rotation.x=Math.sin(gait)*.3;v.legs[1].rotation.x=Math.sin(gait+Math.PI)*.3;v.arms[0].rotation.x=Math.sin(gait+Math.PI)*.12;v.arms[1].rotation.x=Math.sin(gait)*.12;
  }
  controls.update();renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
animate();
