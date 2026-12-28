import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      output: {
        // Keep Three.js core and its addons in a stable vendor chunk. This
        // reduces the entry bundle, allows browser caching across app edits,
        // and avoids mixing the renderer library with procedural scene code.
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three-vendor";
        }
      }
    }
  }
});
