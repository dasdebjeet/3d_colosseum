"""Procedural Blender-first Colosseum reconstruction.

Run:
    blender --background --python blender/build_colosseum.py

All dimensions are metres. Values are reconstruction parameters unless noted
otherwise in the reference notes. This is a coherent first-pass massing and
architectural system, not a survey-grade archaeological model.
"""
from pathlib import Path
import bpy, math, json
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)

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
    return m

TRAV=mat("Travertine | sun-warmed",(.48,.35,.22))
CUT=mat("Travertine | cut edges",(.62,.47,.29))
TUFA=mat("Tufa | structural core",(.29,.24,.17))
CONC=mat("Roman concrete | vaults",(.24,.20,.15))
MARBLE=mat("Marble | podium",(.68,.59,.45),.62)
WOOD=mat("Timber | upper seating",(.25,.15,.08),.78)
GROUND=mat("Archaeological ground",(.13,.12,.095))
DARK=mat("Hypogeum shadow",(.065,.055,.04))


def add_stone_surface(material,scale=5.0,bump_strength=.14,bump_distance=.055):
    """Add restrained procedural stone colour and micro-relief variation."""
    nodes=material.node_tree.nodes
    links=material.node_tree.links
    bs=nodes.get("Principled BSDF")
    base=tuple(material.diffuse_color[:3])
    texcoord=nodes.new("ShaderNodeTexCoord")
    noise=nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value=scale
    noise.inputs["Detail"].default_value=3.2
    noise.inputs["Roughness"].default_value=.72
    ramp=nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position=.24
    ramp.color_ramp.elements[0].color=(*(c*.82 for c in base),1)
    ramp.color_ramp.elements[1].position=.78
    ramp.color_ramp.elements[1].color=(*(min(1.0,c*1.10) for c in base),1)
    bump=nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=bump_strength
    bump.inputs["Distance"].default_value=bump_distance
    links.new(texcoord.outputs["Generated"],noise.inputs["Vector"])
    links.new(noise.outputs["Fac"],ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"],bs.inputs["Base Color"])
    links.new(noise.outputs["Fac"],bump.inputs["Height"])
    links.new(bump.outputs["Normal"],bs.inputs["Normal"])


for stone_material in (TRAV,CUT,TUFA,CONC,MARBLE):
    add_stone_surface(stone_material)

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

def arch_ring(name, center, tangent, normal, width, rise, spring_z, depth, material, steps=20):
    # Build individually separated wedge-shaped voussoirs as disconnected
    # islands in one editable mesh. Tiny joints make the masonry legible
    # without multiplying the scene's object count.
    cx,cy=center; tx,ty=tangent; nx,ny=normal
    verts=[]; faces=[]
    joint_gap=min(.012,.015/max(width/2+.55,rise+.55))
    for i in range(steps):
        a0=math.pi*i/steps+joint_gap
        a1=math.pi*(i+1)/steps-joint_gap
        base=len(verts)
        for d in (-depth/2,depth/2):
            for ring in (0,1):
                half_width=width/2+ring*.55
                arch_rise=rise+ring*.55
                for a in (a0,a1):
                    u=half_width*math.cos(a)
                    z=spring_z+arch_rise*math.sin(a)
                    verts.append((cx+tx*u+nx*d,cy+ty*u+ny*d,z))
        # front/back, intrados/extrados and the two radial joints of this block
        faces += [
            (base,base+1,base+3,base+2),
            (base+4,base+6,base+7,base+5),
            (base,base+4,base+5,base+1),
            (base+2,base+3,base+7,base+6),
            (base,base+2,base+6,base+4),
            (base+1,base+5,base+7,base+3),
        ]
    ob=mesh_obj(name,verts,faces,material)
    assert len(ob.data.vertices)==steps*8, "Voussoir mesh lost vertices during validation"
    assert len(ob.data.polygons)==steps*6, "Voussoir mesh lost faces during validation"
    return ob

def ellipse_wall_sector(name,rx,ry,thickness,z0,z1,material,start=0.0,end=math.pi,n=160):
    """A closed half-ellipse wall segment for the far-side section cut."""
    angles=[start+(end-start)*i/n for i in range(n+1)]
    verts=[]
    for z in (z0,z1):
        for offset in (0,thickness):
            for a in angles:
                verts.append(ellipse_point(rx-offset,ry-offset,a,z))
    stride=n+1; layer=stride; faces=[]
    for i in range(n):
        j=i+1
        faces += [(i,j,layer+j,layer+i),
                  (2*layer+i,3*layer+i,3*layer+j,2*layer+j),
                  (i,2*layer+i,2*layer+j,j),
                  (layer+j,3*layer+j,3*layer+i,layer+i)]
    faces += [(0,layer,3*layer,2*layer),
              (stride-1,2*stride-1,3*stride-1,4*stride-1)]
    ob=mesh_obj(name,verts,faces,material)
    assert len(ob.data.polygons)==4*n+2, "Section wall mesh lost faces during validation"
    ob.hide_render=True
    ob.hide_viewport=True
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
    ob=mesh_obj(name,verts,faces,material)
    assert len(ob.data.polygons)==4*n+2, "Section floor mesh lost faces during validation"
    ob.hide_render=True
    ob.hide_viewport=True
    return ob


def build_foundation():
    # Broad elliptical podium and structural retaining rings.
    cylinder("Foundation datum",(0,0,-1.2),1,.1,GROUND)
    ellipse_wall("Outer podium retaining wall",P["outer_rx"],P["outer_ry"],3.2,-1.0,1.4,TUFA)
    ellipse_wall_sector("Section | outer podium retaining wall",P["outer_rx"],P["outer_ry"],3.2,-1.0,1.4,TUFA)
    annular_floor("Podium walking surface",P["outer_rx"]-3.2,P["outer_ry"]-3.2,
                  P["outer_rx"],P["outer_ry"],1.35,.8,CUT)
    annular_floor_sector("Section | podium walking surface",P["outer_rx"]-3.2,P["outer_ry"]-3.2,
                         P["outer_rx"],P["outer_ry"],1.35,.8,CUT)
    ellipse_wall("Inner cavea retaining ring",P["arena_rx"]+17,P["arena_ry"]+17,2,0,2.4,TUFA)
    ellipse_wall_sector("Section | inner cavea retaining ring",P["arena_rx"]+17,P["arena_ry"]+17,2,0,2.4,TUFA)

def build_facade():
    bays=P["bays"]; rx=P["outer_rx"]; ry=P["outer_ry"]
    for level,z0 in enumerate(P["facade_levels"]):
        height=P["level_heights"][level]; z1=z0+height
        radius_scale=1.0-level*.006
        ex,ey=rx*radius_scale,ry*radius_scale
        # Continuous floor and cornice rings visually tie the repeated bays.
        annular_floor("Level %d | continuous gallery ring"%(level+1),
                      ex-4.0,ey-4.0,ex+1.2,ey+1.2,z0+height*.18,.62,CUT,240)
        annular_floor_sector("Section | level %d gallery ring"%(level+1),
                             ex-4.0,ey-4.0,ex+1.2,ey+1.2,z0+height*.18,.62,CUT)
        ellipse_wall("Level %d | rear spandrel wall"%(level+1),
                     ex-1.0,ey-1.0,1.2,z0+height*.90,z1,TRAV,240)
        ellipse_wall_sector("Section | level %d spandrel wall"%(level+1),
                            ex-1.0,ey-1.0,1.2,z0+height*.90,z1,TRAV)
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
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
                pier=cube("L%d bay %02d | pier"%(level+1,i+1),(px,py,z0+height*.48),
                          (pier_w,2.0,height*.96),TRAV,.08)
                pier.rotation_euler[2]=math.atan2(ty,tx)
                # Shallow engaged pilaster on the exterior face of each pier.
                pilaster=cube("L%d bay %02d | engaged pilaster"%(level+1,i+1),
                               (px+nx*1.08,py+ny*1.08,z0+height*.48),
                               (pier_w*.42,.24,height*.68),CUT,.035)
                pilaster.rotation_euler[2]=math.atan2(ty,tx)
                cylinder("L%d bay %02d | impost"%(level+1,i+1),
                         (px,py,z0+height*.90),pier_w*.72,.42,CUT,12)
            if level<3:
                arch_ring("L%d bay %02d | voussoir arch"%(level+1,i+1),
                          (x,y),(tx,ty),(nx,ny),spacing*.66,height*.34,
                          z0+height*.55,2.2,CUT,16)
                # A raised keystone articulates the crown of every arcade bay.
                keystone=cube("L%d bay %02d | arch keystone"%(level+1,i+1),
                              (x,y,z0+height*.55+height*.34*.96),
                              (spacing*.17,2.35,.82),CUT,.045)
                keystone.rotation_euler[2]=math.atan2(ty,tx)
            else:
                # Attic register: solid pilaster rhythm and recessed windows.
                for side in (-1,1):
                    px=x+tx*side*spacing*.31; py=y+ty*side*spacing*.31
                    pil=cube("Attic | pilaster",(px,py,z0+height*.5),
                             (spacing*.16,1.2,height*.88),CUT,.04)
                    pil.rotation_euler[2]=math.atan2(ty,tx)
                cube("Attic | recessed opening",(x,y,z0+height*.53),
                     (spacing*.38,.38,height*.50),DARK,.02)
        # Level datum cornice.
        ellipse_wall("Level %d | cornice band"%(level+1),ex+1.5,ey+1.5,.85,
                     z1-.65,z1, CUT,240)
        ellipse_wall_sector("Section | level %d cornice band"%(level+1),
                            ex+1.5,ey+1.5,.85,z1-.65,z1,CUT)

def build_main_entrances():
    """Add four monumental ground-level portals and approach stairways."""
    rx,ry=P["outer_rx"],P["outer_ry"]
    for portal,a in enumerate((0,math.pi/2,math.pi,3*math.pi/2),start=1):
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
        # Broad stone approach steps climb from the site datum to the podium.
        for step_idx in range(8):
            t=step_idx/7
            radius=1.055-.055*t
            sx,sy,_=ellipse_point(rx*radius,ry*radius,a)
            z=-.22+step_idx*.22
            tread=cube("Main entrance %d | approach step %02d"%(portal,step_idx+1),
                       (sx,sy,z),(7.6,1.05,.28),CUT,.035)
            tread.rotation_euler[2]=math.atan2(ty,tx)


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
            start=sector*math.pi/2+.12; end=(sector+1)*math.pi/2-.12
            n=20; verts=[]; faces=[]
            for zz in (z-.18,z):
                for rscale in (1.0,1.018):
                    for j in range(n+1):
                        a=start+(end-start)*j/n
                        verts.append(ellipse_point(rx*rscale,ry*rscale,a,zz))
            stride=n+1
            # Close all six surfaces of each tread segment: top, underside,
            # inner/outer risers and both radial end caps.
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
            mesh_obj("Cavea | row %02d sector %d"%(row+1,sector+1),verts,faces,
                     WOOD if row>rows-7 else MARBLE if row<5 else TRAV)
        # Four radial stair/vomitoria lanes occupy the reserved sector gaps.
        # Treads rise with the seating register and remain individually editable.
        stair_radius=rx0+(rx1-rx0)*(t+.5/rows)
        stair_z=1.8+row*.34-.02
        for lane in range(4):
            a=lane*math.pi/2
            px,py,_=ellipse_point(stair_radius, (ry0+(ry1-ry0)*(t+.5/rows)),a)
            step=cube("Vomitorium | lane %d | step %02d"%(lane+1,row+1),
                      (px,py,stair_z),(2.15,4.6,.24),CUT,.025)
            step.rotation_euler[2]=a+math.pi/2  # Long axis follows the radial access lane.
    # Circumferential praecinctiones: three continuous gallery walks divide
    # the steep seating register into four inspectable seating tiers.
    for idx,row in enumerate((12,24,36),start=1):
        t=row/rows
        rx=rx0+(rx1-rx0)*t; ry=ry0+(ry1-ry0)*t
        z=1.8+row*.34+.04
        annular_floor("Praecinctio | gallery %d"%idx,rx-1.2,ry-1.2,
                      rx+1.8,ry+1.8,z,.28,CUT,240)
        annular_floor_sector("Section | praecinctio %d"%idx,rx-1.2,ry-1.2,
                             rx+1.8,ry+1.8,z,.28,CUT)

def build_vomitoria_passages():
    """Build four covered radial access passages through the cavea."""
    rx0,ry0=P["arena_rx"]+6,P["arena_ry"]+6
    rx1,ry1=P["outer_rx"]-12,P["outer_ry"]-12
    segments=8
    for lane,a in enumerate((0,math.pi/2,math.pi,3*math.pi/2),start=1):
        tx,ty=-math.sin(a),math.cos(a)
        for idx in range(segments):
            t=(idx+.5)/segments
            rx=rx0+(rx1-rx0)*t
            ry=ry0+(ry1-ry0)*t
            x,y,_=ellipse_point(rx,ry,a)
            floor_z=1.8+t*(P["cavea_rows"]*.34)
            radial_span=math.hypot((rx1-rx0)*math.cos(a),(ry1-ry0)*math.sin(a))
            length=(radial_span/segments)*1.08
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

        # Shared piers sit at bay boundaries; adjacent arches meet the same
        # supports instead of generating overlapping duplicate columns.
        for i in range(bays):
            a=2*math.pi*i/bays
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tangent_len=math.hypot(tx,ty)
            tx/=tangent_len
            ty/=tangent_len
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            pier=cube(
                "Ambulacrum | level %d | pier %02d"%(level,i+1),
                (x+nx*.35,y+ny*.35,spring_z-1.35),
                (1.12,1.65,3.0),
                TUFA,
                .045,
            )
            pier.rotation_euler[2]=math.atan2(ty,tx)

        # One arched opening per façade bay creates a continuous, inspectable
        # ambulacrum around the elliptical seating bowl.
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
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
                (x,y),
                (tx,ty),
                (nx,ny),
                width,
                2.2,
                spring_z,
                1.65,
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
            p0=Vector(ellipse_point(rx_lo,ry_lo,a))
            p1=Vector(ellipse_point(rx_hi,ry_hi,a))
            span=p1-p0
            radial=Vector((math.cos(a),math.sin(a),0))
            radial.normalize()
            tangent=Vector((-math.sin(a),math.cos(a),0))
            tangent.normalize()
            center=(p0+p1)*.5
            width=span.length*.94
            spring=z_lo+.32
            rise=min(1.85,(z_hi-z_lo)*.48)
            arch_ring(
                "Radial vault | tier %d | bay %02d | arch"%(tier,i+1),
                (center.x,center.y),
                (tangent.x,tangent.y),
                (radial.x,radial.y),
                width,rise,spring,1.35,CONC,18
            )
        # A continuous annular spandrel band closes the outer spring line and
        # visually ties the radial vaults back into the gallery structure.
        annular_floor(
            "Radial vault | tier %d | upper bearing ring"%tier,
            rx_hi-1.1,ry_hi-1.1,rx_hi+1.1,ry_hi+1.1,
            z_hi-.34,.48,TUFA,240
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
    # Paved thresholds cross each wall at its doorway centre. The earlier
    # continuous strips followed the wall lines and were hidden beneath them.
    for x in range(-32,33,8):
        for y in y_crossings:
            cube("Hypogeum corridor paving | longitudinal threshold",
                 (x,y,-5.12),(2.35,1.55,.18),MARBLE,.025)
    for y in range(-16,17,8):
        for x in x_crossings:
            cube("Hypogeum corridor paving | transverse threshold",
                 (x,y,-5.12),(1.55,2.35,.18),MARBLE,.025)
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
    assert sum("voussoir arch" in n for n in names)>=P["bays"]*3
    assert sum("Cavea | row" in n for n in names)>=P["cavea_rows"]*4
    assert any("Hypogeum longitudinal" in n for n in names)
    assert sum("Hypogeum lift" in n and "hemp hoist rope" in n for n in names)==16, "Eight lifts must each have paired hoist ropes"
    assert sum("Hypogeum lift" in n and "| handwheel rim" in n for n in names)==8, "Each lift must have an open handwheel rim"
    assert sum("Hypogeum lift" in n and "| handwheel spoke" in n for n in names)==64, "Each handwheel must have eight spokes"
    assert sum("Vomitorium | lane" in n for n in names)==P["cavea_rows"]*4
    assert sum("Praecinctio | gallery" in n for n in names)==3
    assert sum("Ambulacrum | level" in n and "| arch" in n for n in names)==P["bays"]*3, "Three arcaded ambulacra must be complete"
    assert sum("Radial vault | tier" in n and "| arch" in n for n in names)==P["bays"]*2, "Two radial vault tiers must connect the ambulacra"
    assert sum("Main entrance" in n and "| monumental arch" in n for n in names)==4, "Four axial monumental entrances must exist"
    assert sum("Main entrance" in n and "| approach step" in n for n in names)==32, "Each entrance must have eight approach steps"
    assert sum("Vomitoria passage" in n and "| vault" in n for n in names)==32, "Four covered radial vomitoria passages must be complete"
    assert sum("Hypogeum doorway" in n and "| longitudinal arch" in n for n in names)==36
    assert sum("Hypogeum doorway" in n and "| transverse arch" in n for n in names)==40
    assert sum("Hypogeum corridor paving" in n for n in names)==76, "Every hypogeum doorway must have a paved threshold"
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
    return {"mesh_objects":len(meshes),"facade_bays":P["bays"],
            "facade_levels":4,"arcade_arches":P["bays"]*3,
            "cavea_rows":P["cavea_rows"],"vomitoria_steps":P["cavea_rows"]*4,
            "praecinctiones":3,"ambulacrum_arches":P["bays"]*3,"radial_vault_arches":P["bays"]*2,
            "hypogeum":"grid corridors, chambers, 8 detailed lift hoists",
            "hoist_ropes":16,"handwheels":8,"handwheel_spokes":64,
            "entrance_portals":4,"entrance_approach_steps":32,
            "vomitoria_passage_vaults":32,"hypogeum_doorway_arches":76,
            "hypogeum_paved_thresholds":76,"section_half_rings":20,
            "presentation_views":["exterior","interior","cutaway","hypogeum"],
            "units":"metres","status":"procedural geometry checks passed; dimensions are reconstruction parameters"}

def main():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    build_ground(); build_foundation(); build_facade(); build_main_entrances(); build_cavea(); build_vomitoria_passages(); build_ambulacrum_arcades(); build_radial_vaults(); build_arena_and_hypogeum()
    report=validate()
    (OUT/"build-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_percentage=70
    scene.world.use_nodes=True
    world_bg=scene.world.node_tree.nodes.get("Background")
    world_bg.inputs["Color"].default_value=(.52,.49,.43,1)
    world_bg.inputs["Strength"].default_value=.55
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    scene.view_settings.exposure=-.15
    scene.view_settings.gamma=1.0
    bpy.ops.object.light_add(type="AREA",location=(25,-75,125))
    key=bpy.context.object; key.data.energy=36000; key.data.shape="DISK"; key.data.size=95
    aim(key,(0,0,12))
    bpy.ops.object.light_add(type="AREA",location=(-90,35,75))
    fill=bpy.context.object; fill.data.energy=17000; fill.data.size=100; aim(fill,(0,0,8))
    bpy.ops.object.light_add(type="SUN",location=(0,0,100))
    sun=bpy.context.object; sun.data.energy=.9; sun.data.angle=math.radians(22)
    sun.rotation_euler=(math.radians(28),math.radians(-24),math.radians(-32))
    # Keep both deck halves visible in the normal exterior presentation.
    # The sectional pass below temporarily hides the removable half only.
    for ob in scene.objects:
        if "Arena removable deck half" in ob.name:
            ob.hide_render=False
    exterior_cam=setup_camera("Presentation | exterior",(180,-220,165),(0,0,14),245,OUT/"colosseum-exterior.png")
    bpy.ops.render.render(write_still=True)

    # Dedicated arena-level interior view looking across the cavea.
    setup_camera("Presentation | interior cavea",(0,-42,34),(0,34,17),142,
                 OUT/"colosseum-interior.png")
    bpy.ops.render.render(write_still=True)

    # Reveal the near-side interior for a real sectional presentation image.
    # Replace continuous elliptical rings with closed far-side half-rings so
    # the cut edge is deliberate rather than a set of disconnected fragments.
    changed=[]
    for ob in scene.objects:
        if ob.name.startswith("Section |"):
            changed.append((ob,ob.hide_render,ob.hide_viewport))
            ob.hide_render=False
            ob.hide_viewport=False
        elif any(token in ob.name for token in (
            "Outer podium retaining wall","Podium walking surface",
            "Inner cavea retaining ring","continuous gallery ring",
            "rear spandrel wall","cornice band","Praecinctio | gallery",
            "upper bearing ring"
        )):
            changed.append((ob,ob.hide_render,ob.hide_viewport))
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
        is_ambulacrum_support=(name.startswith("Ambulacrum |") and
                                ("| pier" in name or "| arch" in name))
        is_radial_vault=(name.startswith("Radial vault |") and "| arch" in name)
        is_facade_support=any(token in name for token in (
            " | pier"," | impost","voussoir arch",
            "Attic | pilaster","Attic | recessed opening"
        ))
        if is_ambulacrum_support or is_radial_vault or is_facade_support:
            if ob.type=="MESH" and len(ob.data.vertices):
                # Procedural arch meshes store generated coordinates directly
                # in mesh space; cube-based supports use object placement.
                if "arch" in name:
                    mean_y=sum(v.co.y for v in ob.data.vertices)/len(ob.data.vertices)
                else:
                    mean_y=ob.location.y
                if mean_y < -4:
                    hide=True
        if hide:
            changed.append((ob,ob.hide_render,ob.hide_viewport))
            ob.hide_render=True
    setup_camera("Presentation | sectional cutaway",(155,-205,125),(0,-2,13),220,OUT/"colosseum-cutaway.png")
    bpy.ops.render.render(write_still=True)
    for state in changed:
        if len(state)==3:
            ob,was_hidden,was_viewport_hidden=state
            ob.hide_viewport=was_viewport_hidden
        else:
            ob,was_hidden=state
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
        (50,-72,20),
        (0,0,-2.5),
        100,
        OUT/"colosseum-hypogeum.png",
    )
    bpy.ops.render.render(write_still=True)
    for ob,was_hidden in hypogeum_visibility:
        ob.hide_render=was_hidden

    scene.camera=exterior_cam
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"colosseum.blend"))
    # Export a browser-ready glTF binary alongside the editable Blender source.
    bpy.ops.export_scene.gltf(filepath=str(OUT/"colosseum.glb"), export_format="GLB", export_cameras=False, export_lights=False)
    print("COLOSSEUM_BUILD_REPORT="+json.dumps(report))

if __name__=="__main__":
    main()
