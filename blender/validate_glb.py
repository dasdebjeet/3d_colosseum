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
buttress_stones = [name for name in names if "end buttress" in name and "course" in name]
if len(buttress_stones) < 20:
    raise SystemExit(f"Expected detailed buttress masonry, found {len(buttress_stones)} stones")
print(f"GLB validation passed: {len(nodes)} nodes; no cutaway helpers; {len(buttress_stones)} buttress course stones.")
