# 3D Colosseum — Blender reconstruction

A procedural, editable reconstruction of the Flavian Amphitheatre. Blender is the source of truth; GitHub Pages hosts both the latest development preview and the accepted final release.

## Live site

- **Project home:** https://dasdebjeet.github.io/3d_colosseum/
- **Final model:** https://dasdebjeet.github.io/3d_colosseum/final/
- **Latest development build:** https://dasdebjeet.github.io/3d_colosseum/development/
- **Build previews:** https://dasdebjeet.github.io/3d_colosseum/previews/

The final route is intentionally separate from development. It remains marked as in progress until the accepted Blender model is merged to `main`. Development commits publish a fresh interactive preview and downloadable build files.

## Build locally

Requirements: Blender 4.x or later with the glTF exporter enabled.

```bash
blender --background --python blender/build_colosseum.py
```

Generated files in `output/`:
- `colosseum.blend` — editable Blender scene
- `colosseum.glb` — browser-viewable 3D model
- `colosseum-exterior.png` — exterior presentation render
- `colosseum-cutaway.png` — interior/cutaway render
- `build-report.json` — geometry inventory and validation

## Publishing

GitHub Actions builds the development source and deploys the Pages site on pushes to `development`. The latest preview is available at `/development/`; a commit-linked snapshot is written under `/previews/<commit-sha>/`. Build artifacts are also retained in Actions for 90 days.

When the reconstruction is accepted and merged into `main`, the same workflow builds that source into the stable `/final/` route. The final release never points at an unreviewed development build.

## Repository map

- `blender/build_colosseum.py` — procedural scene builder and GLB exporter
- `.github/workflows/blender-build.yml` — Blender build, artifact retention and Pages deployment
- `docs/ROADMAP.md` — milestones and acceptance checks
- `references/colosseum/README.md` — sourced visual reference gallery

This is a personal architectural reconstruction, not a survey-grade digital twin.

## One-click local live preview (Windows)

After the one-time setup, double-click `Start-Live-Preview.bat`. It uses the installed Blender 5.3.1 at the standard Windows path and the Python launcher (`py`).

The supervisor:
- watches `origin/development` and fast-forwards the local branch only when the working tree is clean;
- runs the preview build locally (no GitHub Actions);
- opens one Blender window and reloads the saved scene after each successful build;
- writes build output to `output/live-preview-build.log`.

Keep the command window open while previewing. Close it with Ctrl+C to stop automatic syncing/building; Blender stays open. Local uncommitted edits are never overwritten: the supervisor pauses syncing when it detects a dirty working tree. Save any manual Blender scene edits elsewhere before an automatic reload.
