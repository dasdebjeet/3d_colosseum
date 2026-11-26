import { defineConfig } from 'vite';

// Use Vite's native multi-page output. Keeping module entry points external
// preserves the relative URLs of shared Three.js chunks (OrbitControls,
// GLTFLoader, and the application modules) across both HTML pages.
export default defineConfig({
  base: '/3d_colosseum/',
  build: {
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        main: 'index.html',
        architecturalStudy: 'architectural-study.html',
      },
    },
  },
});
