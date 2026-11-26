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
import { createEntities } from './entities/build.js';

import './style.css';



const { root, RX, RZ, ellipsoidPoint } = createColosseum();

const { traffic, urbanTraffic, treeCanopies, parkLamps, lampGlowMats, headlampMats } = createCity({ root, RX, RZ });

const { birds, skyClouds, dayCloudColor, nightCloudColor, sunsetCloudColor, visitors, parkPeople } = createEntities({ root, RX, RZ });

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