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
import { createCity } from './city/build.js';

import './style.css';



const { root, RX, RZ, ellipsoidPoint } = createColosseum();

const { traffic, urbanTraffic, treeCanopies, parkLamps, lampGlowMats, headlampMats } = createCity({ root, RX, RZ });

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