"""Build a registered polycentric Colosseum ground-plan trace.

This script intentionally rejects the empty registration template. It only
creates geometry from explicit measured arc and wall records; it never fills
missing coordinates with an ellipse or equal-angle sectors.
"""
from pathlib import Path
import json, math, hashlib
import bpy

ROOT = Path(__file__).resolve().parents[2]
INPUT = ROOT / "data/polycentric_plan_registration.json"
OUTPUT = ROOT / "artifacts/polycentric-plan-audit.json"

def require_registered(data):
    if data.get("status") != "registered":
        raise ValueError("Registration is unregistered: populate measured data before generating archaeological geometry")
    image = data["image"]
    if not image.get("width_px") or not image.get("height_px") or not image.get("affine_pixel_to_model"):
        raise ValueError("Image dimensions and affine pixel-to-model transform are required")
    centres = data.get("construction_centres", {})
    if len([v for v in centres.values() if isinstance(v, list) and len(v) == 2]) != 4:
        raise ValueError("Exactly four measured construction centres are required")
    if not data.get("boundary_arcs"):
        raise ValueError("At least one explicitly traced boundary arc is required")
    if not data.get("radial_walls"):
        raise ValueError("Measured radial wall bearings are required")

def dist(a, b):
    return math.hypot(a[0]-b[0], a[1]-b[1])

def validate(data):
    require_registered(data)
    c = data["construction_centres"]
    pts = [c[k] for k in ("long_axis_end_a","long_axis_end_b","cross_axis_end_a","cross_axis_end_b")]
    # The two diagonal midpoints of a rhombus coincide.
    m1=((pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2)
    m2=((pts[2][0]+pts[3][0])/2,(pts[2][1]+pts[3][1])/2)
    err=dist(m1,m2)
    if err > data["tolerance"]["rhombus_m"]:
        raise ValueError(f"Construction centres do not form the declared rhombus: midpoint error {err:.4f} m")
    for i, arc in enumerate(data["boundary_arcs"]):
        if arc["radius_m"] <= 0 or arc["end_rad"] <= arc["start_rad"]:
            raise ValueError(f"Invalid boundary arc {i}")
        if not arc.get("source_note"):
            raise ValueError(f"Boundary arc {i} is missing source annotation")
    for i, wall in enumerate(data["radial_walls"]):
        if wall["outer_radius_m"] <= wall["inner_radius_m"]:
            raise ValueError(f"Invalid radial wall radii at record {i}")
        if wall.get("focal_centre") not in c:
            raise ValueError(f"Unknown focal centre at radial wall record {i}")
    return {"rhombus_midpoint_error_m": round(err,6),
            "arc_count":len(data["boundary_arcs"]),
            "radial_wall_count":len(data["radial_walls"])}

def make_plan(data):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    curve=bpy.data.curves.new("Registered polycentric boundary arcs","CURVE")
    curve.dimensions="3D"; curve.bevel_depth=0.035; curve.bevel_resolution=2
    for arc in data["boundary_arcs"]:
        spline=curve.splines.new("POLY")
        count=max(8,int(abs(arc["end_rad"]-arc["start_rad"])*arc["radius_m"]*8))
        spline.points.add(count)
        cx,cy=arc["centre_m"]
        for i,p in enumerate(spline.points):
            t=i/count
            a=arc["start_rad"]+(arc["end_rad"]-arc["start_rad"])*t
            p.co=(cx+arc["radius_m"]*math.cos(a),cy+arc["radius_m"]*math.sin(a),0,1)
    obj=bpy.data.objects.new("Measured four-centre boundary trace",curve)
    bpy.context.collection.objects.link(obj)
    walls=[]
    for wall in data["radial_walls"]:
        origin=data["construction_centres"][wall["focal_centre"]]
        a=wall["bearing_rad"]; r0=wall["inner_radius_m"]; r1=wall["outer_radius_m"]
        walls.append({"name":wall["name"],"start_m":[origin[0]+r0*math.cos(a),origin[1]+r0*math.sin(a)],
                      "end_m":[origin[0]+r1*math.cos(a),origin[1]+r1*math.sin(a)],
                      "focal_centre":wall["focal_centre"],"classification":wall.get("classification","standard")})
    audit=validate(data)
    payload={"status":"registered_provisional","source":data["source"],"units":"metres",
             "construction_centres_m":data["construction_centres"],"radial_wall_segments":walls,
             "validation":audit,"input_sha256":hashlib.sha256(INPUT.read_bytes()).hexdigest(),
             "warning":"Registration is provisional until compared with a modern measured survey."}
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    OUTPUT.write_text(json.dumps(payload,indent=2)+"\\n",encoding="utf-8")
    return payload

def main():
    data=json.loads(INPUT.read_text(encoding="utf-8"))
    make_plan(data)
    print(OUTPUT.read_text(encoding="utf-8"))

if __name__=="__main__":
    main()
