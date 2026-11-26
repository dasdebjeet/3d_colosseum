import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');
const status = document.querySelector('#status');
const viewButtons = [...document.querySelectorAll('[data-view]')];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x242923);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 2000);
camera.up.set(0, 1, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.screenSpacePanning = false;

scene.add(new THREE.HemisphereLight(0xe8e0cc, 0x4a4032, 2.1));
const key = new THREE.DirectionalLight(0xffe5bd, 3.2);
key.position.set(-35, 55, 42);
key.castShadow = true;
scene.add(key);
const fill = new THREE.DirectionalLight(0xc2d4df, 1.35);
fill.position.set(45, 24, -38);
scene.add(fill);

let modelCenter = new THREE.Vector3(59, 7, 0);
let modelRadius = 20;
let grid;

function setView(name) {
  const target = modelCenter.clone();
  const distance = modelRadius * 2.8;
  camera.up.set(0, 1, 0);

  if (name === 'plan') {
    camera.position.copy(target).add(new THREE.Vector3(0, distance * 1.2, 0));
    camera.up.set(0, 0, -1);
  } else if (name === 'elevation') {
    camera.position.copy(target).add(new THREE.Vector3(0, distance * 0.12, distance));
  } else {
    camera.position.copy(target).add(new THREE.Vector3(distance * 0.95, distance * 0.78, distance * 1.2));
  }

  camera.lookAt(target);
  camera.updateProjectionMatrix();
  controls.target.copy(target);
  controls.minDistance = Math.max(2, modelRadius * 0.18);
  controls.maxDistance = modelRadius * 12;
  controls.update();

  for (const button of viewButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.view === name));
  }
}

viewButtons.forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view === 'reset' ? 'perspective' : button.dataset.view));
});

new GLTFLoader().load(
  import.meta.env.BASE_URL + 'models/radial-bay.glb',
  (gltf) => {
    const model = gltf.scene;
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      if (object.material) {
        object.material.side = THREE.DoubleSide;
      }
    });
    scene.add(model);

    const bounds = new THREE.Box3().setFromObject(model);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    modelCenter.copy(sphere.center);
    modelRadius = Math.max(sphere.radius, 1);

    grid = new THREE.GridHelper(Math.max(100, modelRadius * 5), 50, 0x777565, 0x4a4b40);
    grid.position.set(modelCenter.x, bounds.min.y - 0.12, modelCenter.z);
    scene.add(grid);

    camera.near = Math.max(0.05, modelRadius / 1000);
    camera.far = modelRadius * 30;
    setView('perspective');
    status.textContent = 'Blender radial bay loaded · orbit to inspect';
  },
  (event) => {
    if (event.total) {
      status.textContent = 'Loading Blender model · ' + Math.round(event.loaded / event.total * 100) + '%';
    }
  },
  (error) => {
    console.error('Blender radial-bay GLB failed to load', error);
    status.textContent = 'Blender model unavailable · inspect build logs';
  }
);

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
new ResizeObserver(resize).observe(viewport);
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
