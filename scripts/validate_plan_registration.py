#!/usr/bin/env python3
"""Validate Codex Coner plan-registration metadata without inventing control points."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "ashby-plan-registration.json"

def main():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    sheet = data["common_sheet"]
    assert (sheet["paper_width_mm"], sheet["paper_height_mm"]) == (164, 231)
    sources = data["sources"]
    assert set(sources) == {"ashby_2", "ashby_3", "ashby_4", "ashby_5"}
    for key in ("ashby_2", "ashby_4"):
        assert sources[key]["side"] == "recto"
        assert sources[key]["orientation_transform"] == "identity_after_page_rectification"
    for key in ("ashby_3", "ashby_5"):
        assert sources[key]["side"] == "verso"
        assert sources[key]["orientation_transform"] == "determine_handedness_from_architectural_landmarks"
    assert data["geometric_constraints"]["peripheral_bay_count"] == 80
    assert data["geometric_constraints"]["focus_count"] == 4
    method = data["registration_method"]
    assert method["required_control_points_per_source"] >= 4
    points = method["control_points"]
    if points:
        raise SystemExit("Control points are not yet approved; do not fit a transform from unreviewed picks.")
    assert data["status"] == "orientation_resolved_geometry_not_fitted"
    print("Codex plan-registration metadata validated.")
    print("  4 source drawings: 2 recto, 2 verso")
    print("  Verso handedness must be verified against architectural landmarks")
    print("  Metric fit: pending manually verified control points (no fabricated coordinates)")

if __name__ == "__main__":
    main()
