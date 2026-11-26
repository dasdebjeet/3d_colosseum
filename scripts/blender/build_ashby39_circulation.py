"""Parametric construction study of the two distinct Ashby 39 stair routes.

The source describes topology and relative direction, not surveyed dimensions or
registered bay coordinates. All metric dimensions in this study are therefore
explicitly provisional. The two routes are kept physically separate.
"""
from pathlib import Path
import json, math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/models/ashby-39-circulation.glb"
AUDIT = ROOT / "artifacts/ashby-39-circulation-audit.json"
PLAN = ROOT / "artifacts/ashby-39-circulation-plan.png"
VIEW = ROOT / "artifacts/ashby-39-circulation-three-quarter.png"
SECTION = ROOT / "artifacts/ashby-39-circulation-section.png"

# Provisional construction parameters (metres); not claimed as survey data.
P = {
    "bay_width": 4.7, "floor_to_floor": 5.2, "stair_width": 1.45,
    "tread_going": 0.30, "riser": 0.18, "landing_depth": 1.8,
    "wall_thickness": 0.28, "slab_thickness": 0.28,
    "vault_rise": 1.55, "vault_thickness": 0.25,
}

def material(name, color, roughness=.9):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    return m

stone = material("Ashby 39 | warm masonry", (.57, .47, .35))
tread_mat = material("Ashby 39 | worn stair stone", (.72, .62, .46))
vault_mat = material("Ashby 39 | vaulted soffit", (.39, .34, .28))
cut_mat = material("Ashby 39 | cutaway surfaces", (.82, .72, .55))
ground_mat = material("Ashby 39 | ground datum", (.12, .14, .13))

def cube(name, loc, dims, mat, rotation=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = dims
    if rotation:
        o.rotation_euler = rotation
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    return o

def beam_between(name, a, b, width, depth, mat):
    mid = (Vector(a) + Vector(b)) / 2
    delta = Vector(b) - Vector(a)
    o = cube(name, mid, (width, delta.length, depth), mat)
    o.rotation_euler[0] = math.atan2(delta.z, delta.y)
    return o

def flight(label, x, y_start, y_end, z_start, z_end, steps, width):
    """Build solid stepped treads and two continuous sloping retaining cheeks."""
    dy = (y_end - y_start) / steps
    dz = (z_end - z_start) / steps
    for i in range(steps):
        y0 = y_start + i * dy
        y1 = y_start + (i + 1) * dy
        z_top = z_start + (i + 1) * dz
        z_bottom = z_start + i * dz
        cube(f"{label} | tread {i+1:02d}", (x, (y0+y1)/2, (z_bottom+z_top)/2),
             (width, abs(dy)+.025, z_top-z_bottom), tread_mat)
    half = width/2
    for side in (-1, 1):
        beam_between(f"{label} | retaining cheek {side:+d}",
                     (x+side*(half+.13), y_start, z_start-.05),
                     (x+side*(half+.13), y_end, z_end+.12),
                     P["wall_thickness"], math.hypot(dy,dz)*steps,
                     stone)
    return {"steps": steps, "start": [x,y_start,z_start], "end": [x,y_end,z_end],
            "rise_m": round(z_end-z_start,3), "run_m": round(abs(y_end-y_start),3)}

def barrel_vault_xz(name, x0, x1, y0, y1, spring, rise, thickness):
    """Closed barrel vault whose arch spans X and whose axis runs along Y."""
    nx, ny = 32, 12
    verts, faces = [], []
    for layer in (0, 1):
        extra = thickness if layer else 0
        for j in range(ny+1):
            y = y0 + (y1-y0)*j/ny
            for i in range(nx+1):
                t = i/nx
                x = x0 + (x1-x0)*t
                z = spring + rise*math.sin(math.pi*t) + extra
                verts.append((x,y,z))
    stride = nx+1
    layer_size = (ny+1)*stride
    def ix(layer,j,i): return layer*layer_size+j*stride+i
    for j in range(ny):
        for i in range(nx):
            faces.append((ix(0,j,i),ix(0,j+1,i),ix(0,j+1,i+1),ix(0,j,i+1)))
            faces.append((ix(1,j,i+1),ix(1,j+1,i+1),ix(1,j+1,i),ix(1,j,i)))
    for j in range(ny):
        faces.extend([
            (ix(0,j,0),ix(1,j,0),ix(1,j+1,0),ix(0,j+1,0)),
            (ix(0,j,nx),ix(0,j+1,nx),ix(1,j+1,nx),ix(1,j,nx))
        ])
    for i in range(nx):
        faces.extend([
            (ix(0,0,i),ix(0,0,i+1),ix(1,0,i+1),ix(1,0,i)),
            (ix(0,ny,i+1),ix(0,ny,i),ix(1,ny,i),ix(1,ny,i+1))
        ])
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(vault_mat); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    return ob

def camera(location, target, scale):
    bpy.ops.object.camera_add(location=location)
    c=bpy.context.object
    c.rotation_euler=(Vector(target)-c.location).to_track_quat("-Z","Y").to_euler()
    c.data.type="ORTHO"; c.data.ortho_scale=scale
    bpy.context.scene.camera=c

def render(path, location, target, scale, size=(1500,1050)):
    camera(location,target,scale)
    s=bpy.context.scene
    s.render.resolution_x,s.render.resolution_y=size
    s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    # A two-wedge turning route: inward flight, intermediate landing, outward return.
    # Local Y increases toward the exterior; the first flight runs toward the arena.
    bay=P["bay_width"]; sw=P["stair_width"]; rise=P["riser"]; going=P["tread_going"]
    n=14
    total_rise=n*rise
    run=n*going
    y_outer=run+P["landing_depth"]+run
    x_a=-bay/2
    x_b=bay/2
    z_mid=total_rise
    z_top=2*total_rise
    # A route is shown in two adjacent wedge lanes, connected by a shared landing.
    route_a1=flight("Route A | inward flight",x_a,y_outer, y_outer-run,0,z_mid,n,sw)
    cube("Route A | mezzanine landing",(0,y_outer-run-P["landing_depth"]/2,z_mid),
         (2*bay-.35,P["landing_depth"],P["slab_thickness"]),cut_mat)
    route_a2=flight("Route A | outward return flight",x_b,y_outer-run-P["landing_depth"],
                    y_outer-P["landing_depth"],z_mid,z_top,n,sw)
    # The mezzanine is supported by a vaulted room beneath; it is not a flat filler slab.
    barrel_vault_xz("Route A | vaulted mezzanine soffit",-bay+.25,bay-.25,
                    y_outer-run-P["landing_depth"],y_outer-run,
                    .20,P["vault_rise"],P["vault_thickness"])
    for x in (-bay+.35,bay-.35):
        cube("Route A | mezzanine bearing pier",(x,y_outer-run-P["landing_depth"]/2,
             z_mid/2),(P["wall_thickness"],P["landing_depth"],z_mid),stone)
    # Route B remains a separate one-wedge, steep outward flight.
    bx=2*bay
    n_b=28
    route_b=flight("Route B | steep outward flight",bx,0,n_b*going,0,n_b*rise,n_b,sw)
    # Independent corridor datums make the route endpoints legible without joining paths.
    cube("Lower annular corridor datum",(0,0,-.20),(3*bay,1.1,.35),stone)
    cube("Upper annular corridor datum",(0,y_outer+.45,z_top+.10),(3*bay,1.1,.35),stone)
    # Separate route identifiers in the audit and visible object names; no false route merge.
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.world.color=(.20,.20,.20)
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"
    bpy.ops.object.light_add(type="AREA",location=(2,-8,18))
    light=bpy.context.object; light.data.energy=24000; light.data.shape="DISK"; light.data.size=16
    light.rotation_euler=(Vector((bay,5,2))-light.location).to_track_quat("-Z","Y").to_euler()
    OUT.parent.mkdir(parents=True,exist_ok=True); AUDIT.parent.mkdir(parents=True,exist_ok=True)
    meshes=[o for o in scene.objects if o.type=="MESH"]
    counts={
        "route_a_treads":sum(o.name.startswith("Route A |") and "| tread " in o.name for o in meshes),
        "route_b_treads":sum(o.name.startswith("Route B |") and "| tread " in o.name for o in meshes),
        "retaining_cheeks":sum("retaining cheek" in o.name for o in meshes),
        "mezzanine_vaults":sum("vaulted mezzanine soffit" in o.name for o in meshes),
        "mezzanine_landings":sum("mezzanine landing" in o.name for o in meshes),
    }
    assert counts=={"route_a_treads":28,"route_b_treads":28,"retaining_cheeks":6,
                    "mezzanine_vaults":1,"mezzanine_landings":1},counts
    audit={
        "source":"Codex Coner Ashby 39 / Soane OBJECT5505; complementary ARC14528",
        "units":"metres",
        "evidence_status":"route topology transcribed; dimensions and plan coordinates provisional",
        "route_a":{"footprint_wedges":2,"sequence":"inward ascent -> vaulted mezzanine landing -> outward return",
                   "flights":[route_a1,route_a2]},
        "route_b":{"footprint_wedges":1,"sequence":"separate steep outward single flight","flight":route_b},
        "construction_parameters_provisional":P,
        "component_counts":counts,
        "interpretation_checks":[
            "Route A and Route B are separate objects and independent paths",
            "Route A changes direction at the mezzanine landing",
            "The mezzanine includes a vaulted soffit and bearing piers",
            "No global bay index, azimuth or plan registration is asserted"
        ],
        "status":"two distinct Ashby 39 stair-route topologies constructed as a provisional metric study"
    }
    AUDIT.write_text(json.dumps(audit,indent=2)+"\n",encoding="utf-8")
    # Save full geometry in the GLB; render a top view, section-like side view and oblique.
    render(PLAN,(bay,5,35),(bay,5,0),25,(1500,1100))
    render(SECTION,(bay,13,5),(bay,7,2.5),24)
    render(VIEW,(bay+13,-12,15),(bay,7,2.4),30)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:o.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    bpy.context.object.name="Ashby 39 | two distinct circulation routes"
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format="GLB",export_apply=True,
        export_yup=True,export_materials="EXPORT",export_cameras=False,export_lights=False,use_selection=True)
    assert OUT.exists() and OUT.stat().st_size>50000
    print("Ashby 39 circulation module:",OUT,OUT.stat().st_size)
    print("Audit:",json.dumps(audit))

if __name__=="__main__": main()
