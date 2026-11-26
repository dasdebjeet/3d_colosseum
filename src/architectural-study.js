import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');
const status = document.querySelector('#status');
const viewButtons = [...document.querySelectorAll('[data-view]')];
const toolButtons = [...document.querySelectorAll('[data-tool]')];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x242923);

let camera = new THREE.PerspectiveCamera(38, 1, 0.1, 2000);
camera.up.set(0, 1, 0);
let controls;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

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
let model;
let orthographic = false;
let autoRotate = false;
let wireframe = false;
const originalWireframe = new Map();

function updateButton(button, pressed) {
  button.setAttribute('aria-pressed', String(pressed));
}

function createControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.screenSpacePanning = false;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 1.1;
}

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
    updateButton(button, button.dataset.view === name);
  }
}

function setProjection(useOrthographic) {
  if (orthographic === useOrthographic) return;

  const position = camera.position.clone();
  const up = camera.up.clone();
  const target = controls.target.clone();
  const aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
  const halfHeight = modelRadius * 1.65;

  controls.dispose();
  if (useOrthographic) {
    camera = new THREE.OrthographicCamera(
      -halfHeight * aspect, halfHeight * aspect,
      halfHeight, -halfHeight, 0.05, modelRadius * 40,
    );
  } else {
    camera = new THREE.PerspectiveCamera(
      38, aspect, Math.max(0.05, modelRadius / 1000), modelRadius * 30,
    );
  }

  camera.position.copy(position);
  camera.up.copy(up);
  camera.lookAt(target);
  createControls();
  controls.target.copy(target);
  controls.minDistance = Math.max(2, modelRadius * 0.18);
  controls.maxDistance = modelRadius * 12;
  controls.update();

  orthographic = useOrthographic;
  const projectionButton = document.querySelector('[data-tool="projection"]');
  updateButton(projectionButton, orthographic);
  projectionButton.textContent = orthographic ? 'Perspective' : 'Orthographic';
}

viewButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setView(button.dataset.view === 'reset' ? 'perspective' : button.dataset.view);
  });
});

toolButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const tool = button.dataset.tool;

    if (tool === 'projection') {
      setProjection(!orthographic);
    } else if (tool === 'grid') {
      if (grid) grid.visible = !grid.visible;
      updateButton(button, Boolean(grid?.visible));
    } else if (tool === 'rotate') {
      autoRotate = !autoRotate;
      if (controls) controls.autoRotate = autoRotate;
      updateButton(button, autoRotate);
    } else if (tool === 'wireframe') {
      wireframe = !wireframe;
      if (model) {
        model.traverse((object) => {
          if (!object.isMesh) return;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) {
            if (!originalWireframe.has(material)) originalWireframe.set(material, material.wireframe);
            material.wireframe = wireframe ? true : originalWireframe.get(material);
            material.needsUpdate = true;
          }
        });
      }
      updateButton(button, wireframe);
    }
  });
});

createControls();

new GLTFLoader().load(
  import.meta.env.BASE_URL + 'models/radial-bay.glb',
  (gltf) => {
    model = gltf.scene;
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!originalWireframe.has(material)) originalWireframe.set(material, material.wireframe);
        material.side = THREE.DoubleSide;
        if (wireframe) material.wireframe = true;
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
    status.textContent = 'Blender radial bay loaded · inspection tools ready';
  },
  (event) => {
    if (event.total) {
      status.textContent = 'Loading Blender model · ' + Math.round(event.loaded / event.total * 100) + '%';
    }
  },
  (error) => {
    console.error('Blender radial-bay GLB failed to load', error);
    status.textContent = 'Blender model unavailable · inspect build logs';
  },
);

function resize() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (camera.isPerspectiveCamera) {
    camera.aspect = width / height;
  } else {
    const halfHeight = modelRadius * 1.65;
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
  }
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
