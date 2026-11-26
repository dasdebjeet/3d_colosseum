import * as THREE from 'three';

import { scene } from '../core/scene.js';
import { dayState } from './day-cycle.js';

// Canvas-backed panorama for the sky dome. Keeping this in its own module
// isolates the procedural sky rendering from the main scene construction.
const skyCanvas=document.createElement('canvas');skyCanvas.width=768;skyCanvas.height=384;
const skyCtx=skyCanvas.getContext('2d');
const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;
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
export let skyLastPaint=-1;
function skyColor(key,phase) {
  let index=0;while(index<skyFrames.length-2&&skyFrames[index+1].p<phase)index++;
  const a=skyFrames[index],b=skyFrames[index+1],amount=THREE.MathUtils.clamp((phase-a.p)/(b.p-a.p),0,1);
  const color=new THREE.Color(a[key]).lerp(new THREE.Color(b[key]),amount);
  return `#${color.getHexString()}`;
}
export function paintSky(time,phase,cloudiness,daylight,sunAltitude) {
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
// A camera-centered UV dome keeps the procedural weather panorama live while orbiting.
export const skyDome=new THREE.Mesh(new THREE.SphereGeometry(1500,48,32),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
skyDome.frustumCulled=false;skyDome.renderOrder=-1;scene.add(skyDome);
