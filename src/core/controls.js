import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { camera } from './camera.js';
import { renderer } from './renderer.js';

// Configure the original orbit controls for intuitive Colosseum exploration.
export const controls = new OrbitControls(camera, renderer.domElement);

controls.target.set(0, 24, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.055;

controls.minDistance = 78;
controls.maxDistance = 560;
controls.maxPolarAngle = Math.PI * 0.49;
