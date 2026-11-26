# 3D Colosseum

An immersive, procedural 3D reconstruction of the Roman Colosseum and its surrounding archaeological landscape, built with **Three.js** and **Vite**.

**[Explore the live experience](https://dasdebjeet.github.io/3d_colosseum/)**

## Overview

This project recreates the Flavian Amphitheatre in an interactive 3D scene. The Colosseum is procedurally assembled from geometry, with a surrounding Roman-inspired urban environment and a continuously changing sky and lighting system.

The experience is designed to be explored directly in the browser—no installation is required to view the live demo.

## Features

- **Procedural architecture** — a multi-storey elliptical amphitheatre with repeated arches, columns, masonry details, seating, and a partially collapsed section.
- **Exposed hypogeum** — an arena-floor opening reveals the underground passages and timber hoisting structures.
- **Surrounding environment** — archaeological grounds, paved paths, landscaped park areas, trees, street layouts, and procedural city buildings.
- **Dynamic day–night cycle** — changing sky colours, sun position, lighting, fog, stars, moonlight, and artificial lamps.
- **Living environment** — animated visitors, road traffic, birds, drifting clouds, and gently moving tree canopies.
- **Interactive camera** — orbit around the monument, inspect the architecture, and zoom in or out.
- **Performance-conscious rendering** — instanced geometry and managed shadow-map updates help keep the scene responsive.

## Controls

| Interaction | Action |
|---|---|
| Click and drag | Orbit the camera around the scene |
| Scroll | Zoom in and out |
| Time slider | Set the time of day |
| Play / Pause | Resume or pause the automatic day–night cycle |

The time control is displayed in the weather panel in the live experience.

## Technology

- [Three.js](https://threejs.org/) — 3D rendering and scene construction
- [Vite](https://vite.dev/) — development server and production build
- JavaScript (ES modules)
- HTML and CSS

## Run locally

### Requirements

- Node.js
- npm

### Setup

```bash
git clone https://github.com/dasdebjeet/3d_colosseum.git
cd 3d_colosseum
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

### Production build

```bash
npm run build
npm run preview
```

The production files are generated in the `dist/` directory.

## Project structure

```text
3d_colosseum/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
├── src/
│   ├── core/
│   │   ├── camera.js
│   │   ├── controls.js
│   │   ├── renderer.js
│   │   └── scene.js
│   ├── main.js
│   └── style.css
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

The `src/core/` modules configure the shared scene, camera, renderer, and orbit controls. The procedural environment, architecture, animation, and time-of-day system are currently coordinated from `src/main.js`.

## Deployment

The project is published with **GitHub Pages** using GitHub Actions. Commits pushed to `main` trigger the workflow, which installs dependencies, builds the Vite app, and deploys the generated `dist/` directory.

**Live URL:** https://dasdebjeet.github.io/3d_colosseum/

---

Created as an exploration of procedural 3D graphics, interactive environments, and real-time rendering on the web.
