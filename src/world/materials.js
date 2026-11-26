import * as THREE from 'three';

// Reusable procedural surface maps and base materials for the Roman site.
// Texture generation stays deterministic for the lifetime of this page load.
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
export const stoneMap = new THREE.CanvasTexture(texCanvas); stoneMap.colorSpace = THREE.SRGBColorSpace;
stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping; stoneMap.repeat.set(2.4, 2.4);
export const stone = new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .06, color: 0xd7c4a5, roughness: .98 });
export const facadeMats=[0xd7c4a5,0xc8b394,0xe0ceb0,0xcdbb9c].map(color=>new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.055,color,roughness:.98}));
export const paleStone = new THREE.MeshStandardMaterial({ map:stoneMap,bumpMap:stoneMap,bumpScale:.045,color:0xe4d4b9,roughness:.96 });
export const shadowStone = new THREE.MeshStandardMaterial({ map:stoneMap,bumpMap:stoneMap,bumpScale:.05,color:0x88745d,roughness:.98 });
export const innerStone = new THREE.MeshStandardMaterial({ color: 0x74604d, roughness: 1 });
const grassCanvas=document.createElement('canvas');grassCanvas.width=grassCanvas.height=512;
const grassCtx=grassCanvas.getContext('2d');grassCtx.fillStyle='#84916a';grassCtx.fillRect(0,0,512,512);
for(let i=0;i<24000;i++) {
  const light=Math.random()<.54,alpha=.025+Math.random()*.12;
  grassCtx.fillStyle=light?`rgba(188,180,129,${alpha})`:`rgba(37,57,40,${alpha})`;
  grassCtx.beginPath();grassCtx.ellipse(Math.random()*512,Math.random()*512,.6+Math.random()*2.6,.35+Math.random()*1.5,Math.random()*Math.PI,0,Math.PI*2);grassCtx.fill();
}
export const grassMap=new THREE.CanvasTexture(grassCanvas);grassMap.colorSpace=THREE.SRGBColorSpace;grassMap.wrapS=grassMap.wrapT=THREE.RepeatWrapping;grassMap.repeat.set(270,270);
export const groundMat = new THREE.MeshStandardMaterial({ map:grassMap,color:0xd1d0b3,roughness:1 });

// Shared weathered timber used by the exposed arena machinery.
export const timber=new THREE.MeshStandardMaterial({color:0x69513a,roughness:.94});
