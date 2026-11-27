# Colosseum architectural reconstruction

## Why the geometry pipeline is changing

The previous implementation assembled the cavea, vomitoria, galleries, vaults and piers as independent Three.js primitives. Their radii, elevations and rotations were tuned separately. That made stair pitch, headroom, vault springings, gallery datums and support continuity difficult to keep coherent.

The new pipeline separates architectural authoring from web presentation:

- Blender + Python: metric architectural solids, repeatable geometry, vaults, bevels, materials and GLB export.
- Three.js: browser rendering, orbit controls, lighting, interaction and eventual integration into the full scene.
- GitHub Actions: deterministic headless generation, rendered snapshots, build and runtime checks.

Three.js remains the runtime renderer. Blender is an authoring and geometry-generation tool.

## First prototype

The initial asset is one representative radial section, not a claim that the full Colosseum has been rebuilt. It includes five named seating registers, level praecinctiones, three connected descending vomitorium flights, 180 mm stair rises, 420 mm goings, an open cutaway stair vault, three supported ambulacra with transverse voussoir ribs, ground-to-springing piers, a continuous sloping tufa core beneath the cavea, an upper timber register and a stone colonnade. The seating benches and risers are split around the vomitorium opening, and the stair flights, seating, gallery floors, piers and vault springings share one section centreline so the access route passes through the cavea rather than sitting in a separate parallel plane. A rear retaining wall and exposed ashlar courses complete the section edge.

The Blender script uses metres and documents its coordinate convention. Row counts and elevations are reconstruction parameters, not exact archaeological survey dimensions.

## Research basis

- Supplied section diagram: https://www.architecturecourses.org/sites/default/files/2026-07/colosseum-section-diagram.png
- Official Colosseum architecture guide: https://colosseo-roma.it/en/explore/coliseum/architecture/
- Structural study of radial and concentric walls and inclined vaults: https://www.ilasl.org/Scienze/article/download/872/884
- Blender Geometry Nodes: https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/
- Blender glTF export: https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html

## Acceptance checks

A successful export proves only that the asset can be generated. It does not prove architectural accuracy. Review the section in orthographic side view and three-quarter view; verify stair pitch, landings, clear headroom, vault thickness, springings, gallery floor levels, pier continuity and seat-to-aisle junctions. Check the model in the browser for GLB loading and interaction.

Only after the representative bay is accepted should the shared parametric rules be extended around the elliptical plan. The complete model must share one coordinate system for ellipse radii, radial bay angles, level datums, stair dimensions and vault profiles.
