import * as THREE from 'three';

import { scene } from './scene.js';
import { camera } from './camera.js';
import { renderer } from './renderer.js';
import { controls } from './controls.js';
import { DAY_LENGTH, dayState, formatClock } from '../environment/day-cycle.js';
import { paintSky, skyDome, skyLastPaint } from '../environment/sky.js';
import { updateLighting } from '../environment/lighting.js';

// Own the render loop and update all time-dependent scene systems in one place.
export function startAnimation({ clockState, ui, RX, RZ, traffic, urbanTraffic, treeCanopies, parkLamps, lampGlowMats, headlampMats, birds, skyClouds, dayCloudColor, nightCloudColor, sunsetCloudColor, visitors, parkPeople }) {
  const { weatherStatus, timeDial, clockReadout } = ui;
  const clock=new THREE.Clock();
  const movingPeople=[...visitors,...parkPeople];
  let lastFrameTime=0,lastWeatherLabel='';
  // Keep static shadow maps between slow sun updates to preserve ordinary-laptop frame rates.
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
function animate(){
  requestAnimationFrame(animate); const t=clock.getElapsedTime();
  skyDome.position.copy(camera.position);
  const dt=Math.min(.1,t-lastFrameTime);lastFrameTime=t;
  if(clockState.cyclePlaying)clockState.dayMinute=(clockState.dayMinute+dt*1440/DAY_LENGTH)%1440;
  timeDial.value=String(Math.floor(clockState.dayMinute));clockReadout.textContent=formatClock(clockState.dayMinute);
  const day=dayState(clockState.dayMinute),cloudiness=.075+.065*(.5+.5*Math.sin(t*.018));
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
}
