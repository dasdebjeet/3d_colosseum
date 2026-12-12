# 3D Colosseum — Blender reconstruction

A procedural, editable reconstruction of the Flavian Amphitheatre. Blender is the source of truth. GitHub Actions validates each development build, publishes the development preview gallery to GitHub Pages, and retains the generated files as downloadable workflow artifacts. The final-release route remains separate and unpublished until visual acceptance.

## Live site

- **Project home:** https://dasdebjeet.github.io/3d_colosseum/
- **Final model:** https://dasdebjeet.github.io/3d_colosseum/final/
- **Latest development build:** https://dasdebjeet.github.io/3d_colosseum/development/
- **Build previews:** https://dasdebjeet.github.io/3d_colosseum/previews/

The final route is intentionally separate from development. It remains marked as in progress until the accepted Blender model is approved. Successful `development` CI runs publish the interactive 3D viewer and supporting renders to the development route; the final route remains a placeholder.

## Build locally

Requirements: Blender 5.3.1 (the version used for local preview and CI) with the glTF exporter enabled.

```bash
blender --background --python blender/build_colosseum.py
```

Generated files in `output/`:
- `colosseum.blend` — editable Blender scene
- `colosseum.glb` — browser-viewable 3D model (exported by preview and final builds)
- `colosseum-south.png` — southern ruin elevation
- `colosseum-exterior.png` — exterior presentation render
- `colosseum-three-quarter.png` — three-quarter hero view
- `colosseum-interior-wall.png` — view through the southern collapse
- `colosseum-cutaway.png` — structural sectional render
- `colosseum-hypogeum.png` — hypogeum detail render (final-quality build)
- `build-report.json` — geometry inventory and validation
- `preview-renders.json` — commit-stamped preview render QA report (preview build)

## Continuous integration

GitHub Actions runs the Blender 5.3.1 preview build on pushes to `development`, pull requests targeting `development`, and manual runs on that branch. The workflow:

- downloads and checksum-verifies the official Blender 5.3.1 Linux build;
- runs the procedural builder in preview mode with five 900 × 700 review renders (50% of the 1800 × 1400 camera frame); local previews use the same default;
- exports and verifies `colosseum.glb` for the browser-based 3D viewer; verifies the saved `.blend`, all five current preview renders, the commit-stamped QA report, and the expected geometry inventory;
- uploads the complete `output/` directory as a downloadable Actions artifact for 30 days.

The workflow is CI-only. It does not check out or modify `main`, build a release, publish GitHub Pages, or deploy anything. Visual acceptance remains a local Blender review.

## Publishing

The development preview at `/development/` is refreshed automatically after a successful `development` build. The root project page and final-release placeholder are preserved. Publishing the approved final model remains a deliberate, manual step after visual and structural acceptance.

## Repository map

- `blender/build_colosseum.py` — procedural scene builder and GLB exporter
- `.github/workflows/blender-build.yml` — Blender 5.3.1 CI build, validation and artifact retention (no deployment)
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
