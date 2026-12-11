#!/usr/bin/env python3
"""Validate the four presentation renders and build report using stdlib only."""
import json
import struct
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else "output")
required = ("colosseum-south.png", "colosseum-exterior.png",
            "colosseum-cutaway.png", "colosseum-hypogeum.png")
minimum_bytes = 25_000
signatures = {}
for filename in required:
    path = root / filename
    if not path.is_file():
        raise SystemExit(f"Missing required review render: {path}")
    data = path.read_bytes()
    if len(data) < minimum_bytes or data[:8] != b"\x89PNG\r\n\x1a\n":
        raise SystemExit(f"Render is empty, truncated, or not PNG: {path}")
    if len(data) < 24:
        raise SystemExit(f"PNG header is truncated: {path}")
    width, height = struct.unpack_from(">II", data, 16)
    if width < 800 or height < 600:
        raise SystemExit(f"Render resolution too small: {filename} ({width}x{height})")
    signatures[filename] = (width, height, len(data))
if len({(w, h) for w, h, _ in signatures.values()}) != 1:
    raise SystemExit("Presentation renders do not share a consistent resolution")
report_path = root / "build-report.json"
if not report_path.is_file():
    raise SystemExit(f"Missing build report: {report_path}")
report = json.loads(report_path.read_text(encoding="utf-8"))
for key in ("mesh_objects", "facade_bays", "cavea_rows", "hypogeum",
            "southern_paving_slabs", "pillar_imprints", "southern_arch_numbers"):
    if key not in report:
        raise SystemExit(f"Build report is missing required field: {key}")
if report["southern_paving_slabs"] != 129 or report["pillar_imprints"] != 44:
    raise SystemExit("Present-day southern archaeological inventory is incomplete")
print("Render artifact validation passed:")
for name, (width, height, size) in signatures.items():
    print(f"  {name}: {width}x{height}, {size:,} bytes")
print(f"  build report: {report['mesh_objects']:,} mesh objects; "
      f"{report['facade_bays']} façade bays; {report['cavea_rows']} cavea rows")
