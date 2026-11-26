"""Parametric Blender prototype for one Colosseum radial section.
Blender Z-up: X radial (arena to exterior), Y bay width, Z elevation. Values
are explicit reconstruction parameters in metres, not archaeological survey data.
"""
from pathlib import Path
import json, math, bpy
import numpy  # Required by Blender's bundled glTF exporter; CI installs python3-numpy.
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
GLB=ROOT/"public/models/cavea-prototype.glb"
PNG=ROOT/"artifacts/cavea-prototype.png"
PNG_SIDE=ROOT/"artifacts/cavea-section-elevation.png"
AUDIT=ROOT/"artifacts/geometry-audit.json"
CFG={"aisle_width":2.45,"seat_width":4.25,"seat_depth":.68,
     "gallery_width":6.0,"gallery_depth":4.4,"vault_thickness":.34,
     "stair_run":.42,"stair_rise":.18,"section_center_y":8.7}

# Shared radial datums: each flight terminates exactly at the next ambulacrum.
ACCESS_FLIGHTS=[
    {"name":"Lower vomitorium","x0":.8,"steps":26,"z0":0.0},
    {"name":"Middle vomitorium","x0":16.80,"steps":13,"z0":4.68},
    {"name":"Upper vomitorium","x0":27.37,"steps":13,"z0":7.02},
]
GALLERY_SPECS=[
    ("Lower ambulacrum",11.72,16.12,4.68,2.05),
    ("Middle ambulacrum",22.26,26.66,7.02,2.05),
    ("Upper ambulacrum",32.83,37.23,9.36,2.05),
]
LANDING_SPECS=[
    ("Lower ambulacrum landing",16.12,16.80,4.68),
    ("Upper ambulacrum landing",26.66,27.37,7.02),
]

def mat(name,color,rough=.9):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bsdf=m.node_tree.nodes["Principled BSDF"]; bsdf.inputs["Base Color"].default_value=(*color,1)
    bsdf.inputs["Roughness"].default_value=rough
    return m
stone=mat("Weathered travertine",(.62,.52,.39))
cut=mat("Cut travertine",(.76,.67,.53))
marble=mat("Podium marble",(.84,.79,.69),.55)
tufa=mat("Vault soffit tufa",(.34,.29,.23))
wood=mat("Upper timber seating",(.25,.15,.08),.72)
ground=mat("Section datum",(.16,.18,.16))

def box(name,loc,dims,material,bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name
    o.dimensions=dims; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    if bevel:
        b=o.modifiers.new("Worn stone arris","BEVEL"); b.width=bevel; b.segments=2
    return o

def mesh(name,verts,faces,material):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(material); me.validate(); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o

def barrel_vault(name,x0,x1,yhalf,spring,radius,thick,material,ycenter=0,segments=48):
    # A closed, thick semicircular barrel shell, extruded along the gallery width.
    verts=[]; faces=[]; n=segments+1; cx=(x0+x1)/2; half=(x1-x0)/2
    for y in (ycenter-yhalf,ycenter+yhalf):
        for r in (radius,radius+thick):
            for i in range(n):
                a=math.pi*i/segments; verts.append((cx+math.cos(a)*half,y,spring+math.sin(a)*r))
    def v(layer,i): return layer*n+i
    for i in range(segments):
        faces += [(v(0,i),v(0,i+1),v(2,i+1),v(2,i)),
                  (v(1,i+1),v(1,i),v(3,i),v(3,i+1)),
                  (v(0,i),v(1,i),v(1,i+1),v(0,i+1)),
                  (v(2,i+1),v(3,i+1),v(3,i),v(2,i))]
    faces += [(v(0,0),v(2,0),v(3,0),v(1,0)),
              (v(0,segments),v(1,segments),v(3,segments),v(2,segments))]
    return mesh(name,verts,faces,material)

def sloped_vault(name,x0,x1,ycenter,width,base,slope,thick=.34):
    # Closed arched tunnel roof follows the stair pitch; its springing line is
    # fixed 2.15 m above the stair nosings for consistent human headroom.
    nx,na=72,16; verts=[]; faces=[]; layer_size=(nx+1)*(na+1)
    for layer in (0,1):
        extra=thick if layer else 0
        for ix in range(nx+1):
            x=x0+(x1-x0)*ix/nx; floor=base+(x-x0)*slope
            for ia in range(na+1):
                a=(math.pi/2)*ia/na
                verts.append((x,ycenter+math.cos(a)*(width+extra),floor+2.15+math.sin(a)*(1.28+extra)))
    def v(l,i,j): return l*layer_size+i*(na+1)+j
    for i in range(nx):
        for j in range(na):
            faces += [(v(0,i,j),v(0,i+1,j),v(0,i+1,j+1),v(0,i,j+1)),
                      (v(1,i,j+1),v(1,i+1,j+1),v(1,i+1,j),v(1,i,j))]
    for i in (0,nx):
        for j in range(na): faces.append((v(0,i,j),v(1,i,j),v(1,i,j+1),v(0,i,j+1)))
    for i in range(nx):
        for j in (0,na): faces.append((v(0,i,j),v(0,i+1,j),v(1,i+1,j),v(1,i,j)))
    o=mesh(name,verts,faces,tufa)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)

def sloped_cheek(name,x0,x1,ycenter,side,width,base,slope,height=2.15):
    # Wedge-shaped retaining wall whose upper edge follows the stair slope and
    # meets the vault springing line. It is a closed solid, not a floating box.
    yc=ycenter+side*(width/2+.17); y0=yc-.17; y1=yc+.17
    z0=base; z1=base+(x1-x0)*slope
    verts=[(x0,y0,z0-.10),(x1,y0,z1-.10),(x1,y0,z1+height),(x0,y0,z0+height),
           (x0,y1,z0-.10),(x1,y1,z1-.10),(x1,y1,z1+height),(x0,y1,z0+height)]
    faces=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]
    return mesh(name,verts,faces,stone)

def stair_flight(name,x0,z0,count,ycenter=0):
    run=CFG["stair_run"]; rise=CFG["stair_rise"]; width=CFG["aisle_width"]
    x1=x0+count*run; z1=z0+count*rise; slope=rise/run
    for i in range(count):
        top=z0+(i+1)*rise; x=x0+(i+.5)*run
        box("%s tread %02d"%(name,i+1),(x,ycenter,top-rise/2),(run+.035,width,.18),cut,.014)
        box("%s nosing %02d"%(name,i+1),(x-run*.43,ycenter,top+.012),(.055,width,.035),marble,.006)
        box("%s riser %02d"%(name,i+1),(x+run*.46,ycenter,top-rise/2),(.10,width,rise),stone,.008)
    # A circulation tunnel needs retaining walls on both flanks; keeping only
    # one side made the passage read as an exposed stair rather than a vault.
    for side in (-1,1):
        sloped_cheek(name+" retaining cheek "+str(side),x0-.12,x1+.12,ycenter,side,width,z0,slope)
        # Coping follows the inclined crest on each side of the passage.
        for segment in range(0,count,5):
            xx=x0+(segment+2.5)*run; zz=z0+(xx-x0)*slope+2.20
            block=box(name+" coping "+str(side)+" "+str(segment),(xx,ycenter+side*(width/2+.17),zz),
                      (run*5+.05,.42,.16),cut,.018)
            block.rotation_euler[1]=-math.atan(slope)
    sloped_vault(name+" continuous barrel vault",x0-.18,x1+.18,ycenter,width/2+.12,z0,slope)
    # Transverse ribs stiffen the vault and expose its Roman masonry rhythm.
    for rib_index in range(5,count,5):
        rib_x0=x0+rib_index*run-.09
        rib_base=z0+(rib_x0-x0)*slope
        sloped_vault(name+" transverse vault rib "+str(rib_index),rib_x0,rib_x0+.18,
                     ycenter,width/2+.12,rib_base,slope,.16)
    box(name+" lower threshold",(x0-.38,ycenter,z0-.02),(.62,width+.55,.22),marble)
    box(name+" upper threshold",(x1+.34,ycenter,z1+.02),(.72,width+.55,.24),marble)
    return x1,z1

def build_stair_system():
    # All flight and landing datums are declared once above and reused by the
    # gallery generator and the geometry contract checks.
    endpoints=[]
    for index,flight in enumerate(ACCESS_FLIGHTS):
        x1,z1=stair_flight(flight["name"],flight["x0"],flight["z0"],
                           flight["steps"],CFG["section_center_y"])
        endpoints.append((x1,z1))
        if index < len(LANDING_SPECS):
            landing_name,x0,x_end,floor=LANDING_SPECS[index]
            box(landing_name,((x0+x_end)/2,CFG["section_center_y"],floor-.12),
                (x_end-x0,CFG["aisle_width"]+.5,.24),marble)
    return endpoints

def build_seating():
    # Five historic seating registers. Counts and elevations are visual model
    # parameters, not measured archaeological dimensions.
    sectors=[("Podium",4,marble,.72,.31),("Maenianum primum",8,marble,.82,.38),
             ("Secundum imum",6,stone,.82,.38),("Secundum summum",6,stone,.82,.38),
             ("Summum in ligneis",5,wood,.82,.38)]
    x,z=.35,0; row=0
    bank_y=8.7
    for name,count,material,pitch,rise in sectors:
        for _ in range(count):
            row+=1; x+=pitch; z+=rise
            # Keep the radial vomitorium physically open through every seating
            # register. Each cross-row bench is split into two blocks either
            # side of the shared aisle centreline instead of covering the stair.
            aisle_width=CFG["aisle_width"]
            seat_segment_width=(CFG["seat_width"]-aisle_width)/2
            section_center=CFG["section_center_y"]
            for bank_side in (-1,1):
                y=section_center+bank_side*(aisle_width/2+seat_segment_width/2)
                box("%s bench row %02d bank %s"%(name,row,bank_side),(x,y,z),
                    (CFG["seat_depth"],seat_segment_width,.16),material,.018)
                box("%s vertical riser %02d bank %s"%(name,row,bank_side),
                    (x+pitch*.39,y,z-rise/2),(0.12,seat_segment_width,rise),stone,.012)
        if name!="Summum in ligneis":
            box("Praecinctio after "+name,(x+1.25,5.4,z+.12),(2.5,18.4,.30),cut,.025)
            # Low balteus marks the front edge of the level circulation terrace.
            for side in (1,):
                box("Praecinctio balteus "+name+" "+str(side),(x+1.25,side*11.0,z+.55),
                    (2.5,.28,.55),marble,.025)
            x+=2.5; z+=.12

def build_galleries():
    # The vault springing beams are placed on the same X datums as the bearing
    # piers. Earlier independent placements left the vaults visibly unsupported.
    for name,x0,x1,floor,radius in GALLERY_SPECS:
        width=CFG["gallery_width"]
        section_center=CFG["section_center_y"]
        box(name+" floor",((x0+x1)/2,section_center,floor-.17),(x1-x0,width,.34),cut,.025)
        for side in (-1,1):
            y=section_center+side*(width/2-.38)
            for x in (x0,x1):
                box(name+" bearing pier "+str(side)+" "+str(x),(x,y,floor+radius/2),
                    (.78,.78,radius),stone,.035)
        # Continuous springing imposts now directly underlie the vault edges.
        for x in (x0,x1):
            box(name+" springing impost "+str(x),(x,section_center,floor+radius),
                (.48,width,.30),marble,.025)
        barrel_vault(name+" thick barrel vault",x0,x1,width/2,floor+radius,
                     radius,.34,tufa,section_center)
        for rib_index,y in enumerate((section_center-2.25,section_center-.75,section_center+.75,section_center+2.25),1):
            barrel_vault(name+" transverse voussoir rib "+str(rib_index),x0,x1,.13,
                         floor+radius,radius,.22,cut,y)

def build_seating_support():
    # A sloping tufa core ties the stepped cavea to the radial gallery structure.
    # It sits behind the cutaway galleries, leaving the circulation passages visible.
    x0,x1=0.0,34.5
    z0,z1=1.08,10.65
    # Keep the backing mass immediately behind the rear bench edge. The
    # earlier overlap (y=6.0..10.95) swallowed the seating from the section
    # camera instead of reading as a supporting substructure.
    y0,y1=10.92,13.85
    verts=[
        (x0,y0,0),(x1,y0,0),(x1,y0,z1),(x0,y0,z0),
        (x0,y1,0),(x1,y1,0),(x1,y1,z1),(x0,y1,z0),
    ]
    faces=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]
    mesh=bpy.data.meshes.new("Stepped cavea structural core mesh")
    mesh.from_pydata(verts,[],faces); mesh.update()
    core=bpy.data.objects.new("Continuous sloping tufa support beneath cavea",mesh)
    bpy.context.scene.collection.objects.link(core); core.data.materials.append(tufa)

    # Exposed horizontal joints follow the sloping profile; vertical joints are staggered.
    for course in [0.72*i for i in range(1,15)]:
        if course<=z0: continue
        start=x0+(course-z0)/(z1-z0)*(x1-x0)
        if start<x1:
            box("Cavea core horizontal ashlar course %.2f"%course,
                ((start+x1)/2,y0-.025,course),(x1-start,.035,.028),cut,.002)
    for x in (2.6,5.4,8.2,11.0,13.8,16.6,19.4,22.2,25.0,27.8,30.6,33.4):
        top=z0+(z1-z0)*(x-x0)/(x1-x0)
        box("Cavea core vertical ashlar joint %.1f"%x,
            (x,y0-.028,top/2),(.028,.035,top),cut,.002)

def build_colonnade():
    # The upper timber register terminates beneath a restrained stone colonnade.
    for index,y in enumerate((6.75,7.80,8.85,9.90,10.95),1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.17,depth=2.70,
                                            location=(37.3,y,12.17))
        column=bpy.context.object; column.name="Summum in ligneis colonnade shaft %02d"%index
        column.data.materials.append(stone)
        bevel=column.modifiers.new("Column arris","BEVEL"); bevel.width=.018; bevel.segments=2
        box("Colonnade base %02d"%index,(37.3,y,10.82),(.52,.52,.18),cut,.02)
        box("Colonnade capital %02d"%index,(37.3,y,13.52),(.52,.52,.20),marble,.02)
    box("Colonnade entablature",(37.3,8.85,13.68),(.66,4.95,.34),stone,.025)
    box("Colonnade cornice",(37.3,8.85,13.90),(.88,5.18,.16),marble,.02)

def setup_camera():
    bpy.ops.object.camera_add(location=(33,-22,25)); cam=bpy.context.object
    cam.rotation_euler=(Vector((19.5,5.4,7.0))-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.type="ORTHO"; cam.data.ortho_scale=55; bpy.context.scene.camera=cam
    bpy.ops.object.light_add(type="AREA",location=(4,-20,28)); key=bpy.context.object
    key.data.energy=4800; key.data.shape="DISK"; key.data.size=20
    key.rotation_euler=(math.radians(25),0,math.radians(-20))
    bpy.ops.object.light_add(type="AREA",location=(25,16,18)); fill=bpy.context.object
    fill.data.energy=2600; fill.data.size=16
    # A dedicated camera-side fill keeps the orthographic QA elevation readable.
    bpy.ops.object.light_add(type="AREA",location=(19,-28,20)); front=bpy.context.object
    front.data.energy=5200; front.data.shape="DISK"; front.data.size=18
    front.rotation_euler=(Vector((19,5.4,7.0))-front.location).to_track_quat("-Z","Y").to_euler()

def optimize_for_web():
    # Apply bevels and join the repeated masonry into one multi-material mesh.
    # This preserves the authored geometry while avoiding hundreds of separate
    # WebGL draw calls on the browser's software-rendering smoke-test runner.
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        for modifier in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        obj.select_set(False)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes: obj.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    combined=bpy.context.object
    combined.name="Optimized architectural section | multi-material"
    combined.data.name="Combined Colosseum masonry and timber geometry"
    print("Optimized %d source meshes into one multi-material mesh"%len(meshes))

def validate_geometry_contract(stair_endpoints):
    """Fail the Blender build if the circulation levels drift apart."""
    run=CFG["stair_run"]; rise=CFG["stair_rise"]
    assert len(stair_endpoints)==len(ACCESS_FLIGHTS)==3
    for index,(flight,(x_end,z_end)) in enumerate(zip(ACCESS_FLIGHTS,stair_endpoints)):
        expected_x=flight["x0"]+flight["steps"]*run
        expected_z=flight["z0"]+flight["steps"]*rise
        assert abs(x_end-expected_x)<1e-6, (flight["name"],x_end,expected_x)
        assert abs(z_end-expected_z)<1e-6, (flight["name"],z_end,expected_z)
        if index < len(GALLERY_SPECS):
            gallery=GALLERY_SPECS[index]
            assert abs(x_end-gallery[1])<1e-6, (flight["name"],"gallery start",x_end,gallery[1])
            assert abs(z_end-gallery[3])<1e-6, (flight["name"],"gallery floor",z_end,gallery[3])
    assert CFG["stair_rise"]>0 and CFG["stair_run"]>0 and CFG["aisle_width"]>2.0
    return {
        "units":"metres",
        "stair_run_m":run,
        "stair_rise_m":rise,
        "stair_slope":rise/run,
        "aisle_clear_width_m":CFG["aisle_width"],
        "flight_endpoints":[
            {"name":flight["name"],"x_end_m":round(point[0],3),"z_end_m":round(point[1],3),
             "steps":flight["steps"]}
            for flight,point in zip(ACCESS_FLIGHTS,stair_endpoints)
        ],
        "gallery_datums":[
            {"name":name,"x_start_m":x0,"x_end_m":x1,"floor_z_m":floor,
             "vault_springing_z_m":round(floor+radius,3),"vault_crown_z_m":round(floor+2*radius,3)}
            for name,x0,x1,floor,radius in GALLERY_SPECS
        ],
        "landing_datums":[
            {"name":name,"x_start_m":x0,"x_end_m":x1,"floor_z_m":floor}
            for name,x0,x1,floor in LANDING_SPECS
        ],
        "geometry_status":"parametric continuity checks passed; dimensions remain reconstruction parameters"
    }


def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    box("Arena datum",(17,5.4,-.48),(38,18,.55),ground,.06)
    stair_endpoints=build_stair_system()
    audit=validate_geometry_contract(stair_endpoints)
    build_seating(); build_galleries()
    # The seating support is deliberately placed behind the bench register,
    # preserving the visible stepped profile while tying it into the rear mass.
    build_seating_support()
    box("Rear retaining masonry",(35,5.4,6.5),(.9,13,13),stone,.045)
    build_colonnade()
    for z in (1,2,3,4.5,5.5,6.5,7.5,8.5,9.5,10.5,11.5):
        box("Exposed ashlar joint %.1f"%z,(35.48,5.4,z),(.06,12.7,.035),tufa,.003)
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    assert len(meshes)>=150,"Expected detailed section geometry; got %d"%len(meshes)
    assert any("lower vomitorium continuous barrel vault" in o.name.lower() for o in meshes)
    assert any("middle vomitorium continuous barrel vault" in o.name.lower() for o in meshes)
    assert any("upper vomitorium continuous barrel vault" in o.name.lower() for o in meshes)
    assert any("upper ambulacrum thick barrel vault" in o.name.lower() for o in meshes)
    cheek_count=sum("retaining cheek" in o.name.lower() for o in meshes)
    assert cheek_count==6, "Expected both retaining cheeks on all three vomitoria; got %d"%cheek_count
    audit["retaining_cheek_count"]=cheek_count
    audit["source_mesh_count"]=len(meshes)
    audit["geometry_status"]="continuity checks passed; dimensions remain reconstruction parameters"
    AUDIT.parent.mkdir(parents=True,exist_ok=True)
    AUDIT.write_text(json.dumps(audit,indent=2)+"\\n",encoding="utf-8")
    print("Geometry contract passed; audit written to %s"%AUDIT.resolve())
    setup_camera()
    scene=bpy.context.scene; scene.render.engine="CYCLES"; scene.cycles.device="CPU"
    scene.cycles.samples=32; scene.cycles.use_denoising=False
    scene.render.resolution_x=1600; scene.render.resolution_y=1100; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"; scene.render.filepath=str(PNG)
    scene.world.color=(.12,.12,.12); scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"
    PNG.parent.mkdir(parents=True,exist_ok=True); GLB.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.render.render(write_still=True)

    # A second orthographic elevation removes perspective distortion. This is
    # the primary QA view for checking seat rake, stair pitch, landing levels,
    # gallery headroom and whether each vault actually meets its supports.
    bpy.ops.object.camera_add(location=(19.5,-48,7.0))
    elevation_camera=bpy.context.object
    elevation_camera.name="Architectural QA | true section elevation"
    elevation_camera.rotation_euler=(Vector((19.5,5.4,7.0))-elevation_camera.location).to_track_quat("-Z","Y").to_euler()
    elevation_camera.data.type="ORTHO"
    elevation_camera.data.ortho_scale=43
    scene.camera=elevation_camera
    scene.render.filepath=str(PNG_SIDE)
    bpy.ops.render.render(write_still=True)

    optimize_for_web()
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format="GLB",export_apply=True,
                              export_yup=True,export_materials="EXPORT",export_cameras=False,export_lights=False)
    assert GLB.exists() and GLB.stat().st_size>100000,"GLB export missing or unexpectedly small"
    print("Validated %d meshes; exported GLB %d bytes at %s"%(len(meshes),GLB.stat().st_size,GLB.resolve()))
if __name__=="__main__": main()
