import * as THREE from 'three';

// Perspective camera configured for the original elevated three-quarter view.
export const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  1.5,
  1900
);

// Reveal the Colosseum and its surrounding urban environment.
camera.position.set(245, 360, 182);
