"""First bounded Colosseum radial-bay structural cell.

The bay angle is constrained by the documented eighty-bay perimeter rhythm.
Radii, wall thicknesses and storey datums are explicitly provisional until
traced against the dimensioned main plan and measured sections. This script
models connected radial/concentric masonry and bearing vaults, not a finished
historical circulation route.
"""
from pathlib import Path
import json, math, bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/models/radial-bay.glb"
AUDIT = ROOT / "artifacts/radial-bay-audit.json"
PLAN = ROOT / "artifacts/radial-bay-plan.png"
VIEW = ROOT / "artifacts/radial-bay-three-quarter.png"
SECTION = ROOT / "artifacts/radial-bay-section.png"
FACADE_PLAN = ROOT / "artifacts/radial-bay-facade-plan.png"

# Eighty peripheral bays are documented, but their azimuths are not assumed
# uniform. 4.5 degrees is only a nominal equal-sector placeholder until the
# polycentric master plan is registered and the selected bay edges are traced.
# All radii and dimensions below are provisional reconstruction parameters.
P = {
    "bay_count": 80, "theta_center_deg": 0.0,
    "r_inner": 40.0, "r_outer": 78.0,
    "ring_radii": [40.0, 49.5, 59.0, 68.5, 78.0],
    "wall_thickness": 1.15, "radial_wall_thickness": 1.05,
    "storey_heights": [5.2, 5.0, 4.7],
    "floor_thickness": 0.55, "vault_rise": 2.15,
    "vault_thickness": 0.42, "segments": 48,
}
P["half_angle"] = math.pi / P["bay_count"]
P["theta0"] = -P["half_angle"]
P["theta1"] = P["half_angle"]

def material(name, color):
    m = bpy.data.materials.new(name); m.diffuse_color = (*color, 1)
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*color, 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .88
    return m

stone = material("Bay | travertine and tufa masonry", (.56,.46,.34))
cut = material("Bay | cut stone arris", (.75,.65,.49))
vault_mat = material("Bay | concrete vault soffit", (.36,.31,.25))
floor_mat = material("Bay | gallery floor", (.67,.58,.44))
ground_mat = material("Bay | datum", (.13,.15,.14))

def mesh(name, verts, faces, mat):
    me=bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(mat); me.validate(); me.update()
    ob=bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob

def polar(r, a, z):
    return (r*math.cos(a), r*math.sin(a), z)

def annular_wall(name, r0, r1, z0, z1, mat=stone, n=None):
    n = n or P["segments"]; v=[]; f=[]
    for z in (z0,z1):
        for r in (r0,r1):
            for i in range(n+1):
                a=P["theta0"]+(P["theta1"]-P["theta0"])*i/n
                v.append(polar(r,a,z))
    k=n+1
    def ix(layer,rad,i): return layer*2*k+rad*k+i
    for i in range(n):
        f += [(ix(0,0,i),ix(0,0,i+1),ix(1,0,i+1),ix(1,0,i)),
              (ix(0,1,i+1),ix(0,1,i),ix(1,1,i),ix(1,1,i+1)),
              (ix(0,0,i),ix(0,1,i),ix(0,1,i+1),ix(0,0,i+1)),
              (ix(1,0,i+1),ix(1,1,i+1),ix(1,1,i),ix(1,0,i))]
    f += [(ix(0,0,0),ix(1,0,0),ix(1,1,0),ix(0,1,0)),
          (ix(0,0,n),ix(0,1,n),ix(1,1,n),ix(1,0,n))]
    return mesh(name,v,f,mat)

def radial_wall(name, angle, r0, r1, z0, z1, thickness, mat=stone):
    # A true radial partition, with its faces normal to the local tangent.
    a=angle; nx=-math.sin(a); ny=math.cos(a)
    v=[]
    for r in (r0,r1):
        x,y=r*math.cos(a),r*math.sin(a)
        for side in (-1,1):
            for z in (z0,z1):
                v.append((x+nx*side*thickness/2,y+ny*side*thickness/2,z))
    f=[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]
    return mesh(name,v,f,mat)


def outer_facade_bay(z0, z1, level):
    """Build one outer arcade opening curved along the bay's annular plan edge.

    The arch ring and spandrel follow the outer radius in plan rather than
    sitting in a flat chord plane. Boundary piers are tangent-aligned and
    overlap the radial partitions. All dimensions remain provisional.
    """
    radius = P["r_outer"]
    pier_width = 1.05
    radial_depth = 1.55
    half_span = radius * P["half_angle"] - pier_width / 2
    spring = z0 + min(1.85, (z1 - z0) * 0.38)
    inner_arch_radius = half_span
    ring_depth = 0.42
    outer_arch_radius = inner_arch_radius + ring_depth
    steps = 48

    # Piers sit on the radial partition axes. Their local X axis is radial
    # and local Y axis is tangent to the annular facade.
    for side, angle in (("left", P["theta0"]), ("right", P["theta1"])):
        x, y, _ = polar(radius, angle, 0)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, (z0 + z1) / 2))
        pier = bpy.context.object
        pier.name = "Outer arcade pier | level %d | %s" % (level, side)
        pier.dimensions = (radial_depth, pier_width, z1 - z0)
        pier.rotation_euler[2] = angle
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        pier.data.materials.append(cut)

    # Closed voussoir ring: its intrados/extrados follow the annular arc in
    # plan and the semicircular arch profile in elevation.
    verts = []
    for depth in (-radial_depth / 2, radial_depth / 2):
        for arch_radius in (inner_arch_radius, outer_arch_radius):
            for i in range(steps + 1):
                s = -half_span + 2 * half_span * i / steps
                angle = P["theta_center_deg"] * math.pi / 180 + s / radius
                z = spring + math.sqrt(max(0.0, arch_radius**2 - s**2))
                verts.append(polar(radius + depth, angle, z))
    stride = steps + 1
    layer = 2 * stride
    def ai(depth, ring, i):
        return depth * layer + ring * stride + i
    faces = []
    for i in range(steps):
        faces += [
            (ai(0,0,i), ai(0,0,i+1), ai(0,1,i+1), ai(0,1,i)),
            (ai(1,0,i+1), ai(1,0,i), ai(1,1,i), ai(1,1,i+1)),
            (ai(0,0,i), ai(1,0,i), ai(1,0,i+1), ai(0,0,i+1)),
            (ai(0,1,i+1), ai(1,1,i+1), ai(1,1,i), ai(0,1,i)),
        ]
    faces += [
        (ai(0,0,0), ai(0,1,0), ai(1,1,0), ai(1,0,0)),
        (ai(0,0,steps), ai(1,0,steps), ai(1,1,steps), ai(0,1,steps)),
    ]
    mesh("Outer arcade voussoir ring | level %d" % level, verts, faces, cut)

    # Curved spandrel infill follows the arch extrados and closes to the
    # storey datum, retaining the same annular curvature as the arch ring.
    spandrel_verts = []
    for depth in (-radial_depth / 2, radial_depth / 2):
        for i in range(steps + 1):
            s = -half_span + 2 * half_span * i / steps
            angle = P["theta_center_deg"] * math.pi / 180 + s / radius
            bottom = spring + math.sqrt(max(0.0, outer_arch_radius**2 - s**2))
            spandrel_verts.extend([
                polar(radius + depth, angle, bottom),
                polar(radius + depth, angle, z1),
            ])
    spandrel_faces = []
    row = 2
    for i in range(steps):
        a = i * row
        b = (i + 1) * row
        spandrel_faces += [
            (a, b, b+1, a+1),
            (2*stride+a, 2*stride+a+1, 2*stride+b+1, 2*stride+b),
            (a, 2*stride+a, 2*stride+b, b),
            (a+1, b+1, 2*stride+b+1, 2*stride+a+1),
        ]
    spandrel_faces += [
        (0, 1, 2*stride+1, 2*stride),
        (2*stride-2, 2*stride-1, 4*stride-1, 4*stride-2),
    ]
    mesh("Outer arcade spandrel | level %d" % level, spandrel_verts, spandrel_faces, stone)

def floor_sector(name, r0, r1, z, thickness):
    n=P["segments"]; v=[]; f=[]
    for zz in (z-thickness,z):
        for r in (r0,r1):
            for i in range(n+1):
                a=P["theta0"]+(P["theta1"]-P["theta0"])*i/n
                v.append(polar(r,a,zz))
    k=n+1
    def ix(layer,rad,i): return layer*2*k+rad*k+i
    for i in range(n):
        f += [(ix(0,0,i),ix(0,1,i),ix(0,1,i+1),ix(0,0,i+1)),
              (ix(1,0,i),ix(1,0,i+1),ix(1,1,i+1),ix(1,1,i)),
              (ix(0,0,i),ix(0,0,i+1),ix(1,0,i+1),ix(1,0,i)),
              (ix(0,1,i+1),ix(0,1,i),ix(1,1,i),ix(1,1,i+1))]
    f += [(ix(0,0,0),ix(1,0,0),ix(1,1,0),ix(0,1,0)),
          (ix(0,0,n),ix(0,1,n),ix(1,1,n),ix(1,0,n))]
    return mesh(name,v,f,floor_mat)

def radial_barrel_vault(name, r0, r1, z_spring, rise, thickness):
    # Barrel arch spans radially between concentric bearing walls and is
    # extruded through the bay angle. Both intrados and extrados are closed.
    na=36; nt=48; verts=[]; faces=[]
    for layer in (0,1):
        extra=thickness if layer else 0
        for j in range(nt+1):
            a=P["theta0"]+(P["theta1"]-P["theta0"])*j/nt
            for i in range(na+1):
                t=i/na; r=r0+(r1-r0)*t
                z=z_spring+rise*math.sin(math.pi*t)+extra
                verts.append(polar(r,a,z))
    stride=na+1; layer_size=(nt+1)*stride
    def ix(layer,j,i): return layer*layer_size+j*stride+i
    for layer in (0,1):
        for j in range(nt):
            for i in range(na):
                if layer==0:
                    faces.append((ix(0,j,i),ix(0,j+1,i),ix(0,j+1,i+1),ix(0,j,i+1)))
                else:
                    faces.append((ix(1,j,i+1),ix(1,j+1,i+1),ix(1,j+1,i),ix(1,j,i)))
    for j in range(nt):
        faces += [(ix(0,j,0),ix(1,j,0),ix(1,j+1,0),ix(0,j+1,0)),
                  (ix(0,j,na),ix(0,j+1,na),ix(1,j+1,na),ix(1,j,na))]
    for i in range(na):
        faces += [(ix(0,0,i),ix(0,0,i+1),ix(1,0,i+1),ix(1,0,i)),
                  (ix(0,nt,i+1),ix(0,nt,i),ix(1,nt,i),ix(1,nt,i+1))]
    return mesh(name,verts,faces,vault_mat)

def box(name, loc, dims, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat); return o

def aim_camera(name, location, target, ortho):
    bpy.ops.object.camera_add(location=location); c=bpy.context.object; c.name=name
    c.rotation_euler=(Vector(target)-c.location).to_track_quat("-Z","Y").to_euler()
    c.data.type="ORTHO"; c.data.ortho_scale=ortho; bpy.context.scene.camera=c
    return c

def render(path, location, target, ortho, size=(1400,1100)):
    scene=bpy.context.scene; aim_camera("QA camera "+path.stem,location,target,ortho)
    scene.render.resolution_x=size[0]; scene.render.resolution_y=size[1]
    scene.render.resolution_percentage=100; scene.render.image_settings.file_format="PNG"
    scene.render.filepath=str(path); bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    r=P["ring_radii"]; heights=P["storey_heights"]
    levels=[0.0]
    for h in heights: levels.append(levels[-1]+h)
    # Annular walls form the primary bearing lines at every concentric datum.
    for level,zbase in enumerate(levels[:-1]):
        ztop=levels[level+1]
        for j,rad in enumerate(r):
            if j == len(r) - 1:
                outer_facade_bay(zbase, ztop, level + 1)
            else:
                annular_wall("Concentric bearing wall | level %d | ring %d"%(level+1,j),
                             rad-P["wall_thickness"]/2,rad+P["wall_thickness"]/2,
                             zbase,ztop)
        # The two radial partitions close the bay and tie every annular wall.
        for edge,angle in enumerate((P["theta0"],P["theta1"])):
            radial_wall("Radial partition | level %d | edge %d"%(level+1,edge),
                        angle,r[0],r[-1],zbase,ztop,P["radial_wall_thickness"])
        # Gallery floor slabs and radial barrel vaults occupy each structural bay.
        for j,(a,b) in enumerate(zip(r[:-1],r[1:])):
            floor_sector("Annular gallery floor | level %d | span %d"%(level+1,j),
                         a+P["wall_thickness"]/2,b-P["wall_thickness"]/2,
                         zbase,P["floor_thickness"])
            if level < 2:
                radial_barrel_vault("Radial barrel vault | level %d | span %d"%(level+1,j),
                                    a+P["wall_thickness"]/2,b-P["wall_thickness"]/2,
                                    ztop-P["floor_thickness"]-P["vault_thickness"]-P["vault_rise"],P["vault_rise"],P["vault_thickness"])
    # The roof/upper floor ring caps the structural cell; open top remains visible.
    floor_sector("Upper gallery deck",r[0],r[-1],levels[-1],P["floor_thickness"])
    # Camera and light rig. The wedge is centred on the positive X axis,
    # extending from radius 40 to 78 m and only +/-2.25 degrees in azimuth.
    # Frame the actual bay centroid (59, 0), not the global origin.
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.world.color=(0.22,0.22,0.22)
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"
    scene.view_settings.exposure=0
    scene.view_settings.gamma=1
    bpy.ops.object.light_add(type="AREA",location=(48,-42,78))
    key=bpy.context.object; key.data.energy=18000; key.data.shape="DISK"; key.data.size=52
    key.rotation_euler=(Vector((59,0,7))-key.location).to_track_quat("-Z","Y").to_euler()
    AUDIT.parent.mkdir(parents=True,exist_ok=True); OUT.parent.mkdir(parents=True,exist_ok=True)
    # Structural contract: five annular bearing lines, two bounding radial
    # partitions per level, and two vault tiers.
    objs=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    rings=sum(o.name.startswith("Concentric bearing wall") for o in objs)
    partitions=sum(o.name.startswith("Radial partition") for o in objs)
    vaults=sum(o.name.startswith("Radial barrel vault") for o in objs)
    floors=sum("gallery floor" in o.name.lower() for o in objs)
    facade_piers=sum(o.name.startswith("Outer arcade pier") for o in objs)
    facade_arches=sum(o.name.startswith("Outer arcade voussoir ring") for o in objs)
    facade_spandrels=sum(o.name.startswith("Outer arcade spandrel") for o in objs)
    assert rings==12 and partitions==6 and vaults==8 and floors==12, (rings,partitions,vaults,floors)
    assert facade_piers==6 and facade_arches==3 and facade_spandrels==3, (facade_piers,facade_arches,facade_spandrels)

    # Inspect actual generated arch-ring coordinates: object counts and audit
    # labels alone cannot prove that the facade follows the annular curve.
    facade_ring = next(o for o in objs if o.name == "Outer arcade voussoir ring | level 1")
    ring_steps = 48
    ring_stride = ring_steps + 1
    ring_layer = 2 * ring_stride
    radius_errors = []
    sagittas = []
    for depth_index, depth in enumerate((-1.55 / 2, 1.55 / 2)):
        expected_radius = P["r_outer"] + depth
        base = depth_index * ring_layer
        start = facade_ring.data.vertices[base].co
        middle = facade_ring.data.vertices[base + ring_steps // 2].co
        end = facade_ring.data.vertices[base + ring_steps].co
        chord_mid_x = (start.x + end.x) / 2
        chord_mid_y = (start.y + end.y) / 2
        sagittas.append(math.hypot(middle.x - chord_mid_x, middle.y - chord_mid_y))
        for vertex in facade_ring.data.vertices[base:base + ring_stride]:
            actual_radius = math.hypot(vertex.co.x, vertex.co.y)
            radius_errors.append(abs(actual_radius - expected_radius))
    facade_sagitta = min(sagittas)
    facade_radius_error = max(radius_errors)
    assert facade_sagitta > 0.035, ("Outer arcade plan curvature is too flat", sagittas)
    assert facade_radius_error < 1e-4, ("Outer arcade vertices are not on intended polar radii", facade_radius_error)

    # Validate the generated vault meshes against the actual next-level floor
    # meshes. This checks exported geometry coordinates, not just the formula.
    vault_alignment=[]
    for level in range(2):
        floor_name="Annular gallery floor | level %d | span 0"%(level+2)
        next_floor=next((o for o in objs if o.name==floor_name),None)
        assert next_floor is not None, "Missing next-level floor: "+floor_name
        floor_underside=min(v.co.z for v in next_floor.data.vertices)
        for obj in objs:
            if obj.name.startswith("Radial barrel vault | level %d |"%(level+1)):
                vault_extrados=max(v.co.z for v in obj.data.vertices)
                delta=abs(vault_extrados-floor_underside)
                assert delta < 1e-5, (obj.name,vault_extrados,floor_underside,delta)
                vault_alignment.append({"vault":obj.name,"extrados_z_m":round(vault_extrados,6),
                                        "next_floor_underside_z_m":round(floor_underside,6),
                                        "absolute_gap_m":round(delta,9)})
    assert len(vault_alignment)==8, len(vault_alignment)

    audit={"units":"metres","bay_count":80,"nominal_sector_angle_deg":round(360/80,3),
           "angular_model":"nominal equal-sector placeholder; replace with measured polycentric edge bearings",
           "radial_extent_m":[P["r_inner"],P["r_outer"]],
           "ring_radii_m":r,"storey_heights_m":heights,
           "provisional_parameters":True,
           "structural_counts":{"annular_walls":rings,"boundary_partitions":partitions,
                                "vaults":vaults,"gallery_floors":floors,
                                "outer_arcade_piers":facade_piers,
                                "outer_arcade_arches":facade_arches,
                                "outer_arcade_spandrels":facade_spandrels},
           "checks":["80-bay angular rhythm","structural component counts",
                     "three outer arcade arches and six boundary-aligned piers",
                     "generated outer arcade arch-ring vertices follow measured polar radii in plan",
                     "outer arcade plan sagitta exceeds 0.035 m",
                     "generated vault extrados coordinates match next-level floor undersides"],
           "outer_arcade_plan_geometry":{"minimum_sagitta_m":round(facade_sagitta,6),
                                         "maximum_polar_radius_error_m":round(facade_radius_error,9),
                                         "expected_radii_m":[round(P["r_outer"]-1.55/2,4),round(P["r_outer"]+1.55/2,4)]},
           "vault_floor_alignment":vault_alignment,
           "status":"connected outer arcade bay generated; plan registration, dimensions and access routes remain provisional",
           "web_viewer":{"asset":"radial-bay.glb","presentation":"open-top cutaway",
                         "omitted_from_glb":["upper gallery deck","one radial boundary partition per level"],
                         "outer_arcade":"three arch openings following the annular polar arc, with boundary-aligned bearing piers",
                         "full_structural_geometry_retained_in_blender":True}}
    AUDIT.write_text(json.dumps(audit,indent=2)+"\n",encoding="utf-8")
    # QA views are deliberate cutaways: the upper deck and floor slabs
    # otherwise occlude the bearing-wall plan and vault geometry.
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        if obj.name == "Upper gallery deck" or "gallery floor" in obj.name.lower():
            obj.hide_render = True
        if obj.name.startswith("Radial barrel vault"):
            obj.hide_render = True
        if obj.name.endswith("edge 0"):
            obj.hide_render = True
    render(PLAN,(59,0,145),(59,0,5),46,(1400,1400))
    # A close-up makes the shallow 4.5-degree annular facade curvature legible.
    render(FACADE_PLAN,(78,0,145),(78,0,7),12,(1400,1400))
    # Radial-vertical section/elevation: look tangentially through the bay
    # centreline so the arch profiles spanning between concentric walls are
    # visible in profile. This is a view, not a boolean-clipped section cut.
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and obj.name.startswith("Radial barrel vault"):
            obj.hide_render = False
    render(SECTION,(59,-150,18),(59,0,8),48)
    # Oblique cutaway from the radial axis exposes the inner wall/vault system.
    render(VIEW,(118,-34,62),(59,0,8),72)
    for obj in bpy.context.scene.objects:
        obj.hide_render = False
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    # The browser asset is an inspection cutaway, not a sealed presentation
    # solid: omit the top deck and one radial boundary at every level so the
    # concentric galleries and barrel vaults remain visible from orbit.
    export_meshes=[o for o in meshes
                   if o.name!="Upper gallery deck" and not o.name.endswith("edge 0")]
    assert len(export_meshes)<len(meshes) and len(export_meshes)>0
    bpy.ops.object.select_all(action="DESELECT")
    for o in export_meshes: o.select_set(True)
    bpy.context.view_layer.objects.active=export_meshes[0]
    bpy.ops.object.join(); combined=bpy.context.object
    combined.name="One radial bay | open-top structural cutaway"
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format="GLB",export_apply=True,
                              export_yup=True,export_materials="EXPORT",export_cameras=False,
                              export_lights=False,use_selection=True)
    assert OUT.exists() and OUT.stat().st_size>100000
    print("Radial bay generated:",OUT,"bytes",OUT.stat().st_size)
    print("Audit:",AUDIT.read_text())

if __name__=="__main__": main()
