import * as THREE from 'three';

// Shared scene containing the Colosseum, surrounding city, lighting, and sky.
export const scene = new THREE.Scene();

scene.fog = new THREE.Fog('#a8cee0', 340, 1250);
scene.background = new THREE.Color('#172238');
