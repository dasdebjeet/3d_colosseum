import * as THREE from 'three';

import { scene } from '../core/scene.js';

// Build the animated birds, drifting cloud sprites, and human visitors.
// Their lightweight state records are returned for the central update loop.
export function createEntities({ root, RX, RZ }) {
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

  return { birds, skyClouds, dayCloudColor, nightCloudColor, sunsetCloudColor, visitors, parkPeople };
}
