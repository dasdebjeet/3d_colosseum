# Development Blender preview deployment

The development foundation branch is `feature/radial-bay-foundation`.

## Automatic publishing

A push to the development foundation branch (including a merged pull request) runs
`.github/workflows/deploy-pages.yml`. The workflow builds the production root from
`main`, then builds the merged development source with Blender and overlays only
the development paths into the Pages artifact.

- `/dev/` — development landing page, with the Blender structural-bay viewer.
- `/previews/` — preview index.
- `/previews/development/` — stable URL for the latest Blender preview built from the merged development branch. Each successful development merge replaces this latest snapshot.

The preview build regenerates `public/models/radial-bay.glb` with
`scripts/blender/build_radial_bay.py` and verifies that the GLB and geometry audit
exist before uploading the Pages artifact. The viewer loads the GLB from the
preview's own base path, so it does not fall back to the production Three.js scene.

## Production isolation

The site root is copied from a build of `main`. Development files are added only
under `dev/` and `previews/`. The development workflow uses the separate
`github-pages-development` environment because the production `github-pages`
environment is restricted to the production deployment branch.

The development validation workflow is named `Development build and verify` so
the legacy Pages publisher, which listens for `Build and verify`, does not race
the development preview publisher.

## Archaeological status

The viewer presents the current Blender structural-bay prototype. Its dimensions
and nominal sector geometry remain provisional until the polycentric ground-plan
registration is populated with measured source data.
