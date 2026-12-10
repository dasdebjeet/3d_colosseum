# Colosseum — Blender reconstruction

A clean, procedural Blender reconstruction of the Flavian Amphitheatre. The source of truth is the editable Blender scene; browser presentation is deliberately deferred until the architectural model is coherent.

## Build

Requirements: Blender 4.x with Python API.

```bash
blender --background --python blender/build_colosseum.py
```

The script writes:
- `output/colosseum.blend` — editable scene
- `output/colosseum-exterior.png` — exterior presentation render
- `output/colosseum-cutaway.png` — interior/cutaway render
- `output/build-report.json` — geometry inventory and validation

## Rebuild principles

- Metric units and one shared coordinate system.
- Elliptical plan; radial bays follow the ellipse rather than a circular shortcut.
- Repeated façade levels, cavea, circulation, arena and hypogeum are generated from shared parameters.
- Archaeological facts are separated from modelling assumptions; provisional dimensions are labelled as such.
- Keep the project focused: build and inspect the monument before adding a website.

## Repository map

- `blender/build_colosseum.py` — procedural Blender scene builder
- `docs/ROADMAP.md` — short milestone plan and acceptance checks
- `references/colosseum/README.md` — sourced visual reference gallery

This is a personal reconstruction project, not a survey-grade digital twin.
