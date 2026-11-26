import * as THREE from 'three';

import { scene } from '../core/scene.js';

// Shared light sources and colour targets for the accelerated day/night cycle.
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

let lastSunUpdate = 0;

// Apply the current solar state to scene lighting, fog, and shadow refreshes.
// Keeping the update here ensures the visual lighting model stays in one place.
export function updateLighting(day, cloudiness, time, renderer) {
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
  if(time-lastSunUpdate>.14) {sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;lastSunUpdate=time;}
}
