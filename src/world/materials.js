import * as THREE from 'three';

// Build reusable, tileable travertine maps locally so the scene has no external
// texture dependency and remains usable offline. A seeded random source keeps
// the stone pattern stable between page loads and across all shared materials.
function seededRandom(seed) {
  let state=seed>>>0;
  return () => {
    state=(state*1664525+1013904223)>>>0;
    return state/4294967296;
  };
}

function makeCanvas(size) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  return canvas;
}

function drawStoneMaps(size=1024) {
  const random=seededRandom(0xC01105E),colorCanvas=makeCanvas(size),reliefCanvas=makeCanvas(size),roughCanvas=makeCanvas(size);
  const color=colorCanvas.getContext('2d'),relief=reliefCanvas.getContext('2d'),rough=roughCanvas.getContext('2d');

  // Warm limestone base; the block courses deliberately vary in height and width.
  color.fillStyle='#b9a487';color.fillRect(0,0,size,size);
  relief.fillStyle='rgb(128,128,128)';relief.fillRect(0,0,size,size);
  rough.fillStyle='rgb(218,218,218)';rough.fillRect(0,0,size,size);

  let y=-24,row=0;
  while(y<size+24) {
    const rowHeight=48+random()*34,stagger=row%2?0:76;
    for(let x=-150+stagger;x<size+150;) {
      const width=92+random()*105,tone=random()*24-12,top=y+random()*3;
      const baseR=190+tone,baseG=174+tone,baseB=146+tone;
      const stoneGradient=color.createLinearGradient(x,top,x+width,top+rowHeight);
      stoneGradient.addColorStop(0,`rgb(${baseR+12},${baseG+12},${baseB+10})`);
      stoneGradient.addColorStop(.22,`rgb(${baseR+4},${baseG+4},${baseB+3})`);
      stoneGradient.addColorStop(.78,`rgb(${baseR-4},${baseG-5},${baseB-5})`);
      stoneGradient.addColorStop(1,`rgb(${baseR-14},${baseG-14},${baseB-12})`);
      color.fillStyle=stoneGradient;color.fillRect(x+2,top+2,width-4,rowHeight-4);

      // Darkened joints and a narrow highlight create the impression of set-back mortar.
      color.fillStyle='rgba(67,53,39,.34)';color.fillRect(x,top,width,2.4);color.fillRect(x,top,2,rowHeight);
      color.fillStyle='rgba(255,239,211,.2)';color.fillRect(x+3,top+3,width-6,1.5);

      // Height variation in the relief map gives the stone courses real grazing-light response.
      const reliefValue=Math.round(139+tone*.55);
      relief.fillStyle=`rgb(${reliefValue},${reliefValue},${reliefValue})`;
      relief.fillRect(x+2,top+2,width-4,rowHeight-4);
      relief.fillStyle='rgb(77,77,77)';relief.fillRect(x,top,width,2.5);relief.fillRect(x,top,2,rowHeight);
      relief.fillStyle='rgb(164,164,164)';relief.fillRect(x+3,top+3,width-6,1.5);

      rough.fillStyle=`rgb(${190+Math.round(random()*35)},${190+Math.round(random()*35)},${190+Math.round(random()*35)})`;
      rough.fillRect(x+2,top+2,width-4,rowHeight-4);

      // Mineral streaks, pores and occasional shallow chips break up the block faces.
      if(random()<.42) {
        const sx=x+10+random()*(width-20),sy=top+5+random()*(rowHeight-10);
        color.strokeStyle='rgba(91,70,49,.12)';color.lineWidth=.7+random()*1.4;
        color.beginPath();color.moveTo(sx,sy);color.bezierCurveTo(sx-4,sy+8,sx+5,sy+15,sx-2,sy+25);color.stroke();
        relief.strokeStyle='rgba(90,90,90,.35)';relief.lineWidth=1;color.beginPath();color.moveTo(sx,sy);color.lineTo(sx-2,sy+20);color.stroke();
      }
      if(random()<.18) {
        const chipX=x+5+random()*(width-10),chipY=top+5+random()*(rowHeight-10);
        color.fillStyle='rgba(91,70,48,.16)';color.beginPath();color.ellipse(chipX,chipY,2+random()*4,1+random()*2,random(),0,Math.PI*2);color.fill();
        relief.fillStyle='rgb(91,91,91)';relief.beginPath();relief.ellipse(chipX,chipY,2+random()*3,1+random()*2,random(),0,Math.PI*2);relief.fill();
      }
      x+=width;
    }
    y+=rowHeight;row++;
  }

  // Broad, translucent deposits suggest rain streaks, dust and old soot.
  for(let i=0;i<170;i++) {
    const x=random()*size,y=random()*size,w=8+random()*54,h=18+random()*150;
    color.fillStyle=random()<.55?'rgba(91,72,52,.035)':'rgba(245,225,190,.055)';
    color.fillRect(x,y,w,h);
    relief.fillStyle=`rgba(128,128,128,${.025+random()*.055})`;
    relief.fillRect(x,y,w,h);
    rough.fillStyle=`rgba(105,105,105,${.025+random()*.06})`;
    rough.fillRect(x,y,w,h);
  }

  // Fine grain adds a subtle, non-repeating finish without a large texture download.
  for(let i=0;i<42000;i++) {
    const x=random()*size,y=random()*size,r=.35+random()*1.5,shade=random()<.5?52:245,alpha=.025+random()*.075;
    color.fillStyle=`rgba(${shade},${shade===52?42:235},${shade===52?31:214},${alpha})`;
    color.fillRect(x,y,r,r);
    const height=Math.round(118+random()*25);
    relief.fillStyle=`rgba(${height},${height},${height},.2)`;relief.fillRect(x,y,r,r);
  }

  const colorMap=new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace=THREE.SRGBColorSpace;
  colorMap.wrapS=colorMap.wrapT=THREE.RepeatWrapping;
  colorMap.repeat.set(2.4,2.4);
  colorMap.anisotropy=4;

  const bumpMap=new THREE.CanvasTexture(reliefCanvas);
  bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;
  bumpMap.repeat.copy(colorMap.repeat);
  bumpMap.anisotropy=4;

  const roughnessMap=new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;
  roughnessMap.repeat.copy(colorMap.repeat);
  roughnessMap.anisotropy=4;

  return {colorMap,bumpMap,roughnessMap};
}

const {colorMap:stoneMap,bumpMap:stoneBumpMap,roughnessMap:stoneRoughnessMap}=drawStoneMaps();
const stoneOptions={map:stoneMap,bumpMap:stoneBumpMap,bumpScale:.035,roughnessMap:stoneRoughnessMap,roughness:.97};

export { stoneMap };
export const stone=new THREE.MeshStandardMaterial({...stoneOptions,color:0xd7c4a5});
export const facadeMats=[0xd7c4a5,0xc8b394,0xe0ceb0,0xcdbb9c].map(color=>new THREE.MeshStandardMaterial({...stoneOptions,color}));
export const paleStone=new THREE.MeshStandardMaterial({...stoneOptions,bumpScale:.025,color:0xe4d4b9,roughness:.96});
export const shadowStone=new THREE.MeshStandardMaterial({...stoneOptions,bumpScale:.03,color:0x88745d,roughness:.99});
export const innerStone=new THREE.MeshStandardMaterial({color:0x74604d,roughness:1});

const grassCanvas=makeCanvas(512),grassCtx=grassCanvas.getContext('2d'),grassRandom=seededRandom(0x6A455);
grassCtx.fillStyle='#84916a';grassCtx.fillRect(0,0,512,512);
for(let i=0;i<24000;i++) {
  const light=grassRandom()<.54,alpha=.025+grassRandom()*.12;
  grassCtx.fillStyle=light?`rgba(188,180,129,${alpha})`:`rgba(37,57,40,${alpha})`;
  grassCtx.beginPath();
  grassCtx.ellipse(grassRandom()*512,grassRandom()*512,.6+grassRandom()*2.6,.35+grassRandom()*1.5,grassRandom()*Math.PI,0,Math.PI*2);
  grassCtx.fill();
}
export const grassMap=new THREE.CanvasTexture(grassCanvas);
grassMap.colorSpace=THREE.SRGBColorSpace;
grassMap.wrapS=grassMap.wrapT=THREE.RepeatWrapping;
grassMap.repeat.set(270,270);
export const groundMat=new THREE.MeshStandardMaterial({map:grassMap,color:0xd1d0b3,roughness:1});

// Shared weathered timber used by the exposed arena machinery.
export const timber=new THREE.MeshStandardMaterial({color:0x69513a,roughness:.94});
