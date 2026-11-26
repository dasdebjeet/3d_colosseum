import * as THREE from 'three';

import { scene } from './core/scene.js';
import { camera } from './core/camera.js';
import { renderer } from './core/renderer.js';
import { controls } from './core/controls.js';
import { DAY_LENGTH, dayState, formatClock } from './environment/day-cycle.js';
import { paintSky, skyDome, skyLastPaint } from './environment/sky.js';
import { updateLighting } from './environment/lighting.js';
import { stoneMap, stone, facadeMats, paleStone, shadowStone, innerStone, grassMap, groundMat, timber } from './world/materials.js';
import { createColosseum } from './colosseum/build.js';

import './style.css';



const { root, RX, RZ, ellipsoidPoint } = createColosseum();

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
const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=asphaltCanvas.height=256;const asphaltCtx=asphaltCanvas.getContext('2d');asphaltCtx.fillStyle='#494844';asphaltCtx.fillRect(0,0,256,256);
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
  const p=ellipsoidPoint(a,r,(RZ/RX)*r),tree=new THREE.Group();  tree.position.set(p.x,-.34,p.z);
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
timeDial.addEventListener('input',()=>{dayMinute=Number(timeDial.value);cyclePlaying=false;cycleToggle.textContent='PLAY';clockReadout.textContent=formatClock(dayMinute);});
cycleToggle.addEventListener('click',()=>{cyclePlaying=!cyclePlaying;cycleToggle.textContent=cyclePlaying?'PAUSE':'PLAY';});
const clock=new THREE.Clock();
const movingPeople=[...visitors,...parkPeople];
// Keep static shadow maps between slow sun updates to preserve ordinary-laptop frame rates.
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
let lastWeatherLabel='';
function animate(){
  requestAnimationFrame(animate); const t=clock.getElapsedTime();
  skyDome.position.copy(camera.position);
  const dt=Math.min(.1,t-lastFrameTime);lastFrameTime=t;
  if(cyclePlaying)dayMinute=(dayMinute+dt*1440/DAY_LENGTH)%1440;
  timeDial.value=String(Math.floor(dayMinute));clockReadout.textContent=formatClock(dayMinute);
  const day=dayState(dayMinute),cloudiness=.075+.065*(.5+.5*Math.sin(t*.018));
  if(t-skyLastPaint>.016)paintSky(t,day.phase,cloudiness,day.daylight,day.sunAltitude);
  updateLighting(day,cloudiness,t,renderer);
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