#!/usr/bin/env python3
"""Validate the transcribed Codex Coner access-topology counts and semantics."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "ashby-access-topology.json"

def main():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    level2 = data["level_2"]
    sequence = level2["sequence_codes"]
    expected = {"O", "C", "E", "T", "TO"}
    assert len(sequence) == 20, f"Expected 20 bays per quadrant, got {len(sequence)}"
    assert set(sequence) <= expected, f"Unknown level-2 code: {set(sequence) - expected}"
    assert level2["quadrant_count"] * level2["bays_per_quadrant"] == 80
    assert sequence.count("T") + sequence.count("TO") > 0
    assert level2["registration"]["global_bay_indices"] is None
    assert level2["registration"]["angular_bearings"] is None

    level3 = data["level_3"]
    assert level3["access_point_circuits"] == 3
    assert level3["opening_count_per_circuit"] == [16, 16, 16]
    assert sum(level3["opening_count_per_circuit"]) == 48
    assert level3["seat_stair_flights_total"] == 8
    assert level3["seat_stair_flights_shown"] == 4
    assert level3["registration"]["opening_to_level_2_bay_mapping"] is None

    sections = data["sectional_evidence"]
    assert sections["ashby_39"]["composite_sections"] == 3
    assert sections["ashby_39"]["stair_a"]["plan_footprint_wedges"] == 2
    assert sections["ashby_39"]["stair_b"]["plan_footprint_wedges"] == 1
    assert sections["ashby_39"]["stair_a"]["starts_at"] != sections["ashby_39"]["stair_b"]["starts_at"]
    assert sections["ashby_39a"]["footprint_wedges"] == [2, 1]
    assert "three adjacent" in sections["ashby_39"]["interpretation"]

    print("Ashby access topology validated:")
    print(f"  Level 2: {len(sequence)} entries/quadrant × 4 = 80 peripheral bays")
    print(f"  Level 3: {level3['access_point_circuits']} circuits × 16 = 48 access openings")
    print(f"  Seat stair flights: {level3['seat_stair_flights_shown']} shown / {level3['seat_stair_flights_total']} documented")

if __name__ == "__main__":
    main()
