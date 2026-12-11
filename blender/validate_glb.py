#!/usr/bin/env python3
"""Validate the browser GLB without requiring Blender or third-party packages."""
import json
import struct
import sys
from pathlib import Path

path = Path(sys.argv[1] if len(sys.argv) > 1 else "output/colosseum.glb")
data = path.read_bytes()
if len(data) < 20:
    raise SystemExit("GLB is truncated")
magic, version, declared_length = struct.unpack_from("<4sII", data, 0)
if magic != b"glTF" or version != 2:
    raise SystemExit("Expected a glTF 2.0 binary (GLB)")
if declared_length != len(data):
    raise SystemExit(f"GLB length mismatch: header={declared_length}, actual={len(data)}")
chunk_length, chunk_type = struct.unpack_from("<II", data, 12)
if chunk_type != 0x4E4F534A or 20 + chunk_length > len(data):
    raise SystemExit("GLB JSON chunk is missing or malformed")
document = json.loads(data[20:20 + chunk_length].decode("utf-8").rstrip(" \t\r\n\0"))
nodes = document.get("nodes", [])
names = [node.get("name", "") for node in nodes]
helpers = [name for name in names if name.startswith("Section |")]
if helpers:
    raise SystemExit("Cutaway-only helpers leaked into browser GLB: " + ", ".join(helpers[:8]))
if not names:
    raise SystemExit("GLB contains no named scene nodes")
buttress_stones = [
    name for name in names
    if "buttress" in name and
    ("brick face course" in name or "tapered brick mass" in name)
]
if len(buttress_stones) < 20:
    raise SystemExit(f"Expected detailed Stern/Valadier buttress masonry, found {len(buttress_stones)} stones")
for buttress in ("Stern", "Valadier"):
    if not any(name == f"{buttress} buttress | tapered brick mass" for name in names):
        raise SystemExit(f"Missing surviving {buttress} buttress")

# The present-day southern collapse must not be silently rebuilt as a complete
# amphitheatre. Check each surviving arcade register independently.
for level in (1, 2, 3):
    arches = [name for name in names
              if name.startswith(f"L{level} bay ") and "voussoir arch" in name]
    if len(arches) < 30:
        raise SystemExit(
            f"Surviving northern façade arcade L{level} is incomplete: "
            f"found {len(arches)} arches"
        )

# Only the ground register may retain occasional southern pier stumps;
# upper southern arcades are absent by design.
for level in (2, 3, 4):
    southern_upper_arches = [
        name for name in names
        if name.startswith(f"L{level} bay ") and "voussoir arch" in name
    ]
    if len(southern_upper_arches) > 55:
        raise SystemExit(
            f"Upper arcade L{level} looks unnaturally complete: "
            f"{len(southern_upper_arches)} arches"
        )

entrances = [name for name in names
             if name.startswith("Main entrance ") and "| monumental arch" in name]
if len(entrances) != 3:
    raise SystemExit(f"Expected three surviving axial portals, found {len(entrances)}")
if sum(name.startswith("Southern paving | slab") for name in names) != 129:
    raise SystemExit("Modern southern archaeological paving inventory is incomplete")

print(
    f"GLB validation passed: {len(nodes)} nodes; no cutaway helpers; "
    f"{len(buttress_stones)} buttress course stones; "
    f"façade registers and southern ruin inventory checked."
)
