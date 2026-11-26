import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const viewport=document.querySelector('#viewport');
const status=document.querySelector('#status');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x242923);
const camera=new THREE.PerspectiveCamera(38,1,.1,500); camera.position.set(34,24,34);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
viewport.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true; controls.dampingFactor=.06; controls.target.set(12,5,0);
controls.minDistance=8; controls.maxDistance=100;
scene.add(new THREE.HemisphereLight(0xe8e0cc,0x4a4032,2));
const key=new THREE.DirectionalLight(0xffe5bd,3.1); key.position.set(-12,26,18); scene.add(key);
const fill=new THREE.DirectionalLight(0xc2d4df,1.2); fill.position.set(22,12,-18); scene.add(fill);
const grid=new THREE.GridHelper(48,48,0x777565,0x4a4b40); grid.position.set(12,-.8,0); scene.add(grid);
new GLTFLoader().load(
  \`${import.meta.env.BASE_URL}models/cavea-prototype.glb\`,
  (gltf)=>{
    const model=gltf.scene;
    model.traverse((o)=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    scene.add(model);
    const bounds=new THREE.Box3().setFromObject(model);
    controls.target.copy(bounds.getCenter(new THREE.Vector3()));
    status.textContent='Model loaded · orbit to inspect';
  },
  undefined,
  (error)=>{console.error('Blender prototype failed to load',error);status.textContent='Model unavailable · inspect Actions log';}
);
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(viewport); resize();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);} animate();
