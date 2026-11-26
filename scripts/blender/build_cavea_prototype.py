"""Parametric, metric Blender prototype for one Colosseum radial section.
Blender Z-up: X is radial (arena to exterior), Y is bay width, Z is elevation.
This is a representative study bay, not a survey-accurate full reconstruction.
"""
from pathlib import Path
import math, bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
GLB=ROOT/"public/models/cavea-prototype.glb"
PNG=ROOT/"artifacts/cavea-prototype.png"

def mat(name, color, rough=.9):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1)
    m.use_nodes=True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*color,1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=rough
    return m
stone=mat("Weathered travertine",(0.62,.52,.39))
cut=mat("Cut travertine",(0.76,.67,.53))
marble=mat("Podium marble",(.84,.79,.69),.55)
tufa=mat("Vault soffit tufa",(.34,.29,.23))
wood=mat("Upper timber seating",(.25,.15,.08),.72)
ground=mat("Section datum",(.16,.18,.16))

def box(name, loc, dims, material, bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o=bpy.context.object; o.name=name
    o.dimensions=dims; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material)
    if bevel:
        b=o.modifiers.new("Worn stone arris","BEVEL"); b.width=bevel; b.segments=2
        # Keep the planar face normals; the bevel modifier softens only the exposed arrises.
    return o

def mesh(name, verts, faces, material):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(material); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob

def barrel_vault(name,x0,x1,yhalf,spring,radius,thick,material,segments=40):
    # A closed half-cylinder shell: intrados, extrados and end closures.
    verts=[]; faces=[]; n=segments+1; cx=(x0+x1)/2; half=(x1-x0)/2
    for y in (-yhalf,yhalf):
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

def sloped_vault(x0,x1,width,base,slope,thick=.34):
    # Extruded arched tunnel roof follows the actual stair gradient.
    nx,na=64,28; verts=[]; faces=[]; layer_size=(nx+1)*(na+1)
    for layer in (0,1):
        extra=thick if layer else 0
        for ix in range(nx+1):
            t=ix/nx; x=x0+(x1-x0)*t; floor=base+(x-x0)*slope
            for ia in range(na+1):
                a=math.pi*ia/na
                verts.append((x,math.cos(a)*(width+extra),floor+2.15+math.sin(a)*(1.28+extra)))
    def v(l,i,j): return l*layer_size+i*(na+1)+j
    for i in range(nx):
        for j in range(na):
            faces += [(v(0,i,j),v(0,i+1,j),v(0,i+1,j+1),v(0,i,j+1)),
                      (v(1,i,j+1),v(1,i+1,j+1),v(1,i+1,j),v(1,i,j))]
    for i in (0,nx):
        for j in range(na): faces.append((v(0,i,j),v(1,i,j),v(1,i,j+1),v(0,i,j+1)))
    for i in range(nx):
        for j in (0,na): faces.append((v(0,i,j),v(0,i+1,j),v(1,i+1,j),v(1,i,j)))
    o=mesh("Continuous thick sloping vomitorium vault",verts,faces,tufa)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)

def build_stairs():
    run,rise,count,width=.42,.18,20,2.45
    for i in range(count):
        x=1+(i+.5)*run; z=(i+.5)*rise
        box("Vomitorium tread %02d"%(i+1),(x,0,z-.09),(run+.04,width,.18),cut,.015)
        box("Marble nosing %02d"%(i+1),(x-run*.43,0,z+.012),(.055,width,.035),marble,.006)
    totalx=run*count; totalz=rise*count; slope=totalz/totalx
    for side in (-1,1):
        y=side*(width/2+.16)
        box("Sloping retaining cheek %s"%side,(1+totalx/2,y,totalz/2),(totalx+.45,.32,totalz+1.25),stone,.04)
        box("Cheek coping %s"%side,(1+totalx/2,y,totalz+.66),(totalx+.5,.42,.18),cut,.02)
    sloped_vault(.78,1+totalx,width/2+.12,0,slope)
    box("Lower portal threshold",(.5,0,-.04),(.7,width+.6,.22),marble)
    box("Upper portal threshold",(1+totalx+.4,0,totalz+.02),(.8,width+.6,.24),marble)

def build_seating():
    # Sector row counts express visual hierarchy; they are not archaeological survey counts.
    sectors=[("Podium",4,marble,.72,.31),("Maenianum primum",8,marble,.82,.38),
             ("Secundum imum",6,stone,.82,.38),("Secundum summum",6,stone,.82,.38),
             ("Summum in ligneis",5,wood,.82,.38)]
    x,z=.35,0; row=0
    for name,count,material,pitch,rise in sectors:
        for _ in range(count):
            row+=1; x+=pitch; z+=rise
            for side in (-1,1):
                y=side*(2.45/2+4.25/2)
                box("%s row %02d bank %s"%(name,row,side),(x,y,z),(.62,4.25,.14),material,.015)
            box("%s riser %02d"%(name,row),(x+.33,0,z-.18),(.12,2.45,rise),stone,.01)
        if name!="Summum in ligneis":
            box("Praecinctio after "+name,(x+1.25,0,z+.12),(2.5,12.4,.28),cut,.025)
            x+=2.5; z+=.12

def build_galleries():
    # Two thick, supported ambulacra; springing blocks visibly bear the vaults.
    for name,x0,x1,floor,radius in [("Lower ambulacrum",10.8,15.2,4.65,2.05),
                                    ("Upper ambulacrum",18,22.4,9.15,2.1)]:
        box(name+" floor",((x0+x1)/2,0,floor),(x1-x0,7.2,.34),cut)
        for side in (-1,1):
            box(name+" bearing pier "+str(side),(x0+.35,side*3.12,floor+1.05),(.7,.7,2.1),stone,.035)
            box(name+" outer pier "+str(side),(x1-.35,side*3.12,floor+1.05),(.7,.7,2.1),stone,.035)
            box(name+" impost "+str(side),((x0+x1)/2,side*3.1,floor+2.05),(x1-x0,.42,.28),marble,.02)
        barrel_vault(name+" thick barrel vault",x0,x1,3.6,floor+2.05,radius,.34,tufa)

def setup_camera():
    bpy.ops.object.camera_add(location=(34,-42,28)); cam=bpy.context.object
    cam.rotation_euler=(Vector((12,0,7))-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.type="ORTHO"; cam.data.ortho_scale=37; bpy.context.scene.camera=cam
    bpy.ops.object.light_add(type="AREA",location=(4,-18,28)); key=bpy.context.object
    key.data.energy=4200; key.data.shape="DISK"; key.data.size=18
    key.rotation_euler=(math.radians(25),0,math.radians(-20))
    bpy.ops.object.light_add(type="AREA",location=(22,15,18)); fill=bpy.context.object
    fill.data.energy=2300; fill.data.size=14

def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    box("Arena datum",(10,0,-.48),(24,15,.55),ground,.06)
    build_stairs(); build_seating(); build_galleries()
    box("Rear retaining masonry",(23,0,8.2),(.9,13,17),stone,.045)
    for z in (1,2,3,5.5,6.5,10,11,12):
        box("Exposed ashlar joint %.1f"%z,(23.48,0,z),(.06,12.7,.035),tufa,.003)
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    assert len(meshes)>=90, "Expected a detailed architectural section, got %d meshes"%len(meshes)
    assert any("sloping vomitorium vault" in o.name.lower() for o in meshes)
    assert any("lower ambulacrum thick barrel vault" in o.name.lower() for o in meshes)
    setup_camera()
    scene=bpy.context.scene; scene.render.engine="CYCLES"; scene.cycles.device="CPU"; scene.cycles.samples=16; scene.cycles.use_denoising=False
    scene.render.resolution_x=1600; scene.render.resolution_y=1100; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"; scene.render.filepath=str(PNG)
    scene.world.color=(.12,.12,.12); scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"
    PNG.parent.mkdir(parents=True,exist_ok=True); GLB.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.render.render(write_still=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB),export_format="GLB",export_apply=True,
                              export_yup=True,export_materials="EXPORT",export_cameras=False,export_lights=False)
    assert GLB.exists() and GLB.stat().st_size>100000, "GLB export missing or unexpectedly small"
    print("Validated %d meshes; exported %d bytes"%(len(meshes),GLB.stat().st_size))
if __name__=="__main__": main()
