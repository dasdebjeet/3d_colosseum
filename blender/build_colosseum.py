"""Procedural Blender-first Colosseum reconstruction.

Run:
    blender --background --python blender/build_colosseum.py

All dimensions are metres. Values are reconstruction parameters unless noted
otherwise in the reference notes. This is a coherent first-pass massing and
architectural system, not a survey-grade archaeological model.
"""
from pathlib import Path
import bpy, math, json, os
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)

RENDER_QUALITY = os.environ.get("COLOSSEUM_RENDER_QUALITY", "final").lower()
if RENDER_QUALITY not in {"preview", "final"}:
    raise ValueError("COLOSSEUM_RENDER_QUALITY must be preview or final")

P = {
    "outer_rx": 94.0, "outer_ry": 78.0,
    "arena_rx": 43.0, "arena_ry": 27.0,
    "facade_levels": [0.0, 10.5, 20.8, 31.0],
    "level_heights": [10.5, 10.3, 10.2, 8.0],
    "bays": 80, "facade_depth": 4.2,
    "cavea_rows": 48, "cavea_inner_scale": 1.10,
    "hypogeum_depth": 5.0, "segments": 12,
}

def mat(name, color, rough=.88, metallic=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metallic
    # Subtle procedural variation keeps large stone fields from reading as
    # perfectly flat plastic while preserving the restrained archaeological
    # palette. Keep this to mineral masonry; timber and ground stay distinct.
    mineral=any(token in name.lower() for token in
                ("travertine","tufa","roman concrete","roman brick"))
    if mineral:
        nodes=m.node_tree.nodes
        links=m.node_tree.links
        noise=nodes.new("ShaderNodeTexNoise")
        noise.name=name+" | fine mineral grain"
        noise.inputs["Scale"].default_value=5.5
        noise.inputs["Detail"].default_value=4.0
        noise.inputs["Roughness"].default_value=.72
        ramp=nodes.new("ShaderNodeValToRGB")
        ramp.name=name+" | weathered colour range"
        ramp.color_ramp.elements[0].position=.22
        ramp.color_ramp.elements[0].color=(*(max(0.0,c*.82) for c in color),1)
        ramp.color_ramp.elements[1].position=.82
        ramp.color_ramp.elements[1].color=(*(min(1.0,c*1.13) for c in color),1)
        bump=nodes.new("ShaderNodeBump")
        bump.name=name+" | worn surface relief"
        bump.inputs["Strength"].default_value=.16
        bump.inputs["Distance"].default_value=.075
        links.new(noise.outputs["Fac"],ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"],bs.inputs["Base Color"])
        links.new(noise.outputs["Fac"],bump.inputs["Height"])
        links.new(bump.outputs["Normal"],bs.inputs["Normal"])
    return m

TRAV=mat("Travertine | sun-warmed",(.62,.53,.41))
CUT=mat("Travertine | cut edges",(.78,.68,.53))
TUFA=mat("Tufa | structural core",(.39,.34,.27))
CONC=mat("Roman concrete | vaults",(.34,.30,.25))
MARBLE=mat("Marble | podium",(.82,.77,.67),.62)
WOOD=mat("Timber | upper seating",(.25,.15,.08),.78)
GROUND=mat("Archaeological ground",(.20,.19,.16))
DARK=mat("Hypogeum shadow",(.12,.11,.095))
BRICK=mat("Roman brick | weathered red",(.39,.205,.145),.92)
BRICK_LIGHT=mat("Roman brick | faded faces",(.49,.285,.205),.9)

def mesh_obj(name, verts, faces, material):
    me=bpy.data.meshes.new(name+" mesh"); me.from_pydata(verts,[],faces)
    me.materials.append(material); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    return ob

def cube(name, loc, dims, material, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o=bpy.context.object
    o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    if bevel:
        b=o.modifiers.new("Soft worn arris","BEVEL"); b.width=bevel; b.segments=2
    return o

def cylinder(name, loc, radius, depth, material, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    o=bpy.context.object; o.name=name; o.data.materials.append(material); return o

def ellipse_point(rx, ry, a, z=0):
    return (rx*math.cos(a), ry*math.sin(a), z)

def ellipse_wall(name, rx, ry, thickness, z0, z1, material, n=320):
    verts=[]; faces=[]
    for z in (z0,z1):
        for offset in (0,thickness):
            for i in range(n):
                a=2*math.pi*i/n
                verts.append(ellipse_point(rx-offset,ry-offset,a,z))
    layer=n
    for i in range(n):
        j=(i+1)%n
        faces += [(i,j,layer+j,layer+i),
                  (2*layer+i,3*layer+i,3*layer+j,2*layer+j),
                  (i,2*layer+i,2*layer+j,j),
                  (layer+j,3*layer+j,3*layer+i,layer+i)]
    return mesh_obj(name,verts,faces,material)

def annular_floor(name, rx0, ry0, rx1, ry1, z, thickness, material, n=320):
    verts=[]; faces=[]
    for zz in (z-thickness,z):
        for rx,ry in ((rx0,ry0),(rx1,ry1)):
            for i in range(n):
                a=2*math.pi*i/n; verts.append(ellipse_point(rx,ry,a,zz))
    k=n
    for i in range(n):
        j=(i+1)%n
        faces += [(i,j,k+j,k+i),(2*k+i,2*k+j,3*k+j,3*k+i),
                  (i,2*k+i,2*k+j,j),(k+j,3*k+j,3*k+i,k+i)]
    return mesh_obj(name,verts,faces,material)

def arch_ring(name, center, tangent, normal, width, rise, spring_z, depth, material, steps=20, spring_end_z=None):
    # A thick semicircular voussoir ring in the local tangent/elevation plane.
    cx,cy=center; tx,ty=tangent; nx,ny=normal
    verts=[]; faces=[]
    for d in (-depth/2,depth/2):
        for ring in (0,1):
            half_width=width/2+ring*.55
            arch_rise=rise+ring*.55
            for i in range(steps+1):
                a=math.pi*i/steps
                u=half_width*math.cos(a)
                if spring_end_z is None:
                    base_z=spring_z
                else:
                    # Optional inclined spring line for radial vaults: the
                    # lower and upper bearings follow their gallery levels.
                    base_z=(spring_z+spring_end_z)*.5+(spring_end_z-spring_z)*(u/width)
                z=base_z+arch_rise*math.sin(a)
                verts.append((cx+tx*u+nx*d,cy+ty*u+ny*d,z))
    stride=steps+1; layer=2*stride
    def ix(d,r,i): return d*layer+r*stride+i
    for i in range(steps):
        faces += [(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i)),
                  (ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1)),
                  (ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1)),
                  (ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i))]
    faces += [(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0)),
              (ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps))]
    return mesh_obj(name,verts,faces,material)

def ellipse_wall_sector(name,rx,ry,thickness,z0,z1,material,start=0.0,end=math.pi,n=160):
    """A closed half-ellipse wall segment for the far-side section cut."""
    angles=[start+(end-start)*i/n for i in range(n+1)]
    verts=[]
    for z in (z0,z1):
        for offset in (0,thickness):
            for a in angles:
                verts.append(ellipse_point(rx-offset,ry-offset,a,z))
    stride=n+1; layer=2*stride; faces=[]
    for i in range(n):
        j=i+1
        faces += [(i,j,layer+j,layer+i),
                  (2*layer+i,3*layer+i,3*layer+j,2*layer+j),
                  (i,2*layer+i,2*layer+j,j),
                  (layer+j,3*layer+j,3*layer+i,layer+i)]
    faces += [(0,layer,3*layer,2*layer),
              (stride-1,2*stride-1,3*stride-1,4*stride-1)]
    ob=mesh_obj(name,verts,faces,material); ob.hide_render=True
    return ob


def annular_floor_sector(name,rx0,ry0,rx1,ry1,z,thickness,material,start=0.0,end=math.pi,n=160):
    """A closed half-ellipse floor ring for the far-side section cut."""
    angles=[start+(end-start)*i/n for i in range(n+1)]
    verts=[]
    for zz in (z-thickness,z):
        for rx,ry in ((rx0,ry0),(rx1,ry1)):
            for a in angles:
                verts.append(ellipse_point(rx,ry,a,zz))
    stride=n+1; layer=2*stride; faces=[]
    for i in range(n):
        j=i+1
        faces += [(i,j,stride+j,stride+i),
                  (2*stride+i,2*stride+j,3*stride+j,3*stride+i),
                  (i,2*stride+i,2*stride+j,j),
                  (stride+j,3*stride+j,3*stride+i,stride+i)]
    faces += [(0,stride,3*stride,2*stride),
              (n,2*stride+n,3*stride+n,stride+n)]
    ob=mesh_obj(name,verts,faces,material); ob.hide_render=True
    return ob


def build_foundation():
    # Broad elliptical podium and structural retaining rings.
    cylinder("Foundation datum",(0,0,-1.2),1,.1,GROUND)
    ellipse_wall_sector("Outer podium retaining wall | surviving north",P["outer_rx"],P["outer_ry"],3.2,-1.0,1.4,TUFA,.035,math.pi-.035,240)
    ellipse_wall_sector("Section | outer podium retaining wall",P["outer_rx"],P["outer_ry"],3.2,-1.0,1.4,TUFA)
    annular_floor_sector("Podium walking surface | surviving north",P["outer_rx"]-3.2,P["outer_ry"]-3.2,
                         P["outer_rx"],P["outer_ry"],1.35,.8,CUT,.035,math.pi-.035,240)
    annular_floor_sector("Section | podium walking surface",P["outer_rx"]-3.2,P["outer_ry"]-3.2,
                         P["outer_rx"],P["outer_ry"],1.35,.8,CUT)
    ellipse_wall_sector("Inner cavea retaining ring | surviving north",P["arena_rx"]+17,P["arena_ry"]+17,2,0,2.4,TUFA,.035,math.pi-.035,240)
    ellipse_wall_sector("Section | inner cavea retaining ring",P["arena_rx"]+17,P["arena_ry"]+17,2,0,2.4,TUFA)

def build_facade():
    bays=P["bays"]; rx=P["outer_rx"]; ry=P["outer_ry"]
    for level,z0 in enumerate(P["facade_levels"]):
        height=P["level_heights"][level]; z1=z0+height
        radius_scale=1.0-level*.006
        ex,ey=rx*radius_scale,ry*radius_scale
        # The surviving shell does not end on two perfectly radial section
        # planes. Its east and west shoulders are progressively fractured:
        # upper registers retreat farther from the collapsed southern flank.
        # This keeps the northern shell continuous while breaking the neat
        # half-ellipse silhouette seen in distant exterior views.
        # The two surviving ends are not mirror images in the present-day
        # ruin. The eastern shoulder retreats farther at the uppermost level, while
        # the western return remains more deeply cut at the middle levels.
        # allowing each elevation to terminate on a different battered line.
        east_retreat=math.radians((1.0,4.0,9.0,16.0)[level])
        west_retreat=math.radians((2.0,6.0,12.0,8.0)[level])
        shell_start=0.035+east_retreat
        shell_end=math.pi-0.035-west_retreat
        # Present-day ruin: the southern ambulatory and outer wall have largely
        # collapsed. Keep the northern half as a continuous surviving arc.
        gallery=annular_floor_sector("Level %d | surviving north gallery"%(level+1),
            ex-4.0,ey-4.0,ex+1.2,ey+1.2,z0+height*.18,.62,CUT,shell_start,shell_end,240)
        gallery.name="Level %d | surviving north gallery"%(level+1)
        gallery.hide_render=False
        annular_floor_sector("Section | level %d gallery ring"%(level+1),
                             ex-4.0,ey-4.0,ex+1.2,ey+1.2,z0+height*.18,.62,CUT)
        spandrel=ellipse_wall_sector("Level %d | surviving north spandrel"%(level+1),
            ex-1.0,ey-1.0,1.2,z0+height*.90,z1,TRAV,shell_start,shell_end,240)
        spandrel.name="Level %d | surviving north spandrel"%(level+1)
        spandrel.hide_render=False
        ellipse_wall_sector("Section | level %d spandrel wall"%(level+1),
                            ex-1.0,ey-1.0,1.2,z0+height*.90,z1,TRAV)
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
            degrees=math.degrees(a)
            in_southern_collapse=195.0 <= degrees <= 345.0
            within_surviving_shell=shell_start <= a <= shell_end
            # Upper southern arcades are gone; only occasional ground-storey
            # pier stumps survive in this heavily damaged sector.
            if in_southern_collapse and (level>0 or i%5!=0):
                continue
            if not in_southern_collapse and not within_surviving_shell:
                continue
            x,y,_=ellipse_point(ex,ey,a)
            # Ellipse tangent and outward normal.
            tx,ty=-ex*math.sin(a),ey*math.cos(a)
            ln=math.hypot(tx,ty); tx/=ln; ty/=ln
            nx,ny=math.cos(a)/ex,math.sin(a)/ey
            ln=math.hypot(nx,ny); nx/=ln; ny/=ln
            spacing=2*math.pi/bays*math.hypot(ex*math.sin(a),ey*math.cos(a))
            pier_w=max(1.35,spacing*.18)
            for side in (-1,1):
                px=x+tx*side*spacing*.43; py=y+ty*side*spacing*.43
                # Surviving southern ground-storey stumps vary in height;
                # the collapse should read as fractured masonry, not a row
                # of identical cut-off piers.
                stump_factor=.24+.22*(.5+.5*math.sin(i*2.17+level*.8))
                remnant_height=height*stump_factor if in_southern_collapse else height*.96
                remnant_z=z0+remnant_height*.5 if in_southern_collapse else z0+height*.48
                pier=cube("L%d bay %02d | pier"%(level+1,i+1),(px,py,remnant_z),
                          (pier_w,2.0,remnant_height),TRAV,.08)
                pier.rotation_euler[2]=math.atan2(ty,tx)
                # Shallow engaged pilaster on the exterior face of each pier.
                pilaster_height=remnant_height*.72 if in_southern_collapse else height*.68
                pilaster_z=z0+remnant_height*.56 if in_southern_collapse else z0+height*.48
                pilaster=cube("L%d bay %02d | engaged pilaster"%(level+1,i+1),
                               (px+nx*1.08,py+ny*1.08,pilaster_z),
                               (pier_w*.42,.24,pilaster_height),CUT,.035)
                pilaster.rotation_euler[2]=math.atan2(ty,tx)
                if not in_southern_collapse:
                    cylinder("L%d bay %02d | impost"%(level+1,i+1),
                             (px,py,z0+height*.90),pier_w*.72,.42,CUT,12)
            if level<3 and not in_southern_collapse:
                arch_ring("L%d bay %02d | voussoir arch"%(level+1,i+1),
                          (x,y),(tx,ty),(nx,ny),spacing*.66,height*.34,
                          z0+height*.55,2.2,CUT,16)
                # A raised keystone articulates the crown of every arcade bay.
                keystone=cube("L%d bay %02d | arch keystone"%(level+1,i+1),
                              (x,y,z0+height*.55+height*.34*.96),
                              (spacing*.17,2.35,.82),CUT,.045)
                keystone.rotation_euler[2]=math.atan2(ty,tx)
            elif level==3 and not in_southern_collapse:
                # Attic register: solid pilaster rhythm and recessed windows.
                for side in (-1,1):
                    px=x+tx*side*spacing*.31; py=y+ty*side*spacing*.31
                    pil=cube("Attic | pilaster",(px,py,z0+height*.5),
                             (spacing*.16,1.2,height*.88),CUT,.04)
                    pil.rotation_euler[2]=math.atan2(ty,tx)
                cube("Attic | recessed opening",(x,y,z0+height*.53),
                     (spacing*.38,.38,height*.50),DARK,.02)
        # Only the northern cornice survives as a continuous run; its broken
        # ends are exposed at the limits of the collapsed southern ambulatory.
        cornice=ellipse_wall_sector("Level %d | surviving north cornice"%(level+1),
            ex+1.5,ey+1.5,.85,z1-.65,z1,CUT,shell_start,shell_end,240)
        cornice.name="Level %d | surviving north cornice"%(level+1)
        cornice.hide_render=False
        ellipse_wall_sector("Section | level %d cornice band"%(level+1),
                            ex+1.5,ey+1.5,.85,z1-.65,z1,CUT)

def build_main_entrances():
    """Add the three surviving axial portals; the southern portal was lost."""
    rx,ry=P["outer_rx"],P["outer_ry"]
    for portal,a in enumerate((0,math.pi/2,math.pi),start=1):
        x,y,_=ellipse_point(rx,ry,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent_len=math.hypot(tx,ty); tx/=tangent_len; ty/=tangent_len
        nx,ny=math.cos(a)/rx,math.sin(a)/ry
        normal_len=math.hypot(nx,ny); nx/=normal_len; ny/=normal_len
        # A taller entrance arch is superimposed on the ordinary ground arcade.
        arch_ring("Main entrance %d | monumental arch"%portal,
                  (x,y),(tx,ty),(nx,ny),8.6,6.25,1.35,2.8,CUT,28)
        for side in (-1,1):
            px=x+tx*4.35*side; py=y+ty*4.35*side
            pier=cube("Main entrance %d | flanking pier"%portal,
                      (px,py,4.45),(1.55,2.8,9.0),TRAV,.08)
            pier.rotation_euler[2]=math.atan2(ty,tx)
            cap=cube("Main entrance %d | capital"%portal,
                     (px,py,8.95),(2.15,3.1,.62),CUT,.05)
            cap.rotation_euler[2]=math.atan2(ty,tx)
        # Recessed dark plane makes the entrance read as a passage through the
        # façade rather than a freestanding decorative arch.
        shadow=cube("Main entrance %d | passage shadow"%portal,
                    (x+nx*1.8,y+ny*1.8,4.15),(7.1,.22,5.6),DARK,.02)
        shadow.rotation_euler[2]=math.atan2(ty,tx)
        # Give each axial portal real depth: paired passage walls, an inner
        # arch and a stone threshold connect the outer arcade to the interior.
        for side in (-1,1):
            wall=cube("Main entrance %d | tunnel cheek wall"%portal,
                      (x+nx*3.0+tx*side*3.85,
                       y+ny*3.0+ty*side*3.85,3.45),
                      (.62,6.0,4.25),TRAV,.055)
            wall.rotation_euler[2]=math.atan2(ty,tx)
        inner_x=x+nx*6.0; inner_y=y+ny*6.0
        arch_ring("Main entrance %d | inner passage arch"%portal,
                  (inner_x,inner_y),(tx,ty),(nx,ny),
                  7.0,4.65,1.35,1.35,CUT,24)
        threshold=cube("Main entrance %d | inner threshold"%portal,
                       (x+nx*5.3,y+ny*5.3,1.42),
                       (7.2,.55,.28),CUT,.035)
        threshold.rotation_euler[2]=math.atan2(ty,tx)
        # Broad stone approach steps climb from the site datum to the podium.
        for step_idx in range(8):
            t=step_idx/7
            radius=1.055-.055*t
            sx,sy,_=ellipse_point(rx*radius,ry*radius,a)
            z=-.22+step_idx*.22
            tread=cube("Main entrance %d | approach step %02d"%(portal,step_idx+1),
                       (sx,sy,z),(7.6,1.05,.28),CUT,.035)
            tread.rotation_euler[2]=math.atan2(ty,tx)


def build_present_day_ruins():
    """Model the cleared southern collapse and its 2026 archaeological setting.

    The two missing ambulatory rings are represented by contemporary travertine
    paving, stylised pillar imprints, numbered floor markers and the restored
    crepidoma. These elements clarify the lost footprint without rebuilding
    the vanished upper structure or filling the site with artificial rubble.
    """
    start=math.radians(195)
    end=math.radians(345)

    # Restored double crepidoma: two stepped elliptical travertine bands.
    inner_step=annular_floor_sector(
        "Southern crepidoma | inner step",
        P["outer_rx"]-.2,P["outer_ry"]-.2,
        P["outer_rx"]+2.2,P["outer_ry"]+2.2,
        -.75,.32,CUT,start,end,180)
    inner_step.hide_render=False
    outer_step=annular_floor_sector(
        "Southern crepidoma | outer step",
        P["outer_rx"]+2.2,P["outer_ry"]+2.2,
        P["outer_rx"]+4.6,P["outer_ry"]+4.6,
        -1.10,.32,TRAV,start,end,180)
    outer_step.hide_render=False

    # Three bands of trapezoidal travertine paving reconstruct the walkable
    # southern ambulatory footprint. Narrow joints preserve the slab rhythm.
    rx_bands=(P["outer_rx"]+5.0,P["outer_rx"]+9.0,
              P["outer_rx"]+13.0,P["outer_rx"]+17.0)
    ry_bands=(P["outer_ry"]+5.0,P["outer_ry"]+8.5,
              P["outer_ry"]+12.0,P["outer_ry"]+15.5)
    bays=43
    for band in range(3):
        for bay in range(bays):
            a0=start+(end-start)*(bay+.07)/bays
            a1=start+(end-start)*(bay+.93)/bays
            corners=(
                ellipse_point(rx_bands[band],ry_bands[band],a0),
                ellipse_point(rx_bands[band+1],ry_bands[band+1],a0),
                ellipse_point(rx_bands[band+1],ry_bands[band+1],a1),
                ellipse_point(rx_bands[band],ry_bands[band],a1),
            )
            verts=[(x,y,-1.78) for x,y,_ in corners]
            verts += [(x,y,-1.52) for x,y,_ in corners]
            faces=[(0,1,2,3),(4,7,6,5),
                   (0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
            slab=mesh_obj(
                "Southern paving | slab band %d bay %02d"%(band+1,bay+1),
                verts,faces,TRAV if (band+bay)%4 else CUT)
            slab["surface"]="trapezoidal travertine paving"

    # Forty-four raised 40 cm travertine imprints evoke the former radial
    # piers and the two lost ambulatory rings; these are not reconstructed piers.
    for bay in range(22):
        deg=198.0+bay*(144.0/21)
        a=math.radians(deg)
        tx,ty=-P["outer_rx"]*math.sin(a),P["outer_ry"]*math.cos(a)
        tangent=math.hypot(tx,ty); tx/=tangent; ty/=tangent
        for ring,(rx,ry) in enumerate((
            (P["outer_rx"]+6.3,P["outer_ry"]+6.0),
            (P["outer_rx"]+10.3,P["outer_ry"]+9.5),
        ),start=1):
            x,y,_=ellipse_point(rx,ry,a)
            imprint=cube(
                "Southern paving | raised pillar imprint %02d ring %d"%(bay+1,ring),
                (x,y,-1.32),(2.25,1.55,.40),CUT if ring==1 else TRAV,.055)
            imprint.rotation_euler[2]=math.atan2(ty,tx)

    # Eight flush, textured wayfinding strips sit at circulation/ramp nodes.
    for i,deg in enumerate((195,216,237,258,279,300,321,345),start=1):
        a=math.radians(deg)
        x,y,_=ellipse_point(P["outer_rx"]+12.0,P["outer_ry"]+11.5,a)
        tx,ty=-P["outer_rx"]*math.sin(a),P["outer_ry"]*math.cos(a)
        tangent=math.hypot(tx,ty); tx/=tangent; ty/=tangent
        marker=cube("Southern paving | flush route marker %02d"%i,
                    (x,y,-1.49),(2.2,.34,.06),CUT,.025)
        marker.rotation_euler[2]=math.atan2(ty,tx)

    # Engraved Roman arch numbers XVIII–LX follow the lost southern façade.
    roman_values=((1000,"M"),(900,"CM"),(500,"D"),(400,"CD"),
                  (100,"C"),(90,"XC"),(50,"L"),(40,"XL"),
                  (10,"X"),(9,"IX"),(5,"V"),(4,"IV"),(1,"I"))
    def roman_number(value):
        result=""
        for amount,symbol in roman_values:
            while value>=amount:
                result+=symbol
                value-=amount
        return result
    for index,number in enumerate(range(18,61)):
        deg=198.0+index*(144.0/42)
        a=math.radians(deg)
        x,y,_=ellipse_point(P["outer_rx"]+15.0,P["outer_ry"]+14.5,a)
        text_data=bpy.data.curves.new("Engraved arch numeral","FONT")
        text_data.body=roman_number(number)
        text_data.size=.72
        text_data.extrude=.008
        text_data.align_x="CENTER"
        text_data.align_y="CENTER"
        numeral=bpy.data.objects.new(
            "Southern paving | arch number %s"%roman_number(number),text_data)
        bpy.context.collection.objects.link(numeral)
        numeral.location=(x,y,-1.49)
        numeral.rotation_euler[2]=a+math.pi/2
        numeral.data.materials.append(TUFA)
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active=numeral
        numeral.select_set(True)
        bpy.ops.object.convert(target="MESH")
        numeral=bpy.context.object
        numeral.select_set(False)

    # The surviving north-east and north-west ends terminate in substantial,
    # battered masonry returns rather than thin, mechanically severed edges.
    for idx,deg in enumerate((195,345),start=1):
        a=math.radians(deg)
        x,y,_=ellipse_point(P["outer_rx"]-1.8,P["outer_ry"]-1.8,a)
        tx,ty=-P["outer_rx"]*math.sin(a),P["outer_ry"]*math.cos(a)
        ln=math.hypot(tx,ty); tx/=ln; ty/=ln
        nx,ny=math.cos(a),math.sin(a)
        # Battered surviving return: offset stone courses with a broad,
        # sloping foot and an irregular, partially lost crown.  Individual
        # blocks keep the mass reading as ancient masonry rather than a stack
        # of three identical rectangular tiers.
        if idx == 1:
            course_heights=(2.0,2.15,1.85,2.05,1.9,1.75,1.55,1.25)
            course_widths=(10.2,9.8,9.1,8.7,8.0,7.4,6.6,5.8)
        else:
            # The opposite return is lower, narrower and more heavily lost;
            # avoid a mirrored pair of matching reconstructed gate towers.
            course_heights=(2.25,1.9,2.1,1.8,1.95,1.45,1.35,.9)
            course_widths=(9.5,9.4,8.6,8.1,7.5,6.4,5.4,4.6)
        for course,(course_h,course_w) in enumerate(zip(course_heights,course_widths)):
            z0=sum(course_heights[:course])+course*.05
            blocks=(4 if course<5 else 3) if idx == 1 else (3 if course<4 else 2)
            for stone in range(blocks):
                span=course_w/blocks
                along=(stone-(blocks-1)/2)*span
                # Stagger joints and let the outer face lean inward as it rises.
                stagger=(.34 if (course+stone)%2 else -.28)
                radial=.10*course + (.22 if stone==0 and course%3==0 else 0)
                px=x+nx*radial+tx*(along+stagger)
                py=y+ny*radial+ty*(along+stagger)
                depth=5.5-.22*course
                dims=(span*.96,depth,course_h*(.92+.08*((stone+course)%3)/2))
                block=cube("Southern collapse | end buttress %d | course %02d stone %02d"%
                           (idx,course+1,stone+1),
                           (px,py,z0+course_h*.5),dims,
                           TUFA if course<2 else TRAV if (course+stone)%3 else CUT,.10)
                block.rotation_euler[2]=math.atan2(ty,tx)+(.018 if (course+stone)%2 else -.014)
        # Broken crown stones are deliberately sparse and uneven.
        crown_stones=(
            ((-2.7,.9,17.2,(2.8,2.5,1.15)),
             (.2,.5,17.8,(2.2,2.2,.85)),
             (2.5,1.0,16.9,(2.5,2.4,1.05)))
            if idx == 1 else
            ((-2.1,.8,14.4,(2.5,2.3,.9)),
             (1.8,.6,13.9,(2.0,2.1,.75)))
        )
        for j,(along,radial,zoff,dims) in enumerate(crown_stones,start=1):
            px=x+nx*radial+tx*along
            py=y+ny*radial+ty*along
            block=cube("Southern collapse | broken crown %d-%d"%(idx,j),
                       (px,py,zoff),dims,CUT if j==2 else TRAV,.075)
            block.rotation_euler[2]=math.atan2(ty,tx)+(j-2)*.055


def build_southern_inner_wall_ruins():
    """Build the irregular lower inner wall surviving behind the lost south shell.

    This is deliberately separate from the modern paved forecourt: it represents
    ancient brick-and-stone fabric on the inner perimeter, with a broken skyline,
    missing stretches, battered returns and fallen masonry at its foot.
    """
    rx,ry=P["outer_rx"]-6.0,P["outer_ry"]-6.0
    start,end=math.radians(195),math.radians(345)
    bays=34
    for bay in range(bays):
        a0=start+(end-start)*(bay+.02)/bays
        a1=start+(end-start)*(bay+.98)/bays
        a=(a0+a1)*.5
        # A few real breaches interrupt the surviving wall; the rest varies
        # between low stumps and taller, uneven panels.
        if bay in (6,18,29):
            continue
        x,y,_=ellipse_point(rx,ry,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent=math.hypot(tx,ty); tx/=tangent; ty/=tangent
        nx,ny=math.cos(a)/rx,math.sin(a)/ry
        normal=math.hypot(nx,ny); nx/=normal; ny/=normal
        spacing=(a1-a0)*math.hypot(rx*math.sin(a),ry*math.cos(a))
        wall_width=spacing*.94
        height=max(3.0,min(13.8,3.8+7.0*(.5+.5*math.sin(bay*.59+.8))
                           +2.0*math.sin(bay*.27+1.3)))
        courses=max(2,int(height/1.25))
        for course in range(courses):
            course_h=min(1.25,height-course*1.25)
            count=max(2,int(wall_width/(1.65 if course%2==0 else 1.85)))
            stone_span=wall_width/count
            for stone in range(count):
                along=(stone-(count-1)/2)*stone_span
                along += (.22 if (course+stone)%2 else -.18)
                # Broken faces step in and out; the upper courses lean and
                # retreat rather than ending in a clean horizontal parapet.
                radial=2.15 + course*.045 + .10*math.sin(bay*1.7+stone)
                px=x+nx*radial+tx*along
                py=y+ny*radial+ty*along
                block=cube(
                    "Southern inner wall | bay %02d | course %02d | stone %02d"%
                    (bay+1,course+1,stone+1),
                    (px,py,.95+course*1.25+course_h*.5),
                    (stone_span*.985,3.8-course*.025,course_h*.97),
                    (BRICK_LIGHT if (bay+course+stone)%5==0 else
                     BRICK if course>=2 else TRAV),
                    .045,
                )
                block.rotation_euler[2]=math.atan2(ty,tx)+.012*math.sin(bay+stone)
        # Exposed travertine tie-piers survive at irregular intervals.
        if bay%5 in (1,4):
            pier_h=min(height+1.8,6.0+4.0*(.5+.5*math.sin(bay*1.13)))
            pier=cube(
                "Southern inner wall | battered tie pier %02d"%bay,
                (x+nx*2.45,y+ny*2.45,.95+pier_h*.5),
                (2.4,4.6,pier_h),CUT,.07,
            )
            pier.rotation_euler[2]=math.atan2(ty,tx)
        # A broken capstone makes the wall silhouette visibly fractured.
        if bay%3==0 and height>4.0:
            cap=cube(
                "Southern inner wall | displaced crown %02d"%bay,
                (x+nx*1.9+tx*.35,y+ny*1.9+ty*.35,.95+height+.22),
                (wall_width*.48,3.8,.48),CUT,.055,
            )
            cap.rotation_euler[2]=math.atan2(ty,tx)+.035*math.sin(bay)
    # Fallen blocks collect on the inner toe of the wall, not across the
    # carefully restored 2026 paving fan.
    for i in range(26):
        deg=202.0+i*5.45
        a=math.radians(deg)
        x,y,_=ellipse_point(rx-2.8,ry-2.8,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent=math.hypot(tx,ty); tx/=tangent; ty/=tangent
        nx,ny=math.cos(a),math.sin(a)
        size=.65+.75*(.5+.5*math.sin(i*1.91))
        offset=1.2+1.5*(.5+.5*math.cos(i*.83))
        rubble=cube(
            "Southern inner wall | fallen masonry %02d"%(i+1),
            (x-nx*offset+tx*.55*math.sin(i),y-ny*offset+ty*.55*math.sin(i),
             .35+size*.34),
            (size*1.65,size,.55+size*.25),
            BRICK if i%3 else CUT,.06,
        )
        rubble.rotation_euler[2]=math.atan2(ty,tx)+.17*math.sin(i*1.2)


def build_cavea():
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    for row in range(rows):
        t=row/rows; rx=rx0+(rx1-rx0)*t; ry=ry0+(ry1-ry0)*t
        z=1.8+row*.34
        # Each tread is a continuous ellipse segment; gaps at cardinal axes
        # reserve broad radial access vomitoria in this first structural pass.
        for sector in range(4):
            base_start=sector*math.pi/2+.12
            base_end=(sector+1)*math.pi/2-.12
            # The upper southern cavea has also suffered progressive collapse.
            # Preserve full seating inward, then expose increasingly broad,
            # stepped losses across the outer southern tiers.
            # The southern cavea is damaged through its full height, not just
            # the uppermost tiers. The loss widens with elevation: lower inner
            # rows retain broken side fragments, while the upper southern
            # seating is removed across a broad continuous sector.
            damage_t=row/max(1,rows-1)
            # The collapse boundary is not a clean radial slice.  Small,
            # deterministic bay-scale changes leave broken seating ends at
            # different depths while keeping the broad southern loss intact.
            edge_wear=2.6*math.sin(row*1.71)+1.4*math.sin(row*.63+1.2)
            collapse_start=math.radians(200.0-22.0*damage_t+edge_wear)
            collapse_end=math.radians(340.0+22.0*damage_t+edge_wear*.72)
            visible_ranges=[]
            if base_start<collapse_start:
                visible_ranges.append((base_start,min(base_end,collapse_start)))
            if base_end>collapse_end:
                visible_ranges.append((max(base_start,collapse_end),base_end))
            for fragment,(start,end) in enumerate(visible_ranges,start=1):
                if end-start<.02:
                    continue
                n=20; verts=[]; faces=[]
                for zz in (z-.18,z):
                    for rscale in (1.0,1.018):
                        for j in range(n+1):
                            a=start+(end-start)*j/n
                            verts.append(ellipse_point(rx*rscale,ry*rscale,a,zz))
                stride=n+1
                # Close the tread surfaces and exposed radial break edges.
                for j in range(n):
                    faces += [
                        (2*stride+j,2*stride+j+1,3*stride+j+1,3*stride+j),
                        (j+1,j,stride+j,stride+j+1),
                        (j,j+1,2*stride+j+1,2*stride+j),
                        (stride+j+1,stride+j,3*stride+j,3*stride+j+1),
                    ]
                faces += [
                    (0,stride,3*stride,2*stride),
                    (n,2*stride+n,3*stride+n,stride+n),
                ]
                mesh_obj("Cavea | row %02d sector %d fragment %d"%
                         (row+1,sector+1,fragment),verts,faces,
                         WOOD if row>rows-7 else MARBLE if row<5 else TRAV)
        # Four radial stair/vomitoria lanes occupy the reserved sector gaps.
        # Treads rise with the seating register and remain individually editable.
        stair_radius=rx0+(rx1-rx0)*(t+.5/rows)
        stair_z=1.8+row*.34-.02
        for lane in range(4):
            if row>=30 and lane==3:
                continue
            a=lane*math.pi/2
            px,py,_=ellipse_point(stair_radius, (ry0+(ry1-ry0)*(t+.5/rows)),a)
            step=cube("Vomitorium | lane %d | step %02d"%(lane+1,row+1),
                      (px,py,stair_z),(2.15,4.6,.24),CUT,.025)
            step.rotation_euler[2]=a+math.pi/2  # Long axis follows the radial access lane.

            # Low stone cheek walls frame each vomitorium stair flight.
            # Their segmented profile follows the stepped seating rise and
            # stays within the reserved radial access gap.
            for side in (-1,1):
                wall_angle=a+side*.115
                wx,wy,_=ellipse_point(
                    stair_radius,
                    (ry0+(ry1-ry0)*(t+.5/rows)),
                    wall_angle,
                )
                cheek=cube(
                    "Vomitorium | lane %d | cheek wall | row %02d"%(lane+1,row+1),
                    (wx,wy,stair_z+.34),
                    (.32,1.65,.72),
                    TUFA,
                    .035,
                )
                cheek.rotation_euler[2]=a+math.pi/2

    # Circumferential praecinctiones: three continuous gallery walks divide
    # the steep seating register into four inspectable seating tiers.
    for idx,row in enumerate((12,24,36),start=1):
        t=row/rows
        rx=rx0+(rx1-rx0)*t; ry=ry0+(ry1-ry0)*t
        z=1.8+row*.34+.04
        # The southern gallery arc was lost with the collapsed seating.
        # Keep only the surviving northern half; a full ellipse bridges the
        # ruin opening and falsely makes the cavea look intact.
        annular_floor_sector("Praecinctio | gallery %d"%idx,rx-1.2,ry-1.2,
                             rx+1.8,ry+1.8,z,.28,CUT,.035,math.pi-.035,240)
        annular_floor_sector("Section | praecinctio %d"%idx,rx-1.2,ry-1.2,
                             rx+1.8,ry+1.8,z,.28,CUT)

def build_vomitoria_passages():
    """Build four covered radial access passages through the cavea."""
    rx0,ry0=P["arena_rx"]+6,P["arena_ry"]+6
    rx1,ry1=P["outer_rx"]-12,P["outer_ry"]-12
    segments=8
    for lane,a in enumerate((0,math.pi/2,math.pi,3*math.pi/2),start=1):
        # The southern vomitorium and its covered passage were lost with the
        # collapsed southern seating and are not rebuilt as intact tunnels.
        if lane==4:
            continue
        tx,ty=-math.sin(a),math.cos(a)
        for idx in range(segments):
            t=(idx+.5)/segments
            rx=rx0+(rx1-rx0)*t
            ry=ry0+(ry1-ry0)*t
            x,y,_=ellipse_point(rx,ry,a)
            floor_z=1.8+t*(P["cavea_rows"]*.34)
            length=(math.hypot(rx1-rx0,ry1-ry0)/segments)*1.08
            for side in (-1,1):
                wall=cube("Vomitoria passage | lane %d | wall %02d"%(lane,idx+1),
                          (x+tx*side*2.05,y+ty*side*2.05,floor_z+1.75),
                          (length,.42,3.5),TUFA,.035)
                wall.rotation_euler[2]=a
            arch_ring("Vomitoria passage | lane %d | vault %02d"%(lane,idx+1),
                      (x,y),(tx,ty),(math.cos(a),math.sin(a)),
                      3.8,1.85,floor_z+1.9,.52,CONC,18)


def build_ambulacrum_arcades():
    """Build three concentric arcaded ambulacra beneath the seating registers.

    Each gallery is carried by repeated masonry arches and shared piers.
    The geometry is deliberately modular so the structural rhythm remains
    editable and can be compared against the reference section drawings.
    """
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    bays=P["bays"]

    for level,row in enumerate((12,24,36),start=1):
        t=row/rows
        rx=rx0+(rx1-rx0)*t
        ry=ry0+(ry1-ry0)*t
        gallery_z=1.8+row*.34+.04
        spring_z=gallery_z-3.25

        # Seat treads occupy the radial band from the cavea ellipse outwards.
        # Set the arcade bearing line inside that band so the arches are
        # carried beneath the seating instead of projecting into the bowl.
        bearing_offset=0.72

        # Shared piers sit at bay boundaries on the same recessed bearing
        # line as the arches; adjacent arches meet the same supports.
        for i in range(bays):
            a=2*math.pi*i/bays
            degrees=math.degrees(a)
            in_southern_collapse=195.0 <= degrees <= 345.0
            # A few truncated piers survive among the collapsed southern bays.
            if in_southern_collapse and i%4!=0:
                continue
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tangent_len=math.hypot(tx,ty)
            tx/=tangent_len
            ty/=tangent_len
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            pier_height=1.45 if in_southern_collapse else 3.0
            pier=cube(
                "Ambulacrum | level %d | pier %02d"%(level,i+1),
                (x+nx*bearing_offset,y+ny*bearing_offset,spring_z-1.35),
                (1.12,1.35,pier_height),
                TUFA,
                .045,
            )
            pier.rotation_euler[2]=math.atan2(ty,tx)

        # One arched opening per façade bay creates a continuous, inspectable
        # ambulacrum around the elliptical seating bowl.
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
            degrees=math.degrees(a)
            if 195.0 <= degrees <= 345.0:
                continue
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tangent_len=math.hypot(tx,ty)
            tx/=tangent_len
            ty/=tangent_len
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            spacing=2*math.pi/bays*math.hypot(rx*math.sin(a),ry*math.cos(a))
            width=max(1.8,spacing-2.2)
            arch_ring(
                "Ambulacrum | level %d | bay %02d | arch"%(level,i+1),
                (x+nx*bearing_offset,y+ny*bearing_offset),
                (tx,ty),
                (nx,ny),
                width,
                2.7,
                spring_z,
                1.2,
                CONC,
                16,
            )



def build_radial_vaults():
    """Tie successive annular galleries together with radial barrel-vault ribs.

    The ribs span between the three ambulacrum levels and follow the ellipse
    at each bay. Their spring points land at the shared annular gallery zones.
    """
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    levels=(12,24,36)
    for tier,(lower_row,upper_row) in enumerate(zip(levels[:-1],levels[1:]),start=1):
        lo=lower_row/rows
        hi=upper_row/rows
        rx_lo=rx0+(rx1-rx0)*lo; ry_lo=ry0+(ry1-ry0)*lo
        rx_hi=rx0+(rx1-rx0)*hi; ry_hi=ry0+(ry1-ry0)*hi
        z_lo=1.8+lower_row*.34+.04
        z_hi=1.8+upper_row*.34+.04
        # Radial vault ribs occupy every bay and align with the repeated
        # ambulacrum pier rhythm; the elliptical radial vector sets their span.
        for i in range(P["bays"]):
            a=2*math.pi*(i+.5)/P["bays"]
            if 195.0 <= math.degrees(a) <= 345.0:
                continue
            p0=Vector(ellipse_point(rx_lo,ry_lo,a))
            p1=Vector(ellipse_point(rx_hi,ry_hi,a))
            span=p1-p0
            radial=Vector((math.cos(a),math.sin(a),0))
            radial.normalize()
            tangent=Vector((-math.sin(a),math.cos(a),0))
            tangent.normalize()
            center=(p0+p1)*.5
            width=span.length*.94
            # Incline the spring line between the two gallery levels. The
            # shallow arch rises above that line while retaining clearance
            # beneath the sloping cavea soffit, including its outer voussoirs.
            spring=z_lo-1.10
            spring_end=z_hi-1.10
            rise=.20
            # The rib plane follows the radial span, not the circumferential
            # tangent. A clearance check in validate() protects this envelope.
            arch_ring(
                "Radial vault | tier %d | bay %02d | arch"%(tier,i+1),
                (center.x,center.y),
                (radial.x,radial.y),
                (tangent.x,tangent.y),
                width,rise,spring,1.35,CONC,18,
                spring_end_z=spring_end
            )
        # A continuous annular spandrel band closes the outer spring line and
        # visually ties the radial vaults back into the gallery structure.
        # Only the northern bearing arc survives. A continuous ring
        # would visually stitch the missing southern vaults back together.
        annular_floor_sector(
            "Radial vault | tier %d | upper bearing ring"%tier,
            rx_hi-1.1,ry_hi-1.1,rx_hi+1.1,ry_hi+1.1,
            z_hi-.34,.48,TUFA,.035,math.pi-.035,240
        )
        annular_floor_sector("Section | radial vault bearing tier %d"%tier,
                             rx_hi-1.1,ry_hi-1.1,rx_hi+1.1,ry_hi+1.1,
                             z_hi-.34,.48,TUFA)


def arena_deck_half(name, side, rx, ry, z, thickness, material, segments=160):
    """Elliptical half-deck with a straight removable centre seam."""
    start,end=(-math.pi/2,math.pi/2) if side>0 else (math.pi/2,3*math.pi/2)
    center_x=side*rx/2
    boundary=[(rx*math.cos(start+(end-start)*i/segments),
               ry*math.sin(start+(end-start)*i/segments)) for i in range(segments+1)]
    verts=[(-center_x,0,z),(-center_x,0,z-thickness)]
    verts += [(x-center_x,y,z) for x,y in boundary]
    verts += [(x-center_x,y,z-thickness) for x,y in boundary]
    top_start=2; bottom_start=segments+3
    faces=[]
    for i in range(segments):
        faces.append((0,top_start+i,top_start+i+1))
        faces.append((1,bottom_start+i+1,bottom_start+i))
        faces.append((top_start+i,bottom_start+i,bottom_start+i+1,top_start+i+1))
    faces.append((top_start,bottom_start,bottom_start+segments,top_start+segments))
    ob=mesh_obj(name,verts,faces,material)
    ob.location.x=center_x
    return ob

def build_arena_and_hypogeum():
    annular_floor("Arena perimeter platform",P["arena_rx"],P["arena_ry"],
                  P["arena_rx"]+2,P["arena_ry"]+2,1.2,.5,CUT)
    # Two individually removable arena deck halves. Both are present in the
    # complete exterior view; both are hidden in the cutaway to expose the
    # complete hypogeum grid and lift shafts.
    arena_deck_half("Arena removable deck half | retained half",-1,
                    P["arena_rx"],P["arena_ry"],1.55,.35,TRAV)
    arena_deck_half("Arena removable deck half | section opening",1,
                    P["arena_rx"],P["arena_ry"],1.55,.35,TRAV)
    # Hypogeum footprint and a legible grid of service corridors/chambers.
    cube("Hypogeum foundation",(0,0,-P["hypogeum_depth"]-.4),(78,43,.8),CONC)
    # Build a connected service network rather than sealing every cell:
    # each partition is interrupted at its crossings to form 1.8 m doorways.
    wall_bottom=-5.25
    wall_height=4.5
    door_width=1.8
    y_limits=(-19.0,19.0)
    y_crossings=(-12,-4,4,12)
    for x in range(-32,33,8):
        cursor=y_limits[0]
        for crossing in y_crossings:
            edge=crossing-door_width/2
            if edge>cursor:
                length=edge-cursor
                cube("Hypogeum longitudinal wall %d"%x,
                     (x,(cursor+edge)/2,-3.0),(.65,length,wall_height),TUFA,.04)
            cursor=crossing+door_width/2
        if cursor<y_limits[1]:
            cube("Hypogeum longitudinal wall %d"%x,
                 (x,(cursor+y_limits[1])/2,-3.0),(.65,y_limits[1]-cursor,wall_height),TUFA,.04)
    x_limits=(-36.0,36.0)
    x_crossings=tuple(range(-28,29,8))
    for y in range(-16,17,8):
        cursor=x_limits[0]
        for crossing in x_crossings:
            edge=crossing-door_width/2
            if edge>cursor:
                length=edge-cursor
                cube("Hypogeum transverse wall %d"%y,
                     ((cursor+edge)/2,y,-3.0),(length,.65,wall_height),TUFA,.04)
            cursor=crossing+door_width/2
        if cursor<x_limits[1]:
            cube("Hypogeum transverse wall %d"%y,
                 ((cursor+x_limits[1])/2,y,-3.0),(x_limits[1]-cursor,.65,wall_height),TUFA,.04)
    # Frame each passage with masonry jambs and a shallow arch. Doorways
    # are centred in each chamber wall (not at wall intersections), so the
    # whole hypogeum becomes a traversable orthogonal service network.
    for x in range(-32,33,8):
        for y in y_crossings:
            for side in (-1,1):
                cube("Hypogeum doorway | longitudinal jamb",
                     (x,y+side*(door_width/2-.08),-4.38),
                     (.78,.16,1.74),CUT,.025)
            arch_ring("Hypogeum doorway | longitudinal arch",
                      (x,y),(0,1),(1,0),door_width,.88,-3.55,.78,CUT,14)
    for y in range(-16,17,8):
        for x in x_crossings:
            for side in (-1,1):
                cube("Hypogeum doorway | transverse jamb",
                     (x+side*(door_width/2-.08),y,-4.38),
                     (.16,.78,1.74),CUT,.025)
            arch_ring("Hypogeum doorway | transverse arch",
                      (x,y),(1,0),(0,1),door_width,.88,-3.55,.78,CUT,14)
    # Continuous paved strips run along the chamber axes and link the doors.
    for x in range(-32,33,8):
        cube("Hypogeum corridor paving | longitudinal",
             (x,0,-5.12),(1.55,37.5,.18),MARBLE,.025)
    for y in range(-16,17,8):
        cube("Hypogeum corridor paving | transverse",
             (0,y,-5.12),(71.5,1.55,.18),MARBLE,.025)
    for x in range(-28,29,8):
        for y in (-12,-4,4,12):
            cube("Hypogeum chamber floor",(x,y,-5.25),(5.8,5.5,.16),DARK,.02)
    # Eight representative lift shafts rise from the service floor.
    for i in range(8):
        x=-28+i*8
        cube("Hypogeum lift shaft %02d"%(i+1),(x,0,-.4),(2.6,2.6,5.5),CONC,.04)
        for z in (-4.4,-3.5,-2.6,-1.7):
            cube("Lift guide %02d"%i,(x,0,z),(.12,.12,.9),CUT)
    build_lift_mechanisms()

def segment_cylinder(name, start, end, radius, material, vertices=12):
    a=Vector(start); b=Vector(end); delta=b-a
    obj=cylinder(name,(a+b)*.5,radius,delta.length,material,vertices)
    obj.rotation_euler=delta.to_track_quat("Z","Y").to_euler()
    return obj


def build_lift_mechanisms():
    """Add timber hoists, guided cages, ropes and manual winding details."""
    for i in range(8):
        x=-28+i*8
        for dx in (-1.45,1.45):
            for dy in (-1.45,1.45):
                cube("Hypogeum lift %02d | timber upright"%(i+1),
                     (x+dx,dy,-1.35),(.24,.24,7.0),WOOD,.035)
        for z in (-4.75,1.85):
            cube("Hypogeum lift %02d | cross frame"%(i+1),
                 (x,0,z),(3.25,3.25,.24),WOOD,.035)
        cube("Hypogeum lift %02d | cage platform"%(i+1),
             (x,0,-1.85),(2.35,2.35,.22),WOOD,.025)
        for dx in (-1.05,1.05):
            for dy in (-1.05,1.05):
                cube("Hypogeum lift %02d | cage corner"%(i+1),
                     (x+dx,dy,-.65),(.14,.14,2.8),WOOD,.02)
        for z in (-1.65,.25):
            cube("Hypogeum lift %02d | cage rail"%(i+1),
                 (x,0,z),(2.2,.13,.13),CUT,.015)
        axle=cylinder("Hypogeum lift %02d | winding axle"%(i+1),
                      (x,0,1.65),.16,3.1,WOOD,16)
        axle.rotation_euler[1]=math.pi/2
        for dx in (-1.05,1.05):
            wheel=cylinder("Hypogeum lift %02d | pulley drum"%(i+1),
                           (x+dx,0,1.65),.48,.24,WOOD,20)
            wheel.rotation_euler[1]=math.pi/2
            # Paired hemp lines descend from the drums to the lifting cage.
            segment_cylinder(
                "Hypogeum lift %02d | hemp hoist rope"%(i+1),
                (x+dx,0,1.48),(x+dx,0,-1.72),.05,CUT,12
            )
        # Open-spoke winding wheel: a toroidal rim keeps the spokes visible
        # in the oblique presentation instead of hiding them inside a solid disk.
        bpy.ops.mesh.primitive_torus_add(
            major_segments=32,minor_segments=8,
            location=(x+1.85,0,1.65),
            major_radius=.68,minor_radius=.065
        )
        handwheel=bpy.context.object
        handwheel.name="Hypogeum lift %02d | handwheel rim"%(i+1)
        handwheel.data.materials.append(WOOD)
        handwheel.rotation_euler[1]=math.pi/2
        hub=cylinder("Hypogeum lift %02d | handwheel hub"%(i+1),
                     (x+1.85,0,1.65),.15,.28,WOOD,16)
        hub.rotation_euler[1]=math.pi/2
        for spoke in range(8):
            angle=spoke*math.pi/4
            end=(x+1.85,math.cos(angle)*.64,1.65+math.sin(angle)*.64)
            segment_cylinder(
                "Hypogeum lift %02d | handwheel spoke"%(i+1),
                (x+1.85,0,1.65),end,.065,CUT,8
            )
        cube("Hypogeum lift %02d | crank grip"%(i+1),
             (x+2.05,-.82,1.65),(.16,.48,.16),WOOD,.04)
        cube("Hypogeum lift %02d | trapdoor sill"%(i+1),
             (x,0,.34),(3.2,3.2,.18),CUT,.025)

def build_ground():
    cube("Site ground",(0,0,-2.3),(260,230,1.0),GROUND,.2)

def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

def setup_camera(name, location, target, scale, filepath):
    bpy.ops.object.camera_add(location=location); cam=bpy.context.object
    cam.name=name; cam.data.type="ORTHO"; cam.data.ortho_scale=scale; aim(cam,target)
    bpy.context.scene.camera=cam
    scene=bpy.context.scene
    scene.render.resolution_x=1800; scene.render.resolution_y=1400
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"; scene.render.filepath=str(filepath)
    return cam

def validate():
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    names=[o.name for o in meshes]
    assert len(meshes)>500, "Expected a detailed procedural monument; got %d"%len(meshes)
    # The present-day model intentionally removes the southern 150-degree arcade sector.
    # Validate the remaining north shell against its actual ~40% bay coverage,
    # rather than the obsolete near-complete-facade threshold.
    assert sum("voussoir arch" in n for n in names)>=int(P["bays"]*3*.40), "Surviving northern façade arcades are incomplete"
    # Two northern quadrants remain complete; the southern quadrants retain\n    # broken fragments only. The stepped collapse profile yields about 3.1\n    # surviving fragments per row, so require 75% of the former full-ring count.\n    assert sum("Cavea | row" in n for n in names)>=int(P["cavea_rows"]*4*.75), "Surviving cavea seating sectors are incomplete"
    assert any("Hypogeum longitudinal" in n for n in names)
    assert sum("Hypogeum lift" in n and "hemp hoist rope" in n for n in names)==16, "Eight lifts must each have paired hoist ropes"
    assert sum("Hypogeum lift" in n and "| handwheel rim" in n for n in names)==8, "Each lift must have an open handwheel rim"
    assert sum("Hypogeum lift" in n and "| handwheel spoke" in n for n in names)==64, "Each handwheel must have eight spokes"
    collapsed_south_rows=max(0,P["cavea_rows"]-30)
    expected_vomitoria_steps=P["cavea_rows"]*4-collapsed_south_rows
    expected_vomitoria_cheeks=P["cavea_rows"]*8-collapsed_south_rows*2
    assert sum("Vomitorium | lane" in n and "| step" in n for n in names)==expected_vomitoria_steps
    assert sum("Vomitorium | lane" in n and "| cheek wall" in n for n in names)==expected_vomitoria_cheeks, "Surviving vomitoria stair flights must have paired cheek walls"
    assert sum("Praecinctio | gallery" in n for n in names)==3
    assert sum("Ambulacrum | level" in n and "| arch" in n for n in names)>=int(P["bays"]*3*.55), "Surviving ambulacrum arcades are incomplete"
    assert sum("Radial vault | tier" in n and "| arch" in n for n in names)>=int(P["bays"]*2*.55), "Surviving radial vault tiers are incomplete"
    # Match the cavea radii used by build_cavea(); keep these local to
    # validation so the analytical clearance check is self-contained.
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    # Check the actual extrados profile for every bay. The outer ring is
    # wider than the intrados by 0.55 m at each end, so evaluate its true
    # elliptical arc parameter and map it onto the sloping seating envelope.
    for lower_row,upper_row in zip((12,24),(24,36)):
        z_lo=1.8+lower_row*.34+.04
        z_hi=1.8+upper_row*.34+.04
        spring=z_lo-1.10
        spring_end=z_hi-1.10
        rise=.20
        rx_lo=rx0+(rx1-rx0)*(lower_row/P["cavea_rows"])
        ry_lo=ry0+(ry1-ry0)*(lower_row/P["cavea_rows"])
        rx_hi=rx0+(rx1-rx0)*(upper_row/P["cavea_rows"])
        ry_hi=ry0+(ry1-ry0)*(upper_row/P["cavea_rows"])
        for bay in range(P["bays"]):
            a=2*math.pi*(bay+.5)/P["bays"]
            span=math.hypot((rx_hi-rx_lo)*math.cos(a),
                            (ry_hi-ry_lo)*math.sin(a))
            width=span*.94
            outer_half_width=width/2+.55
            for sample in range(101):
                phi=math.pi*sample/100
                u=outer_half_width*math.cos(phi)
                t=.5+u/span
                base_z=(spring+spring_end)*.5+(spring_end-spring)*(u/width)
                extrados_z=base_z+(rise+.55)*math.sin(phi)
                seat_soffit=z_lo+(z_hi-z_lo)*t-.18
                assert extrados_z<=seat_soffit-.12, (
                    "Radial vault tier %d bay %d intersects cavea seating at %.2f%% arc"
                    %(lower_row//12,bay+1,sample)
                )
    assert sum("Main entrance" in n and "| monumental arch" in n for n in names)==3, "Three surviving axial monumental entrances must exist"
    assert sum("Main entrance" in n and "| inner passage arch" in n for n in names)==3, "Each surviving monumental entrance must connect to an inner passage arch"
    assert sum("Main entrance" in n and "| tunnel cheek wall" in n for n in names)==6, "Each surviving entrance must have paired tunnel walls"
    assert sum("Main entrance" in n and "| inner threshold" in n for n in names)==3, "Each surviving entrance must have an inner stone threshold"
    assert sum("Main entrance" in n and "| approach step" in n for n in names)==24, "Each surviving entrance must have eight approach steps"
    assert sum("Vomitoria passage" in n and "| vault" in n for n in names)==24, "Only three surviving covered radial vomitoria passages must remain"
    assert sum("Hypogeum doorway" in n and "| longitudinal arch" in n for n in names)==36
    assert sum("Hypogeum doorway" in n and "| transverse arch" in n for n in names)==40
    assert sum(n.startswith("Section |") for n in names)==20, "Far-side section geometry must be complete"
    deck_halves=[o for o in meshes if "Arena removable deck half" in o.name]
    assert len(deck_halves)==2, "Arena must contain both removable deck halves"
    deck_by_name={o.name:o for o in deck_halves}
    retained=deck_by_name.get("Arena removable deck half | retained half")
    opening=deck_by_name.get("Arena removable deck half | section opening")
    assert retained and opening, "Both named arena deck sections must exist"
    assert abs(retained.location.x+P["arena_rx"]/2)<.01 and abs(opening.location.x-P["arena_rx"]/2)<.01, "Arena deck halves must meet at the arena centreline"
    assert all(not o.hide_render for o in deck_halves), "Complete exterior model must retain both arena deck halves"
    assert any("Arena perimeter platform" in n for n in names), "Arena perimeter platform missing"
    assert sum(n.startswith("Southern paving | slab") for n in names)==129, "Southern ambulatory paving grid must contain 129 slabs"
    assert sum(n.startswith("Southern paving | raised pillar imprint") for n in names)==44, "Southern ambulatory must show 44 stylised pillar imprints"
    assert sum(n.startswith("Southern paving | flush route marker") for n in names)==8, "Southern ambulatory must show eight flush route markers"
    assert sum(n.startswith("Southern paving | arch number") for n in names)==43, "Southern arch numbers XVIII–LX must be present"
    assert sum(n.startswith("Southern crepidoma |") for n in names)==2, "Double southern crepidoma must be present"
    surviving_arches=sum("voussoir arch" in n for n in names)
    return {"mesh_objects":len(meshes),"facade_bays":P["bays"],
            "facade_levels":4,"surviving_facade_arches":surviving_arches,
            "ruin_profile":"present-day southern collapse; 2026 paving, lost-pier imprints, numbered arches and restored crepidoma",
            "cavea_rows":P["cavea_rows"],"vomitoria_steps":sum("Vomitorium | lane" in n and "| step" in n for n in names),
            "praecinctiones":3,
            "surviving_ambulacrum_arches":sum("Ambulacrum | level" in n and "| arch" in n for n in names),
            "surviving_radial_vault_arches":sum("Radial vault | tier" in n and "| arch" in n for n in names),
            "hypogeum":"grid corridors, chambers, 8 detailed lift hoists",
            "hoist_ropes":16,"handwheels":8,"handwheel_spokes":64,
            "entrance_portals":3,"entrance_passage_walls":6,
            "entrance_inner_arches":3,"entrance_thresholds":3,
            "entrance_approach_steps":24,
            "vomitoria_cheek_walls":sum("Vomitorium | lane" in n and "| cheek wall" in n for n in names),
            "vomitoria_passage_vaults":sum("Vomitoria passage" in n and "| vault" in n for n in names),"hypogeum_doorway_arches":76,
            "section_half_rings":20,"southern_paving_slabs":129,"pillar_imprints":44,"flush_route_markers":8,"southern_arch_numbers":"XVIII–LX","southern_crepidoma_steps":2,
            "units":"metres","status":"procedural geometry checks passed; dimensions are reconstruction parameters"}

def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    build_ground(); build_foundation(); build_facade(); build_main_entrances(); build_cavea(); build_present_day_ruins(); build_southern_inner_wall_ruins(); build_vomitoria_passages(); build_ambulacrum_arcades(); build_radial_vaults(); build_arena_and_hypogeum()
    report=validate()
    (OUT/"build-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_percentage=50 if RENDER_QUALITY == "preview" else 70
    scene.world.use_nodes=True
    world_bg=scene.world.node_tree.nodes.get("Background")
    world_bg.inputs["Color"].default_value=(.52,.49,.43,1)
    world_bg.inputs["Strength"].default_value=.32
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    scene.view_settings.exposure=0.0
    scene.view_settings.gamma=1.0
    bpy.ops.object.light_add(type="AREA",location=(25,-75,125))
    key=bpy.context.object; key.data.energy=36000; key.data.shape="DISK"; key.data.size=82
    aim(key,(0,0,12))
    bpy.ops.object.light_add(type="AREA",location=(-90,35,75))
    fill=bpy.context.object; fill.data.energy=15000; fill.data.size=110; aim(fill,(0,0,8))
    bpy.ops.object.light_add(type="SUN",location=(0,0,100))
    sun=bpy.context.object; sun.data.energy=1.0; sun.data.angle=math.radians(18)
    sun.rotation_euler=(math.radians(28),math.radians(-24),math.radians(-32))
    # Keep both deck halves visible in the normal exterior presentation.
    # The sectional pass below temporarily hides the removable half only.
    for ob in scene.objects:
        if "Arena removable deck half" in ob.name:
            ob.hide_render=False
    # Dedicated southern elevation is a review plate for the archaeological ruin profile.
    # Dedicated south-facing elevation makes the missing ambulatory rings,
    # surviving end buttresses and reconstructed forecourt legible at a glance.
    south_cam=setup_camera("Presentation | southern ruin elevation",
                 (-205,-170,58),(-8,-12,12),205,OUT/"colosseum-south.png")
    # Perspective rather than long-orthographic compression reveals the
    # depth of the exposed southern flank and prevents the far shell reading
    # as a flat, complete oval behind the ruin.
    south_cam.data.type="PERSP"
    south_cam.data.lens=52
    bpy.ops.render.render(write_still=True)

    exterior_cam=setup_camera("Presentation | exterior ruin profile",
                               (-205,-205,72),(-8,-18,15),210,
                               OUT/"colosseum-exterior.png")
    exterior_cam.data.type="PERSP"
    exterior_cam.data.lens=48
    bpy.ops.render.render(write_still=True)

    # Reveal the near-side interior for a real sectional presentation image.
    # Replace continuous elliptical rings with closed far-side half-rings so
    # the cut edge is deliberate rather than a set of disconnected fragments.
    changed=[]
    for ob in scene.objects:
        if ob.name.startswith("Section |"):
            changed.append((ob,ob.hide_render))
            ob.hide_render=False
        elif any(token in ob.name for token in (
            "Outer podium retaining wall","Podium walking surface",
            "Inner cavea retaining ring","continuous gallery ring",
            "rear spandrel wall","cornice band","Praecinctio | gallery",
            "upper bearing ring"
        )):
            changed.append((ob,ob.hide_render))
            ob.hide_render=True
    for ob in scene.objects:
        name=ob.name
        # Keep one arena half in place as context; remove the near half
        # to expose the hypogeum while retaining a readable arena perimeter.
        if "Arena removable deck half | retained half" in name:
            changed.append((ob,ob.hide_render))
            ob.hide_render=True
        # Preserve structural rings, podium and rear spandrels. A cutaway
        # should read as a section through a building, not disconnected parts.
        hide=("Site ground" in name or "Podium walking surface" in name)
        if "Cavea | row" in name and (name.endswith("sector 3") or name.endswith("sector 4")):
            hide=True
        # Keep the ambulacrum piers in the section: removing these supports
        # makes the new annular galleries read as detached floating rings.
        if (not name.startswith("Ambulacrum |") and
            any(token in name for token in (" | pier"," | impost","voussoir arch","Attic | pilaster","Attic | recessed opening"))):
            if ob.type=="MESH" and len(ob.data.vertices):
                # cube-based elements use object-space placement; procedural arch
                # meshes store their generated coordinates directly in world space.
                if "voussoir arch" in name:
                    mean_y=sum(v.co.y for v in ob.data.vertices)/len(ob.data.vertices)
                else:
                    mean_y=ob.location.y
                if mean_y < -4:
                    hide=True
        if hide:
            changed.append((ob,ob.hide_render))
            ob.hide_render=True
    setup_camera("Presentation | sectional cutaway",(130,-225,118),(0,-1,13),225,OUT/"colosseum-cutaway.png")
    bpy.ops.render.render(write_still=True)
    for ob,was_hidden in changed:
        ob.hide_render=was_hidden

    # A dedicated overhead hypogeum plate makes the service grid and lift
    # positions inspectable without the scale of the surrounding monument.
    hypogeum_visibility=[]
    for ob in scene.objects:
        if ob.type=="MESH":
            hypogeum_visibility.append((ob,ob.hide_render))
            ob.hide_render=not (
                ob.name.startswith("Hypogeum")
                or ob.name.startswith("Hypogeum lift")
                or ob.name.startswith("Lift guide")
            )
    # Create exactly one presentation camera after the visibility pass.
    # Keeping this outside the object loop prevents one camera per scene object.
    setup_camera(
        "Presentation | hypogeum low oblique",
        (43,-58,32),
        (0,0,-2.5),
        112,
        OUT/"colosseum-hypogeum.png",
    )
    bpy.ops.render.render(write_still=True)
    for ob,was_hidden in hypogeum_visibility:
        ob.hide_render=was_hidden

    scene.camera=exterior_cam
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"colosseum.blend"))
    # The closed "Section |" rings exist only to make the cutaway render read
    # as a proper archaeological section. They are hidden in the normal render
    # but hide_render is not a glTF visibility flag, so explicitly exclude
    # these helper meshes from the browser model instead of exporting a false
    # complete outer oval.
    bpy.ops.object.select_all(action="DESELECT")
    for ob in scene.objects:
        if not ob.name.startswith("Section |"):
            ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT/"colosseum.glb"),
        export_format="GLB",
        export_cameras=False,
        export_lights=False,
        use_selection=True,
    )
    print("COLOSSEUM_BUILD_REPORT="+json.dumps(report))

if __name__=="__main__":
    main()

# Rebuild trigger: restore the earlier architectural-systems baseline for visual review.
