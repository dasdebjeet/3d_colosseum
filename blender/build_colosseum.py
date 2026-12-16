"""Procedural Blender-first Colosseum reconstruction.

Run:
    blender --background --python blender/build_colosseum.py

All dimensions are metres. Values are reconstruction parameters unless noted
otherwise in the reference notes. This is a coherent first-pass massing and
architectural system, not a survey-grade archaeological model.
"""
from pathlib import Path
import bpy, math, json, os, time
from mathutils import Vector

_BUILD_START = time.perf_counter()
_RENDER_PASS = 0
_RENDER_RECORDS = []
def progress(message):
    print("[Colosseum +%7.1fs] %s" % (time.perf_counter()-_BUILD_START, message), flush=True)

def run_stage(label, function):
    progress("START " + label)
    started = time.perf_counter()
    result = function()
    progress("DONE  %s (%.1fs)" % (label, time.perf_counter()-started))
    return result

def render_plate():
    global _RENDER_PASS
    _RENDER_PASS += 1
    # Quick pushes render only the four views most useful for structural iteration.
    # Full manual reviews render the complete seven-image inspection set.
    if RENDER_QUALITY == "preview" and _RENDER_PASS not in PREVIEW_RENDER_PASSES:
        progress("SKIP render pass %d in %s preview profile" %
                 (_RENDER_PASS, PREVIEW_PROFILE))
        return
    progress("START render pass %d" % _RENDER_PASS)
    started = time.perf_counter()
    bpy.ops.render.render(write_still=True)
    render_path=Path(bpy.context.scene.render.filepath)
    record={"pass":_RENDER_PASS,"file":render_path.name,
            "exists":render_path.exists(),
            "bytes":render_path.stat().st_size if render_path.exists() else 0,
            "seconds":round(time.perf_counter()-started,2)}
    _RENDER_RECORDS.append(record)
    progress("DONE render pass %d (%.1fs; %d bytes)" %
             (_RENDER_PASS,time.perf_counter()-started,record["bytes"]))

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)

RENDER_QUALITY = os.environ.get("COLOSSEUM_RENDER_QUALITY", "final").lower()
if RENDER_QUALITY not in {"preview", "final"}:
    raise ValueError("COLOSSEUM_RENDER_QUALITY must be preview or final")
PREVIEW_PROFILE = os.environ.get("COLOSSEUM_PREVIEW_PROFILE", "full").lower()
if PREVIEW_PROFILE not in {"quick", "full"}:
    raise ValueError("COLOSSEUM_PREVIEW_PROFILE must be quick or full")
PREVIEW_RENDER_PASSES = (
    {3, 4, 5, 7, 9, 10} if PREVIEW_PROFILE == "quick"
    else {1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20}
)

P = {
    "outer_rx": 99.0, "outer_ry": 83.0,
    "arena_rx": 43.0, "arena_ry": 27.0,
    # Three full arcade registers and the solid attic reach the documented
    # 48.5 m historic façade height while preserving the measured oval plan.
    "facade_levels": [0.0, 12.0, 24.0, 36.0],
    "level_heights": [12.0, 12.0, 12.0, 12.5],
    "bays": 80, "facade_depth": 4.2,
    # The cavea is constrained between the Ring Wall 1 arch crown and
    # Ring Wall 2 head, with explicit clearance at both ends.
    # The global 48-row structural grid remains unchanged for stairs, galleries and vaults.
    "cavea_rows": 48, "cavea_seat_start_row": 12, "cavea_seat_end_row": 36,
    "cavea_seat_radial_span_rows": 12,  # preserve the original 11.25 m seating footprint
    "cavea_row_rise": 0.48, "cavea_base_floor_top_z_m": 1.84, "cavea_inner_scale": 1.10,
    "inner_ring_gallery_row_rise_m": 0.48,
    "cavea_arch_crown_bearing_offset_m": 3.60,
    "north_cavea_seat_lift": -0.30,
    "north_cavea_arch_crown_z_m": 7.30,
    "north_cavea_seat_start_soffit_z_m": 7.75,  # 0.45 m above Ring Wall 1 arch crown
    "north_cavea_seat_end_top_z_m": 16.13,  # approximately 37-degree cavea rake
    "cavea_seat_height_multiplier": 1.0,
    "ring_wall_2_head_z_m": 17.21,
    "north_cavea_wall_head_gap_m": 1.08,  # Ring Wall 2 crown remains at its structural bearing elevation
    # Raise all three inner annular wall crowns equally around north and south.
    "inner_ring_wall_crown_raise": 2.0,
    "inner_ring_story_height": 12*0.48,  # independent source-geometry normalization interval
    # A complete arcade course must stack above the previous annular wall crown,
    # not merely advance by the cavea-row interval. Recompute the course
    # bearing pitch from the revised 12-row gallery interval and wall crown.
    # Derive the complete course pitch from the lower wall crown to the
    # normalized upper pier base. This seats each upper pier directly on
    # the crown while keeping its arch springing more than 2 m above it.
    "inner_ring_stack_pitch_m": (1.8+12*0.48+.04+1.85+2.0)-1.84,
    # Increase both radial gaps by moving Ring 1 inward and Ring 3 outward.
    "inner_ring_spacing_extra_m": 1.25,
    "hypogeum_depth": 5.0, "segments": 12,
}

def north_cavea_seat_top_z(row):
    """Top of each level north seating tread across the active seating band.

    The first tread soffit clears Ring Wall 1's arch crown. The final tread
    follows the approximately 37-degree reference rake and remains below
    the structurally fixed Ring Wall 2 crown. All four quadrants share it.
    """
    first=P["cavea_seat_start_row"]
    last=P["cavea_seat_end_row"]-1
    start_top=P["north_cavea_seat_start_soffit_z_m"]+.26
    baseline_end_top=P["north_cavea_seat_end_top_z_m"]
    end_top=start_top+(baseline_end_top-start_top)*P["cavea_seat_height_multiplier"]
    t=max(0.0,min(1.0,(float(row)-first)/(last-first)))
    return start_top+(end_top-start_top)*t


def north_cavea_seat_lift_at_row(row):
    base=P["cavea_base_floor_top_z_m"]+.26+float(row)*P["cavea_row_rise"]
    return north_cavea_seat_top_z(row)-base


def north_cavea_seat_soffit_at_row(row):
    # Supports follow the stepped tread underside, not the old shallow
    # 0.48 m-per-row synthetic bowl envelope.
    seat_row=min(P["cavea_seat_end_row"]-1,
                 max(P["cavea_seat_start_row"],int(math.floor(float(row)+1e-8))))
    return north_cavea_seat_top_z(seat_row)-.26


def mat(name, color, rough=.88, metallic=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1)
    # Node-based materials are enabled by default in Blender 5.3+. Avoid
    # assigning the deprecated use_nodes property.
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metallic
    # Keep exported materials glTF-compatible: procedural Blender node
    # graphs are not reliably represented by the browser GLB exporter.
    # Use stable mineral base colours here; surface variation belongs in
    # baked image textures if/when a dedicated bake pass is added.
    return m

# A natural, sun-aged Roman palette: warm ivory/ochre travertine, slightly
# darker tufa and concrete cores, restrained terracotta brick, pale stone
# trim, dark recessed joints and weathered timber. Values are intentionally
# earthy rather than saturated so the exported GLB reads like real masonry.
TRAV=mat("Travertine | sun-warmed ivory",(.62,.49,.33))
CUT=mat("Travertine | fresh cut edges",(.73,.61,.43))
TUFA=mat("Tufa | warm grey-brown structural core",(.36,.31,.24))
CONC=mat("Roman concrete | warm mineral vaults",(.31,.27,.21))
MARBLE=mat("Marble | pale limestone podium",(.76,.67,.51),.78)
WOOD=mat("Timber | aged dark oak",(.29,.18,.095),.82)
GROUND=mat("Archaeological ground | dusty earth",(.19,.15,.105))
DARK=mat("Hypogeum shadow | deep umber",(.085,.071,.052))
BRICK_MORTAR=mat("Roman brick | recessed dark mortar",(.20,.115,.075),.98)
BRICK=mat("Roman brick | weathered terracotta",(.48,.205,.125),.92)
BRICK_LIGHT=mat("Roman brick | sun-faded terracotta faces",(.61,.31,.205),.9)

# A restrained, deterministic travertine palette prevents the thousands of
# individually modelled masonry blocks from reading as one flat beige surface.
# Variants remain simple Principled materials and export cleanly to glTF.
STONE_VARIANTS = {
    TRAV.name: [
        mat("Travertine variation | warm cream",(.64,.51,.35)),
        mat("Travertine variation | pale ivory",(.72,.60,.43)),
        mat("Travertine variation | weathered beige",(.55,.44,.31)),
        mat("Travertine variation | golden ochre",(.67,.52,.33)),
    ],
    CUT.name: [
        mat("Cut travertine variation | limestone",(.75,.63,.46)),
        mat("Cut travertine variation | cream",(.80,.69,.52)),
        mat("Cut travertine variation | aged",(.67,.55,.39)),
    ],
    TUFA.name: [
        mat("Tufa variation | deep grey-brown",(.32,.27,.21)),
        mat("Tufa variation | warm brown",(.40,.33,.25)),
        mat("Tufa variation | cool ash",(.31,.30,.26)),
    ],
}

def varied_stone(name, material):
    variants=STONE_VARIANTS.get(material.name)
    if not variants:
        return material
    # Stable across runs and Python versions; adjacent blocks do not share a
    # single colour, but the palette remains spatially coherent.
    seed=sum((index+1)*ord(char) for index,char in enumerate(name))
    return variants[seed % len(variants)]

def mesh_obj(name, verts, faces, material):
    me=bpy.data.meshes.new(name+" mesh"); me.from_pydata(verts,[],faces)
    me.materials.append(material)
    # Validate every generated mesh before it enters the dependency graph.
    # Skipping this in preview mode made geometry generation much faster, but
    # the first render then crashed inside Blender's TBB allocator. Keep this
    # safety check enabled for both preview and final builds until a safer
    # batching strategy replaces the per-object validation cost.
    me.validate()
    me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    return ob

def cube(name, loc, dims, material, bevel=0):
    # Build cube mesh data directly instead of invoking Blender operators.
    # This avoids context/operator overhead for the thousands of architectural
    # blocks generated by the procedural facade and ruin detailing.
    dx,dy,dz=(v*.5 for v in dims)
    verts=[(-dx,-dy,-dz),(dx,-dy,-dz),(dx,dy,-dz),(-dx,dy,-dz),
           (-dx,-dy,dz),(dx,-dy,dz),(dx,dy,dz),(-dx,dy,dz)]
    faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),
           (1,2,6,5),(2,3,7,6),(3,0,4,7)]
    o=mesh_obj(name,verts,faces,varied_stone(name,material))
    o.location=loc
    if bevel:
        b=o.modifiers.new("Soft worn arris","BEVEL"); b.width=bevel; b.segments=2
    return o

def cylinder(name, loc, radius, depth, material, vertices=16):
    # Build the cylinder mesh directly. bpy.ops.primitive_cylinder_add performs
    # repeated context/depsgraph work for every rope, axle, hub and brace;
    # these simple closed meshes need no operator at all.
    verts=[]
    half=depth*.5
    for z in (-half,half):
        for i in range(vertices):
            a=2*math.pi*i/vertices
            verts.append((radius*math.cos(a),radius*math.sin(a),z))
    faces=[tuple(reversed(range(vertices))),
           tuple(range(vertices,vertices*2))]
    for i in range(vertices):
        j=(i+1)%vertices
        faces.append((i,j,vertices+j,vertices+i))
    o=mesh_obj(name,verts,faces,material)
    o.location=loc
    return o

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

def ellipse_wall_normal_offset(name, rx, ry, inner_offset, outer_offset, z0, z1, material, n=640):
    """Build an annular wall whose thickness follows the true ellipse normal."""
    verts=[]
    for z in (z0,z1):
        # Keep the outer loop first so face winding matches ellipse_wall().
        for offset in (outer_offset,inner_offset):
            for i in range(n):
                a=2*math.pi*i/n
                x,y,_=ellipse_point(rx,ry,a)
                nx,ny=math.cos(a)/rx,math.sin(a)/ry
                nl=math.hypot(nx,ny)
                nx/=nl; ny/=nl
                verts.append((x+nx*offset,y+ny*offset,z))
    layer=n
    faces=[]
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



def broken_arch_segment(name, center, tangent, normal, width, rise, spring_z,
                        depth, material, angle_start, angle_end, steps=12):
    """Build one surviving limb of a damaged Roman arch ring.

    Two separated limbs preserve the load path from the springing piers while
    leaving the crown visibly lost. This is intentionally not a complete arch.
    """
    cx,cy=center; tx,ty=tangent; nx,ny=normal
    verts=[]
    for d in (-depth/2,depth/2):
        for ring in (0,1):
            half_width=width/2+ring*.55
            arch_rise=rise+ring*.55
            for i in range(steps+1):
                a=angle_start+(angle_end-angle_start)*i/steps
                u=half_width*math.cos(a)
                z=spring_z+arch_rise*math.sin(a)
                verts.append((cx+tx*u+nx*d,cy+ty*u+ny*d,z))
    stride=steps+1; layer=2*stride; faces=[]
    def ix(d,r,i): return d*layer+r*stride+i
    for i in range(steps):
        faces += [(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i)),
                  (ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1)),
                  (ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1)),
                  (ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i))]
    faces += [(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0)),
              (ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps))]
    return mesh_obj(name,verts,faces,material)


# Explicit, nested survivors make the southern ruin irregular but structurally
# continuous: every upper pier has a lower pier beneath it. The lists are
# bay numbers around the 80-bay ellipse, not evenly spaced modulo patterns.
SOUTHERN_SURVIVORS = (
    {43,44,46,48,49,52,53,56,58,59,62,64,65,68,70,71,73,75,76},
    {44,49,53,58,62,68,73,76},
    {49,58,68,76},
    {58,76},
)
SOUTHERN_BROKEN_ARCHES = (
    {44,49,53,58,62,68,73,76},
    {49,58,68,76},
    {58,76},
    set(),
)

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


def annular_floor_sector(name,rx0,ry0,rx1,ry1,z,thickness,material,start=0.0,end=math.pi,n=160,hide_render=True):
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
    ob=mesh_obj(name,verts,faces,material); ob.hide_render=hide_render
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
    ellipse_wall_sector("Inner cavea retaining ring | surviving north",P["arena_rx"]+17,P["arena_ry"]+17,1.35,0,2.4,TUFA,.035,math.pi-.035,240)
    ellipse_wall_sector("Section | inner cavea retaining ring",P["arena_rx"]+17,P["arena_ry"]+17,1.35,0,2.4,TUFA)

def build_facade():
    bays=P["bays"]; rx=P["outer_rx"]; ry=P["outer_ry"]
    for level,z0 in enumerate(P["facade_levels"]):
        progress("Facade level %d/4: preparing geometry" % (level+1))
        level_started=time.perf_counter()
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
            ex-1.0,ey-1.0,2.2,z0+height*.90,z1,TRAV,shell_start,shell_end,240)
        spandrel.name="Level %d | surviving north spandrel"%(level+1)
        spandrel.hide_render=False
        ellipse_wall_sector("Section | level %d spandrel wall"%(level+1),
                            ex-1.0,ey-1.0,1.2,z0+height*.90,z1,TRAV)
        for i in range(bays):
            if i % 10 == 0:
                progress("Facade level %d/4: bay %d/%d" % (level+1,i+1,bays))
            a=2*math.pi*(i+.5)/bays
            degrees=math.degrees(a)
            in_southern_collapse=195.0 <= degrees <= 345.0
            within_surviving_shell=shell_start <= a <= shell_end
            # The southern shell collapses in a stepped, irregular profile.
            # Each upper remnant must sit on a pier that physically reaches its
            # floor. Selected load-bearing piers continue through the next
            # storey; the others terminate as shorter broken stumps.
            if in_southern_collapse and i not in SOUTHERN_SURVIVORS[level]:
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
            pier_w=max(1.65,spacing*.22)
            # A bay that continues into the next register must overlap
            # the next floor slightly. Merely making it 96% of this storey
            # leaves a visible gap before the next level begins.
            continues_up = in_southern_collapse and level < 3 and i in SOUTHERN_SURVIVORS[level+1]
            support_height=(P["facade_levels"][level+1]-z0+.24) if continues_up else None
            for side in (-1,1):
                px=x+tx*side*spacing*.43; py=y+ty*side*spacing*.43
                # Non-continuing fragments end at varied heights. Continuing
                # piers rise through the exact storey height and overlap the
                # upper floor by 24 cm, so no upper fragment can hover.
                stump_factor=.18+.52*(.5+.5*math.sin(i*2.17+level*.8))
                remnant_height=(support_height if continues_up else height*stump_factor) if in_southern_collapse else height*.96
                remnant_z=z0+remnant_height*.5 if in_southern_collapse else z0+height*.48
                pier=cube("L%d bay %02d | pier"%(level+1,i+1),(px,py,remnant_z),
                          (pier_w,5.2,remnant_height),TRAV,.12)
                # Rectangular masonry blocks must use the true ellipse normal,
                # not the perpendicular to the ellipse tangent (those differ on
                # a non-circular ellipse). Local Y is the radial bearing axis.
                bearing_rotation=math.atan2(-nx,ny)
                pier.rotation_euler[2]=bearing_rotation
                # Shallow engaged pilaster on the exterior face of each pier.
                pilaster_height=remnant_height*.72 if in_southern_collapse else height*.68
                pilaster_z=z0+remnant_height*.56 if in_southern_collapse else z0+height*.48
                pilaster=cube("L%d bay %02d | engaged pilaster"%(level+1,i+1),
                               (px+nx*1.08,py+ny*1.08,pilaster_z),
                               (pier_w*.48,.32,pilaster_height),CUT,.035)
                pilaster.rotation_euler[2]=bearing_rotation
                if in_southern_collapse:
                    # Exposed southern pier stumps terminate in broken,
                    # uneven masonry rather than a clean horizontal cut.
                    # Small displaced cap stones keep the remnant silhouette
                    # irregular without rebuilding the vanished arcade.
                    for fragment in range(3):
                        along=(fragment-1)*pier_w*.29
                        crown_z=z0+remnant_height+(.06 if fragment==1 else -.10)
                        crown=cube(
                            "L%d bay %02d | fractured stump crown %02d"%
                            (level+1,i+1,fragment+1),
                            (px+tx*along+nx*.03,py+ty*along+ny*.03,crown_z),
                            (pier_w*.43,2.12,.34 if fragment!=1 else .48),
                            CUT if fragment==1 else TRAV,.045,
                        )
                        crown.rotation_euler[2]=math.atan2(ty,tx)+(.035 if fragment==2 else -.025 if fragment==0 else 0)
                if not in_southern_collapse:
                    # Projecting plinth and capital make the arcade supports
                    # read as dressed masonry piers rather than thin posts.
                    base=cube("L%d bay %02d | pier base"%(level+1,i+1),
                              (px,py,z0+.38),
                              (pier_w*1.42,5.8,1.08),CUT,.075)
                    base.rotation_euler[2]=bearing_rotation
                    capital=cube("L%d bay %02d | pier capital"%(level+1,i+1),
                                 (px,py,z0+height*.87),
                                 (pier_w*1.48,5.9,1.12),CUT,.075)
                    capital.rotation_euler[2]=bearing_rotation
                    cylinder("L%d bay %02d | impost"%(level+1,i+1),
                             (px,py,z0+height*.90),pier_w*.72,.42,CUT,12)
            if level<3 and not in_southern_collapse:
                arch_ring("L%d bay %02d | voussoir arch"%(level+1,i+1),
                          (x,y),(tx,ty),(nx,ny),spacing*.66,height*.34,
                          z0+height*.55,5.2,CUT,20)
                # A raised keystone articulates the crown of every arcade bay.
                keystone=cube("L%d bay %02d | arch keystone"%(level+1,i+1),
                              (x,y,z0+height*.55+height*.34*.96),
                              (spacing*.19,3.0,.92),CUT,.045)
                keystone.rotation_euler[2]=math.atan2(ty,tx)
            elif level < 3 and in_southern_collapse and i in SOUTHERN_BROKEN_ARCHES[level]:
                # Keep only the two lower limbs of selected southern arches.
                # The crown is missing, but both springings still land on the
                # paired piers below; upper levels become progressively rarer.
                for segment_name, angle_start, angle_end in (
                    ("right limb",0.0,1.18),
                    ("left limb",1.48,math.pi),
                ):
                    broken_arch_segment(
                        "Southern broken arch | L%d bay %02d | %s"%
                        (level+1,i+1,segment_name),
                        (x,y),(tx,ty),(nx,ny),spacing*.66,height*.34,
                        z0+height*.55,5.2,CUT,angle_start,angle_end,12,
                    )
            elif level==3 and not in_southern_collapse:
                # The attic is a masonry register with recessed rectangular
                # windows, not a fourth open arcade. Infill each bay between
                # the engaged pilasters while keeping the opening visibly set
                # back from the outer face.
                panel=cube("Attic | masonry window bay",(x,y,z0+height*.50),
                           (spacing*.66,2.25,height*.78),TRAV,.055)
                panel.rotation_euler[2]=math.atan2(ty,tx)
                for side in (-1,1):
                    px=x+tx*side*spacing*.31; py=y+ty*side*spacing*.31
                    pil=cube("Attic | engaged pilaster",(px,py,z0+height*.5),
                             (spacing*.16,2.65,height*.90),CUT,.04)
                    pil.rotation_euler[2]=math.atan2(ty,tx)
                # Dark inset and projecting sill/lintel make the window read
                # as a deep opening in the attic wall, not a painted stripe.
                inset=cube("Attic | recessed rectangular window",(x+nx*1.10,y+ny*1.10,z0+height*.53),
                           (spacing*.34,.12,height*.38),DARK,.018)
                inset.rotation_euler[2]=math.atan2(ty,tx)
                sill=cube("Attic | window sill",(x+nx*1.28,y+ny*1.28,z0+height*.31),
                          (spacing*.42,.42,.28),CUT,.035)
                sill.rotation_euler[2]=math.atan2(ty,tx)
                lintel=cube("Attic | window lintel",(x+nx*1.28,y+ny*1.28,z0+height*.75),
                            (spacing*.42,.42,.30),CUT,.035)
                lintel.rotation_euler[2]=math.atan2(ty,tx)
        # Only the northern cornice survives as a continuous run; its broken
        # ends are exposed at the limits of the collapsed southern ambulatory.
        cornice=ellipse_wall_sector("Level %d | surviving north cornice"%(level+1),
            ex+1.5,ey+1.5,.85,z1-.65,z1,CUT,shell_start,shell_end,240)
        cornice.name="Level %d | surviving north cornice"%(level+1)
        cornice.hide_render=False
        # A projecting horizontal fascia sits directly beneath the cornice.
        # Its inner edge overlaps the spandrel and its outer edge nearly meets
        # the cornice, giving each surviving register a legible entablature
        # profile instead of a single flat wall-and-cap silhouette.
        fascia=annular_floor_sector(
            "Level %d | projecting entablature fascia"%(level+1),
            ex+.12,ey+.12,ex+1.43,ey+1.43,
            z1-.56,.28,CUT,shell_start,shell_end,240
        )
        fascia.hide_render=False
        ellipse_wall_sector("Section | level %d cornice band"%(level+1),
                            ex+1.5,ey+1.5,.85,z1-.65,z1,CUT)
        progress("Facade level %d/4 complete (%.1fs)" % (level+1,time.perf_counter()-level_started))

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
            pier.rotation_euler[2]=math.atan2(-nx,ny)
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



def build_southern_buttresses():
    """Reconstruct the two surviving historic brick buttresses at the south ends.

    The southern ambulatories remain an open archaeological void. The Stern
    and Valadier interventions are the two dominant vertical masses at its
    ends; neither is replaced by a continuous invented southern wall.
    """
    specs=(
        # Stern: taller, heavier, more clearly wedge-shaped.
        {"name":"Stern","angle":195.0,"height":23.5,"base_width":17.0,
         "top_width":9.0,"inner_depth":4.0,"outer_depth":12.5,
         "top_inner":-1.2,"top_outer":4.2},
        # Valadier: lower and broader, at the opposite broken southern shoulder.
        {"name":"Valadier","angle":345.0,"height":18.5,"base_width":15.0,
         "top_width":8.5,"inner_depth":3.6,"outer_depth":11.0,
         "top_inner":-1.0,"top_outer":4.0},
    )
    # These interventions anchor the two ends of the missing southern arc
    # (195–345 degrees). Placing them on the east/west cardinal axes falsely
    # made the ruin look like a symmetrical half-arena.
    z0=.8
    for spec in specs:
        name=spec["name"]
        a=math.radians(spec["angle"])
        cx,cy,_=ellipse_point(P["outer_rx"]-1.6,P["outer_ry"]-1.6,a)
        tx,ty=-P["outer_rx"]*math.sin(a),P["outer_ry"]*math.cos(a)
        tangent=math.hypot(tx,ty); tx/=tangent; ty/=tangent
        nx,ny=math.cos(a)/P["outer_rx"],math.sin(a)/P["outer_ry"]
        normal=math.hypot(nx,ny); nx/=normal; ny/=normal
        bw=spec["base_width"]; tw=spec["top_width"]
        height=spec["height"]; inner=spec["inner_depth"]; outer=spec["outer_depth"]
        top_inner=spec["top_inner"]; top_outer=spec["top_outer"]
        local=[
            (-bw/2,-inner,z0),(bw/2,-inner,z0),
            (bw/2,outer,z0),(-bw/2,outer,z0),
            (-tw/2,top_inner,z0+height),(tw/2,top_inner,z0+height),
            (tw/2,top_outer,z0+height),(-tw/2,top_outer,z0+height),
        ]
        verts=[(cx+tx*u+nx*v,cy+ty*u+ny*v,z)
               for u,v,z in local]
        faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),
               (2,3,7,6),(3,0,4,7)]
        body=mesh_obj(name+" buttress | tapered masonry core",verts,faces,
                      BRICK_MORTAR)
        body["historic_intervention"]=name+" buttress"
        body["geometry"]="tapered masonry core with individually laid brick facing"
        # Brick courses articulate both exposed faces. The viewer's approach
        # sees the inner face on one buttress and the outer face on the other,
        # so neither intervention should read as a smooth blank wedge.
        course_h=1.42
        courses=int(height/course_h)
        for course in range(courses):
            t=(course+.5)*course_h/height
            width=bw+(tw-bw)*t
            outer_face=outer+(top_outer-outer)*t
            inner_face=-inner+(top_inner+inner)*t
            count=max(4,int(width/1.72))
            span=width/count
            for face_name,face_v,face_offset in (
                ("outer",outer_face,.24),
                ("inner",inner_face,-.24),
            ):
                for brick in range(count):
                    along=(brick-(count-1)/2)*span
                    if course%2:
                        along+=span*.28
                    block=cube(
                        name+" buttress | "+face_name+" brick course %02d block %02d"%
                        (course+1,brick+1),
                        (cx+tx*along+nx*(face_v+face_offset),
                         cy+ty*along+ny*(face_v+face_offset),
                         z0+(course+.5)*course_h),
                        (span*.94,.48,course_h*.82),
                        BRICK_LIGHT if (course+brick)%6==0 else BRICK,
                        .035,
                    )
                    block.rotation_euler[2]=math.atan2(ty,tx)

            # The two narrow end faces are also built from individual bricks.
            # Without these, an oblique view exposes a huge smooth triangular
            # slab at the end of each buttress, unlike the real layered ruin.
            depth=outer_face-inner_face
            depth_count=max(4,int(depth/1.72))
            depth_span=depth/depth_count
            for side_name,side_sign in (("west end", -1),("east end", 1)):
                for brick in range(depth_count):
                    across=inner_face+(brick+.5)*depth_span
                    if course%2:
                        across+=depth_span*.18
                    side_block=cube(
                        name+" buttress | "+side_name+" brick course %02d block %02d"%
                        (course+1,brick+1),
                        (cx+tx*side_sign*(width*.5+.24)+nx*across,
                         cy+ty*side_sign*(width*.5+.24)+ny*across,
                         z0+(course+.5)*course_h),
                        (depth_span*.94,.48,course_h*.82),
                        BRICK_LIGHT if (course+brick+(side_sign>0))%7==0 else BRICK,
                        .035,
                    )
                    side_block.rotation_euler[2]=math.atan2(ty,tx)+math.pi/2

        # A few pale travertine bearing stones distinguish the ancient
        # arcade fabric caught within the later brick reinforcement.
        for idx in range(3):
            t=.18+idx*.29
            width=bw+(tw-bw)*t
            face_v=outer+(top_outer-outer)*t
            band=cube(
                name+" buttress | travertine bearing course %02d"%(idx+1),
                (cx+nx*(face_v+.30),cy+ny*(face_v+.30),
                 z0+height*t),
                (width+.55,.62,.52),CUT,.045,
            )
            band.rotation_euler[2]=math.atan2(ty,tx)

        # Broken upper edge: displaced cap blocks vary in elevation and angle.
        for j in range(4):
            along=(j-1.5)*tw*.22
            z=z0+height-(.25 if j%2 else .95)
            cap=cube(
                name+" buttress | broken crown block %02d"%(j+1),
                (cx+tx*along+nx*(top_outer+.2),
                 cy+ty*along+ny*(top_outer+.2),z),
                (tw*.24,3.0,1.1 if j%2 else .8),
                CUT if j==1 else BRICK_LIGHT,.06,
            )
            cap.rotation_euler[2]=math.atan2(ty,tx)+.025*(j-1.5)

        # Rubble is concentrated at the two buttress feet; the central
        # southern forecourt remains open and legible.
        for j in range(7):
            along=(j-3)*1.55
            size=.9+.55*(.5+.5*math.sin(j*1.7+spec["angle"]))
            rubble=cube(
                name+" buttress | fallen foot stone %02d"%(j+1),
                (cx+tx*along-nx*(inner*.55+size*.25),
                 cy+ty*along-ny*(inner*.55+size*.25),.35+size*.25),
                (size*1.55,size,.5+size*.22),
                CUT if j%3==0 else TRAV,.055,
            )
            rubble.rotation_euler[2]=math.atan2(ty,tx)+.12*math.sin(j)



    # A broken, discontinuous scatter of fallen seating and façade masonry
    # follows the southern cavea collapse. Keep it close to the ruin edge;
    # the central forecourt stays open and the scatter never becomes a wall.
    for j in range(42):
        # Spread the debris over the full missing southern arc, but keep it
        # tight to the collapsed seating edge so the archaeological forecourt
        # remains readable. Larger blocks represent fallen arcade and gallery
        # masonry; smaller pieces fill the gaps without forming a rubble wall.
        a=math.radians(202+j*3.80)
        rx=P["outer_rx"]-10.8+1.6*math.sin(j*1.37)
        ry=P["outer_ry"]-10.8+1.3*math.cos(j*1.11)
        x,y,_=ellipse_point(rx,ry,a)
        tangent=math.atan2(-rx*math.sin(a),ry*math.cos(a))
        size=.5+.5*(.5+.5*math.sin(j*2.31))
        length=1.65+2.25*size
        width=.85+1.35*(.5+.5*math.cos(j*1.73))
        height=.48+.95*(.5+.5*math.sin(j*.91+1.4))
        offset=2.1*math.sin(j*1.83)
        x+=math.cos(a)*offset
        y+=math.sin(a)*offset
        stone=cube(
            "Southern collapse | fallen masonry %02d"%(j+1),
            (x,y,.24+height*.48),
            (length,width,height),
            CUT if j%5==0 else TRAV,.065
        )
        stone.rotation_euler[2]=tangent+.28*math.sin(j*1.29)



def build_inner_outer_arcade():
    """Second arcaded structural ring, damaged in register with the outer shell."""
    rx,ry=P["outer_rx"]-6.0,P["outer_ry"]-6.0
    bays=P["bays"]
    levels=((0.0,10.0),(10.0,10.0),(20.0,10.0),(30.0,10.0))
    # Match the principal façade's asymmetric stepped collapse. The second
    # ring must not survive as a pristine 360-degree oval behind a ruined shell.
    for level,(z0,height) in enumerate(levels):
        z1=z0+height
        east_retreat=math.radians((1.0,4.0,9.0,16.0)[level])
        west_retreat=math.radians((2.0,6.0,12.0,8.0)[level])
        shell_start=.035+east_retreat
        shell_end=math.pi-.035-west_retreat
        arch_spring_z=z0+height*.50
        arch_rise=height*.34
        arch_crown_z=arch_spring_z+arch_rise+.55
        wall_bearing_bottom=arch_crown_z-.16
        band=ellipse_wall_sector(
            "Inner outer arcade | level %d | surviving north spandrel"%(level+1),
            rx-1.0,ry-1.0,2.0,wall_bearing_bottom,z1,TUFA,
            shell_start,shell_end,240,
        )
        band.hide_render=False
        band["structural_register"]=level+1
        band["arcade_rx_m"]=rx
        band["arcade_ry_m"]=ry
        band["inner_façade_clearance_m"]=6.0
        band["arch_crown_z_m"]=arch_crown_z
        band["wall_bearing_bottom_z_m"]=wall_bearing_bottom
        band["bearing_overlap_m"]=arch_crown_z-wall_bearing_bottom
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
            degrees=math.degrees(a)
            in_southern_collapse=195.0<=degrees<=345.0
            if in_southern_collapse and i not in SOUTHERN_SURVIVORS[level]:
                continue
            if not in_southern_collapse and not (shell_start<=a<=shell_end):
                continue
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tl=math.hypot(tx,ty); tx/=tl; ty/=tl
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            nl=math.hypot(nx,ny); nx/=nl; ny/=nl
            rotation=math.atan2(-nx,ny)
            spacing=2*math.pi/bays*math.hypot(rx*math.sin(a),ry*math.cos(a))
            pier_w=max(1.45,spacing*.22)
            stump_factor=.20+.48*(.5+.5*math.sin(i*2.17+level*.8))
            remnant_height=height*.94 if not in_southern_collapse else height*stump_factor
            remnant_z=z0+height*.47 if not in_southern_collapse else z0+remnant_height*.5
            for side in (-1,1):
                px=x+tx*side*spacing*.43
                py=y+ty*side*spacing*.43
                pier=cube(
                    "Inner outer arcade | L%d | bay %02d | pier"%(level+1,i+1),
                    (px,py,remnant_z),(pier_w,4.6,remnant_height),TUFA,.10,
                )
                pier.rotation_euler[2]=rotation
                pier["structural_register"]=level+1
                if not in_southern_collapse:
                    base=cube(
                        "Inner outer arcade | L%d | bay %02d | base"%(level+1,i+1),
                        (px,py,z0+.38),(pier_w*1.35,5.0,.9),CUT,.06,
                    )
                    base.rotation_euler[2]=rotation
                    capital=cube(
                        "Inner outer arcade | L%d | bay %02d | capital"%(level+1,i+1),
                        (px,py,z0+height*.84),(pier_w*1.42,5.1,.9),CUT,.06,
                    )
                    capital.rotation_euler[2]=rotation
                else:
                    for fragment in range(2):
                        crown=cube(
                            "Inner outer arcade | L%d | bay %02d | fractured crown %d"%(level+1,i+1,fragment+1),
                            (px+tx*(fragment-.5)*pier_w*.3,py+ty*(fragment-.5)*pier_w*.3,
                             z0+remnant_height+.08),
                            (pier_w*.42,2.0,.32),CUT,.04,
                        )
                        crown.rotation_euler[2]=rotation
            if level<3 and not in_southern_collapse:
                arch=arch_ring(
                    "Inner outer arcade | L%d | bay %02d | voussoir arch"%(level+1,i+1),
                    (x,y),(tx,ty),(nx,ny),spacing*.66,arch_rise,
                    arch_spring_z,4.6,CUT,18,
                )
                arch["arch_crown_z_m"]=arch_crown_z
                key=cube(
                    "Inner outer arcade | L%d | bay %02d | keystone"%(level+1,i+1),
                    (x,y,arch_crown_z-.36),(spacing*.18,2.7,.72),CUT,.04,
                )
                key.rotation_euler[2]=math.atan2(ty,tx)
                key["keystone_top_z_m"]=arch_crown_z
            elif level<3 and in_southern_collapse and i in SOUTHERN_BROKEN_ARCHES[level]:
                for segment_name,angle_start,angle_end in (
                    ("right limb",0.0,1.18),("left limb",1.48,math.pi),
                ):
                    broken_arch_segment(
                        "Inner outer arcade | L%d | bay %02d | broken %s"%(level+1,i+1,segment_name),
                        (x,y),(tx,ty),(nx,ny),spacing*.66,arch_rise,
                        arch_spring_z,4.6,CUT,angle_start,angle_end,12,
                    )
            elif level==3 and not in_southern_collapse:
                panel=cube(
                    "Inner outer arcade | attic | bay %02d | infill"%(i+1),
                    (x,y,z0+height*.49),(spacing*.76,1.8,height*.78),TUFA,.05,
                )
                panel.rotation_euler[2]=rotation
                opening=cube(
                    "Inner outer arcade | attic | bay %02d | recess"%(i+1),
                    (x+nx*1.0,y+ny*1.0,z0+height*.50),
                    (spacing*.28,.12,height*.42),CUT,.025,
                )
                opening.rotation_euler[2]=rotation
    # Northern vaulted ambulatory connects the inner ring to this damaged ring.

    # Build the connector only across the surviving northern arc. The southern
    # ambulatory remains open where the outer shell has collapsed.
    tie_inner_rx,tie_inner_ry=P["outer_rx"]-22.0,P["outer_ry"]-22.0
    tie_outer_rx,tie_outer_ry=P["outer_rx"]-8.0,P["outer_ry"]-8.0
    tie_count=16
    north_bays=8
    connector_levels=(5.0,15.0,25.0)
    connector_rise=3.4
    connector_depth=4.8
    connector_piers=0
    connector_vaults=0
    connector_webs=0
    north_angles=[2*math.pi*(index+.5)/tie_count for index in range(north_bays)]
    for index,a in enumerate(north_angles):
        inner=Vector(ellipse_point(tie_inner_rx,tie_inner_ry,a))
        outer=Vector(ellipse_point(tie_outer_rx,tie_outer_ry,a))
        span=outer-inner
        radial=Vector((math.cos(a),math.sin(a),0)); radial.normalize()
        tangent=Vector((-math.sin(a),math.cos(a),0)); tangent.normalize()
        for tier,spring_z in enumerate(connector_levels, start=1):
            # Compact spring blocks land on the inner ambulacrum and second
            # arcade bearing courses; no full-height fins obstruct the passage.
            for label,point in (("inner",inner),("outer",outer)):
                block=cube(
                    "Outer connector | %s bearing block | tier %d | bay %02d"%(label,tier,index+1),
                    (point.x,point.y,spring_z-.12),
                    (2.35,3.2,.9),TUFA,.06,
                )
                block.rotation_euler[2]=math.atan2(-radial.x,radial.y)
                block["connects_ambulacrum_to_second_arcade"]=True
                block["bearing_end"]=label
                block["bearing_tier"]=tier
                connector_piers+=1
            arch=arch_ring(
                "Outer connector | radial vault tier %d | bay %02d"%(tier,index+1),
                ((inner.x+outer.x)*.5,(inner.y+outer.y)*.5),
                (radial.x,radial.y),(tangent.x,tangent.y),
                span.length,connector_rise,spring_z,connector_depth,
                CUT,20,
            )
            arch["inner_bearing_ellipse"]="%.1f x %.1f m"%(tie_inner_rx,tie_inner_ry)
            arch["outer_bearing_ellipse"]="%.1f x %.1f m"%(tie_outer_rx,tie_outer_ry)
            arch["connects_ambulacrum_to_second_arcade"]=True
            arch["bearing_span_m"]=span.length
            arch["vault_tier"]=tier
            connector_vaults+=1

    # Leave the connector bays open. The radial vault ribs and compact
    # springing blocks remain; web skins and annular courses obscured the
    # openings and made the connector read as a continuous solid ring.
    progress("Second concentric outer-style arcade complete")

def build_southern_shoulder_returns():
    """Retain fractured lower arcade returns where the north shell meets the south collapse.

    These short, discontinuous masonry fragments tie the surviving shell to
    the historic buttress shoulders without rebuilding the missing southern
    ambulatory as a continuous wall.
    """
    fragments = (
        # West shoulder: deeper and more substantial surviving return.
        (180.8, 183.8, 7.2), (185.0, 188.2, 4.6), (190.0, 193.8, 6.1),
        # East shoulder: lower, more fragmented return.
        (346.0, 349.0, 5.0), (351.0, 354.2, 3.4), (356.2, 359.2, 6.4),
    )
    for index, (start_deg, end_deg, height) in enumerate(fragments, start=1):
        start, end = math.radians(start_deg), math.radians(end_deg)
        wall = ellipse_wall_sector(
            "Southern shoulder | fractured return %02d" % index,
            P["outer_rx"] - 1.0, P["outer_ry"] - 1.0,
            3.0, .15, height, TRAV if index % 2 else CUT,
            start, end, 10,
        )
        wall.hide_render = False
        wall["ruin_feature"] = "discontinuous lower arcade return"
        # A broken bearing stone caps each remnant at a different angle and
        # height, avoiding a clean, machine-cut termination.
        mid = (start + end) * .5
        x, y, _ = ellipse_point(P["outer_rx"] - 2.0, P["outer_ry"] - 2.0, mid)
        tangent = math.atan2(-P["outer_rx"] * math.sin(mid),
                             P["outer_ry"] * math.cos(mid))
        cap = cube(
            "Southern shoulder | displaced cap %02d" % index,
            (x, y, height + .12),
            (3.2 + (index % 3) * .5, 3.8, .42),
            CUT if index % 2 else TRAV, .06,
        )
        cap.rotation_euler[2] = tangent

    # Broken pier stumps sit between the wall fragments and the buttresses.
    for index, (deg, height) in enumerate(((194.2, 4.8), (348.8, 3.6)), start=1):
        a = math.radians(deg)
        x, y, _ = ellipse_point(P["outer_rx"] - 1.8, P["outer_ry"] - 1.8, a)
        tx, ty = -P["outer_rx"] * math.sin(a), P["outer_ry"] * math.cos(a)
        angle = math.atan2(ty, tx)
        pier = cube(
            "Southern shoulder | surviving pier stump %02d" % index,
            (x, y, height * .5), (2.8, 4.2, height), CUT, .08,
        )
        pier.rotation_euler[2] = angle


def build_southern_inner_wall():
    """Build the damaged inner arcade behind the collapsed southern exterior.

    A second structural line of piers carries surviving arches, fractured
    springings and fully open bays. Uneven upper panels connect it to the cavea.
    """
    rx,ry=P["outer_rx"]-6.0,P["outer_ry"]-6.0
    start,end=math.radians(198.0),math.radians(342.0)
    bays=16
    step=(end-start)/bays
    # One height per pier: 16 bays require 17 supports, including both ends.
    pier_heights=(12.2,9.4,11.0,7.2,10.3,6.8,8.5,12.0,7.0,9.8,7.1,11.4,8.2,10.6,6.8,9.2,7.6)
    intact={0,2,4,7,9,12,14}
    fractured={1,3,5,6,8,10,11,13,15}
    open_bays=set()

    # A substantial continuous lower masonry register ties the entire south
    # arcade together. Its top stays just below the surviving arch springings,
    # leaving the upper openings readable instead of filling the whole facade.
    plinth=ellipse_wall_sector(
        "Inner south wall | tall continuous load-bearing wall",
        rx+1.35,ry+1.35,4.25,.82,4.72,CUT,start,end,300)
    plinth.hide_render=False
    base_course=ellipse_wall_sector(
        "Inner south wall | continuous lower footing course",
        rx+1.65,ry+1.65,4.45,.82,1.72,CUT,start,end,300)
    base_course.hide_render=False
    coping=ellipse_wall_sector(
        "Inner south wall | continuous upper coping",
        rx+1.45,ry+1.45,4.15,4.58,4.98,CUT,start,end,300)
    coping.hide_render=False

    # Three deep radial masonry returns tie the inner wall directly into the
    # southern stair/cavea structure. These are structural webs, not posts.
    for label,deg,length in (("south-west",222.0,14.0),
                             ("south-centre",270.0,16.0),
                             ("south-east",318.0,14.0)):
        a=math.radians(deg)
        bx,by,_=ellipse_point(rx-7.0,ry-7.0,a)
        support=cube(
            "Inner south wall | %s radial stair support"%label,
            (bx,by,4.55),(length,2.35,7.45),TUFA,.08)
        support.rotation_euler[2]=a

    for index in range(bays+1):
        a=start+step*index
        x,y,_=ellipse_point(rx,ry,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent=math.hypot(tx,ty)
        tx,ty=tx/tangent,ty/tangent
        angle=math.atan2(ty,tx)
        # Resolve heights against the actual support count. This keeps the
        # wall builder safe if the bay count changes without a matching edit
        # to the hand-authored height profile.
        profile_index=round(index*(len(pier_heights)-1)/bays)
        height=pier_heights[profile_index]
        pier=cube("Inner south wall | structural pier %02d"%(index+1),
                  (x,y,1.45+height*.5),(2.65,3.25,height),TUFA,.09)
        pier.rotation_euler[2]=angle
        foot=cube("Inner south wall | pier foot %02d"%(index+1),
                  (x,y,1.72),(3.15,3.75,.62),CUT,.06)
        foot.rotation_euler[2]=angle
        cap=cube("Inner south wall | broken pier cap %02d"%(index+1),
                 (x,y,1.45+height+.12),(2.95,3.55,.38),CUT,.055)
        cap.rotation_euler[2]=angle

    for bay in range(bays):
        a0=start+step*bay
        a1=start+step*(bay+1)
        a=(a0+a1)*.5
        x,y,_=ellipse_point(rx,ry,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent=math.hypot(tx,ty)
        tx,ty=tx/tangent,ty/tangent
        nx,ny=math.cos(a)/rx,math.sin(a)/ry
        normal=math.hypot(nx,ny)
        nx,ny=nx/normal,ny/normal
        spacing=step*math.hypot(rx*math.sin(a),ry*math.cos(a))
        width=spacing-3.0
        if bay in intact:
            arch_ring("Inner south wall | bay %02d | surviving arch"%(bay+1),
                      (x,y),(tx,ty),(nx,ny),width,4.98,2.35,2.55,CUT,18)
        elif bay in fractured:
            broken_arch_segment(
                "Inner south wall | bay %02d | broken arch limb west"%(bay+1),
                (x,y),(tx,ty),(nx,ny),width,4.98,2.35,2.55,CUT,0.0,.92,12)
            broken_arch_segment(
                "Inner south wall | bay %02d | broken arch limb east"%(bay+1),
                (x,y),(tx,ty),(nx,ny),width,4.98,2.35,2.55,CUT,2.20,math.pi,12)

        if bay not in open_bays:
            top=min(pier_heights[bay],pier_heights[bay+1])+1.45
            panel_bottom=7.35
            if top>panel_bottom+.45:
                panel=ellipse_wall_sector(
                    "Inner south wall | spandrel panel bay %02d"%(bay+1),
                    rx,ry,2.65,panel_bottom,top,CUT if bay%3==0 else TUFA,
                    a0+.012,a1-.012,18)
                panel.hide_render=False
                for block in range(2):
                    fraction=.28+.42*block
                    aa=a0+(a1-a0)*fraction
                    bx,by,_=ellipse_point(rx-.10,ry-.10,aa)
                    bx2,by2,_=ellipse_point(rx-.10,ry-.10,aa+.018)
                    length=math.hypot(bx2-bx,by2-by)
                    stone=cube(
                        "Inner south wall | exposed crown stone bay %02d-%d"%(bay+1,block+1),
                        ((bx+bx2)*.5,(by+by2)*.5,top-.12),
                        (max(1.1,length),2.8,.42),CUT,.045)
                    stone.rotation_euler[2]=math.atan2(ty,tx)

    for side,deg,height in (("west",198.0,8.8),("east",342.0,9.2)):
        a=math.radians(deg)
        x,y,_=ellipse_point(rx,ry,a)
        tx,ty=-rx*math.sin(a),ry*math.cos(a)
        tangent=math.hypot(tx,ty)
        tx,ty=tx/tangent,ty/tangent
        ret=cube("Inner south wall | %s shoulder return"%side,
                 (x,y,1.45+height*.5),(5.2,3.25,height),TUFA,.08)
        ret.rotation_euler[2]=math.atan2(ty,tx)


def build_cavea():
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    for row in range(rows):
        t=row/rows
        rx=rx0+(rx1-rx0)*t; ry=ry0+(ry1-ry0)*t
        next_t=(row+1)/rows
        next_rx=rx0+(rx1-rx0)*next_t
        next_ry=ry0+(ry1-ry0)*next_t
        tread_run_x=next_rx-rx
        tread_run_y=next_ry-ry
        assert abs(tread_run_x-(rx1-rx0)/rows)<1e-6
        assert abs(tread_run_y-(ry1-ry0)/rows)<1e-6
        z=P["cavea_base_floor_top_z_m"]+.26+row*P["cavea_row_rise"]
        # Seat geometry is limited to the register between Ring Walls 1 and 2.
        if P["cavea_seat_start_row"] <= row < P["cavea_seat_end_row"]:
            # Each tread is a continuous ellipse segment; gaps at cardinal axes
            # reserve broad radial access vomitoria in this first structural pass.
            for sector in range(4):
                base_start=sector*math.pi/2+.12
                base_end=(sector+1)*math.pi/2-.12
                is_north_seating=math.sin((base_start+base_end)*.5)>0
                # Apply the same reference-led 37-degree elevation profile to
                # both surviving north and damaged south seating fragments.
                seat_lift=north_cavea_seat_lift_at_row(row)
                # Double the tread count inside the original radial band: the
                # structural cavea grid remains unchanged outside this seating zone.
                seat_index=row-P["cavea_seat_start_row"]
                seat_span=P["cavea_seat_radial_span_rows"]/rows
                seat_t0=P["cavea_seat_start_row"]/rows+seat_span*seat_index/(P["cavea_seat_end_row"]-P["cavea_seat_start_row"])
                seat_t1=P["cavea_seat_start_row"]/rows+seat_span*(seat_index+1)/(P["cavea_seat_end_row"]-P["cavea_seat_start_row"])
                seat_rx=rx0+(rx1-rx0)*seat_t0
                seat_ry=ry0+(ry1-ry0)*seat_t0
                seat_next_rx=rx0+(rx1-rx0)*seat_t1
                seat_next_ry=ry0+(ry1-ry0)*seat_t1
                seat_base_z=(P["cavea_base_floor_top_z_m"]+.26+
                             P["cavea_seat_start_row"]*P["cavea_row_rise"]+
                             seat_index*P["cavea_seat_radial_span_rows"]*P["cavea_row_rise"]/
                             (P["cavea_seat_end_row"]-P["cavea_seat_start_row"]))
                seat_top_z=north_cavea_seat_top_z(row)
                seat_bottom_z=seat_top_z-.26
                seat_tread_run_x=seat_next_rx-seat_rx
                seat_tread_run_y=seat_next_ry-seat_ry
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
                    # Bound this tread by the next row's ellipse. The former
                    # 1.018 radial multiplier made outer treads wider than the
                    # row pitch, causing adjacent seating bands to overlap.
                    for zz in (seat_bottom_z,seat_top_z):
                        for tread_rx,tread_ry in ((seat_rx,seat_ry),(seat_next_rx,seat_next_ry)):
                            for j in range(n+1):
                                a=start+(end-start)*j/n
                                verts.append(ellipse_point(tread_rx,tread_ry,a,zz))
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
                    seat=mesh_obj("Cavea | row %02d sector %d fragment %d"%
                                  (row+1,sector+1,fragment),verts,faces,
                                  WOOD if row>rows-7 else MARBLE if row<5 else TRAV)
                    seat["north_seating_lift_m"]=seat_lift
                    seat["cavea_row_index"]=row
                    seat["cavea_inner_rx_m"]=seat_rx
                    seat["cavea_inner_ry_m"]=seat_ry
                    seat["cavea_outer_rx_m"]=seat_next_rx
                    seat["cavea_outer_ry_m"]=seat_next_ry
                    seat["cavea_tread_run_x_m"]=seat_tread_run_x
                    seat["cavea_tread_run_y_m"]=seat_tread_run_y
                    seat["cavea_tread_bottom_z_m"]=seat_bottom_z
                    seat["cavea_tread_top_z_m"]=seat_top_z
                    # Close the exposed vertical step between successive
                    # seating treads. These short masonry risers overlap the
                    # tread edges and turn the thin horizontal bands into a
                    # continuous stepped cavea profile.
                    riser=ellipse_wall_sector(
                        "Cavea | row %02d sector %d riser %d"%
                        (row+1,sector+1,fragment),
                        seat_rx+.22,seat_ry+.22,.30,
                        (seat_bottom_z if row==P["cavea_seat_start_row"] else
                         north_cavea_seat_top_z(row-1)),
                        seat_top_z-.04,
                        TUFA if row%6==0 else TRAV,start,end,20
                    )
                    riser["cavea_riser_bottom_z_m"]=(
                        seat_bottom_z if row==P["cavea_seat_start_row"] else
                        north_cavea_seat_top_z(row-1))
                    riser["north_seating_lift_m"]=seat_lift
                    riser["cavea_row_index"]=row
                    riser["cavea_riser_top_z_m"]=(
                        seat_top_z-.04)
                    riser.hide_render=False
        # Four radial stair/vomitoria lanes occupy the reserved sector gaps.
        # Treads rise with the seating register and remain individually editable.
        stair_radius=rx0+(rx1-rx0)*(t+.5/rows)
        stair_z=P["cavea_base_floor_top_z_m"]+.26+row*P["cavea_row_rise"]-.02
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
        z=P["cavea_base_floor_top_z_m"]+.26+row*P["cavea_row_rise"]+.04
        # The southern gallery arc was lost with the collapsed seating.
        # Keep only the surviving northern half; a full ellipse bridges the
        # ruin opening and falsely makes the cavea look intact.
        # The north radial vomitorium opens into each surviving
        # praecinctio. Keep a real passage-width interruption in the gallery
        # walk instead of letting the annular floor slab block the tunnel.
        # The 2.45 m half-width clears the 2.05 m wall offsets plus wall
        # thickness and a small construction tolerance.
        opening_half_angle=math.asin(2.45/rx)
        west_return=annular_floor_sector(
            "Praecinctio | gallery %d | west return"%idx,
            rx-1.2,ry-1.2,rx+1.8,ry+1.8,z,.28,CUT,
            .035,math.pi/2-opening_half_angle,180)
        east_return=annular_floor_sector(
            "Praecinctio | gallery %d | east return"%idx,
            rx-1.2,ry-1.2,rx+1.8,ry+1.8,z,.28,CUT,
            math.pi/2+opening_half_angle,math.pi-.035,180)
        for gallery_return in (west_return,east_return):
            gallery_return["radial_vomitorium_opening_angle_rad"]=math.pi/2
            gallery_return["radial_vomitorium_opening_half_width_m"]=2.45
        annular_floor_sector("Section | praecinctio %d"%idx,rx-1.2,ry-1.2,
                             rx+1.8,ry+1.8,z,.28,CUT)


def build_cavea_collapse_edge():
    """Expose broken seating ends and the masonry core at both southern shoulders."""
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    # The two surviving cavea edges are battered, not clean radial cuts.
    # Displaced seat blocks sit across the broken tread/riser profile, with
    # occasional exposed bearing stumps below the missing outer seating.
    for edge,base_angle,direction in (("west",200.0,-1.0),("east",340.0,1.0)):
        for row in range(P["cavea_seat_start_row"]+1,P["cavea_seat_end_row"],3):
            t=row/max(1,rows-1)
            rx=rx0+(rx1-rx0)*t
            ry=ry0+(ry1-ry0)*t
            z=P["cavea_base_floor_top_z_m"]+.26+row*P["cavea_row_rise"]
            wear=2.6*math.sin(row*1.71)+1.4*math.sin(row*.63+1.2)
            angle=math.radians(base_angle+direction*22.0*t+wear*.55)
            # Irregular fragments overlap the last surviving seats and
            # project into the void at different radial depths.
            count=2+(row%3==1)
            for part in range(count):
                da=math.radians((part-(count-1)*.5)*1.05)
                a=angle+da
                radial_shift=(part-1)*.85
                px=rx+radial_shift*math.cos(a)
                py=ry+radial_shift*math.sin(a)
                x,y,_=ellipse_point(px,py,a)
                tangent=(-px*math.sin(a),py*math.cos(a))
                tangent_len=math.hypot(*tangent)
                tx,ty=tangent[0]/tangent_len,tangent[1]/tangent_len
                width=1.25+((row*7+part*3)%5)*.31
                depth=1.15+((row*3+part*5)%4)*.28
                height=.42+((row+part*2)%4)*.16
                block=cube(
                    "Cavea collapse | %s shoulder | displaced seat %02d-%d"%(edge,row+1,part+1),
                    (x,y,z-.16+(.12 if part==1 else -.04)),
                    (width,depth,height),CUT if (row+part)%3==0 else TRAV,.055
                )
                block.rotation_euler[2]=math.atan2(ty,tx)+((part-1)*.11)
                block.rotation_euler[0]=(.035 if (row+part)%2 else -.055)
                block.rotation_euler[1]=(.04 if part==0 else -.035 if part==2 else .015)
            # Broken radial bearing piers remain visible beneath selected
            # gaps in the seating, linking the cavea failure to its structure.
            if row==16:
                support_x,support_y,_=ellipse_point(rx+2.4,ry+2.4,angle)
                stump_height=1.8+(row%3)*.42
                stump=cube(
                    "Cavea collapse | %s shoulder | exposed bearing stump %02d"%(edge,row+1),
                    (support_x,support_y,z-1.65),
                    (1.35,1.75,stump_height),TUFA,.08
                )
                stump.rotation_euler[2]=math.atan2(ty,tx)
                cap=cube(
                    "Cavea collapse | %s shoulder | broken bearing cap %02d"%(edge,row+1),
                    (support_x,support_y,z-1.65+stump_height*.5),
                    (1.72,2.0,.38),CUT,.05
                )
                cap.rotation_euler[2]=math.atan2(ty,tx)


def passage_floor_datum(profile_t):
    """Map passage stations onto the shared cavea stair/gallery elevation profile.

    The passage spans a shorter radial interval than the cavea. Convert its
    station parameter into the cavea's actual radial parameter before deriving
    elevation, so passage floors meet the three praecinctio landings and follow
    the same 0.48 m-per-row rise as the north stair flight.
    """
    passage_rx0, passage_ry0 = P["arena_rx"]+6, P["arena_ry"]+6
    passage_rx1, passage_ry1 = P["outer_rx"]-12, P["outer_ry"]-12
    cavea_rx0, cavea_ry0 = P["arena_rx"]+3, P["arena_ry"]+3
    cavea_rx1, cavea_ry1 = P["outer_rx"]-8, P["outer_ry"]-8
    cavea_t_x=(passage_rx0-cavea_rx0+profile_t*(passage_rx1-passage_rx0))/(cavea_rx1-cavea_rx0)
    cavea_t_y=(passage_ry0-cavea_ry0+profile_t*(passage_ry1-passage_ry0))/(cavea_ry1-cavea_ry0)
    if abs(cavea_t_x-cavea_t_y)>1e-8:
        raise RuntimeError("Passage and cavea radial mappings do not share one elevation profile")
    # The vomitorium passage is a gallery access route, so its landing
    # elevations must follow the independently fixed ambulacrum datum;
    # only the seating treads use the gentler cavea row rise.
    return 1.8 + cavea_t_x*(P["cavea_rows"]*P["inner_ring_gallery_row_rise_m"]) + .04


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
            floor_z=passage_floor_datum(t)
            length=(math.hypot(rx1-rx0,ry1-ry0)/segments)*1.08
            nx,ny=math.cos(a),math.sin(a)
            for side in (-1,1):
                # Passage stations move radially from the arena toward the
                # outer ambulatory. At each cardinal lane the longitudinal
                # axis is the ellipse radial direction; the arch width and
                # side-wall offsets follow the circumferential tangent.
                wall=cube("Vomitoria passage | lane %d | wall %02d"%(lane,idx+1),
                          (x+tx*side*2.05,y+ty*side*2.05,floor_z+1.75),
                          (length,.42,3.5),TUFA,.035)
                wall.rotation_euler[2]=a
                wall["passage_floor_datum_z_m"]=floor_z
                wall["passage_profile_t"]=t
                wall["passage_lane_angle_rad"]=a
                wall["passage_side_sign"]=side
                wall["passage_centerline_x_m"]=x
                wall["passage_centerline_y_m"]=y
                wall["floor_datum_source"]="shared cavea stair/gallery profile; reconstruction parameter, not measured survey"
                wall["passage_profile_source"]="shared cavea radial datum"
            arch_ring("Vomitoria passage | lane %d | vault %02d"%(lane,idx+1),
                      (x,y),(tx,ty),(math.cos(a),math.sin(a)),
                      3.8,1.85,floor_z+1.9,.52,CONC,18)

        # A covered passage needs a continuous barrel-vault web between its
        # transverse arch rings. Build the intrados/extrados as one closed
        # mesh following the same radial ramp datum and arch profile.
        longitudinal_steps=64
        transverse_steps=24
        inner_offset=0
        outer_offset=1
        layer_size=(longitudinal_steps+1)*(transverse_steps+1)
        web_verts=[]
        for layer in (0,1):
            for longitudinal_idx in range(longitudinal_steps+1):
                local_t=longitudinal_idx/longitudinal_steps
                rx=rx0+(rx1-rx0)*local_t
                ry=ry0+(ry1-ry0)*local_t
                cx,cy,_=ellipse_point(rx,ry,a)
                floor_z=passage_floor_datum(local_t)
                for transverse_idx in range(transverse_steps+1):
                    theta=math.pi*transverse_idx/transverse_steps
                    u=-1.9*math.cos(theta)
                    z=floor_z+1.9+1.85*math.sin(theta)+(.35 if layer else 0.0)
                    web_verts.append((cx+tx*u,cy+ty*u,z))
        def passage_web_ix(layer,longitudinal_idx,transverse_idx):
            return (layer*layer_size+
                    longitudinal_idx*(transverse_steps+1)+transverse_idx)
        web_faces=[]
        for longitudinal_idx in range(longitudinal_steps):
            for transverse_idx in range(transverse_steps):
                web_faces.append((
                    passage_web_ix(0,longitudinal_idx,transverse_idx),
                    passage_web_ix(0,longitudinal_idx+1,transverse_idx),
                    passage_web_ix(0,longitudinal_idx+1,transverse_idx+1),
                    passage_web_ix(0,longitudinal_idx,transverse_idx+1)))
                web_faces.append((
                    passage_web_ix(1,longitudinal_idx,transverse_idx+1),
                    passage_web_ix(1,longitudinal_idx+1,transverse_idx+1),
                    passage_web_ix(1,longitudinal_idx+1,transverse_idx),
                    passage_web_ix(1,longitudinal_idx,transverse_idx)))
            for transverse_idx in (0,transverse_steps):
                web_faces.append((
                    passage_web_ix(0,longitudinal_idx,transverse_idx),
                    passage_web_ix(1,longitudinal_idx,transverse_idx),
                    passage_web_ix(1,longitudinal_idx+1,transverse_idx),
                    passage_web_ix(0,longitudinal_idx+1,transverse_idx)))
        for longitudinal_idx in (0,longitudinal_steps):
            for transverse_idx in range(transverse_steps):
                web_faces.append((
                    passage_web_ix(0,longitudinal_idx,transverse_idx),
                    passage_web_ix(0,longitudinal_idx,transverse_idx+1),
                    passage_web_ix(1,longitudinal_idx,transverse_idx+1),
                    passage_web_ix(1,longitudinal_idx,transverse_idx)))
        passage_web=mesh_obj(
            "Vomitoria passage | lane %d | continuous barrel vault web"%lane,
            web_verts,web_faces,CONC)
        passage_web["passage_lane_angle_rad"]=a
        passage_web["passage_floor_profile"]="shared cavea stair and gallery datum"
        passage_web["floor_datum_source"]="shared cavea radial datum"
        passage_web["intrados_rise_m"]=1.85
        passage_web["shell_thickness_m"]=.35
        passage_web["continuous_between_transverse_rings"]=True


def build_radial_stair_support_walls():
    """Build six full-height radial retaining webs beneath the cavea.

    The walls now rise from a common foundation datum to the underside of
    the seating bowl. Their sloping crowns follow the cavea profile, so the
    masonry carries the seating rather than forming short detached struts.
    Gallery-level bearing blocks overlap each web at the three annular
    landings, preserving a visible load path through the structure.
    """
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    segments=72
    wall_thickness=1.35
    lane_half_width=8.2
    foundation_z=1.8
    seating_clearance=.02
    gallery_rows=(12,24,36)

    for lane,a in enumerate((0,math.pi/2,math.pi),start=1):
        for side in (-1,1):
            side_name="left" if side<0 else "right"
            verts=[]
            for idx in range(segments+1):
                t=.055+.945*idx/segments
                rx=rx0+(rx1-rx0)*t
                ry=ry0+(ry1-ry0)*t
                x,y,_=ellipse_point(rx,ry,a)
                tx,ty=-rx*math.sin(a),ry*math.cos(a)
                tangent_len=math.hypot(tx,ty)
                tx/=tangent_len
                ty/=tangent_len
                cx=x+tx*side*lane_half_width
                cy=y+ty*side*lane_half_width
                north_lane_lift=(P["north_cavea_seat_lift"] if lane==2 else 0.0)
                top_z=(1.8+t*(P["cavea_rows"]*P["cavea_row_rise"])
                       +north_lane_lift-seating_clearance)
                # A broad trapezoidal retaining web: fixed foundation,
                # inclined crown directly beneath the seating profile.
                for offset in (-wall_thickness*.5,wall_thickness*.5):
                    px=cx+tx*offset
                    py=cy+ty*offset
                    verts.extend(((px,py,foundation_z),(px,py,top_z)))
            faces=[]
            for idx in range(segments):
                a0=idx*4
                a1=(idx+1)*4
                faces.extend((
                    (a0,a1,a1+2,a0+2),
                    (a0+1,a0+3,a1+3,a1+1),
                    (a0,a0+1,a1+1,a1),
                    (a0+2,a1+2,a1+3,a0+3),
                ))
            faces.extend(((0,2,3,1),(segments*4,segments*4+1,
                                    segments*4+3,segments*4+2)))
            wall=mesh_obj(
                "Radial stair support | lane %d | %s | full-height cavea retaining web"%
                (lane,side_name),verts,faces,TUFA
            )
            wall["structural_role"]="full-height radial retaining web carrying cavea seating"
            wall["wall_thickness_m"]=wall_thickness
            wall["foundation_z_m"]=foundation_z
            wall["top_clearance_m"]=seating_clearance
            wall["lane_angle_rad"]=a
            wall["side_offset_m"]=lane_half_width
            wall["profile_height_m"]=P["cavea_rows"]*P["cavea_row_rise"]
            wall["profile_segments"]=segments
            wall["profile_t_start"]=.055
            wall["profile_t_span"]=.945

            # Gallery landings are broad masonry cross-heads. Each intersects
            # the radial web and reaches the annular bearing line, rather than
            # standing as a separate column or isolated footing.
            for level,row in enumerate(gallery_rows,start=1):
                t=row/P["cavea_rows"]
                rx=rx0+(rx1-rx0)*t
                ry=ry0+(ry1-ry0)*t
                x,y,_=ellipse_point(rx,ry,a)
                tx,ty=-rx*math.sin(a),ry*math.cos(a)
                tangent_len=math.hypot(tx,ty)
                tx/=tangent_len
                ty/=tangent_len
                cx=x+tx*side*lane_half_width
                cy=y+ty*side*lane_half_width
                # The northern retaining web and its gallery bearing datum
                # share the same raised seating register. Apply that lift to
                # both elevations before deriving the cross-head depth.
                north_lane_lift=(P["north_cavea_seat_lift"] if lane==2 else 0.0)
                gallery_z=(1.8+row*P["inner_ring_gallery_row_rise_m"]
                           +.04+north_lane_lift)
                web_crown_z=(1.8+t*(P["cavea_rows"]*P["cavea_row_rise"])
                             +north_lane_lift-seating_clearance)
                head_bottom=web_crown_z-.20
                head_top=gallery_z+.25
                head_height=head_top-head_bottom
                if head_height<=.0:
                    raise RuntimeError("Gallery cross-head has an inverted vertical extent")
                shoulder=cube(
                    "Radial stair support | lane %d | %s | integrated gallery cross-head %d"%
                    (lane,side_name,level),
                    (cx,cy,(head_bottom+head_top)*.5),
                    (3.4,4.4,head_height),TUFA,.06
                )
                shoulder.rotation_euler[2]=a
                shoulder["structural_role"]="cross-head overlapping radial web and annular gallery"
                shoulder["gallery_row"]=row
                shoulder["gallery_rx_m"]=rx
                shoulder["gallery_ry_m"]=ry
                shoulder["lane_angle_rad"]=a
                shoulder["bearing_line_offset_m"]=.72
                shoulder["gallery_z_m"]=gallery_z

def build_ambulacrum_arcades():
    """Build three concentric arcaded ambulacra beneath the seating registers.

    Each gallery is carried by repeated masonry arches and shared piers
    around the complete 360-degree ellipse, including the southern sector.
    The outer façade remains collapsed in the south; the inner annular rings
    retain their continuous load-bearing paths.
    """
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    bays=P["bays"]

    for level,row in enumerate((12,24,36),start=1):
        t=row/rows
        rx=rx0+(rx1-rx0)*t
        ry=ry0+(ry1-ry0)*t
        radial_offset={1:-P["inner_ring_spacing_extra_m"],
                       2:0.0,
                       3:P["inner_ring_spacing_extra_m"]}[level]
        rx+=radial_offset
        ry+=radial_offset
        gallery_z=1.8+row*P["inner_ring_gallery_row_rise_m"]+.04
        spring_z=gallery_z-3.00

        # Seat treads occupy the radial band from the cavea ellipse outwards.
        # Set the arcade bearing line inside that band so the arches are
        # carried beneath the seating instead of projecting into the bowl.
        bearing_offset=0.72

        # Give every arcade level a real, visible annular bearing floor.
        # The previous section-only floor helper hid these surfaces, leaving
        # the full-height piers visually terminating in empty space.
        floor_top_z=(1.84 if level==1 else
                     1.8+(row-12)*P["inner_ring_gallery_row_rise_m"]+.04)
        footing_floor=annular_floor_sector(
            "Ambulacrum | level %d | visible annular bearing floor"%level,
            rx+bearing_offset-1.55,ry+bearing_offset-1.55,
            rx+bearing_offset+1.55,ry+bearing_offset+1.55,
            floor_top_z,1.06,TUFA,0.0,2*math.pi,max(360,bays*8),False)
        footing_floor["bearing_floor_top_z_m"]=floor_top_z
        footing_floor["bearing_floor_thickness_m"]=1.06
        footing_floor["vault_web_bearing_overlap_m"]=.04
        footing_floor["bearing_floor_radial_width_m"]=3.10
        footing_floor["supports_ambulacrum_level"]=level

        # Shared piers sit at bay boundaries on the same recessed bearing
        # line as the arches; adjacent arches meet the same supports.
        for i in range(bays):
            a=2*math.pi*i/bays
            degrees=math.degrees(a)
            in_southern_collapse=195.0 <= degrees <= 345.0
            # The outer southern shell is collapsed, but the inner annular
            # load-bearing gallery survives as a continuous 360-degree ring.
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tangent_len=math.hypot(tx,ty)
            tx/=tangent_len
            ty/=tangent_len
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            bearing_rotation=math.atan2(-nx,ny)
            # The southern collapse belongs to the outer shell. These inner
            # ambulacrum rings remain continuous, so every pier must reach
            # the arch spring line even in the southern sector.
            # These are structural piers, not short decorative posts.
            # Continue each shaft down to the preceding gallery surface;
            # the lowest arcade descends to the podium datum. The top
            # overlaps the arch springing by 0.15 m and the foot is embedded
            # 0.30 m into the lower gallery/foundation bearing level.
            pier_top=spring_z+.15
            # Embed every pier 0.30 m below the top of its own visible
            # annular bearing floor. Level 1 uses the podium floor datum
            # (1.84 m); upper levels use the preceding gallery datum.
            # Deriving this from floor_top_z avoids the old level-1
            # 1.80 m base, which left only 0.04 m of floor embedment.
            pier_base=floor_top_z-.30
            pier_height=pier_top-pier_base
            if pier_height<=0:
                raise RuntimeError("Ambulacrum pier has an invalid vertical load path")
            pier=cube(
                "Ambulacrum | level %d | pier %02d"%(level,i+1),
                (x+nx*bearing_offset,y+ny*bearing_offset,
                 (pier_top+pier_base)*.5),
                # The arch rings are laid out in each bay's local tangent
                # frame, while the shared pier follows the ellipse normal at
                # the bay boundary. On this non-circular ellipse those frames
                # diverge slightly across a bay, so a 1.68 m radial pier seat
                # gives the 1.60 m arch springing face a real masonry overlap
                # instead of relying on a permissive validator tolerance.
                (1.35,1.74,pier_height),
                TUFA,
                .045,
            )
            pier["arch_support_tangential_width_m"]=1.35
            pier["arch_support_radial_depth_m"]=1.74
            pier["arch_spring_overlap_m"]=.15
            pier["pier_base_z_m"]=pier_base
            pier["pier_top_z_m"]=pier_top
            pier["pier_continuous_to_lower_bearing"]=True
            pier.rotation_euler[2]=math.atan2(ty,tx)

        # One arched opening per façade bay creates a continuous, inspectable
        # ambulacrum around the elliptical seating bowl.
        for i in range(bays):
            a=2*math.pi*(i+.5)/bays
            degrees=math.degrees(a)
            # Keep the inner annular arcade continuous through the southern
            # sector; ruin damage is confined to the outer shell and selected
            # exposed wall fragments, not a missing 150-degree ring segment.
            x,y,_=ellipse_point(rx,ry,a)
            tx,ty=-rx*math.sin(a),ry*math.cos(a)
            tangent_len=math.hypot(tx,ty)
            tx/=tangent_len
            ty/=tangent_len
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            bearing_rotation=math.atan2(-nx,ny)
            spacing=2*math.pi/bays*math.hypot(rx*math.sin(a),ry*math.cos(a))
            # Keep only a narrow 0.95 m clear interval between adjacent
            # arch rings. The 1.35 m shared pier is wider than this interval,
            # so both neighbouring arches visibly land on the same pier head.
            # The old 2.2 m gap left unsupported-looking voids at every bay.
            arch_gap=min(.95,max(.35,spacing-1.35))
            width=spacing-arch_gap
            if width<=0:
                raise RuntimeError("Ambulacrum arch span is too narrow for its shared pier")
            arch_obj=arch_ring(
                "Ambulacrum | level %d | bay %02d | arch"%(level,i+1),
                (x+nx*bearing_offset,y+ny*bearing_offset),
                (tx,ty),
                (nx,ny),
                width,
                2.15,
                spring_z,
                1.6,
                CONC,
                16,
            )
            # Record the actual arch bearing frame so validation can measure
            # the generated mesh vertices, not merely trust the input depth.
            arch_obj["bearing_depth_target_m"]=1.6
            arch_obj["arch_bay_spacing_m"]=spacing
            arch_obj["arch_span_width_m"]=width
            arch_obj["arch_clear_gap_m"]=arch_gap
            arch_obj["bearing_center_x_m"]=x+nx*bearing_offset
            arch_obj["bearing_center_y_m"]=y+ny*bearing_offset
            arch_obj["bearing_normal_x"]=nx
            arch_obj["bearing_normal_y"]=ny
            arch_obj["arch_crown_z_m"]=spring_z+2.15+.55
            # Match the arch depth to the wall's full radial bearing thickness.
            # A masonry spandrel closes the gap between each arch crown and
            # the gallery soffit. It overlaps the shared pier heads, so the
            # ambulacrum reads as a continuous load-bearing arcade rather
            # than isolated arches suspended below a thin seating band.
            spandrel_depth=1.90
            # Keep the masonry infill above the actual tangential arch crown.
            # The former 0.94 m block descended 0.59 m into the arch opening,
            # despite the annular wall body itself starting above the crown.
            # Retain only a 0.04 m arch bearing overlap and a 0.12 m overlap
            # into the annular wall above its soffit.
            arch_crown_z=spring_z+2.15+.55
            wall_bottom=gallery_z-1.10+.75+.21
            spandrel_bottom=arch_crown_z-.04
            spandrel_top=wall_bottom+.12
            spandrel_height=spandrel_top-spandrel_bottom
            spandrel=cube(
                "Ambulacrum | level %d | bay %02d | spandrel"%(level,i+1),
                (x+nx*bearing_offset,y+ny*bearing_offset,
                 (spandrel_bottom+spandrel_top)*.5),
                (spacing-.55,spandrel_depth,spandrel_height),
                TUFA,
                .045,
            )
            spandrel.rotation_euler[2]=bearing_rotation
            spandrel["bearing_depth_m"]=spandrel_depth
            spandrel["wall_bearing_overlap_each_side_m"]=(spandrel_depth-1.60)*.5
            spandrel["wall_bottom_z_m"]=wall_bottom
            spandrel["arch_crown_z_m"]=arch_crown_z
            spandrel["spandrel_bottom_z_m"]=spandrel_bottom
            spandrel["spandrel_top_z_m"]=spandrel_top
            spandrel["arch_intrusion_below_crown_m"]=arch_crown_z-spandrel_bottom

        # Keep the annular wall crown clear of the tangential arcade doorway.
        # The radial vault arch crown is gallery_z-0.35 m; the wall starts
        # 0.04 m below that crown for a controlled bearing overlap. The
        # tangential arcade arch crown remains 0.16 m below the wall soffit,
        # leaving its opening unobstructed rather than burying the voussoirs.
        arch_crown_z=spring_z+2.15+.55
        wall_bottom=gallery_z-1.10+.75+.21
        wall_top=gallery_z+1.85+P["inner_ring_wall_crown_raise"]
        annular_wall=ellipse_wall_normal_offset(
            "Ambulacrum | level %d | continuous 360-degree wall body"%level,
            rx,ry,bearing_offset-.8,bearing_offset+.8,
            wall_bottom,wall_top,TUFA,max(640,bays*8))
        annular_wall["wall_thickness_m"]=1.6
        annular_wall["wall_inner_normal_offset_m"]=bearing_offset-.8
        annular_wall["wall_outer_normal_offset_m"]=bearing_offset+.8
        annular_wall["wall_center_normal_offset_m"]=bearing_offset
        annular_wall["arch_bearing_rx_m"]=rx+bearing_offset
        annular_wall["arch_bearing_ry_m"]=ry+bearing_offset
        annular_wall["arch_crown_z_m"]=arch_crown_z
        annular_wall["wall_bearing_bottom_z_m"]=wall_bottom
        annular_wall["wall_top_z_m"]=wall_top
        annular_wall["wall_crown_raise_m"]=P["inner_ring_wall_crown_raise"]
        annular_wall["bearing_overlap_m"]=wall_bottom-arch_crown_z
        annular_wall["radial_vault_crown_overlap_m"]=.04
        annular_wall["arcade_doorway_head_clearance_m"]=wall_bottom-arch_crown_z
        annular_wall["arch_bearing_depth_m"]=1.6
        annular_wall["bearing_rx_m"]=rx
        annular_wall["bearing_ry_m"]=ry
        annular_wall["bearing_vertex_samples"]=max(640,bays*8)
        if abs((wall_bottom-arch_crown_z)-.16)>1e-6:
            raise RuntimeError("Ambulacrum wall must clear the tangential arch crown by 0.16 m")
        annular_wall.hide_render=False

        # Short engaged radial buttresses reinforce the shared wall/arch line.
        # They are no longer long cross-walls reaching back to the old,
        # incorrectly inset wall position.
        for support in range(16):
            a=2*math.pi*support/16
            x,y,_=ellipse_point(rx,ry,a)
            nx,ny=math.cos(a)/rx,math.sin(a)/ry
            normal_len=math.hypot(nx,ny)
            nx/=normal_len
            ny/=normal_len
            bearing_x=x+nx*bearing_offset
            bearing_y=y+ny*bearing_offset
            return_center=(bearing_x,bearing_y,(wall_bottom+wall_top)*.5)
            return_wall=cube(
                "Ambulacrum | level %d | radial wall return %02d"%(level,support+1),
                return_center,
                (1.2,1.8,wall_top-wall_bottom),
                TUFA,.08)
            return_wall.rotation_euler[2]=math.atan2(-nx,ny)
            return_wall["radial_span_m"]=1.8
            return_wall["connects_inner_ring_to_arcade_bearing"]=True
            return_wall["gallery_row"]=row
            return_wall["wall_top_z_m"]=wall_top
            return_wall["wall_crown_raise_m"]=P["inner_ring_wall_crown_raise"]
            return_wall["bearing_angle_rad"]=a
            return_wall["expected_center_x"]=return_center[0]
            return_wall["expected_center_y"]=return_center[1]



def build_radial_vaults():
    """Tie successive annular galleries together with radial barrel-vault ribs.

    The ribs span between the three ambulacrum levels and follow the ellipse
    at each bay. Their spring points land at the shared annular gallery zones.
    """
    rows=P["cavea_rows"]
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    # Ring walls share a vertical base after normalization, but retain their
    # distinct radial positions. Use the original cavea rows for XY geometry;
    # both radial-vault tiers meet the three rings at the common first-storey
    # arcade elevation, while upper courses are stacked explicitly.
    levels=(12,24,36)
    common_gallery_z=1.8+12*P["inner_ring_gallery_row_rise_m"]+.04
    bearing_offset=.72
    def bearing_point(rx,ry,angle):
        x,y,_=ellipse_point(rx,ry,angle)
        nx,ny=math.cos(angle)/rx,math.sin(angle)/ry
        normal_len=math.hypot(nx,ny); nx/=normal_len; ny/=normal_len
        return Vector((x+nx*bearing_offset,y+ny*bearing_offset,0))
    for tier,(lower_row,upper_row) in enumerate(zip(levels[:-1],levels[1:]),start=1):
        lo=lower_row/rows
        hi=upper_row/rows
        rx_lo=rx0+(rx1-rx0)*lo; ry_lo=ry0+(ry1-ry0)*lo
        rx_hi=rx0+(rx1-rx0)*hi; ry_hi=ry0+(ry1-ry0)*hi
        radial_offsets={12:-P["inner_ring_spacing_extra_m"],
                        24:0.0,
                        36:P["inner_ring_spacing_extra_m"]}
        rx_lo+=radial_offsets[lower_row]; ry_lo+=radial_offsets[lower_row]
        rx_hi+=radial_offsets[upper_row]; ry_hi+=radial_offsets[upper_row]
        z_lo=common_gallery_z
        z_hi=common_gallery_z
        # Radial vault ribs occupy every bay and align with the repeated
        # ambulacrum pier rhythm; the elliptical radial vector sets their span.
        for i in range(P["bays"]):
            a=2*math.pi*(i+.5)/P["bays"]
            p0=bearing_point(rx_lo,ry_lo,a)
            p1=bearing_point(rx_hi,ry_hi,a)
            span=p1-p0
            # The bearing-to-bearing chord of an ellipse is not generally
            # parallel to the radial ray at the bay midpoint. Align the arch
            # plane to the actual chord so its springing vertices land exactly
            # on both gallery bearing points.
            vault_axis=Vector((span.x,span.y,0))
            vault_axis.normalize()
            depth_axis=Vector((-vault_axis.y,vault_axis.x,0))
            center=(p0+p1)*.5
            bearing_span=span.length
            # Carry each radial rib 0.95 m through the full radial thickness
            # of the adjoining annular arch. Point contact at the bearing line
            # was not a physical junction: the radial rib's end cap stopped
            # inside the ring arch instead of passing through its voussoirs.
            # The extended spring line is extrapolated so it still crosses
            # each ring-arch intrados crown at the original bearing point.
            junction_overlap=.95
            width=bearing_span+2*junction_overlap
            spring_mid=(z_lo+z_hi)*.5-1.10
            spring_delta=(z_hi-z_lo)*width/bearing_span
            spring=spring_mid-spring_delta*.5
            spring_end=spring_mid+spring_delta*.5
            rise=.20
            # Deepen the radial rib at the crossing so it keys visibly into
            # the full crown zone of each tangential ring-wall arch. This is
            # an overlapping arch-to-arch masonry junction, not a butt joint.
            junction_depth=2.20
            rib=arch_ring(
                "Radial vault | tier %d | bay %02d | arch"%(tier,i+1),
                (center.x,center.y),
                (vault_axis.x,vault_axis.y),
                (depth_axis.x,depth_axis.y),
                width,rise,spring,junction_depth,CONC,18,
                spring_end_z=spring_end
            )
            rib["vault_tier"]=tier
            rib["lower_gallery_row"]=lower_row
            rib["upper_gallery_row"]=upper_row
            rib["radial_span_m"]=bearing_span
            rib["radial_mesh_span_m"]=width
            rib["junction_overlap_each_end_m"]=junction_overlap
            rib["ring_arch_junction_depth_m"]=junction_depth
            rib["lower_bearing_x_m"]=p0.x
            rib["lower_bearing_y_m"]=p0.y
            rib["upper_bearing_x_m"]=p1.x
            rib["upper_bearing_y_m"]=p1.y
            rib["lower_spring_z_m"]=z_lo-1.10
            rib["upper_spring_z_m"]=z_hi-1.10
            rib["junction_geometry"]="radial rib extends through annular arch radial thickness"

        # Fill the bays between adjacent radial ribs with closed masonry webs.
        # Each panel follows the sloping spring line and circular arch profile.
        web_radial_steps=24
        web_angular_steps=16
        # Double-curved groin-like intrados: radial arching from Ring 1 to
        # Ring 2 plus cross-bay arching between neighbouring radial ribs.
        # The added radial crown tapers to zero at both rib boundaries.
        # Keep the radial vault web below the arch-crown-aligned seating
        # soffit throughout the Ring Wall 1-2 bearing span. The previous
        # crown heights caused a real intersection at the north shoulder.
        # Preserve the double-curved form with a lower, continuous web crown.
        web_vault_rise=.80
        web_radial_crown_rise=.60
        # arch_ring() adds 0.55 m to its outer face; the web follows the
        # mean intrados profile of both rib faces at their shared boundary.
        radial_rib_rise=.475
        # Web panels terminate at the same gallery bearing ellipses as ribs.
        web_t0,web_t1=0.0,1.0
        # The three inner ambulacrum rings survive for the full 360 degrees,
        # including beneath the collapsed southern outer shell. Build every
        # radial web bay around the complete oval, including the wrap seam.
        for i in range(P["bays"]):
            next_i=(i+1)%P["bays"]
            a0=2*math.pi*(i+.5)/P["bays"]
            a1=2*math.pi*(i+1.5)/P["bays"]
            left_lo=bearing_point(rx_lo,ry_lo,a0)
            right_lo=bearing_point(rx_lo,ry_lo,a1)
            left_hi=bearing_point(rx_hi,ry_hi,a0)
            right_hi=bearing_point(rx_hi,ry_hi,a1)
            verts=[]
            layer_size=(web_angular_steps+1)*(web_radial_steps+1)
            boundary_ribs={
                0:bpy.data.objects.get("Radial vault | tier %d | bay %02d | arch"%(tier,i+1)),
                web_angular_steps:bpy.data.objects.get("Radial vault | tier %d | bay %02d | arch"%(tier,next_i+1)),
            }
            if any(rib is None for rib in boundary_ribs.values()):
                raise RuntimeError("Radial vault web is missing one of its neighbouring rib meshes")
            for layer in range(2):
                thickness_offset=.32*layer
                for angular_idx in range(web_angular_steps+1):
                    for radial_idx in range(web_radial_steps+1):
                        local_t=radial_idx/web_radial_steps
                        t=web_t0+(web_t1-web_t0)*local_t
                        if angular_idx in boundary_ribs:
                            # Reuse the exact generated rib centreline at both
                            # web edges; independent analytic sampling left a
                            # small polygonal seam between the two meshes.
                            rib=boundary_ribs[angular_idx]
                            bearing_span=float(rib["radial_span_m"])
                            mesh_span=float(rib["radial_mesh_span_m"])
                            bearing_u=-bearing_span*.5+bearing_span*t
                            phi=math.acos(max(-1.0,min(1.0,bearing_u/(mesh_span*.5))))
                            rib_position=18*phi/math.pi
                            rib_low=int(math.floor(rib_position))
                            rib_high=min(18,rib_low+1)
                            fraction=rib_position-rib_low
                            rib_layer=2*19
                            def rib_centre_at(index):
                                return ((rib.matrix_world @ rib.data.vertices[index].co)+
                                        (rib.matrix_world @ rib.data.vertices[rib_layer+index].co))*.5
                            point=rib_centre_at(rib_low).lerp(rib_centre_at(rib_high),fraction)
                            x,y,z=point.x,point.y,point.z-thickness_offset
                        else:
                            lower_point=left_lo.lerp(right_lo,angular_idx/web_angular_steps)
                            upper_point=left_hi.lerp(right_hi,angular_idx/web_angular_steps)
                            point=lower_point.lerp(upper_point,t)
                            x,y=point.x,point.y
                            base_z=(z_lo-1.10)+(z_hi-z_lo)*local_t
                            bay_fraction=angular_idx/web_angular_steps
                            radial_profile=math.sqrt(max(0.0,1.0-(2.0*local_t-1.0)**2))
                            arch_profile=math.sqrt(max(0.0,1.0-(2.0*bay_fraction-1.0)**2))
                            # Match the radial rib's spring-to-crown profile at
                            # each boundary, then deepen the web towards its
                            # centre. This is a continuous vaulted intrados,
                            # not a planar sheet suspended between the ribs.
                            radial_crown=(radial_rib_rise*radial_profile+
                                          web_radial_crown_rise*radial_profile*arch_profile)
                            # Both vault crowns must die back to the exact
                            # springing datum at Ring 1 and Ring 2. Leaving the
                            # cross-bay rise constant along the radial run
                            # drives the web into the annular bearing course.
                            cross_bay_crown=web_vault_rise*radial_profile*arch_profile
                            z=base_z+radial_crown+cross_bay_crown-thickness_offset
                        verts.append((x,y,z))
            faces=[]
            def web_ix(layer,angular_idx,radial_idx):
                return (layer*layer_size+
                        angular_idx*(web_radial_steps+1)+radial_idx)
            for angular_idx in range(web_angular_steps):
                for radial_idx in range(web_radial_steps):
                    faces.append((
                        web_ix(0,angular_idx,radial_idx),
                        web_ix(0,angular_idx,radial_idx+1),
                        web_ix(0,angular_idx+1,radial_idx+1),
                        web_ix(0,angular_idx+1,radial_idx)))
                    faces.append((
                        web_ix(1,angular_idx,radial_idx),
                        web_ix(1,angular_idx+1,radial_idx),
                        web_ix(1,angular_idx+1,radial_idx+1),
                        web_ix(1,angular_idx,radial_idx+1)))
            for radial_idx in range(web_radial_steps):
                faces.append((
                    web_ix(0,0,radial_idx),web_ix(1,0,radial_idx),
                    web_ix(1,0,radial_idx+1),web_ix(0,0,radial_idx+1)))
                faces.append((
                    web_ix(0,web_angular_steps,radial_idx+1),
                    web_ix(1,web_angular_steps,radial_idx+1),
                    web_ix(1,web_angular_steps,radial_idx),
                    web_ix(0,web_angular_steps,radial_idx)))
            for angular_idx in range(web_angular_steps):
                faces.append((
                    web_ix(0,angular_idx+1,0),web_ix(1,angular_idx+1,0),
                    web_ix(1,angular_idx,0),web_ix(0,angular_idx,0)))
                faces.append((
                    web_ix(0,angular_idx,web_radial_steps),
                    web_ix(1,angular_idx,web_radial_steps),
                    web_ix(1,angular_idx+1,web_radial_steps),
                    web_ix(0,angular_idx+1,web_radial_steps)))
            web=mesh_obj(
                "Radial vault | tier %d | bay %02d | web"%(tier,i+1),
                verts,faces,CONC
            )
            web["vault_tier"]=tier
            web["lower_gallery_row"]=lower_row
            web["upper_gallery_row"]=upper_row
            web["radial_span_m"]=math.hypot(rx_hi-rx_lo,ry_hi-ry_lo)
            web["radial_t_start"]=web_t0
            web["radial_t_end"]=web_t1
            web["vault_cross_bay_rise_m"]=web_vault_rise
            web["vault_radial_crown_rise_m"]=web_radial_crown_rise
            web["vault_radial_rib_match_rise_m"]=radial_rib_rise
            web["vault_profile_axis"]="double_curved_radial_and_circumferential"

        # A continuous annular spandrel band closes the outer spring line and
        # visually ties the radial vaults back into the gallery structure.
        # The inner annular bearing course is continuous through the south;
        # only the outer façade/cavea shell carries the historic collapse.
        annular_floor_sector(
            "Radial vault | tier %d | upper bearing ring"%tier,
            rx_hi-1.1,ry_hi-1.1,rx_hi+1.1,ry_hi+1.1,
            z_hi-.34,.74,TUFA,0.0,2*math.pi,320,False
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
    arena_open=arena_deck_half("Arena removable deck half | section opening",1,
                    P["arena_rx"],P["arena_ry"],1.55,.35,TRAV)
    # Present-day arena: one reconstructed half-deck, one open half revealing
    # the hypogeum. The cutaway pass hides the remaining deck as well.
    arena_open.hide_render=True
    arena_open.hide_set(True)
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
    # Recessed service niches break the otherwise uniform outer corridor
    # walls. Each is framed in dressed stone with a dark inset back, like
    # storage or lamp recesses cut into the hypogeum's masonry.
    for side,label in ((-1,"south"),(1,"north")):
        wall_y=side*16
        face_y=side*15.62
        back_y=side*15.18
        for idx,x in enumerate(range(-24,25,8),start=1):
            cube("Hypogeum service niche | %s | inset back"%(label),
                 (x,back_y,-3.72),(2.05,.16,1.82),DARK,.025)
            for jamb_side in (-1,1):
                cube("Hypogeum service niche | %s | jamb"%(label),
                     (x+jamb_side*1.12,face_y,-3.82),
                     (.22,.42,1.92),CUT,.025)
            arch_ring(
                "Hypogeum service niche | %s | arch"%(label),
                (x,wall_y),(1,0),(0,side),
                2.24,.92,-4.72,.42,CUT,14
            )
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
        # Diagonal timber braces stop the hoist from reading as four
        # disconnected posts. Each frame has opposing X-bracing on its
        # long faces, with the braces kept outside the moving cage envelope.
        for side in (-1,1):
            for sign in (-1,1):
                segment_cylinder(
                    "Hypogeum lift %02d | diagonal frame brace"%(i+1),
                    (x+side*1.34,sign*1.34,-3.95),
                    (x+side*1.34,-sign*1.34,1.42),
                    .095,WOOD,10
                )
        # A slatted timber cage floor and cross-members make the lift car
        # legible as a working platform rather than a single solid plate.
        cube("Hypogeum lift %02d | cage platform"%(i+1),
             (x,0,-1.85),(2.35,2.35,.22),WOOD,.025)
        for slat in range(5):
            yy=-.92+slat*.46
            cube("Hypogeum lift %02d | cage floor slat %02d"%(i+1,slat+1),
                 (x,yy,-1.70),(2.22,.12,.08),CUT,.015)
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


def normalize_inner_ring_bases_to_common_datum():
    """Lower Ring 2 and Ring 3 to the same ground-up base as Ring 1.

    The original ambulacra were laid out at successive cavea elevations.
    For the requested stepped 1/2/3-storey reconstruction, each ring's
    lowest story must begin at the common podium datum; the upper stories
    are then stacked above that base by build_stacked_inner_ring_stories().
    """
    story_height=float(P["inner_ring_story_height"])
    shifts={1:0.0,2:-story_height,3:-2.0*story_height}
    moved={}
    for level,offset in shifts.items():
        prefix="Ambulacrum | level %d |"%level
        objects=[o for o in bpy.context.scene.objects
                 if o.type=="MESH" and o.name.startswith(prefix)]
        if not objects:
            raise RuntimeError("Cannot establish common base for missing Ring %d"%level)
        for obj in objects:
            obj.location.z+=offset
            # Keep absolute-elevation metadata synchronized with the mesh
            # transform; validators use these values for pier/floor contact.
            for key in list(obj.keys()):
                if key.endswith("_z_m"):
                    try:
                        obj[key]=float(obj[key])+offset
                    except (TypeError,ValueError):
                        pass
            obj["ground_up_base_shift_m"]=offset
        moved[level]=len(objects)
    # Vault tiers are generated directly at the shared first-storey
    # bearing datum (row 12 for both radial spans). Do not translate them:
    # doing so disconnects their springings from Ring 1's unchanged arcade.
    vault_counts={}
    for tier in (1,2):
        prefix="Radial vault | tier %d |"%tier
        objects=[o for o in bpy.context.scene.objects
                 if o.type=="MESH" and o.name.startswith(prefix)]
        if not objects:
            raise RuntimeError("Cannot find radial-vault tier %d"%tier)
        for obj in objects:
            obj["ground_up_base_shift_m"]=0.0
        vault_counts[tier]=len(objects)
    bpy.context.scene["ground_up_inner_ring_base_datum_z_m"]=1.84
    bpy.context.scene["ground_up_ring_object_counts"]=str(moved)
    bpy.context.scene["ground_up_vault_object_counts"]=str(vault_counts)


def build_stacked_inner_ring_stories():
    """Stack the inner arcade assemblies as a stepped 1/2/3-storey system."""
    stack_pitch=float(P["inner_ring_stack_pitch_m"])
    scene=bpy.context.scene
    arcade_clones=[]
    for ring_level,extra_stories in ((2,1),(3,2)):
        sources=[o for o in list(scene.objects)
                 if o.type=="MESH" and o.name.startswith("Ambulacrum | level %d |"%ring_level)]
        if not sources:
            raise RuntimeError("Cannot stack missing ambulacrum ring level %d"%ring_level)
        for story_index in range(2,extra_stories+2):
            offset=stack_pitch*(story_index-1)
            for source in sources:
                duplicate=source.copy()
                duplicate.data=source.data.copy()
                scene.collection.objects.link(duplicate)
                duplicate.location.z+=offset
                suffix=source.name.split(" | ",2)[-1]
                duplicate.name="Stacked arcade | ring %d | story %d | %s"%(ring_level,story_index,suffix)
                duplicate["stacked_source_object"]=source.name
                duplicate["stacked_ring_level"]=ring_level
                duplicate["stacked_story_index"]=story_index
                duplicate["stacked_story_offset_m"]=offset
                duplicate["stacked_story_height_m"]=stack_pitch
                duplicate["structural_role"]="vertically stacked load-bearing arcade course"
                arcade_clones.append(duplicate)
    vault_sources=[o for o in list(scene.objects)
                   if o.type=="MESH" and o.name.startswith("Radial vault | tier 2 |")]
    if not vault_sources:
        raise RuntimeError("The Ring 2-to-Ring 3 radial-vault assembly is missing")
    vault_clones=[]
    for source in vault_sources:
        duplicate=source.copy()
        duplicate.data=source.data.copy()
        scene.collection.objects.link(duplicate)
        duplicate.location.z+=stack_pitch
        suffix=source.name.split(" | ",2)[-1]
        duplicate.name="Stacked radial vault | ring 2-3 | story 2 | %s"%suffix
        duplicate["stacked_source_object"]=source.name
        duplicate["stacked_ring_pair"]="2-3"
        duplicate["stacked_story_index"]=2
        duplicate["stacked_story_offset_m"]=stack_pitch
        duplicate["structural_role"]="vertically stacked radial-vault course"
        vault_clones.append(duplicate)
    if not arcade_clones or not vault_clones:
        raise RuntimeError("The stepped inner-ring story stack was not generated")
    print("TASK66 stacked arcade clones=%d radial-vault clones=%d stack_pitch=%.3fm"%
          (len(arcade_clones),len(vault_clones),stack_pitch))


def build_inner_ring_radial_bearing_platforms():
    """Add flat annular landings between the ring arcades at each connected story.

    These are the doorway/gallery floor bases, not roofs over the arches.
    Their inner and outer edges overlap the existing ring bearing floors so
    the radial circulation surface is continuous without filling the openings.
    """
    rows=(12,24,36)
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    offsets={12:-P["inner_ring_spacing_extra_m"],24:0.0,
             36:P["inner_ring_spacing_extra_m"]}
    bearing_offset=.72
    floor_top=1.84
    floor_thickness=.32
    platforms=[]
    for lower_row,upper_row,story_index in ((12,24,1),(24,36,1),(24,36,2)):
        t0=lower_row/P["cavea_rows"]
        t1=upper_row/P["cavea_rows"]
        lower_rx=rx0+(rx1-rx0)*t0+offsets[lower_row]+bearing_offset
        lower_ry=ry0+(ry1-ry0)*t0+offsets[lower_row]+bearing_offset
        upper_rx=rx0+(rx1-rx0)*t1+offsets[upper_row]+bearing_offset
        upper_ry=ry0+(ry1-ry0)*t1+offsets[upper_row]+bearing_offset
        inner_rx=lower_rx+1.55-.10
        inner_ry=lower_ry+1.55-.10
        outer_rx=upper_rx-1.55+.10
        outer_ry=upper_ry-1.55+.10
        if outer_rx-inner_rx<1.0 or outer_ry-inner_ry<1.0:
            raise RuntimeError("Radial bearing landing is too narrow to bridge the ring floors")
        z=floor_top+(story_index-1)*P["inner_ring_stack_pitch_m"]
        platform=annular_floor(
            "Inner radial bearing platform | rings %d-%d | story %d"%
            (lower_row//12,upper_row//12,story_index),
            inner_rx,inner_ry,outer_rx,outer_ry,z,floor_thickness,CUT,max(640,P["bays"]*8))
        platform["connects_ring_pair"]="%d-%d"%(lower_row//12,upper_row//12)
        platform["story_index"]=story_index
        platform["floor_top_z_m"]=z
        platform["floor_thickness_m"]=floor_thickness
        platform["radial_clear_span_x_m"]=outer_rx-inner_rx
        platform["radial_clear_span_y_m"]=outer_ry-inner_ry
        platform["structural_role"]="flat annular gallery landing joining adjacent arcade doorway thresholds"
        platforms.append(platform)
    if len(platforms)!=3:
        raise RuntimeError("Expected lower Ring 1-2, lower Ring 2-3 and upper Ring 2-3 bearing platforms")
    print("TASK74 radial bearing platforms=%d; ring spacing increased by %.2f m per gap"%
          (len(platforms),P["inner_ring_spacing_extra_m"]))


def build_northern_vault_seating_supports():
    """Build continuous masonry haunches from fixed vault extrados to raised seats.

    The lower face follows the actual transformed extrados vertices of each
    double-curved vault web. The upper face follows the seating soffit profile.
    Southern sectors and the three cardinal access openings remain open.
    """
    rows=P["cavea_rows"]
    support_count=0
    eligible_web_count=0
    layer_size=17*25
    for web in [o for o in bpy.context.scene.objects
                if o.type=="MESH" and o.name.startswith("Radial vault | tier ")
                and o.name.endswith("| web")]:
        # The raised seating support belongs only to the Ring Wall 1-2
        # vault course. Tier 2 is a separate upper story and must not be
        # counted as missing support beneath this seating run.
        if int(web["vault_tier"]) != 1:
            continue
        bay=int(web.name.split("bay ")[1].split(" ")[0])-1
        a0=2*math.pi*(bay+.5)/P["bays"]
        a1=2*math.pi*(bay+1.5)/P["bays"]
        amid=(a0+a1)*.5
        # Only build beneath the surviving north bowl, clear of the inner,
        # north and west/east radial vomitorium openings.
        if a0<.12 or a1>math.pi-.12:
            continue
        if abs(amid-math.pi/2)<.13:
            continue
        lower_row=int(web["lower_gallery_row"])
        upper_row=int(web["upper_gallery_row"])
        if lower_row>=P["cavea_seat_end_row"]:
            continue
        eligible_web_count+=1
        verts=[]
        for layer in (0,1):
            for angular_idx in range(17):
                for radial_idx in range(25):
                    idx=layer_size+angular_idx*25+radial_idx
                    world=web.matrix_world @ web.data.vertices[idx].co
                    row=lower_row+(upper_row-lower_row)*(radial_idx/24)
                    seat_soffit=north_cavea_seat_soffit_at_row(row)
                    if layer==0:
                        verts.append((world.x,world.y,world.z-.04))
                    else:
                        verts.append((world.x,world.y,seat_soffit+.04))
        faces=[]
        def support_ix(layer,angular_idx,radial_idx):
            return layer*layer_size+angular_idx*25+radial_idx
        for angular_idx in range(16):
            for radial_idx in range(24):
                faces.append((support_ix(0,angular_idx,radial_idx),
                              support_ix(0,angular_idx,radial_idx+1),
                              support_ix(0,angular_idx+1,radial_idx+1),
                              support_ix(0,angular_idx+1,radial_idx)))
                faces.append((support_ix(1,angular_idx,radial_idx),
                              support_ix(1,angular_idx+1,radial_idx),
                              support_ix(1,angular_idx+1,radial_idx+1),
                              support_ix(1,angular_idx,radial_idx+1)))
        for radial_idx in range(24):
            faces.append((support_ix(0,0,radial_idx),support_ix(1,0,radial_idx),
                          support_ix(1,0,radial_idx+1),support_ix(0,0,radial_idx+1)))
            faces.append((support_ix(0,16,radial_idx+1),support_ix(1,16,radial_idx+1),
                          support_ix(1,16,radial_idx),support_ix(0,16,radial_idx)))
        for angular_idx in range(16):
            faces.append((support_ix(0,angular_idx+1,0),support_ix(1,angular_idx+1,0),
                          support_ix(1,angular_idx,0),support_ix(0,angular_idx,0)))
            faces.append((support_ix(0,angular_idx,24),support_ix(1,angular_idx,24),
                          support_ix(1,angular_idx+1,24),support_ix(0,angular_idx+1,24)))
        support=mesh_obj(
            "Northern cavea | tier %d | bay %02d | vault-to-seat masonry haunch"%
            (int(web["vault_tier"]),bay+1),verts,faces,TUFA)
        support["supports_radial_vault_web"]=web.name
        support["vault_tier"]=int(web["vault_tier"])
        support["bay_number"]=bay+1
        support["lower_bearing_overlap_m"]=.04
        support["upper_seating_overlap_m"]=.04
        support["north_seating_lift_m"]="row-dependent: arch crown to Ring Wall 2 wall head"
        support_count+=1
    if eligible_web_count<30 or support_count!=eligible_web_count:
        raise RuntimeError(
            "Northern vault-to-seat support coverage is incomplete: %d of %d eligible panels"%
            (support_count,eligible_web_count))
    progress("Task 64: generated %d/%d eligible mesh-conforming northern vault-to-seat masonry haunches"%
             (support_count,eligible_web_count))


def build_ground():
    cube("Site ground",(0,0,-2.3),(820,820,1.0),GROUND,.2)

def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

def setup_camera(name, location, target, scale, filepath):
    bpy.ops.object.camera_add(location=location); cam=bpy.context.object
    cam.name=name; cam.data.type="ORTHO"; cam.data.ortho_scale=scale; aim(cam,target)
    bpy.context.scene.camera=cam
    scene=bpy.context.scene
    scene.render.resolution_x=2000; scene.render.resolution_y=1500
    preview_percentage = int(os.environ.get("COLOSSEUM_PREVIEW_RESOLUTION", "40"))
    if not 10 <= preview_percentage <= 100:
        raise ValueError("COLOSSEUM_PREVIEW_RESOLUTION must be between 10 and 100")
    scene.render.resolution_percentage = preview_percentage if RENDER_QUALITY == "preview" else 70
    scene.render.image_settings.file_format="PNG"; scene.render.filepath=str(filepath)
    return cam

def validate():
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    names=[o.name for o in meshes]
    assert len(meshes)>500, "Expected a detailed procedural monument; got %d"%len(meshes)
    # Southern inner arcade: a continuous lower register must coexist with visible upper arch openings.
    assert sum(n.startswith("Inner south wall | structural pier ") for n in names)==17, "Southern inner wall needs 17 structural piers for 16 bays"
    assert sum("Inner south wall | bay " in n and "| surviving arch" in n for n in names)==7, "Southern inner wall needs seven surviving arches"
    assert sum("Inner south wall | bay " in n and "| broken arch limb " in n for n in names)==18, "Southern inner wall needs two fractured limbs in each of nine damaged bays"
    assert sum(n.startswith("Inner south wall | spandrel panel bay ") for n in names)==16, "Southern inner wall needs infill across all 16 bays"
    assert any(n=="Inner south wall | tall continuous load-bearing wall" for n in names), "Continuous southern inner wall body is missing"
    assert any(n=="Inner south wall | continuous lower footing course" for n in names), "Southern inner wall footing course is missing"
    assert any(n=="Inner south wall | continuous upper coping" for n in names), "Southern inner wall upper coping is missing"
    assert sum(n.startswith("Inner south wall | ") and "radial stair support" in n for n in names)==3, "Southern inner wall needs three radial stair-support webs"
    # Verify the modeled radial passage floor datum from actual wall vertices.
    # The wall bases encode a parametric ramp line; no floor slab is implied.
    passage_walls=[o for o in meshes if o.name.startswith("Vomitoria passage | lane ") and "| wall " in o.name]
    assert len(passage_walls)==48, "Three surviving radial passages need eight paired wall segments per lane"
    passage_webs=[o for o in meshes if o.name.startswith("Vomitoria passage | lane ") and "continuous barrel vault web" in o.name]
    assert len(passage_webs)==3, "Each surviving radial passage needs one continuous barrel-vault web"
    for web in passage_webs:
        assert web.get("continuous_between_transverse_rings") is True, "Passage vault web is missing continuity metadata"
        assert abs(float(web.get("intrados_rise_m",0))-1.85)<1e-6, "Passage vault intrados profile changed unexpectedly"
        assert len(web.data.vertices)==2*65*25, "Continuous passage vault web has an incomplete mesh grid"
    rx0,ry0=P["arena_rx"]+6,P["arena_ry"]+6
    rx1,ry1=P["outer_rx"]-12,P["outer_ry"]-12
    passage_floor_errors=[]
    passage_wall_frame_errors=[]
    for wall in passage_walls:
        expected_floor=float(wall.get("passage_floor_datum_z_m",float("nan")))
        assert math.isfinite(expected_floor), "Radial passage wall is missing its floor datum metadata"
        actual_bottom=min((wall.matrix_world @ v.co).z for v in wall.data.vertices)
        passage_floor_errors.append(abs(actual_bottom-expected_floor))
        lane_angle=float(wall.get("passage_lane_angle_rad",float("nan")))
        profile_t=float(wall.get("passage_profile_t",float("nan")))
        side=float(wall.get("passage_side_sign",0.0))
        assert abs(expected_floor-passage_floor_datum(profile_t))<.015, (
            "Passage wall base does not follow the shared cavea stair/gallery datum")
        assert math.isfinite(lane_angle) and math.isfinite(profile_t) and side in (-1.0,1.0), "Passage wall is missing its local frame metadata"
        expected_rx=rx0+(rx1-rx0)*profile_t
        expected_ry=ry0+(ry1-ry0)*profile_t
        center_x,center_y,_=ellipse_point(expected_rx,expected_ry,lane_angle)
        tangent_x,tangent_y=-math.sin(lane_angle),math.cos(lane_angle)
        expected_x=center_x+tangent_x*side*2.05
        expected_y=center_y+tangent_y*side*2.05
        actual_center=wall.matrix_world.translation
        center_error=math.hypot(actual_center.x-expected_x,actual_center.y-expected_y)
        radial=Vector((math.cos(lane_angle),math.sin(lane_angle),0)).normalized()
        actual_axis=(wall.matrix_world.to_3x3() @ Vector((1,0,0))).normalized()
        axis_alignment=abs(actual_axis.dot(radial))
        passage_wall_frame_errors.append((center_error,1.0-axis_alignment))
    assert max(error[0] for error in passage_wall_frame_errors)<.015, "Passage side-wall centres are not offset across the radial passage"
    assert max(error[1] for error in passage_wall_frame_errors)<1e-4, "Passage side walls are not oriented along the radial passage axis"
    assert max(passage_floor_errors)<.015, "Radial passage wall bases do not match their encoded walking-surface datum"
    # Do not compare the passage and cavea using a shared normalized row t:
    # their radial extents differ. Task 51 records gallery-to-datum offsets at
    # matching world-space Y positions below; those offsets are diagnostic,
    # not assumed to be zero or 0.04 m.

    # Task 51: compare the north passage ramp and stair flight at matching
    # world-space Y positions. The cavea stair and passage use different
    # radial extents, so their normalized row indices are not interchangeable.
    lane2_steps=[o for o in meshes
                 if o.name.startswith("Vomitorium | lane 2 | step ")]
    lane2_walls=[o for o in meshes
                 if o.name.startswith("Vomitoria passage | lane 2 | wall ")]
    lane2_web=bpy.data.objects.get(
        "Vomitoria passage | lane 2 | continuous barrel vault web")
    assert len(lane2_steps)==P["cavea_rows"], (
        "Task 51 expected one north lane-2 stair tread per cavea row; got %d"%
        len(lane2_steps))
    assert len(lane2_walls)==16 and lane2_web is not None, (
        "Task 51 requires 16 actual passage wall segments and the continuous vault web")

    # Wall-base samples come from generated wall metadata and are checked
    # against each wall's transformed lower mesh vertices above. Interpolate
    # only within the actual station-centre range; do not extrapolate beyond it.
    wall_stations=[]
    for wall in lane2_walls:
        station_y=float(wall.get("passage_centerline_y_m"))
        datum_z=float(wall.get("passage_floor_datum_z_m"))
        actual_bottom=min((wall.matrix_world @ v.co).z for v in wall.data.vertices)
        assert abs(actual_bottom-datum_z)<.015, (
            "Task 51 passage wall base differs from its encoded datum")
        wall_stations.append((station_y,datum_z))
    wall_stations.sort()
    station_ys=[p[0] for p in wall_stations]

    # Extract the actual intrados crown from the first (inner) shell of the
    # generated barrel web. Its transverse midpoint is theta=pi/2.
    longitudinal_steps=64
    transverse_steps=24
    crown_samples=[]
    for longitudinal_idx in range(longitudinal_steps+1):
        vertex_idx=longitudinal_idx*(transverse_steps+1)+transverse_steps//2
        world=lane2_web.matrix_world @ lane2_web.data.vertices[vertex_idx].co
        crown_samples.append((world.y,world.z))
    crown_samples.sort()

    def interpolate(samples, y):
        ys=[p[0] for p in samples]
        if y<ys[0] or y>ys[-1]:
            return None
        hi=next((i for i,v in enumerate(ys) if v>=y),len(ys)-1)
        if hi==0 or abs(ys[hi]-y)<1e-8:
            return samples[hi][1]
        y0,z0=samples[hi-1]; y1,z1=samples[hi]
        alpha=(y-y0)/(y1-y0)
        return z0+(z1-z0)*alpha

    task51_samples=[]
    for step in sorted(lane2_steps,key=lambda o:o.name):
        row_number=int(step.name.rsplit(" ",1)[-1])
        center=step.matrix_world.translation
        y=center.y
        if y<station_ys[0] or y>station_ys[-1]:
            continue
        passage_datum=interpolate(wall_stations,y)
        crown_z=interpolate(crown_samples,y)
        actual_top=max((step.matrix_world @ v.co).z for v in step.data.vertices)
        step_x=[(step.matrix_world @ v.co).x for v in step.data.vertices]
        x_min,x_max=min(step_x),max(step_x)
        nearest_station=min(range(longitudinal_steps+1),
                            key=lambda idx:abs(crown_samples[idx][0]-y))
        intrados_profile=[]
        for transverse_idx in range(transverse_steps+1):
            vertex_idx=nearest_station*(transverse_steps+1)+transverse_idx
            point=lane2_web.matrix_world @ lane2_web.data.vertices[vertex_idx].co
            if x_min-1e-5<=point.x<=x_max+1e-5:
                intrados_profile.append(point.z)
        assert intrados_profile, "Task 51 could not sample intrados above the actual stair tread width"
        intrados_min_z=min(intrados_profile)
        actual_clearance=intrados_min_z-actual_top
        task51_samples.append({
            "stair_row":row_number,
            "world_y_m":round(y,4),
            "stair_tread_top_z_m":round(actual_top,4),
            "passage_wall_base_datum_z_m":round(passage_datum,4),
            "stair_minus_passage_datum_m":round(actual_top-passage_datum,4),
            "vault_intrados_crown_z_m":round(crown_z,4),
            "intrados_min_z_over_stair_width_m":round(intrados_min_z,4),
            "actual_stair_to_intrados_clearance_m":round(actual_clearance,4),
        })
    assert len(task51_samples)>=30, (
        "Task 51 matched too few stair treads to the actual passage station range")
    task51_deltas=[x["stair_minus_passage_datum_m"] for x in task51_samples]
    task51_headroom=[x["actual_stair_to_intrados_clearance_m"] for x in task51_samples]
    task51_metrics={
        "lane":2,
        "sample_count":len(task51_samples),
        "comparison_method":"world-space Y matching; piecewise interpolation between actual passage wall-base station centres",
        "stair_minus_passage_datum_min_m":min(task51_deltas),
        "stair_minus_passage_datum_max_m":max(task51_deltas),
        "stair_minus_passage_datum_mean_m":sum(task51_deltas)/len(task51_deltas),
        "actual_stair_to_intrados_clearance_min_m":min(task51_headroom),
        "actual_stair_to_intrados_clearance_max_m":max(task51_headroom),
        "gallery_rows":{},
        "interpretation":"The passage floor now uses the same radial rise as the cavea stair and lands exactly on the three generated praecinctio elevations. This is a coordinated reconstruction datum, not an archaeological survey elevation.",
        "samples":task51_samples,
    }
    for row_number in (12,24,36):
        gallery_t=row_number/P["cavea_rows"]
        gallery_ry0, gallery_ry1=P["arena_ry"]+3,P["outer_ry"]-8
        gallery_y=gallery_ry0+(gallery_ry1-gallery_ry0)*gallery_t
        nearest=sorted(lane2_steps,key=lambda o:abs(o.matrix_world.translation.y-gallery_y))[:2]
        approach=[]
        for sample in nearest:
            stair_top=max((sample.matrix_world @ v.co).z for v in sample.data.vertices)
            approach.append({
                "stair_row":int(sample.name.rsplit(" ",1)[-1]),
                "world_y_m":round(sample.matrix_world.translation.y,4),
                "tread_top_z_m":round(stair_top,4),
                "vertical_offset_to_gallery_m":round(stair_top-(1.8+row_number*P["inner_ring_gallery_row_rise_m"]+.04),4),
            })
        sample=nearest[0]
        stair_top=max((sample.matrix_world @ v.co).z for v in sample.data.vertices)
        passage_datum=interpolate(wall_stations,gallery_y)
        assert passage_datum is not None, (
            "Task 51 gallery row %d lies outside the measured passage station range"%row_number)
        gallery_z=1.8+row_number*P["inner_ring_gallery_row_rise_m"]+.04
        assert abs(gallery_z-passage_datum)<.015, (
            "Passage floor must meet the row %d annular gallery landing"%row_number)
        task51_metrics["gallery_rows"][str(row_number)]={
            "gallery_centerline_y_m":round(gallery_y,4),
            "approach_stair_row":int(sample.name.rsplit(" ",1)[-1]),
            "nearest_approach_treads":approach,
            "approach_stair_world_y_m":round(sample.matrix_world.translation.y,4),
            "stair_tread_top_z_m":round(stair_top,4),
            "gallery_surface_z_m":round(gallery_z,4),
            "stair_minus_gallery_m":round(stair_top-gallery_z,4),
            "passage_wall_base_datum_z_m":round(passage_datum,4),
            "gallery_minus_passage_datum_m":round(gallery_z-passage_datum,4),
        }
    (OUT/"task51-floor-stair-measurements.json").write_text(
        json.dumps(task51_metrics,indent=2)+"\n",encoding="utf-8")
    progress("TASK51 world-matched lane-2 samples: %d; stair-datum %.3f..%.3fm; actual tread-to-intrados clearance %.3f..%.3fm"%
             (len(task51_samples),min(task51_deltas),max(task51_deltas),
              min(task51_headroom),max(task51_headroom)))
    # The present-day model intentionally removes the southern 150-degree arcade sector.
    # Validate the remaining north shell against its actual ~40% bay coverage,
    # rather than the obsolete near-complete-facade threshold.
    assert sum("voussoir arch" in n for n in names)>=int(P["bays"]*3*.40), "Surviving northern façade arcades are incomplete"
    assert sum("projecting entablature fascia" in n for n in names)==4, "Each surviving façade register needs a projecting entablature fascia"
    assert sum("Attic | masonry window bay" in n for n in names)>=30, "The surviving attic needs continuous masonry infill between its pilasters"
    assert sum("Attic | recessed rectangular window" in n for n in names)>=30, "The surviving attic needs deep rectangular window openings"
    # Seating is present only in the configured active rows, between Ring Walls 1 and 2.
    active_seat_rows=set(range(P["cavea_seat_start_row"],P["cavea_seat_end_row"]))
    seat_objects=[o for o in meshes if o.name.startswith("Cavea | row ") and o.get("cavea_row_index") is not None]
    actual_seat_rows={int(o["cavea_row_index"]) for o in seat_objects}
    assert actual_seat_rows==active_seat_rows, "Cavea seating must exist only between Ring Walls 1 and 2"
    cavea_treads=sum(" riser " not in o.name for o in seat_objects)
    cavea_risers=sum(" riser " in o.name for o in seat_objects)
    assert cavea_treads>0 and cavea_risers>=int(cavea_treads*.95), "Active cavea treads need matching vertical masonry risers"
    assert any("Hypogeum longitudinal" in n for n in names)
    assert sum("Hypogeum lift" in n and "hemp hoist rope" in n for n in names)==16, "Eight lifts must each have paired hoist ropes"
    assert sum("Hypogeum lift" in n and "| diagonal frame brace" in n for n in names)==32, "Eight lift frames must each have four diagonal timber braces"
    assert sum("Hypogeum lift" in n and "| cage floor slat" in n for n in names)==40, "Eight lift cages must each have five individual floor slats"
    assert sum("Hypogeum lift" in n and "| handwheel rim" in n for n in names)==8, "Each lift must have an open handwheel rim"
    assert sum("Hypogeum lift" in n and "| handwheel spoke" in n for n in names)==64, "Each handwheel must have eight spokes"
    assert sum("| fractured stump crown " in n for n in names)>=120, "The stepped southern collapse needs fractured crowns across multiple surviving storeys"
    assert sum("Southern broken arch |" in n for n in names)==28, "The southern ruin needs 14 paired, load-bearing broken arch remnants"
    for level in range(3):
        assert SOUTHERN_SURVIVORS[level+1].issubset(SOUTHERN_SURVIVORS[level]), "Every upper southern pier must have a lower supporting pier"
        assert SOUTHERN_BROKEN_ARCHES[level].issubset(SOUTHERN_SURVIVORS[level+1]), "Every broken arch must land on piers that continue into the next storey"
    buttress_end_bricks=sum("buttress | west end brick course" in n or "buttress | east end brick course" in n for n in names)
    assert buttress_end_bricks>=300, "Both southern buttresses need individually modelled brickwork on their narrow end faces"
    for buttress_name in ("Stern","Valadier"):
        for end_name in ("west end","east end"):
            end_count=sum(buttress_name+" buttress | "+end_name+" brick course" in n for n in names)
            assert end_count>=50, "%s buttress needs visible individual bricks on its %s face"%(buttress_name,end_name)
    assert sum("Southern collapse | fallen masonry" in n for n in names)==42, "Southern cavea collapse needs a substantial but discontinuous fallen-masonry field"
    assert sum("Inner south wall | structural pier" in n for n in names)==17, "The 16-bay inner southern arcade needs seventeen load-bearing piers"
    assert sum(n.startswith("Inner south wall | bay ") and "| surviving arch" in n for n in names)==7, "The 16-bay inner wall needs seven surviving arches"
    assert sum(n.startswith("Inner south wall | bay ") and "| broken arch limb " in n for n in names)==18, "Nine fractured inner openings must retain paired broken arch limbs"
    assert sum(n.startswith("Inner south wall | spandrel panel bay ") for n in names)>=8, "The inner arcade needs surviving upper masonry panels"
    assert sum(n.startswith("Inner south wall | ") and n.endswith(" shoulder return") for n in names)==2, "The inner wall must connect into both cavea shoulders"
    collapsed_south_rows=max(0,P["cavea_rows"]-30)
    expected_vomitoria_steps=P["cavea_rows"]*4-collapsed_south_rows
    expected_vomitoria_cheeks=P["cavea_rows"]*8-collapsed_south_rows*2
    assert sum("Vomitorium | lane" in n and "| step" in n for n in names)==expected_vomitoria_steps
    assert sum("Vomitorium | lane" in n and "| cheek wall" in n for n in names)==expected_vomitoria_cheeks, "Surviving vomitoria stair flights must have paired cheek walls"
    facade_top=P["facade_levels"][-1]+P["level_heights"][-1]
    assert abs(facade_top-48.5)<.01, "The exterior massing must reach the 48.5 m reference height"
    assert abs(P["cavea_rows"]*P["cavea_row_rise"]-23.04)<.01, "The cavea must retain the revised ring-aligned 23.04 m seating rise"
    praecinctio_returns=[o for o in meshes if o.name.startswith("Praecinctio | gallery ")]
    assert len(praecinctio_returns)==6, "Three praecinctio walks need two returns each around the north radial-vomitorium openings"
    for level in (1,2,3):
        returns=[o for o in praecinctio_returns if o.name.startswith("Praecinctio | gallery %d |"%level)]
        assert len(returns)==2, "Praecinctio %d is missing one side of its radial-vomitorium opening"%level
        assert all(abs(float(o.get("radial_vomitorium_opening_angle_rad",0))-math.pi/2)<1e-6 and
                   abs(float(o.get("radial_vomitorium_opening_half_width_m",0))-2.45)<1e-6
                   for o in returns), "Praecinctio %d opening metadata does not match the passage width"%level
    assert sum("Ambulacrum | level" in n and "| arch" in n for n in names)==P["bays"]*3, "All three inner annular arcades must complete 360 degrees"
    assert sum("Ambulacrum | level" in n and "| spandrel" in n for n in names)==P["bays"]*3, "Every inner annular arch crown must connect into the gallery structure"
    assert sum("Ambulacrum | level" in n and "| pier" in n for n in names)==P["bays"]*3, "All three inner annular galleries need a full 360-degree pier rhythm"
    arcade_piers=[o for o in meshes if o.name.startswith("Ambulacrum | level ") and "| pier " in o.name]
    assert len(arcade_piers)==P["bays"]*3, "Every inner arcade arch needs a full-height supporting pier"
    bearing_floors=[o for o in meshes if o.name.startswith("Ambulacrum | level ") and "visible annular bearing floor" in o.name]
    assert len(bearing_floors)==3, "Each inner arcade level needs a visible annular bearing floor"
    assert all(not o.hide_render for o in bearing_floors), "Ambulacrum bearing floors must be visible in the rendered structure"
    bpy.context.view_layer.update()

    def point_in_polygon_xy(point, polygon):
        x,y=point
        inside=False
        j=len(polygon)-1
        for i,(xi,yi) in enumerate(polygon):
            xj,yj=polygon[j]
            if ((yi>y)!=(yj>y)) and x < (xj-xi)*(y-yi)/(yj-yi+1e-15)+xi:
                inside=not inside
            j=i
        return inside

    def world_xy_polygon(obj, local_points):
        return [(obj.matrix_world @ Vector((x,y,0))).xy for x,y in local_points]

    def mesh_boundary_xy(obj, start, end):
        return [(obj.matrix_world @ obj.data.vertices[i].co).xy for i in range(start,end)]

    def pier_footprint_xy(pier):
        hx=float(pier.get("arch_support_tangential_width_m",0))*.5
        hy=float(pier.get("arch_support_radial_depth_m",0))*.5
        return world_xy_polygon(pier,[(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)])

    for level in (1,2,3):
        floor=next(o for o in bearing_floors if int(o.get("supports_ambulacrum_level",0))==level)
        floor_top=float(floor.get("bearing_floor_top_z_m",-999))
        floor_bottom=floor_top-float(floor.get("bearing_floor_thickness_m",0))
        level_piers=[p for p in arcade_piers if p.name.startswith("Ambulacrum | level %d |"%level)]
        level_arches=[o for o in meshes if o.name.startswith("Ambulacrum | level %d |"%level) and "| bay " in o.name and "| arch" in o.name]
        assert len(level_piers)==P["bays"], "Each visible bearing floor must support every pier at its arcade level"
        assert len(level_arches)==P["bays"], "Each inner arcade level must have one arch per bay"
        stride=len(floor.data.vertices)//4
        inner_loop=mesh_boundary_xy(floor,2*stride,3*stride)
        outer_loop=mesh_boundary_xy(floor,3*stride,4*stride)
        for pier in level_piers:
            base=float(pier.get("pier_base_z_m",999))
            if not (floor_bottom<base<floor_top-.24):
                raise AssertionError(
                    "Inner arcade pier/floor vertical bearing mismatch: level=%d pier=%s "
                    "floor_bottom=%.4fm floor_top=%.4fm pier_base=%.4fm embedment=%.4fm "
                    "required_embedment>=0.24m"
                    %(level,pier.name,floor_bottom,floor_top,base,floor_top-base)
                )
            footprint=pier_footprint_xy(pier)
            assert all(point_in_polygon_xy(p,outer_loop) and not point_in_polygon_xy(p,inner_loop) for p in footprint), "Complete inner arcade pier footprint must lie on the actual annular bearing-floor mesh"
            # The pier's world-space lower face must overlap the floor's top
            # surface vertically; the footprint test above proves plan contact.
            world_bottom=min((pier.matrix_world @ v.co).z for v in pier.data.vertices)
            assert abs(world_bottom-base)<.015
            bay=int(pier.name.rsplit(" ",1)[1])-1
            adjacent=(level_arches[(bay-1)%P["bays"]],level_arches[bay])
            for arch in adjacent:
                arch_bay=int(arch.name.split("| bay ")[1].split("|")[0].strip())-1
                # arch_ring() stores four equal vertex strips:
                # front-intrados, front-extrados, back-intrados,
                # back-extrados. Derive the strip width directly from the
                # mesh so this remains correct for any arch step count.
                strip=len(arch.data.vertices)//4
                assert strip>=2 and len(arch.data.vertices)==4*strip, "Unexpected inner arcade arch vertex layout"
                endpoint=0 if arch_bay==(bay-1)%P["bays"] else strip-1
                spring_points=[]
                spring_z_values=[]
                for depth_layer in (0,1):
                    index=depth_layer*(2*strip)+endpoint
                    co=arch.matrix_world @ arch.data.vertices[index].co
                    spring_points.append((co.x,co.y))
                    spring_z_values.append(co.z)
                # The arch and pier have equal 1.60 m bearing depths, so
                # their springing vertices lie on the shared radial faces.
                # Test in the pier's own frame with a small numerical
                # tolerance; polygon ray-casting classifies boundary points
                # inconsistently as inside/outside.
                inverse_pier=pier.matrix_world.inverted()
                spring_local=[inverse_pier @ Vector((p[0],p[1],z))
                              for p,z in zip(spring_points,spring_z_values)]
                hx=float(pier.get("arch_support_tangential_width_m",0))*.5
                hy=float(pier.get("arch_support_radial_depth_m",0))*.5
                # Diagnostic only: measure the actual springing-face overrun
                # in the pier's local bearing frame. Do not guess a tolerance
                # or modify the generated geometry until the worst bay and
                # direction of the mismatch are known.
                overrun_x=max(0.0,max(abs(p.x)-hx for p in spring_local))
                overrun_y=max(0.0,max(abs(p.y)-hy for p in spring_local))
                if max(overrun_x,overrun_y)>.02:
                    print("TASK53 BEARING MISMATCH level=%d pier=%s arch=%s "
                          "hx=%.4f hy=%.4f local_points=%s overrun_x=%.4f overrun_y=%.4f"%
                          (level,pier.name,arch.name,hx,hy,
                           [(round(p.x,4),round(p.y,4),round(p.z,4)) for p in spring_local],
                           overrun_x,overrun_y))
                assert max(overrun_x,overrun_y)<=.02, (
                    "Actual arch springing face exceeds pier bearing footprint: "
                    "level=%d pier=%s arch=%s overrun_x=%.4fm overrun_y=%.4fm"%
                    (level,pier.name,arch.name,overrun_x,overrun_y))
                arch_spring=min(spring_z_values)
                assert float(pier.get("pier_top_z_m",-999))>arch_spring+.10, "Pier head must overlap the arch springing elevation by at least 0.10 m"
    for pier in arcade_piers:
        # Mesh vertices are stored in object-local coordinates; compare their
        # transformed world-space Z values with the world-space bearing datums.
        z_values=[v.co.z+pier.location.z for v in pier.data.vertices]
        assert abs(min(z_values)-float(pier.get("pier_base_z_m",999)))<.015, "Inner arcade pier foot does not reach its lower bearing datum"
        assert abs(max(z_values)-float(pier.get("pier_top_z_m",-999)))<.015, "Inner arcade pier head does not reach the arch springing"
        assert pier.get("pier_continuous_to_lower_bearing",False), "Inner arcade pier lacks a continuous lower bearing connection"
    assert sum("Ambulacrum | level" in n and "continuous 360-degree wall body" in n for n in names)==3, "Each inner annular gallery needs a substantial continuous 360-degree masonry wall body"
    inner_bearing_walls=[o for o in meshes if o.name.startswith("Ambulacrum | level ") and "continuous 360-degree wall body" in o.name]
    assert len(inner_bearing_walls)==3, "All three inner wall courses must remain present"
    assert all(abs(float(o.get("bearing_overlap_m",999))-.16)<.01 for o in inner_bearing_walls), "Inner wall soffits must clear the tangential arch crowns by 0.16 m"
    assert all(abs(float(o.get("wall_bearing_bottom_z_m",999))-(float(o.get("arch_crown_z_m",0))+.16))<.01 for o in inner_bearing_walls), "Inner wall bottoms must remain above the tangential arch crown"
    assert all(float(o.get("arcade_doorway_head_clearance_m",0))>=.12 for o in inner_bearing_walls), "Annular wall must not intrude into the clear arch doorway"
    assert all(abs(float(o.get("wall_inner_normal_offset_m",999))+.08)<.01 and abs(float(o.get("wall_outer_normal_offset_m",999))-1.52)<.01 for o in inner_bearing_walls), "Inner wall faces must follow the true ellipse normal around the arch bearing line"
    assert all(abs(float(o.get("wall_center_normal_offset_m",999))-.72)<.01 for o in inner_bearing_walls), "Inner wall centreline must share the arch and pier bearing offset"
    inner_wall_crown_raise_checks=[]
    for wall in inner_bearing_walls:
        actual_top=max((wall.matrix_world @ v.co).z for v in wall.data.vertices)
        expected_top=float(wall.get("wall_top_z_m",-999))
        assert abs(actual_top-expected_top)<.015, "Inner annular wall crown does not reach its raised target elevation"
        assert abs(float(wall.get("wall_crown_raise_m",0))-P["inner_ring_wall_crown_raise"])<.001, "Inner ring wall crown raise is inconsistent"
        inner_wall_crown_raise_checks.append(actual_top)
    assert len(inner_wall_crown_raise_checks)==3, "All three inner ring walls must receive the crown raise"
    arcade_spandrels=[o for o in meshes if o.name.startswith("Ambulacrum | level ") and "| spandrel" in o.name]
    assert len(arcade_spandrels)==P["bays"]*3, "Every inner arcade bay needs a crown-to-wall spandrel"
    for panel in arcade_spandrels:
        coords=[v.co for v in panel.data.vertices]
        radial_depth=max(v.y for v in coords)-min(v.y for v in coords)
        # Cube mesh vertices are object-local; compare their transformed
        # world-space elevations with the wall's world-space bearing datum.
        world_z=[(panel.matrix_world @ v.co).z for v in panel.data.vertices]
        vertical_min=min(world_z)
        vertical_max=max(world_z)
        wall_bottom=float(panel.get("wall_bottom_z_m",-999))
        arch_crown=float(panel.get("arch_crown_z_m",-999))
        spandrel_bottom=float(panel.get("spandrel_bottom_z_m",-999))
        assert spandrel_bottom>=arch_crown-.055, "Inner arcade spandrel must not descend into the arch doorway"
        assert abs(float(panel.get("arch_intrusion_below_crown_m",999))-.04)<.015, "Arch crown bearing overlap must remain a minimal 0.04 m"
        assert abs(radial_depth-1.90)<.015, "Inner arcade spandrel must span the full wall depth with visible bearing overlap"
        assert abs(float(panel.get("bearing_depth_m",0))-radial_depth)<.015
        assert radial_depth>=1.60+.20, "Spandrel must overlap the 1.60 m wall body by at least 0.10 m on each face"
        assert vertical_min<wall_bottom<vertical_max, "Spandrel must physically cross the annular wall's lower bearing plane"
        assert abs(vertical_min-float(panel.get("spandrel_bottom_z_m",999)))<.015
        assert abs(vertical_max-float(panel.get("spandrel_top_z_m",-999)))<.015
    # Measure the generated wall vertices against their true ellipse normals.
    # Each wall stores two height layers, each with outer then inner loops.
    for wall in inner_bearing_walls:
        rx=float(wall["bearing_rx_m"]); ry=float(wall["bearing_ry_m"])
        samples=int(wall["bearing_vertex_samples"])
        offsets=[]
        for layer_index in range(4):
            loop_offset=layer_index%2
            for i in range(samples):
                v=wall.data.vertices[layer_index*samples+i].co
                a=2*math.pi*i/samples
                bx,by,_=ellipse_point(rx,ry,a)
                nx,ny=math.cos(a)/rx,math.sin(a)/ry
                nl=math.hypot(nx,ny); nx/=nl; ny/=nl
                offsets.append((v.x-bx)*nx+(v.y-by)*ny)
        assert abs(min(offsets)-(-.08))<.015 and abs(max(offsets)-1.52)<.015, "Generated annular wall vertices do not provide the full 1.6 m normal bearing thickness"
    inner_bearing_arches=[o for o in meshes if o.name.startswith("Ambulacrum | level ") and "| arch" in o.name]
    assert len(inner_bearing_arches)==P["bays"]*3, "All three inner bearing arch rings must be present"
    for arch in inner_bearing_arches:
        cx=float(arch["bearing_center_x_m"]); cy=float(arch["bearing_center_y_m"])
        nx=float(arch["bearing_normal_x"]); ny=float(arch["bearing_normal_y"])
        projections=[(v.co.x-cx)*nx+(v.co.y-cy)*ny for v in arch.data.vertices]
        actual_depth=max(projections)-min(projections)
        assert abs(actual_depth-1.6)<.015, "Generated arch mesh depth does not match the 1.6 m wall bearing thickness"
        span_width=float(arch.get("arch_span_width_m",0))
        bay_spacing=float(arch.get("arch_bay_spacing_m",0))
        clear_gap=float(arch.get("arch_clear_gap_m",999))
        assert span_width>0 and abs((bay_spacing-span_width)-clear_gap)<.015, "Ambulacrum arch width metadata does not match its generated bay spacing"
        assert clear_gap<=.96, "Adjacent ambulacrum arches leave an excessive unsupported gap"
        actual_crown=max((arch.matrix_world @ v.co).z for v in arch.data.vertices)
        assert abs(actual_crown-float(arch["arch_crown_z_m"]))<.015, "Generated arch crown does not reach the recorded wall bearing datum"
    assert sum("Ambulacrum | level" in n and "| radial wall return " in n for n in names)==48, "Each annular wall needs sixteen full-height radial masonry returns tying it to the arcade"
    assert sum("Radial vault | tier" in n and "| arch" in n for n in names)>=int(P["bays"]*2*.55), "Surviving radial vault tiers are incomplete"
    radial_vault_webs=sum("Radial vault | tier" in n and "| web" in n for n in names)
    expected_panels_per_tier=P["bays"]
    expected_radial_vault_webs=expected_panels_per_tier*2
    assert radial_vault_webs==expected_radial_vault_webs, "Every radial-vault bay around the full 360-degree ring needs a closed masonry web"
    # Inspect the generated radial vault meshes at their actual springings.
    # Every intrados end must land on the lower/upper gallery bearing ellipse,
    # and each closed web must span the full radial corridor between those same
    # two gallery datums. These checks measure mesh vertices, not metadata.
    vault_ribs=[o for o in meshes if o.name.startswith("Radial vault | tier ") and o.name.endswith("| arch")]
    vault_webs=[o for o in meshes if o.name.startswith("Radial vault | tier ") and o.name.endswith("| web")]
    surviving_vault_bays=P["bays"]
    assert len(vault_ribs)==surviving_vault_bays*2, "Every radial bay around the complete oval needs one rib in each vault tier"
    assert len(vault_webs)==expected_radial_vault_webs, "Every adjacent radial-rib pair around the complete oval needs one closed web in each vault tier"
    for rib in vault_ribs:
        span=float(rib["radial_span_m"])
        steps=18
        stride=steps+1
        # The rib now continues past both bearing lines. Sample the actual
        # generated intrados at the original bearing coordinates on both
        # depth faces; the extended end caps are deliberately beyond them.
        p0=Vector((float(rib["lower_bearing_x_m"]),float(rib["lower_bearing_y_m"]),0))
        p1=Vector((float(rib["upper_bearing_x_m"]),float(rib["upper_bearing_y_m"]),0))
        chord=(p1-p0).normalized()
        mesh_width=float(rib["radial_mesh_span_m"])
        def arch_sample_at_bearing(u_target,depth_layer):
            phi=math.acos(max(-1.0,min(1.0,u_target/(mesh_width*.5))))
            position=steps*phi/math.pi
            low=int(math.floor(position)); high=min(steps,low+1)
            fraction=position-low
            base=depth_layer*2*stride
            left=rib.matrix_world @ rib.data.vertices[base+low].co
            right=rib.matrix_world @ rib.data.vertices[base+high].co
            return left.lerp(right,fraction)
        upper_samples=[arch_sample_at_bearing(span*.5,layer) for layer in (0,1)]
        lower_samples=[arch_sample_at_bearing(-span*.5,layer) for layer in (0,1)]
        upper_error=max(abs((Vector((point.x,point.y,0))-p1).dot(chord)) for point in upper_samples)
        lower_error=max(abs((Vector((point.x,point.y,0))-p0).dot(chord)) for point in lower_samples)
        assert upper_error<.02, (
            "Radial rib intrados does not cross upper gallery bearing line: %s error %.6f m"
            %(rib.name,upper_error)
        )
        assert lower_error<.02, (
            "Radial rib intrados does not cross lower gallery bearing line: %s error %.6f m"
            %(rib.name,lower_error)
        )
        # Vertical solid overlap is checked independently against each ring arch
        # below; avoid a second interpolated-height assertion on polygonal arcs.
    for web in vault_webs:
        radial_start=float(web["radial_t_start"]); radial_end=float(web["radial_t_end"])
        assert abs(radial_start)<1e-6 and abs(radial_end-1.0)<1e-6, "Vault web must span both annular gallery bearing lines"
    # Exact transformed web-edge-to-rib seam checks follow in Task 58 below;
    # the previous radial projection test assumed pier-boundary panel edges and
    # is no longer valid now that panels correctly terminate on rib centrelines.
    # Task 47: verify both web-shell ends overlap the transformed radial
    # vault bearing course. The three arcade foundation floors are at podium
    # level and are not the bearing surfaces for these elevated radial webs.
    # Both radial tiers meet the rings at one common gallery elevation.
    task47_endpoint_gaps=[]
    task47_endpoint_checks=0
    common_gallery_z=1.8+12*P["inner_ring_gallery_row_rise_m"]+.04
    for web in vault_webs:
        tier=int(web["vault_tier"])
        support_name="Radial vault | tier %d | upper bearing ring"%tier
        support=bpy.data.objects.get(support_name)
        if support is None:
            raise AssertionError("Task 47 upper bearing ring is missing for tier %d"%tier)
        support_z=[(support.matrix_world @ v.co).z for v in support.data.vertices]
        support_range=(min(support_z),max(support_z))
        assert abs(support_range[1]-(common_gallery_z-.34))<.015, (
            "Task 47 bearing ring is not at the shared gallery datum: %s range %.3f..%.3f m"%
            (support_name,support_range[0],support_range[1])
        )
        radial_steps=24
        for radial_idx in (0,radial_steps):
            upper_shell_indices=[a*(radial_steps+1)+radial_idx for a in range(17)]
            world_top=max(
                (web.matrix_world @ web.data.vertices[index].co).z
                for index in upper_shell_indices
            )
            overlap=world_top-support_range[0]
            task47_endpoint_gaps.append(overlap)
            task47_endpoint_checks+=1
            assert .02<=overlap<=.10, (
                "Task 47 web must overlap its transformed radial bearing course "
                "by 0.02–0.10 m: %s endpoint %d overlap %.5f m"%
                (web.name,radial_idx,overlap)
            )
    assert task47_endpoint_checks==len(vault_webs)*2, (
        "Task 47 did not inspect both transformed web ends in every surviving bay")
    task47_bearing_metrics={
        "transformed_web_endpoint_checks":task47_endpoint_checks,
        "web_to_support_vertical_overlap_min_m":min(task47_endpoint_gaps),
        "web_to_support_vertical_overlap_max_m":max(task47_endpoint_gaps),
        "web_to_support_vertical_overlap_mean_m":sum(task47_endpoint_gaps)/len(task47_endpoint_gaps),
        "contact_status":"both web ends overlap the transformed radial bearing course at the shared gallery datum",
    }
    # Task 57/59: validate volumetric overlap, not coincident endpoints.
    # Each radial rib must pass through the complete radial thickness of both
    # adjoining annular arch meshes, with at least 0.10 m beyond each far face.
    task57_direct_junction_gaps=[]
    task57_overlap_depths=[]
    task57_junction_checks=0
    for rib in vault_ribs:
        bay=int(rib.name.split("bay ")[1].split(" ")[0])
        lower_row=int(rib["lower_gallery_row"]); upper_row=int(rib["upper_gallery_row"])
        p0=Vector((float(rib["lower_bearing_x_m"]),float(rib["lower_bearing_y_m"]),0))
        p1=Vector((float(rib["upper_bearing_x_m"]),float(rib["upper_bearing_y_m"]),0))
        axis=(p1-p0).normalized()
        rib_vertices=[rib.matrix_world @ vertex.co for vertex in rib.data.vertices]
        rib_projections=[(point-p0).dot(axis) for point in rib_vertices]
        for row,bearing_point in ((lower_row,p0),(upper_row,p1)):
            level=row//12
            arcade=bpy.data.objects.get("Ambulacrum | level %d | bay %02d | arch"%(level,bay))
            if arcade is None:
                raise AssertionError("Missing ring-wall arch at level %d bay %d"%(level,bay))
            arcade_vertices=[arcade.matrix_world @ vertex.co for vertex in arcade.data.vertices]
            arcade_projections=[(point-bearing_point).dot(axis) for point in arcade_vertices]
            arcade_min=min(arcade_projections); arcade_max=max(arcade_projections)
            if row==lower_row:
                rib_far=min((point-bearing_point).dot(axis) for point in rib_vertices)
                overlap_depth=arcade_min-rib_far
            else:
                rib_far=max((point-bearing_point).dot(axis) for point in rib_vertices)
                overlap_depth=rib_far-arcade_max
            assert overlap_depth>=.10, (
                "Radial rib must pass through ring-arch radial thickness with >=0.10 m far-face overlap: %s / %s measured %.5f m"
                %(rib.name,arcade.name,overlap_depth)
            )
            # Confirm the two generated solids also occupy a common vertical
            # interval at the junction, rather than merely crossing in plan.
            local_rib=[point for point in rib_vertices
                       if abs((point-bearing_point).dot(axis))<=1.05]
            local_arc=[point for point in arcade_vertices
                       if abs((point-bearing_point).dot(axis))<=1.05]
            z_overlap=min(max(p.z for p in local_rib),max(p.z for p in local_arc))-max(
                min(p.z for p in local_rib),min(p.z for p in local_arc))
            side_axis=Vector((-axis.y,axis.x,0))
            rib_side=[(point-bearing_point).dot(side_axis) for point in local_rib]
            arc_side=[(point-bearing_point).dot(side_axis) for point in local_arc]
            side_overlap=min(max(rib_side),max(arc_side))-max(min(rib_side),min(arc_side))
            assert z_overlap>=.10 and side_overlap>=.10, (
                "Radial rib and ring arch must overlap in the local 3D junction volume: "
                "%s / %s vertical %.5f m tangential %.5f m"
                %(rib.name,arcade.name,z_overlap,side_overlap)
            )
            task57_overlap_depths.append(overlap_depth)
            task57_direct_junction_gaps.append(min(z_overlap,side_overlap))
            task57_junction_checks+=1
    assert task57_junction_checks==len(vault_ribs)*2, "Every radial rib must volumetrically overlap both adjacent ring-wall arches"
    task57_junction_metrics={
        "actual_rib_to_ring_arch_junction_checks":task57_junction_checks,
        "radial_rib_past_ring_arch_far_face_min_m":min(task57_overlap_depths),
        "radial_rib_past_ring_arch_far_face_max_m":max(task57_overlap_depths),
        "radial_rib_ring_arch_vertical_overlap_min_m":min(task57_direct_junction_gaps),
        "junction_status":"radial ribs pass through both annular arch thicknesses with measured 3D vertical and far-face overlap",
    }
    # Task 58: every web's two radial edges must coincide with the actual
    # intrados centreline of the neighbouring ribs. The panel is indexed
    # between rib bay i and rib bay i+1, not between ring-pier bay boundaries.
    task58_seam_gaps=[]
    for web in vault_webs:
        tier=int(web["vault_tier"])
        web_bay=int(web.name.split("bay ")[1].split(" ")[0])-1
        # Match the generated 24 radial × 16 angular web grid.
        # Each web edge is at angular index 0 or 16; sample every one of
        # the 25 radial vertices along that edge.
        for angular_idx,rib_bay in ((0,web_bay),(16,(web_bay+1)%P["bays"])):
            rib=bpy.data.objects.get("Radial vault | tier %d | bay %02d | arch"%(tier,rib_bay+1))
            if rib is None:
                raise AssertionError("Missing neighbouring radial rib for web seam: %s"%web.name)
            for radial_idx in range(25):
                t=radial_idx/24
                bearing_span=float(rib["radial_span_m"])
                mesh_span=float(rib["radial_mesh_span_m"])
                bearing_u=-bearing_span*.5+bearing_span*t
                phi=math.acos(max(-1.0,min(1.0,bearing_u/(mesh_span*.5))))
                rib_position=18*phi/math.pi
                rib_low=int(math.floor(rib_position))
                rib_high=min(18,rib_low+1)
                rib_fraction=rib_position-rib_low
                rib_layer=2*19
                def rib_centre_at(index):
                    return ((rib.matrix_world @ rib.data.vertices[index].co)+
                            (rib.matrix_world @ rib.data.vertices[rib_layer+index].co))*.5
                rib_point=rib_centre_at(rib_low).lerp(rib_centre_at(rib_high),rib_fraction)
                web_idx=angular_idx*25+radial_idx
                web_point=web.matrix_world @ web.data.vertices[web_idx].co
                gap=(rib_point-web_point).length
                task58_seam_gaps.append(gap)
                assert gap<.015, "Radial vault web edge does not meet neighbouring rib: %s gap %.5f m"%(web.name,gap)
    task58_seam_metrics={
        "web_to_rib_seam_vertex_checks":len(task58_seam_gaps),
        "web_to_rib_seam_gap_max_m":max(task58_seam_gaps),
        "web_to_rib_seam_status":"all web intrados edges meet adjacent radial ribs in transformed mesh space",
    }
    # Task 63: verify that northern seating is above the actual transformed
    # radial-vault web, not merely above the narrow rib extrados.
    task63_web_seat_clearances=[]
    for web in vault_webs:
        lower_row=int(web["lower_gallery_row"])
        upper_row=int(web["upper_gallery_row"])
        if lower_row>=P["cavea_seat_end_row"]:
            continue
        web_bay=int(web.name.split("bay ")[1].split(" ")[0])-1
        a0=2*math.pi*(web_bay+.5)/P["bays"]
        a1=2*math.pi*(web_bay+1.5)/P["bays"]
        for angular_idx in range(17):
            angle=a0+(a1-a0)*angular_idx/16
            # Omit the radial vomitorium gaps and the north stair opening.
            if (math.sin(angle)<=0.0 or
                min(angle,abs(angle-math.pi/2),math.pi-angle)<.12):
                continue
            for radial_idx in range(25):
                local_t=radial_idx/24
                row=lower_row+(upper_row-lower_row)*local_t
                seat_soffit=north_cavea_seat_soffit_at_row(row)
                # The vault web stores its intrados first and its
                # extrados in the second 17x25 vertex layer. Seating clearance
                # must be measured to the extrados because the haunches bear
                # on that actual outer face.
                web_layer_size=17*25
                web_idx=web_layer_size+angular_idx*25+radial_idx
                web_top_z=(web.matrix_world @ web.data.vertices[web_idx].co).z
                clearance=seat_soffit-web_top_z
                task63_web_seat_clearances.append(clearance)
                # With the cavea now bearing on the ring-wall arch crowns,
                # the fixed radial-vault extrados approaches the seating soffit
                # closely at a few sampled points. Require a real positive gap,
                # not the obsolete 0.12 m clearance from the former raised bowl.
                assert clearance>=.005, (
                    "Northern seating must remain above the fixed radial-vault web "
                    "with at least 0.005 m clearance: %s clearance %.4f m"%
                    (web.name,clearance)
                )
    assert task63_web_seat_clearances, "Task 63 did not sample any northern radial-vault web vertices"
    task64_supports=[o for o in meshes if o.name.startswith("Northern cavea | tier ") and "vault-to-seat masonry haunch" in o.name]
    task64_layer_size=17*25
    task64_lower_overlaps=[]
    task64_upper_overlaps=[]
    for support in task64_supports:
        web_name=str(support["supports_radial_vault_web"])
        web=bpy.data.objects.get(web_name)
        assert web is not None, "Northern seating support lost its source radial-vault web"
        tier=int(support["vault_tier"])
        bay=int(support["bay_number"])-1
        assert math.sin(2*math.pi*(bay+1)/P["bays"])>0, "Vault-to-seat support must not rebuild the southern collapse"
        # The first and second support vertex layers are the actual lower
        # bearing face and seating soffit, respectively.
        for idx in range(task64_layer_size):
            lower=(support.matrix_world @ support.data.vertices[idx].co).z
            web_top=(web.matrix_world @ web.data.vertices[task64_layer_size+idx].co).z
            task64_lower_overlaps.append(web_top-lower)
            upper=(support.matrix_world @ support.data.vertices[task64_layer_size+idx].co).z
            angular_idx=idx//25
            radial_idx=idx%25
            row=int(web["lower_gallery_row"])+(int(web["upper_gallery_row"])-int(web["lower_gallery_row"]))*(radial_idx/24)
            soffit=north_cavea_seat_soffit_at_row(row)
            task64_upper_overlaps.append(upper-soffit)
            assert abs((web_top-lower)-.04)<.015, "Support underside must overlap the actual vault extrados by 0.04 m"
            assert abs((upper-soffit)-.04)<.015, "Support crown must overlap the raised seating soffit by 0.04 m"
    assert len(task64_supports)>=30, "Northern Ring Wall 1–2 seating needs continuous vault-to-seat support panels"
    task64_metrics={
        "support_panels":len(task64_supports),
        "transformed_vault_extrados_vertex_checks":len(task64_lower_overlaps),
        "transformed_seating_soffit_vertex_checks":len(task64_upper_overlaps),
        "vault_extrados_overlap_min_m":min(task64_lower_overlaps),
        "vault_extrados_overlap_max_m":max(task64_lower_overlaps),
        "seating_soffit_overlap_min_m":min(task64_upper_overlaps),
        "seating_soffit_overlap_max_m":max(task64_upper_overlaps),
        "vault_elevation_changed":False,
        "southern_collapse_rebuilt":False,
        "status":"north seating supported by mesh-conforming masonry haunches bearing on fixed radial-vault extrados",
    }
    task63_metrics={
        "north_seating_profile":"7.30 m arch-crown soffit to 16.86 m outer tread top",
        "vault_web_to_seating_clearance_min_m":min(task63_web_seat_clearances),
        "vault_web_to_seating_vertex_checks":len(task63_web_seat_clearances),
        "vault_elevation_changed":False,
        "status":"arch-crown-aligned northern seating remains above the unchanged radial-vault webs",
    }
    # Task 63 above samples every transformed vertex of the actual
    # generated vault-web extrados against the stepped seating soffit. Do not
    # repeat that check with the former simplified circular-arch envelope:
    # its fixed rise no longer represents the double-curved web geometry.
    assert sum("Main entrance" in n and "| monumental arch" in n for n in names)==3, "Three surviving axial monumental entrances must exist"
    assert sum("Main entrance" in n and "| inner passage arch" in n for n in names)==3, "Each surviving monumental entrance must connect to an inner passage arch"
    assert sum("Main entrance" in n and "| tunnel cheek wall" in n for n in names)==6, "Each surviving entrance must have paired tunnel walls"
    assert sum("Main entrance" in n and "| inner threshold" in n for n in names)==3, "Each surviving entrance must have an inner stone threshold"
    assert sum("Main entrance" in n and "| approach step" in n for n in names)==24, "Each surviving entrance must have eight approach steps"
    assert sum("Vomitoria passage" in n and "| vault" in n for n in names)==24, "Only three surviving covered radial vomitoria passages must remain"
    stair_support_walls=sum("Radial stair support |" in n and "| full-height cavea retaining web" in n for n in names)
    stair_support_piers=sum("Radial stair support |" in n and "| integrated gallery cross-head " in n for n in names)
    assert stair_support_walls==6, "Three surviving stair lanes need paired continuous cavea retaining walls"
    assert stair_support_piers==18, "Each paired wall needs three integrated gallery bearing shoulders"
    support_wall_objects=[o for o in meshes if "Radial stair support |" in o.name and "| full-height cavea retaining web" in o.name]
    assert len(support_wall_objects)==6, "All six full-height cavea retaining webs must be present"
    assert all(abs(float(o.get("wall_thickness_m",0))-1.35)<.01 for o in support_wall_objects), "Radial retaining webs must use the revised 1.35 m thickness"
    assert all(abs(float(o.get("profile_height_m",0))-P["cavea_rows"]*P["cavea_row_rise"])<.01 for o in support_wall_objects), "Radial retaining webs must follow the full cavea profile"
    assert all(float(o.get("top_clearance_m",99))<=.05 for o in support_wall_objects), "Retaining web crowns must meet the cavea soffit"
    support_head_objects=[o for o in meshes if "Radial stair support |" in o.name and "| integrated gallery cross-head " in o.name]
    assert len(support_head_objects)==18, "All eighteen gallery cross-head meshes must be present"
    crosshead_web_overlaps=[]
    crosshead_annular_overlaps=[]
    north_crosshead_datum_errors=[]
    north_crosshead_count=0
    for head in support_head_objects:
        row=int(head["gallery_row"])
        t=row/P["cavea_rows"]
        gallery_z=float(head["gallery_z_m"])
        is_north_lane="lane 2 |" in head.name
        expected_lane_lift=P["north_cavea_seat_lift"] if is_north_lane else 0.0
        expected_gallery_z=(1.8+row*P["inner_ring_gallery_row_rise_m"]
                            +.04+expected_lane_lift)
        datum_error=abs(gallery_z-expected_gallery_z)
        north_crosshead_datum_errors.append(datum_error)
        if is_north_lane:
            north_crosshead_count+=1
        assert datum_error<.001, (
            "Gallery cross-head datum must include its lane's seating lift: %s error %.4f m"
            %(head.name,datum_error)
        )
        wall_bottom=gallery_z-.30
        head_top=max(v.co.z for v in head.data.vertices)+head.location.z
        head_bottom=min(v.co.z for v in head.data.vertices)+head.location.z
        annular_overlap=head_top-wall_bottom
        crosshead_annular_overlaps.append(annular_overlap)
        assert annular_overlap>.05, "Gallery cross-head must overlap the annular wall vertically"
        lane=float(head["lane_angle_rad"])
        matching=[w for w in support_wall_objects
                  if abs(float(w["lane_angle_rad"])-lane)<1e-5
                  and (("left" in w.name)==("left" in head.name))]
        assert len(matching)==1, "Each gallery cross-head must match one radial retaining web"
        web=matching[0]
        segments=int(web["profile_segments"])
        seg_idx=round((t-float(web["profile_t_start"]))/float(web["profile_t_span"])*segments)
        seg_idx=max(0,min(segments,seg_idx))
        web_top=max(web.data.vertices[seg_idx*4+1].co.z,
                    web.data.vertices[seg_idx*4+3].co.z)
        web_overlap=min(web_top,head_top)-max(float(web["foundation_z_m"]),head_bottom)
        crosshead_web_overlaps.append(web_overlap)
        assert web_overlap>.05, "Gallery cross-head must overlap its radial retaining web"
        # Find the nearest ellipse point and test the cross-head footprint
        # against the inner wall's 1.6 m normal bearing band.
        rx=float(head["gallery_rx_m"]); ry=float(head["gallery_ry_m"])
        cx,cy=head.location.x,head.location.y
        best=None
        for sample in range(1440):
            angle=2*math.pi*sample/1440
            ex,ey=rx*math.cos(angle),ry*math.sin(angle)
            d2=(cx-ex)**2+(cy-ey)**2
            if best is None or d2<best[0]:
                best=(d2,angle,ex,ey)
        _,angle,ex,ey=best
        nx,ny=math.cos(angle)/rx,math.sin(angle)/ry
        nl=math.hypot(nx,ny); nx/=nl; ny/=nl
        wall_x,wall_y=ex+nx*float(head["bearing_line_offset_m"]),ey+ny*float(head["bearing_line_offset_m"])
        dx,dy=wall_x-cx,wall_y-cy
        local_x=dx*math.cos(lane)+dy*math.sin(lane)
        local_y=dx*(-math.sin(lane))+dy*math.cos(lane)
        assert abs(local_x)<=2.5 and abs(local_y)<=3.0, "Gallery cross-head footprint must overlap the annular wall bearing band in plan"
    assert north_crosshead_count==6, "All six northern gallery cross-heads must use the raised gallery datum"
    assert crosshead_web_overlaps and min(crosshead_web_overlaps)>.05, "Every cross-head must retain measurable vertical engagement with its retaining web"
    assert crosshead_annular_overlaps and min(crosshead_annular_overlaps)>.05, "Every cross-head must retain measurable vertical overlap with its annular wall"
    task88_north_crosshead_metrics={
        "cross_head_count":len(support_head_objects),
        "north_lane_cross_heads":north_crosshead_count,
        "north_gallery_lift_m":P["north_cavea_seat_lift"],
        "gallery_datum_error_max_m":max(north_crosshead_datum_errors),
        "crosshead_to_web_vertical_overlap_min_m":min(crosshead_web_overlaps),
        "crosshead_to_annular_wall_vertical_overlap_min_m":min(crosshead_annular_overlaps),
        "status":"all six northern cross-heads use the raised gallery datum; all eighteen cross-heads retain measured web and annular-wall engagement"
    }
    assert sum("Radial stair support |" in n and "| buttress footing " in n for n in names)==0, "Detached footing blocks must not return"
    assert sum("Radial stair support |" in n and "| buttress capital " in n for n in names)==0, "Detached capital blocks must not return"
    second_arcade_bands=[o for o in meshes if o.name.startswith("Inner outer arcade | level ") and "| surviving north spandrel" in o.name]
    assert len(second_arcade_bands)==4, "Second concentric arcade needs four surviving northern upper wall courses"
    assert all(abs(float(o.get("arcade_rx_m",0))-(P["outer_rx"]-6.0))<.01 and abs(float(o.get("arcade_ry_m",0))-(P["outer_ry"]-6.0))<.01 for o in second_arcade_bands), "Second arcade must align with the expanded outer structural line"
    assert all(abs(float(o.get("inner_façade_clearance_m",0))-6.0)<.01 for o in second_arcade_bands), "Second arcade must retain a narrow 6.0 m nominal inward offset"
    assert all(abs(float(o.get("bearing_overlap_m",0))-.16)<.01 for o in second_arcade_bands), "Inner wall courses must overlap their arch crowns by 0.16 m"
    assert all(abs(float(o.get("wall_bearing_bottom_z_m",999))-(float(o.get("arch_crown_z_m",0))-.16))<.01 for o in second_arcade_bands), "Inner wall must be vertically seated directly above the arches"
    second_arcade_arches=sum("Inner outer arcade | L" in n and "| voussoir arch" in n for n in names)
    assert second_arcade_arches>=int(P["bays"]*3*.40), "Second outer-style arcade must retain its surviving northern arch registers"
    connector_piers=[o for o in meshes if o.name.startswith("Outer connector | ") and " bearing block " in o.name]
    connector_vaults=[o for o in meshes if o.name.startswith("Outer connector | radial vault tier ")]
    connector_webs=[o for o in meshes if o.name.startswith("Outer connector | tier ") and " vaulted web bay " in o.name]
    connector_courses=[o for o in meshes if o.name.startswith("Outer connector | tier ") and (" inner bearing course" in o.name or " outer bearing course" in o.name)]
    assert len(connector_piers)==48, "Northern connector needs compact bearing blocks at both ends of eight bays across three tiers"
    assert len(connector_vaults)==24, "Northern connector needs three radial vault tiers across eight surviving ribs"
    assert len(connector_webs)==0, "Northern connector must keep its vault bays open"
    assert len(connector_courses)==0, "Northern connector must not have continuous annular bands"
    assert all(o.get("connects_ambulacrum_to_second_arcade",False) for o in connector_piers+connector_vaults+connector_webs+connector_courses), "Every connector element must bear on both structural rings"
    radial_returns=[o for o in meshes if o.name.startswith("Ambulacrum |") and "| radial wall return " in o.name]
    assert len(radial_returns)==48, "Each of three annular levels needs sixteen radial wall returns"
    assert all(abs(float(o.get("radial_span_m",0))-1.8)<.01 and o.get("connects_inner_ring_to_arcade_bearing",False) for o in radial_returns), "Short radial buttresses must remain centred on the shared wall-and-arch bearing line"
    for ret in radial_returns:
        row=int(ret.get("gallery_row",0))
        t=row/P["cavea_rows"]
        rx=P["arena_rx"]+3+(P["outer_rx"]-8-(P["arena_rx"]+3))*t
        ry=P["arena_ry"]+3+(P["outer_ry"]-8-(P["arena_ry"]+3))*t
        radial_offset={12:-P["inner_ring_spacing_extra_m"],
                       24:0.0,
                       36:P["inner_ring_spacing_extra_m"]}[row]
        rx+=radial_offset
        ry+=radial_offset
        angle=float(ret.get("bearing_angle_rad",-1))
        assert angle>=0, "Radial return is missing its arcade bearing angle"
        nx,ny=math.cos(angle)/rx,math.sin(angle)/ry
        nl=math.hypot(nx,ny); nx/=nl; ny/=nl
        ex,ey,_=ellipse_point(rx,ry,angle)
        ex+=nx*.72; ey+=ny*.72  # same +0.72 m offset used by the generated buttress
        assert abs(ret.location.x-ex)<.02 and abs(ret.location.y-ey)<.02, "Radial buttress is misplaced: it must share the arch bearing ellipse"
        assert abs(float(ret.get("expected_center_x",999))-ex)<.02 and abs(float(ret.get("expected_center_y",999))-ey)<.02, "Radial buttress metadata does not match the shared arch bearing datum"
        return_top=max((ret.matrix_world @ v.co).z for v in ret.data.vertices)
        assert abs(return_top-float(ret.get("wall_top_z_m",-999)))<.015, "Radial wall return must rise with the extended inner ring wall"
    assert sum("Hypogeum doorway" in n and "| longitudinal arch" in n for n in names)==36
    assert sum("Hypogeum doorway" in n and "| transverse arch" in n for n in names)==40
    assert sum("Hypogeum service niche" in n and "| arch" in n for n in names)==14, "Outer hypogeum corridors need fourteen recessed service niches"
    assert sum(n.startswith("Section |") for n in names)==20, "Far-side section geometry must be complete"
    deck_halves=[o for o in meshes if "Arena removable deck half" in o.name]
    assert len(deck_halves)==2, "Arena must contain both removable deck halves"
    deck_by_name={o.name:o for o in deck_halves}
    retained=deck_by_name.get("Arena removable deck half | retained half")
    opening=deck_by_name.get("Arena removable deck half | section opening")
    assert retained and opening, "Both named arena deck sections must exist"
    assert abs(retained.location.x+P["arena_rx"]/2)<.01 and abs(opening.location.x-P["arena_rx"]/2)<.01, "Arena deck halves must meet at the arena centreline"
    assert not retained.hide_render and opening.hide_render, "Present-day arena should retain one deck half and expose the other half to the hypogeum"
    assert any("Arena perimeter platform" in n for n in names), "Arena perimeter platform missing"
    assert sum(n.startswith("Southern paving | slab") for n in names)==129, "Southern ambulatory paving grid must contain 129 slabs"
    assert sum(n.startswith("Southern paving | raised pillar imprint") for n in names)==44, "Southern ambulatory must show 44 stylised pillar imprints"
    assert sum(n.startswith("Southern paving | flush route marker") for n in names)==8, "Southern ambulatory must show eight flush route markers"
    assert sum(n.startswith("Southern paving | arch number") for n in names)==43, "Southern arch numbers XVIII–LX must be present"
    assert sum(n.startswith("Southern crepidoma |") for n in names)==2, "Double southern crepidoma must be present"
    surviving_arches=sum("voussoir arch" in n for n in names)

    # Task 66: confirm the stepped 1/2/3-storey inner-ring load path.
    stacked_arcades=[o for o in meshes if o.name.startswith("Stacked arcade | ring ")]
    stacked_vaults=[o for o in meshes if o.name.startswith("Stacked radial vault | ring 2-3 |")]
    expected_arcade_stories={(2,2),(3,2),(3,3)}
    actual_arcade_stories={(int(o.get("stacked_ring_level",0)),
                            int(o.get("stacked_story_index",0))) for o in stacked_arcades}
    assert actual_arcade_stories==expected_arcade_stories, "The inner rings must stack as one, two and three arcade stories"
    for ring_level,story_index in sorted(expected_arcade_stories):
        group=[o for o in stacked_arcades
               if int(o.get("stacked_ring_level",0))==ring_level
               and int(o.get("stacked_story_index",0))==story_index]
        source_group=[o for o in meshes if o.name.startswith("Ambulacrum | level %d |"%ring_level)]
        assert len(group)==len(source_group), "A stacked arcade story is missing matching piers, arches, walls, floors or returns"
        offset=(story_index-1)*P["inner_ring_stack_pitch_m"]
        for obj in group:
            source=bpy.data.objects.get(str(obj.get("stacked_source_object","")))
            assert source is not None, "A stacked arcade component has no source mesh"
            assert abs(float(obj.get("stacked_story_offset_m",0))-offset)<.001
            src_min=min((source.matrix_world @ v.co).z for v in source.data.vertices)
            src_max=max((source.matrix_world @ v.co).z for v in source.data.vertices)
            dst_min=min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
            dst_max=max((obj.matrix_world @ v.co).z for v in obj.data.vertices)
            assert abs((dst_min-src_min)-offset)<.015 and abs((dst_max-src_max)-offset)<.015, "Stacked arcade geometry does not match its vertical story offset"
    stacked_vault_sources=[bpy.data.objects.get(str(o.get("stacked_source_object",""))) for o in stacked_vaults]
    upper_arches=[o for o,source in zip(stacked_vaults,stacked_vault_sources)
                  if source is not None and source.name.endswith("| arch")]
    upper_webs=[o for o,source in zip(stacked_vaults,stacked_vault_sources)
                if source is not None and source.name.endswith("| web")]
    assert len(upper_arches)==P["bays"], "The upper Ring 2-to-Ring 3 storey needs a radial arch in every bay"
    assert len(upper_webs)==P["bays"], "The upper Ring 2-to-Ring 3 storey needs a closed radial web in every bay"
    for obj in stacked_vaults:
        source=bpy.data.objects.get(str(obj.get("stacked_source_object","")))
        assert source is not None, "A stacked radial-vault component has no source mesh"
        assert abs(float(obj.get("stacked_story_offset_m",0))-P["inner_ring_stack_pitch_m"])<.001
        src_min=min((source.matrix_world @ v.co).z for v in source.data.vertices)
        src_max=max((source.matrix_world @ v.co).z for v in source.data.vertices)
        dst_min=min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
        dst_max=max((obj.matrix_world @ v.co).z for v in obj.data.vertices)
        assert abs((dst_min-src_min)-P["inner_ring_stack_pitch_m"])<.015
        assert abs((dst_max-src_max)-P["inner_ring_stack_pitch_m"])<.015
    vertical_pier_bearings=[]
    for ring_level,story_index in sorted(expected_arcade_stories):
        lower_wall=(bpy.data.objects.get("Ambulacrum | level %d | continuous 360-degree wall body"%ring_level)
                    if story_index==2 else
                    bpy.data.objects.get("Stacked arcade | ring %d | story %d | continuous 360-degree wall body"%(ring_level,story_index-1)))
        assert lower_wall is not None, "Stacked arcade story has no lower annular bearing wall"
        lower_min=min((lower_wall.matrix_world @ v.co).z for v in lower_wall.data.vertices)
        lower_max=max((lower_wall.matrix_world @ v.co).z for v in lower_wall.data.vertices)
        piers=[o for o in stacked_arcades
               if int(o.get("stacked_ring_level",0))==ring_level
               and int(o.get("stacked_story_index",0))==story_index
               and "| pier " in o.name]
        assert len(piers)==P["bays"], "Every upper arcade story needs a full ring of load-bearing piers"
        for pier in piers:
            pmin=min((pier.matrix_world @ v.co).z for v in pier.data.vertices)
            pmax=max((pier.matrix_world @ v.co).z for v in pier.data.vertices)
            overlap=min(pmax,lower_max)-max(pmin,lower_min)
            assert .10<overlap<.50, "Upper arcade pier must seat shallowly on the wall crown, not penetrate halfway through the lower story"
            assert abs(pmin-lower_max)<.40, "Upper arcade pier base must meet the lower wall crown as a bearing joint"
            vertical_pier_bearings.append(overlap)
        upper_arches_for_story=[o for o in stacked_arcades
                                if int(o.get("stacked_ring_level",0))==ring_level
                                and int(o.get("stacked_story_index",0))==story_index
                                and "| arch" in o.name]
        assert len(upper_arches_for_story)==P["bays"], "Upper arcade story is missing arch openings"
        for arch in upper_arches_for_story:
            # The complete upper arch spring line must begin above the lower
            # wall crown, leaving the lower story's crown out of its doorway.
            arch_min=min((arch.matrix_world @ v.co).z for v in arch.data.vertices)
            assert arch_min>lower_max+2.0, "Lower ring-wall crown intrudes into the upper arcade arch opening"
    # The first storey of all three rings must start at the same podium datum.
    base_floor_tops={}
    for ring_level in (1,2,3):
        floor=bpy.data.objects.get("Ambulacrum | level %d | visible annular bearing floor"%ring_level)
        assert floor is not None, "A ground-up ring is missing its lowest bearing floor"
        top=max((floor.matrix_world @ v.co).z for v in floor.data.vertices)
        base_floor_tops[ring_level]=top
    assert max(base_floor_tops.values())-min(base_floor_tops.values())<.015, "The three inner rings do not share one ground-up base datum"
    assert abs(base_floor_tops[1]-1.84)<.03, "The common lowest bearing datum is not at the Ring 1 podium course"
    radial_platforms=[o for o in meshes if o.name.startswith("Inner radial bearing platform |")]
    assert len(radial_platforms)==3, "The two lower ring gaps and upper Ring 2-3 gap each need a flat bearing landing"
    platform_story_pairs={(str(o.get("connects_ring_pair","")),int(o.get("story_index",0))) for o in radial_platforms}
    assert platform_story_pairs=={("1-2",1),("2-3",1),("2-3",2)}, "Radial bearing platforms do not cover the three required doorway connections"
    platform_top_checks=[]
    for platform in radial_platforms:
        world=[(platform.matrix_world @ v.co).z for v in platform.data.vertices]
        expected=1.84+(int(platform["story_index"])-1)*P["inner_ring_stack_pitch_m"]
        assert abs(max(world)-expected)<.015, "Radial bearing platform is not at its arcade story floor datum"
        assert float(platform.get("radial_clear_span_x_m",0))>=1.0, "Radial bearing platform has insufficient radial span"
        platform_top_checks.append(max(world))
    task74_metrics={
        "flat_radial_bearing_platforms":len(radial_platforms),
        "platform_story_pairs":sorted("%s/story-%d"%pair for pair in platform_story_pairs),
        "platform_top_z_m":platform_top_checks,
        "radial_spacing_extra_per_gap_m":P["inner_ring_spacing_extra_m"],
        "arcade_doorway_head_clearance_min_m":min(float(o.get("arcade_doorway_head_clearance_m",0)) for o in inner_bearing_walls),
        "status":"flat landing floors bridge each ring pair at the corresponding story datum; wall soffits remain above arcade arch crowns"
    }
    task66_metrics={
        "ring_story_counts":{"ring_1":1,"ring_2":2,"ring_3":3},
        "ground_up_base_floor_top_z_m":base_floor_tops,
        "ground_up_base_datum_spread_m":max(base_floor_tops.values())-min(base_floor_tops.values()),
        "normalization_row_interval_m":P["inner_ring_story_height"],
        "stack_pitch_m":P["inner_ring_stack_pitch_m"],
        "additional_arcade_components":len(stacked_arcades),
        "upper_radial_vault_arches":len(upper_arches),
        "upper_radial_vault_webs":len(upper_webs),
        "upper_pier_to_lower_wall_checks":len(vertical_pier_bearings),
        "minimum_pier_to_wall_overlap_m":min(vertical_pier_bearings),
        "inner_wall_crown_raise_m":P["inner_ring_wall_crown_raise"],
        "status":"Ring 1 one storey, Ring 2 two stacked storeys and Ring 3 three stacked storeys; upper Ring 2-to-Ring 3 radial vault course added; original vault base geometry retained"
    }

    cavea_full_run_x=(P["outer_rx"]-8)-(P["arena_rx"]+3)
    cavea_full_run_y=(P["outer_ry"]-8)-(P["arena_ry"]+3)
    active_seat_rows=P["cavea_seat_end_row"]-P["cavea_seat_start_row"]
    cavea_run_x=cavea_full_run_x*P["cavea_seat_radial_span_rows"]/P["cavea_rows"]
    cavea_run_y=cavea_full_run_y*P["cavea_seat_radial_span_rows"]/P["cavea_rows"]
    cavea_rise=north_cavea_seat_top_z(P["cavea_seat_end_row"]-1)-north_cavea_seat_top_z(P["cavea_seat_start_row"])
    # Select actual tread fragments by their explicit metadata rather
    # than parsing names: riser names use the phrase " riser " (not
    # "| riser "), and both object families share the same row prefix.
    cavea_treads=[o for o in meshes if o.name.startswith("Cavea | row ")
                  and o.get("cavea_row_index") is not None
                  and " riser " not in o.name]
    cavea_risers=[o for o in meshes if o.name.startswith("Cavea | row ")
                  and o.get("cavea_row_index") is not None
                  and " riser " in o.name]
    assert len(cavea_risers)>=active_seat_rows*2, "Active seating rows need matching masonry risers"
    assert len(cavea_treads)>=active_seat_rows*2, "Active seating rows need tread fragments across the full seating band"
    tread_run_x_checks=[]
    tread_run_y_checks=[]
    tread_boundary_errors=[]
    for tread in cavea_treads:
        row=int(tread["cavea_row_index"])
        inner_rx=float(tread["cavea_inner_rx_m"])
        inner_ry=float(tread["cavea_inner_ry_m"])
        outer_rx=float(tread["cavea_outer_rx_m"])
        outer_ry=float(tread["cavea_outer_ry_m"])
        seat_index=row-P["cavea_seat_start_row"]
        seat_span=P["cavea_seat_radial_span_rows"]/P["cavea_rows"]
        seat_t0=P["cavea_seat_start_row"]/P["cavea_rows"]+seat_span*seat_index/active_seat_rows
        seat_t1=P["cavea_seat_start_row"]/P["cavea_rows"]+seat_span*(seat_index+1)/active_seat_rows
        expected_inner_rx=(P["arena_rx"]+3)+(cavea_full_run_x*seat_t0)
        expected_outer_rx=(P["arena_rx"]+3)+(cavea_full_run_x*seat_t1)
        expected_inner_ry=(P["arena_ry"]+3)+(cavea_full_run_y*seat_t0)
        expected_outer_ry=(P["arena_ry"]+3)+(cavea_full_run_y*seat_t1)
        boundary_error=max(abs(inner_rx-expected_inner_rx),abs(outer_rx-expected_outer_rx),
                           abs(inner_ry-expected_inner_ry),abs(outer_ry-expected_outer_ry))
        tread_boundary_errors.append(boundary_error)
        tread_run_x_checks.append(outer_rx-inner_rx)
        tread_run_y_checks.append(outer_ry-inner_ry)
        assert boundary_error<.001, "Cavea tread does not terminate at its next-row ellipse boundary"
        expected_tread_run_x=cavea_run_x/active_seat_rows
        expected_tread_run_y=cavea_run_y/active_seat_rows
        assert abs((outer_rx-inner_rx)-expected_tread_run_x)<.001 and abs((outer_ry-inner_ry)-expected_tread_run_y)<.001, (
            "Cavea tread radial depth must match the doubled-step pitch"
        )
    assert {int(o["cavea_row_index"]) for o in cavea_treads}==set(range(P["cavea_seat_start_row"],P["cavea_seat_end_row"])), "Cavea tread geometry must cover every active seating row"
    effective_seat_run=cavea_run_x*(active_seat_rows-1)/active_seat_rows
    cavea_slope_deg=math.degrees(math.atan(cavea_rise/effective_seat_run))
    # Keep Ring Wall 1 and the stacked Ring Wall 2 crown at their structural
    # bearing elevations. The reference-led 37-degree cavea profile ends
    # lower, leaving a larger clearance beneath the Ring Wall 2 crown.
    first_soffit=north_cavea_seat_top_z(P["cavea_seat_start_row"])-.26
    last_top=north_cavea_seat_top_z(P["cavea_seat_end_row"]-1)
    ring_arch_bearing_errors={
        "ring_1_arch_crown_clearance_m":round(first_soffit-P["north_cavea_arch_crown_z_m"],3),
        "ring_2_wall_head_clearance_m":round(P["ring_wall_2_head_z_m"]-last_top,3),
    }
    assert abs(first_soffit-P["north_cavea_seat_start_soffit_z_m"])<.001
    ring_1_arch_clearance=first_soffit-P["north_cavea_arch_crown_z_m"]
    ring_2_head_clearance=P["ring_wall_2_head_z_m"]-last_top
    assert abs(ring_1_arch_clearance-0.45)<.001, "Seating soffit must retain 0.45 m clearance above Ring Wall 1 arch crown"
    assert abs(ring_2_head_clearance-P["north_cavea_wall_head_gap_m"])<.001, "Final seating tread must retain configured clearance below Ring Wall 2 head"
    expected_last_top=(
        P["north_cavea_seat_start_soffit_z_m"]+.26
        +(P["north_cavea_seat_end_top_z_m"]-
          (P["north_cavea_seat_start_soffit_z_m"]+.26))
        *P["cavea_seat_height_multiplier"]
    )
    assert abs(last_top-expected_last_top)<.001, "Reference-led seating profile endpoint must match its configured elevation"
    assert abs(cavea_run_x-cavea_run_y)<.001, "Expanded cavea must retain a consistent radial run on both ellipse axes"
    assert abs(cavea_run_x-11.25)<.001, "Task 90 active seating radial run must be 11.25 m"
    north_seat_slope_deg=math.degrees(math.atan(
        (north_cavea_seat_top_z(P["cavea_seat_end_row"]-1)-
         north_cavea_seat_top_z(P["cavea_seat_start_row"]))/
        (cavea_run_x*(P["cavea_seat_end_row"]-P["cavea_seat_start_row"]-1)/
         (P["cavea_seat_end_row"]-P["cavea_seat_start_row"]))))
    # Each course remains a level tread with a discrete vertical riser.
    assert abs(north_seat_slope_deg-37.0)<0.15, "Cavea seating rake must match the approximately 37-degree Colosseum reference"
    task90_expanded_seating_footprint={
        "outer_ellipse_rx_m":P["outer_rx"],
        "outer_ellipse_ry_m":P["outer_ry"],
        "radial_expansion_m":5.0,
        "global_radial_profile_rows":P["cavea_rows"],
        "active_seating_start_row_index":P["cavea_seat_start_row"],
        "active_seating_end_row_index_exclusive":P["cavea_seat_end_row"],
        "active_seating_rows":active_seat_rows,
        "seat_steps_doubled":active_seat_rows==2*P["cavea_seat_radial_span_rows"],
        "seat_radial_tread_depth_x_m":round(cavea_run_x/active_seat_rows,3),
        "cavea_total_rise_m":round(cavea_rise,3),
        "full_cavea_radial_run_x_m":round(cavea_full_run_x,3),
        "full_cavea_radial_run_y_m":round(cavea_full_run_y,3),
        "active_seating_radial_run_x_m":round(cavea_run_x,3),
        "active_seating_radial_run_y_m":round(cavea_run_y,3),
        "tread_run_per_row_m":round(cavea_run_x/active_seat_rows,4),
        "nominal_seating_slope_deg":round(cavea_slope_deg,3),
        "ring_arch_crown_bearing_error_m":ring_arch_bearing_errors,
        "seat_height_multiplier":P["cavea_seat_height_multiplier"],
        "north_and_south_seating_share_profile":True,
        "north_seat_lift_m":"row-dependent; 0.45 m above Ring Wall 1 arch crown and 1.08 m below the unchanged Ring Wall 2 crown",
        "actual_tread_fragment_count":len(cavea_treads),
        "unique_seating_rows_validated":len({int(o["cavea_row_index"]) for o in cavea_treads}),
        "tread_radial_run_x_min_m":round(min(tread_run_x_checks),4),
        "tread_radial_run_x_max_m":round(max(tread_run_x_checks),4),
        "tread_radial_run_y_min_m":round(min(tread_run_y_checks),4),
        "tread_radial_run_y_max_m":round(max(tread_run_y_checks),4),
        "maximum_tread_boundary_error_m":round(max(tread_boundary_errors),6),
        "adjacent_row_tread_overlap_m":0.0,
        "second_arcade_ellipse_rx_m":P["outer_rx"]-6.0,
        "second_arcade_ellipse_ry_m":P["outer_ry"]-6.0,
        "status":"reference-led approximately 37-degree seating rake; 24 rows and 11.25 m radial footprint preserved; Ring Wall 1 and structurally stacked Ring Wall 2 crown retained unchanged, with 0.45 m lower and 1.08 m upper clearance"
    }

    return {"task47_transformed_bearing_interface":task47_bearing_metrics,
            "task57_three_ring_arch_junction":task57_junction_metrics,
            "task58_web_to_rib_seams":task58_seam_metrics,
            "task63_north_seating_clearance":task63_metrics,
            "task64_north_vault_seating_support":task64_metrics,
            "task66_stepped_inner_ring_story_stack":task66_metrics,
            "task88_north_gallery_crosshead_bearing":task88_north_crosshead_metrics,
             "task90_expanded_seating_footprint":task90_expanded_seating_footprint,
            "task74_inner_ring_doorway_bearings":task74_metrics,
            "task65_inner_ring_wall_crowns":{
                "crown_raise_m":P["inner_ring_wall_crown_raise"],
                "raised_full_circumference_walls":len(inner_bearing_walls),
                "radial_wall_returns_extended":len(radial_returns),
                "vault_arches_or_webs_changed":False,
                "status":"all three inner ring wall crowns and radial returns raised equally around north and south arcs; vault geometry unchanged"},
            "task51_floor_stair_measurements":"task51-floor-stair-measurements.json",
            "task51_lane2_stair_minus_passage_datum_min_m":task51_metrics["stair_minus_passage_datum_min_m"],
            "task51_lane2_stair_minus_passage_datum_max_m":task51_metrics["stair_minus_passage_datum_max_m"],
            "task51_lane2_stair_minus_passage_datum_mean_m":task51_metrics["stair_minus_passage_datum_mean_m"],
            "task51_lane2_actual_stair_to_intrados_clearance_min_m":task51_metrics["actual_stair_to_intrados_clearance_min_m"],
            "task51_lane2_actual_stair_to_intrados_clearance_max_m":task51_metrics["actual_stair_to_intrados_clearance_max_m"],
            "task51_gallery12_gallery_minus_passage_datum_m":task51_metrics["gallery_rows"]["12"]["gallery_minus_passage_datum_m"],
            "task51_gallery24_gallery_minus_passage_datum_m":task51_metrics["gallery_rows"]["24"]["gallery_minus_passage_datum_m"],
            "task51_gallery36_gallery_minus_passage_datum_m":task51_metrics["gallery_rows"]["36"]["gallery_minus_passage_datum_m"],
            "mesh_objects":len(meshes),"stone_material_variants":sum(len(v) for v in STONE_VARIANTS.values()),"facade_bays":P["bays"],
            "facade_levels":4,"surviving_facade_arches":surviving_arches,
            "fractured_southern_stump_crowns":sum("| fractured stump crown " in n for n in names),
            "southern_buttress_end_face_bricks":sum("buttress | west end brick course" in n or "buttress | east end brick course" in n for n in names),
            "southern_collapse_fallen_masonry":sum("Southern collapse | fallen masonry" in n for n in names),
            "ruin_profile":"stepped multi-storey southern collapse with nested surviving pier fragments; 2026 paving, lost-pier imprints, numbered arches and restored crepidoma",
            "cavea_rows":P["cavea_rows"],"cavea_seating_rows":P["cavea_seat_end_row"]-P["cavea_seat_start_row"],"cavea_masonry_risers":sum("Cavea | row" in n and " riser " in n for n in names),"vomitoria_steps":sum("Vomitorium | lane" in n and "| step" in n for n in names),
            "praecinctiones":3,
            "surviving_ambulacrum_arches":sum("Ambulacrum | level" in n and "| arch" in n for n in names),
            "ambulacrum_spandrels":sum("Ambulacrum | level" in n and "| spandrel" in n for n in names),
            "surviving_radial_vault_arches":sum("Radial vault | tier" in n and "| arch" in n for n in names),
            "radial_vault_web_panels":radial_vault_webs,
            "radial_vault_ring_junctions":task57_junction_metrics["actual_rib_to_ring_arch_junction_checks"],
            "direct_radial_rib_to_ring_arch_junction_checks":task57_junction_metrics["actual_rib_to_ring_arch_junction_checks"],
            "hypogeum":"connected service corridors, chambers, 14 recessed wall niches, 8 detailed lift hoists with cross-braced timber frames and slatted cages",
            "hypogeum_service_niches":sum("Hypogeum service niche" in n and "| arch" in n for n in names),
            "hoist_frame_braces":32,"hoist_cage_floor_slats":40,
            "hoist_ropes":16,"handwheels":8,"handwheel_spokes":64,
            "entrance_portals":3,"entrance_passage_walls":6,
            "entrance_inner_arches":3,"entrance_thresholds":3,
            "entrance_approach_steps":24,
            "vomitoria_cheek_walls":sum("Vomitorium | lane" in n and "| cheek wall" in n for n in names),
            "vomitoria_passage_vaults":sum("Vomitoria passage" in n and "| vault" in n for n in names),
            "radial_stair_support_continuous_walls":stair_support_walls,
            "radial_stair_support_gallery_buttresses":stair_support_piers,"hypogeum_doorway_arches":76,
            "section_half_rings":20,"southern_paving_slabs":129,"pillar_imprints":44,"flush_route_markers":8,"southern_arch_numbers":"XVIII–LX","southern_crepidoma_steps":2,
            "units":"metres","status":"procedural geometry checks passed; dimensions are reconstruction parameters"}

def export_optimized_browser_glb(path):
    """Create a browser-only, material-batched copy of the scene.

    The editable .blend keeps every architectural object separate. For the
    GLB, temporary object copies are joined by identical material-slot layout
    to reduce thousands of tiny draw calls to a small set of material batches.
    Source mesh datablocks and the authored scene are never modified.
    """
    scene=bpy.context.scene
    batch_collection=bpy.data.collections.new("__GLB_EXPORT_BATCHES__")
    scene.collection.children.link(batch_collection)
    groups={}
    source_count=0
    source_objects=list(scene.objects)
    try:
        for obj in source_objects:
            if obj.type!="MESH" or obj.name.startswith("Section |") or obj.name=="Site ground":
                continue
            source_count+=1
            material_key=tuple(
                mat.as_pointer() if mat else 0
                for mat in obj.data.materials
            )
            copy_obj=obj.copy()
            # Share the original mesh datablock: joining temporary objects
            # creates a new combined mesh and leaves the authored source intact.
            copy_obj.data=obj.data
            copy_obj.parent=None
            copy_obj.matrix_world=obj.matrix_world.copy()
            copy_obj.hide_viewport=False
            copy_obj.hide_render=False
            copy_obj.hide_set(False)
            batch_collection.objects.link(copy_obj)
            groups.setdefault(material_key,[]).append(copy_obj)

        batch_objects=[]
        for batch_index,group in enumerate(groups.values(),start=1):
            bpy.ops.object.select_all(action="DESELECT")
            for obj in group:
                obj.select_set(True)
            active=group[0]
            bpy.context.view_layer.objects.active=active
            if len(group)>1:
                bpy.ops.object.join()
            active.name="GLB material batch %02d" % batch_index
            batch_objects.append(active)

        bpy.ops.object.select_all(action="DESELECT")
        for obj in batch_objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active=batch_objects[0] if batch_objects else None
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            export_format="GLB",
            export_cameras=False,
            export_lights=False,
            use_selection=True,
        )
        bpy.ops.object.select_all(action="DESELECT")
        return {
            "source_mesh_objects":source_count,
            "export_mesh_objects":len(batch_objects),
            "material_batches":len(groups),
        }
    finally:
        # Remove only the temporary export objects/meshes. Original objects
        # still own their shared mesh datablocks.
        for obj in list(batch_collection.objects):
            mesh=obj.data if obj.type=="MESH" else None
            bpy.data.objects.remove(obj,do_unlink=True)
            if mesh and mesh.users==0:
                bpy.data.meshes.remove(mesh)
        bpy.data.collections.remove(batch_collection)
        bpy.ops.object.select_all(action="DESELECT")


def main():
    progress("Clearing previous scene")
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    stages = [
        ("site ground", build_ground),
        ("foundation", build_foundation),
        ("four-level exterior facade", build_facade),
        ("second inner outer-style arcade", build_inner_outer_arcade),
        ("southern shoulder returns", build_southern_shoulder_returns),
        ("monumental entrances", build_main_entrances),
        ("cavea seating", build_cavea),
        ("cavea collapse edge", build_cavea_collapse_edge),
        ("broken southern inner wall", build_southern_inner_wall),
        ("present-day ruin debris", build_present_day_ruins),
        ("southern buttresses", build_southern_buttresses),
        ("vomitoria passages", build_vomitoria_passages),
        ("radial stair support walls", build_radial_stair_support_walls),
        ("ambulacrum arcades", build_ambulacrum_arcades),
        ("radial vaults", build_radial_vaults),
        ("lower inner rings to common ground-up datum", normalize_inner_ring_bases_to_common_datum),
        ("stacked inner ring arcade and vault stories", build_stacked_inner_ring_stories),
        ("flat radial bearing platforms between inner ring doorways", build_inner_ring_radial_bearing_platforms),
        ("northern vault-to-seating masonry supports", build_northern_vault_seating_supports),
        ("arena and hypogeum", build_arena_and_hypogeum),
    ]
    for label, builder in stages:
        run_stage(label, builder)
    progress("START geometry validation")
    validation_started = time.perf_counter()
    report=validate()
    progress("DONE geometry validation (%.1fs)" % (time.perf_counter()-validation_started))
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    preview_percentage = int(os.environ.get("COLOSSEUM_PREVIEW_RESOLUTION", "50"))
    if not 10 <= preview_percentage <= 100:
        raise ValueError("COLOSSEUM_PREVIEW_RESOLUTION must be between 10 and 100")
    scene.render.resolution_percentage = preview_percentage if RENDER_QUALITY == "preview" else 70
    preview_samples = 64
    if RENDER_QUALITY == "preview":
        preview_samples = int(os.environ.get("COLOSSEUM_PREVIEW_SAMPLES", "6"))
        if not 6 <= preview_samples <= 64:
            raise ValueError("COLOSSEUM_PREVIEW_SAMPLES must be between 6 and 64")
        scene.eevee.taa_render_samples = preview_samples
        progress("EEVEE preview render samples: %d" % preview_samples)
    scene.world.use_nodes=True
    world_nodes=scene.world.node_tree.nodes
    world_links=scene.world.node_tree.links
    world_bg=world_nodes.get("Background")
    # A real Nishita sky gives the outdoor plates a daylight gradient instead
    # of the flat blue-grey world colour. Keep the sun disk disabled: the
    # separate Sun light below provides directional shadows consistently.
    sky=world_nodes.new("ShaderNodeTexSky")
    # Blender 5.3 exposes the Hosek/Wilkie and Preetham sky models (not
    # Nishita). Use the physically based Hosek/Wilkie model and set its
    # supported inputs explicitly for a clear mid-day atmosphere.
    sky.sky_type="HOSEK_WILKIE"
    # Keep the node at Blender 5.3 defaults; socket availability varies by sky model.
    sky.location=(-420,80)
    world_bg.location=(-160,80)
    world_links.new(sky.outputs["Color"],world_bg.inputs["Color"])
    world_bg.inputs["Strength"].default_value=.28
    scene.render.film_transparent=False
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    scene.view_settings.exposure=1.0
    scene.view_settings.gamma=1.0
    bpy.ops.object.light_add(type="AREA",location=(25,-75,125))
    key=bpy.context.object; key.data.energy=24000; key.data.shape="DISK"; key.data.size=82; key.data.color=(1.0,.88,.73)
    aim(key,(0,0,12))
    bpy.ops.object.light_add(type="AREA",location=(-90,35,75))
    fill=bpy.context.object; fill.data.energy=14500; fill.data.size=110; fill.data.color=(1.0,.93,.82); aim(fill,(0,0,8))
    bpy.ops.object.light_add(type="SUN",location=(0,0,100))
    sun=bpy.context.object; sun.data.energy=1.35; sun.data.angle=math.radians(18); sun.data.color=(1.0,.88,.70)
    sun.rotation_euler=(math.radians(28),math.radians(-24),math.radians(-32))
    # Preserve the one-sided arena opening in exterior renders. The cutaway
    # pass below hides the remaining deck half to expose the full hypogeum.    # Dedicated southern elevation is a review plate for the archaeological ruin profile.
    # Dedicated south-facing elevation makes the missing ambulatory rings,
    # surviving end buttresses and reconstructed forecourt legible at a glance.
    south_cam=setup_camera("Presentation | southern ruin elevation",
                 (0,-315,68),(0,-12,14),205,OUT/"colosseum-south.png")
    # Face the missing southern arc directly so both historic buttresses,
    # the irregular surviving piers, and the broken arch limbs are visible
    # together in the principal review image.
    south_cam.data.type="PERSP"
    south_cam.data.lens=55
    render_plate()

    exterior_cam=setup_camera("Presentation | exterior ruin profile",
                               (-205,245,38),(-5,10,15),195,
                               OUT/"colosseum-exterior.png")
    exterior_cam.data.type="PERSP"
    exterior_cam.data.lens=58
    render_plate()

    # Hero plate: prioritise the monumental surviving exterior shell.
    # The previous south-west camera looked over the collapsed half into the
    # arena, making the model read as a stadium bowl. From the north-west,
    # the multi-storey arcade becomes the dominant silhouette while the
    # broken western shoulder and a portion of the exposed interior remain legible.
    # Approach from the collapsed southern flank so the open footprint
    # and surviving northern shell read together in the hero composition.
    hero_cam=setup_camera("Presentation | three-quarter Colosseum ruin",
                           (-225,-265,58),(-3,-7,15),205,
                           OUT/"colosseum-three-quarter.png")
    hero_cam.data.type="PERSP"
    hero_cam.data.lens=58
    render_plate()

    # Look north through the missing southern façade to inspect the second
    # structural wall, its broken arches, the cavea and the open arena together.
    interior_cam=setup_camera(
        "Presentation | southern interior wall",
        (0,-166,48),(0,-58,11),148,
        OUT/"colosseum-interior-wall.png")
    interior_cam.data.type="PERSP"
    interior_cam.data.lens=52
    render_plate()

    # True orthographic plan view: inspect the complete concentric wall and
    # arch-bearing lines without perspective distortion or seating occlusion.
    top_cam=setup_camera(
        "Presentation | true top plan",
        (0,0,230),(0,0,0),230,
        OUT/"colosseum-top.png")
    top_cam.data.type="ORTHO"
    top_cam.data.ortho_scale=230

    # Structural top-plan review: remove the cavea, gallery decks and solid
    # annular bearing courses that visually cover the radial-vault junctions.
    # Keep the actual tangential arcade arches and every generated radial rib
    # and web, so Ring 1 -> Ring 2 -> Ring 3 continuity can be judged directly
    # from above rather than inferred from hidden mesh intersections.
    radial_plan_visibility=[]
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        radial_plan_visibility.append((ob,ob.hide_render))
        name=ob.name
        ring_arch=(
            name.startswith(("Ambulacrum | level 1 | bay ",
                             "Ambulacrum | level 2 | bay ",
                             "Ambulacrum | level 3 | bay "))
            and "| arch" in name
        )
        radial_vault=(
            name.startswith(("Radial vault | tier 1 |",
                             "Radial vault | tier 2 |"))
            and ("| arch" in name or "| web" in name)
        )
        ob.hide_render=not (ring_arch or radial_vault)
    render_plate()
    for ob,was_hidden in radial_plan_visibility:
        ob.hide_render=was_hidden

    # Dedicated structural plate: isolate the three paired radial stair lanes,
    # their six full-height masonry walls and all gallery bearing assemblies.
    # Keeping the annular galleries and radial vault webs provides scale while
    # hiding seating, facade and passage clutter that previously obscured them.
    stair_support_visibility=[]
    for ob in scene.objects:
        if ob.type=="MESH":
            stair_support_visibility.append((ob,ob.hide_render))
            # Keep continuous gallery wall bodies and gallery decks as visible anchors.
            # Hide arcade ornament that would obscure the six radial walls and their intersections.
            name=ob.name
            keep=(
                name.startswith("Radial stair support |")
                or "continuous 360-degree wall body" in name
                or name.startswith("Praecinctio | gallery")
                or ("Radial vault |" in name and "| web " in name)
            )
            ob.hide_render=not keep
    stair_cam=setup_camera(
        "Presentation | radial stair support walls",
        (-168,-192,142),
        (0,0,12),
        235,
        OUT/"colosseum-stair-supports.png",
    )
    stair_cam.data.type="PERSP"
    stair_cam.data.lens=42
    render_plate()
    for ob,was_hidden in stair_support_visibility:
        ob.hide_render=was_hidden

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
        # Remove the seating and vomitoria stair runs in this dedicated
        # structural plate. They sit directly above the radial vaults and
        # conceal the masonry webs that this view is intended to explain.
        if name.startswith("Cavea | row") or name.startswith("Vomitorium | lane"):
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
    setup_camera("Presentation | sectional cutaway",(130,-225,70),(0,-1,12),205,OUT/"colosseum-cutaway.png")
    render_plate()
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
    render_plate()
    for ob,was_hidden in hypogeum_visibility:
        ob.hide_render=was_hidden

    # Isolated plan diagnostic: remove seating, arena, façade and radial vaults
    # so the three ambulacrum rings, their arches, piers and wall bodies can be
    # compared without unrelated geometry obscuring their shared ellipse lines.
    bearing_visibility=[]
    for ob in scene.objects:
        if ob.type=="MESH":
            bearing_visibility.append((ob,ob.hide_render))
            ob.hide_render=not ob.name.startswith("Ambulacrum |")
    bearing_cam=setup_camera(
        "Presentation | isolated inner bearing plan",
        (0,0,190),(0,0,0),170,
        OUT/"colosseum-inner-bearing-plan.png",
    )
    bearing_cam.data.type="ORTHO"
    bearing_cam.data.ortho_scale=170
    render_plate()
    for ob,was_hidden in bearing_visibility:
        ob.hide_render=was_hidden

    # Isolated south elevation: show only the three inner bearing assemblies.
    # This exposes the vertical relationship between each arch crown, spandrel,
    # pier head and the underside of its annular wall without the cavea masking it.
    bearing_elevation_visibility=[]
    for ob in scene.objects:
        if ob.type=="MESH":
            bearing_elevation_visibility.append((ob,ob.hide_render))
            # Include the duplicated upper arcade courses as well as the
            # original ground-up rings; otherwise this elevation falsely
            # shows only the first story and hides the 1/2/3-storey stack.
            is_inner_arcade=(ob.name.startswith("Ambulacrum |") or
                             ob.name.startswith("Stacked arcade |"))
            ob.hide_render=not is_inner_arcade
    elevation_cam=setup_camera(
        "Presentation | isolated inner bearing elevation",
        (0,-190,28),(0,0,28),105,
        OUT/"colosseum-inner-bearing-elevation.png",
    )
    elevation_cam.data.type="ORTHO"
    # Keep all three tiers in frame while enlarging their vertical bearing
    # relationships enough to inspect piers, arch crowns and wall seats.
    elevation_cam.data.ortho_scale=105
    render_plate()
    for ob,was_hidden in bearing_elevation_visibility:
        ob.hide_render=was_hidden

    # Task 75 follow-up: frame a real lower-wall / upper-arcade bearing
    # junction. The former full-ellipse crop was dominated by empty space and
    # omitted the duplicated upper course, so it could not prove the stack.
    bearing_closeup_visibility=[]
    selected_bay=20
    lower_prefix="Ambulacrum | level 2 | bay %02d |"%selected_bay
    upper_prefix="Stacked arcade | ring 2 | story 2 | Ambulacrum | level 2 | bay %02d |"%selected_bay
    keep_names=(lower_prefix,upper_prefix)
    focus_objects=[]
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        bearing_closeup_visibility.append((ob,ob.hide_render))
        name=ob.name
        is_bay_piece=name.startswith(keep_names)
        is_lower_wall=name=="Ambulacrum | level 2 | continuous 360-degree wall body"
        # Retain the supporting annular wall and the complete upper arcade
        # bay (pier, arch and spandrel); omit unrelated rings and vaults.
        keep_for_closeup=is_bay_piece or is_lower_wall
        ob.hide_render=not keep_for_closeup
        if is_bay_piece:
            focus_objects.append(ob)
    if not focus_objects:
        raise RuntimeError("Task 75 bearing close-up could not find lower and upper Ring 2 bay 20 geometry")
    focus_points=[]
    for ob in focus_objects:
        focus_points.extend(ob.matrix_world @ vertex.co for vertex in ob.data.vertices)
    if len(focus_points)<20:
        raise RuntimeError("Task 75 bearing close-up has insufficient actual mesh vertices")
    focus_min=Vector((min(p.x for p in focus_points),min(p.y for p in focus_points),min(p.z for p in focus_points)))
    focus_max=Vector((max(p.x for p in focus_points),max(p.y for p in focus_points),max(p.z for p in focus_points)))
    focus_center=(focus_min+focus_max)*.5
    radial_view=Vector((focus_center.x,focus_center.y,0))
    if radial_view.length<1e-6:
        radial_view=Vector((0,-1,0))
    else:
        radial_view.normalize()
    closeup_cam=setup_camera(
        "Presentation | Task 75 stacked arcade bearing junction",
        focus_center+radial_view*34+Vector((0,0,8)),
        focus_center,16,
        OUT/"colosseum-inner-bearing-closeup.png",
    )
    closeup_cam.data.type="ORTHO"
    closeup_cam.data.ortho_scale=16
    render_plate()
    for ob,was_hidden in bearing_closeup_visibility:
        ob.hide_render=was_hidden

    # Focused connection study: one complete paired stair-support lane and
    # the three annular wall bodies. This view makes the gallery cross-heads
    # and their contact with the rings readable at architectural scale.
    support_connection_visibility=[]
    for ob in scene.objects:
        if ob.type=="MESH":
            support_connection_visibility.append((ob,ob.hide_render))
            name=ob.name
            keep=(
                name.startswith("Radial stair support | lane 1 |")
                or "continuous 360-degree wall body" in name
            )
            ob.hide_render=not keep
    support_connection_cam=setup_camera(
        "Presentation | radial support gallery connection",
        (128,-48,43),(67,0,13),92,
        OUT/"colosseum-stair-support-connection.png",
    )
    support_connection_cam.data.type="ORTHO"
    support_connection_cam.data.ortho_scale=92
    render_plate()
    for ob,was_hidden in support_connection_visibility:
        ob.hide_render=was_hidden

    # Dedicated underside inspection across two northern bays and both
    # radial-vault tiers. View upward from the ambulatory to judge the actual
    # intrados, its continuity between ribs and its bearing at the ring arches.
    vault_study_visibility=[]
    selected_bays=("bay 20 |","bay 21 |")
    for ob in scene.objects:
        if ob.type=="MESH":
            vault_study_visibility.append((ob,ob.hide_render))
            name=ob.name
            radial_bay=(
                name.startswith(("Radial vault | tier 1 |","Radial vault | tier 2 |"))
                and any(token in name for token in selected_bays)
                and ("| arch" in name or "| web" in name)
            )
            ring_arch=(
                name.startswith(("Ambulacrum | level 1 | bay ",
                                 "Ambulacrum | level 2 | bay ",
                                 "Ambulacrum | level 3 | bay "))
                and "bay 20 |" in name and "| arch" in name
            )
            ob.hide_render=not (radial_bay or ring_arch)
    vault_study_cam=setup_camera(
        "Presentation | radial vault underside",
        (0,54,13),(0,54,22),30,
        OUT/"colosseum-radial-vault-bearing.png",
    )
    vault_study_cam.data.type="ORTHO"
    vault_study_cam.data.ortho_scale=30
    render_plate()
    for ob,was_hidden in vault_study_visibility:
        ob.hide_render=was_hidden

    # Task 57: show the complete three-ring radial-vault junction.
    # Include both radial tiers and the corresponding arcade arches on all
    # three rings. This exposes the actual junction geometry, not just a web
    # bearing floor, and makes any offset between the systems visible.
    task57_visibility=[]
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        task57_visibility.append((ob,ob.hide_render))
        name=ob.name
        selected_vault=(
            (name.startswith(("Radial vault | tier 1 | bay 16 |",
                              "Radial vault | tier 2 | bay 16 |"))
             and ("| arch" in name or "| web" in name))
            
        )
        selected_ring=(
            name in {
                "Ambulacrum | level 1 | visible annular bearing floor",
                "Ambulacrum | level 2 | visible annular bearing floor",
                "Ambulacrum | level 3 | visible annular bearing floor",
                "Radial vault | tier 1 | upper bearing ring",
                "Radial vault | tier 2 | upper bearing ring",
            }
            or (
                name.startswith(("Ambulacrum | level 1 | bay 16 |",
                                 "Ambulacrum | level 2 | bay 16 |",
                                 "Ambulacrum | level 3 | bay 16 |"))
                and ("| arch" in name or "| spandrel" in name)
            )
            or name in {
                "Ambulacrum | level 1 | continuous 360-degree wall body",
                "Ambulacrum | level 2 | continuous 360-degree wall body",
                "Ambulacrum | level 3 | continuous 360-degree wall body",
            }
        )
        ob.hide_render=not (selected_vault or selected_ring)
    task57_cam=setup_camera(
        "Presentation | three-ring radial-vault junction",
        (6,58,27),(23,47,12),23,
        OUT/"colosseum-radial-vault-bearing-interface.png",
    )
    task57_cam.data.type="ORTHO"
    task57_cam.data.ortho_scale=23
    render_plate()
    for ob,was_hidden in task57_visibility:
        ob.hide_render=was_hidden

    # Task 49: intersect the actual generated meshes with a vertical plane
    # through surviving northern bay 21. This is a mesh-derived section, not
    # a hand-drawn profile. The corridor floor remains explicitly unmodelled.
    section_objects=[]
    section_label_objects=[]
    def section_curve(name, segments, material, radius=.025):
        data=bpy.data.curves.new(name+" curve","CURVE")
        data.dimensions="3D"
        data.bevel_depth=radius
        data.bevel_resolution=1
        for a,b in segments:
            spline=data.splines.new("POLY")
            spline.points.add(1)
            spline.points[0].co=(a[0],a[1],a[2],1)
            spline.points[1].co=(b[0],b[1],b[2],1)
        obj=bpy.data.objects.new(name,data)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(material)
        section_objects.append(obj)
        return obj
    def section_text(body, location, size=.26, material=CUT):
        data=bpy.data.curves.new("Task 49 | "+body,"FONT")
        data.body=body
        data.size=size
        data.extrude=.001
        obj=bpy.data.objects.new("Task 49 | label | "+body,data)
        bpy.context.collection.objects.link(obj)
        obj.location=location
        obj.rotation_euler[0]=math.pi/2
        obj.data.materials.append(material)
        section_objects.append(obj)
        section_label_objects.append(obj)
        return obj

    bay=16
    angle=2*math.pi*(bay-.5)/P["bays"]
    lower_row,upper_row=12,24
    rx0,ry0=P["arena_rx"]+3,P["arena_ry"]+3
    rx1,ry1=P["outer_rx"]-8,P["outer_ry"]-8
    lo=lower_row/P["cavea_rows"]; hi=upper_row/P["cavea_rows"]
    rx_lo=rx0+(rx1-rx0)*lo; ry_lo=ry0+(ry1-ry0)*lo
    rx_hi=rx0+(rx1-rx0)*hi; ry_hi=ry0+(ry1-ry0)*hi
    p0=Vector(ellipse_point(rx_lo,ry_lo,angle))
    p1=Vector(ellipse_point(rx_hi,ry_hi,angle))
    # The vault is built in the vertical plane of its exact bearing chord,
    # not the ellipse's radial ray. Use that same chord plane for the section.
    chord_axis=Vector((p1.x-p0.x,p1.y-p0.y,0)).normalized()
    plane_normal=Vector((-chord_axis.y,chord_axis.x,0)).normalized()
    plane_origin=(p0+p1)*.5
    def section_xy(world_point):
        relative=world_point-plane_origin
        return (relative.dot(chord_axis)+5.0,0.0,world_point.z)

    section_targets=[]
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        name=ob.name
        category=None
        if name.startswith("Radial vault | tier ") and "bay 16 |" in name:
            category="vault"
        elif name.startswith("Cavea | row "):
            category="cavea"
        elif name.startswith("Praecinctio | gallery "):
            category="gallery"
        if category:
            section_targets.append((ob,category))

    section_segments={"vault":[],"cavea":[],"gallery":[]}
    section_counts={"vault":0,"cavea":0,"gallery":0}
    # Intersect every actual polygon edge with the vertical section plane.
    # This avoids dependence on bmesh's geom_cut return ordering and retains
    # contours even when the plane crosses a face exactly at a mesh vertex.
    for ob,category in section_targets:
        mesh=ob.data
        matrix=ob.matrix_world
        world_verts=[matrix @ vertex.co for vertex in mesh.vertices]
        for polygon in mesh.polygons:
            points=[]
            indices=list(polygon.vertices)
            for idx,vid in enumerate(indices):
                va=world_verts[vid]
                vb=world_verts[indices[(idx+1)%len(indices)]]
                da=(va-plane_origin).dot(plane_normal)
                db=(vb-plane_origin).dot(plane_normal)
                if abs(da)<1e-6:
                    points.append(va)
                if (da < -1e-6 and db > 1e-6) or (da > 1e-6 and db < -1e-6):
                    t=da/(da-db)
                    points.append(va+(vb-va)*t)
            unique=[]
            for point in points:
                if not any((point-other).length<1e-5 for other in unique):
                    unique.append(point)
            if len(unique)>=2:
                pair=max(((unique[i],unique[j]) for i in range(len(unique)) for j in range(i+1,len(unique))),
                         key=lambda item:(item[0]-item[1]).length)
                a2,b2=section_xy(pair[0]),section_xy(pair[1])
                if (Vector(a2)-Vector(b2)).length>1e-5:
                    section_segments[category].append((a2,b2))
                    section_counts[category]+=1


    # High-contrast diagnostic materials are deliberately isolated from the
    # architectural materials and are removed with the temporary section.
    def section_emission(name,color):
        material=bpy.data.materials.new("Task 49 diagnostic | "+name)
        material.diffuse_color=(*color,1)
        material.use_nodes=True
        nodes=material.node_tree.nodes
        nodes.clear()
        output=nodes.new("ShaderNodeOutputMaterial")
        emission=nodes.new("ShaderNodeEmission")
        emission.inputs["Color"].default_value=(*color,1)
        emission.inputs["Strength"].default_value=1.0
        material.node_tree.links.new(emission.outputs["Emission"],output.inputs["Surface"])
        return material
    vault_ink=section_emission("vault orange",(1.0,.22,.045))
    cavea_ink=section_emission("cavea ivory",(.98,.78,.36))
    gallery_ink=section_emission("gallery cyan",(.12,.78,1.0))
    note_ink=section_emission("annotation white",(.92,.94,.96))
    warning_ink=section_emission("missing floor red",(1.0,.24,.18))

    section_curve("Task 49 | actual vault rib and web mesh intersections",
                  section_segments["vault"],vault_ink,.075)
    section_curve("Task 49 | actual cavea tread and riser intersections",
                  section_segments["cavea"],cavea_ink,.060)
    section_curve("Task 49 | actual praecinctio gallery intersections",
                  section_segments["gallery"],gallery_ink,.085)
    if not section_segments["vault"]:
        raise RuntimeError("Task 49 section plane did not intersect bay 16 vault meshes")
    if not section_segments["cavea"]:
        raise RuntimeError("Task 49 section plane did not intersect cavea tread/riser meshes; bay=%d angle=%.3f targets=%d" % (bay,math.degrees(angle),sum(1 for _,c in section_targets if c=="cavea")))

    all_section_points=[point for group in section_segments.values()
                        for segment in group for point in segment]
    min_x=min(point[0] for point in all_section_points)
    max_x=max(point[0] for point in all_section_points)
    min_z=min(point[2] for point in all_section_points)
    max_z=max(point[2] for point in all_section_points)
    center_x=(min_x+max_x)*.5
    center_z=(min_z+max_z)*.5

    # Mark the two true bearing limits of the section, rather than implying
    # support at arbitrary positions along the vault.
    bearing_markers=[
        ((min_x,0,min_z-.25),(min_x,0,max_z+.25)),
        ((max_x,0,min_z-.25),(max_x,0,max_z+.25)),
    ]
    section_curve("Task 49 | lower and upper gallery bearing limits",
                  bearing_markers,gallery_ink,.035)

    # Keep the legend inside the camera's vertical bounds and make it readable
    # at the exported 4:3 preview resolution.
    section_text("BAY 16  |  TRUE MESH SECTION",(min_x, -.16, max_z+1.55),.82,note_ink)
    section_text("ORANGE: VAULT RIB + WEB",(min_x, -.16, max_z+.88),.58,vault_ink)
    section_text("GOLD: CAVEA TREADS + RISERS",(min_x, -.16, max_z+.30),.58,cavea_ink)
    section_text("CYAN: GALLERY / BEARING LIMITS",(min_x, -.16, min_z-.45),.58,gallery_ink)
    section_text("CORRIDOR FLOOR NOT MODELLED",(min_x, -.16, min_z-1.05),.58,warning_ink)
    section_text("HEADROOM UNKNOWN: NO FLOOR DATUM",(min_x, -.16, min_z-1.62),.48,warning_ink)

    # Hide the rest of the model and render only true mesh intersections.
    section_visibility=[]
    for ob in scene.objects:
        if ob.type in {"MESH","CURVE","FONT"}:
            section_visibility.append((ob.name,ob.hide_render))
            if ob not in section_objects:
                ob.hide_render=True
    section_cam=setup_camera(
        "Presentation | Task 49 true mesh section",
        (center_x,-32,center_z+.10),(center_x,0,center_z+.10),36,
        OUT/"colosseum-radial-vault-section.png",
    )
    section_cam.data.type="ORTHO"
    section_cam.data.ortho_scale=36
    # Place annotations in camera-local coordinates. World-space text was
    # being clipped despite a wider orthographic frame; camera-space placement
    # keeps the legend fixed inside the exported section plate.
    label_y=(11.2,9.8,8.4,7.0,-10.0,-11.4)
    for label_index,label_obj in enumerate(section_label_objects):
        label_obj.parent=section_cam
        label_obj.location=(-16.5,label_y[label_index],-10.0)
        label_obj.data.size=(.46,.36,.36,.36,.38,.32)[label_index]
        label_obj.rotation_euler=(0.0,0.0,0.0)
    render_plate()
    for ob in section_objects:
        bpy.data.objects.remove(ob,do_unlink=True)
    for object_name,was_hidden in section_visibility:
        existing=bpy.data.objects.get(object_name)
        if existing is not None:
            existing.hide_render=was_hidden


    # Task 50: separate longitudinal section through north vomitorium lane 2
    # and radial-vault bay 21. This is distinct from the bay-16 cavea section.
    if RENDER_QUALITY == "preview" and PREVIEW_PROFILE != "quick":
        t50_objects=[]
        t50_labels=[]
        t50_segments={"passage":[],"radial":[],"gallery":[]}
        north_vaults=[]
        for ob in scene.objects:
            if ob.type!="MESH":
                continue
            n=ob.name
            if (n.startswith("Vomitoria passage | lane 2 | vault ") or
                    n=="Vomitoria passage | lane 2 | continuous barrel vault web"):
                north_vaults.append(ob)
            elif (n.startswith("Radial vault | tier 1 | bay 20 |") or
                    n.startswith("Radial vault | tier 1 | bay 21 |")):
                t50_objects.append(ob)
            elif n.startswith("Praecinctio | gallery "):
                t50_objects.append(ob)
        t50_objects.extend(north_vaults)
        if len(north_vaults)!=9:
            raise RuntimeError("Task 50 section expected eight transverse rings plus one continuous north lane-2 vault web; got %d"%len(north_vaults))
        # Lane 2 progresses radially along world Y; its transverse arch
        # spans world X. Cut at the middle radial station to expose the
        # passage barrel's full arch profile, not its crown ridge.
        lane2_wall_stations=[]
        for ob in scene.objects:
            if ob.type=="MESH" and ob.name.startswith("Vomitoria passage | lane 2 | wall "):
                lane2_wall_stations.append(float(ob.location.y))
        if not lane2_wall_stations:
            raise RuntimeError("Task 50 could not locate lane-2 passage wall stations")
        plane_y=(min(lane2_wall_stations)+max(lane2_wall_stations))*.5
        def t50_xy(p):
            # The camera looks along -Y; world X is the horizontal section axis.
            return (p.x,0.0,p.z)
        for ob in t50_objects:
            n=ob.name
            category=("passage" if n.startswith("Vomitoria passage |") else
                      "radial" if n.startswith("Radial vault |") else "gallery")
            wv=[ob.matrix_world @ v.co for v in ob.data.vertices]
            for poly in ob.data.polygons:
                hits=[]
                ids=list(poly.vertices)
                for j,vid in enumerate(ids):
                    a=wv[vid]; b=wv[ids[(j+1)%len(ids)]]
                    da=a.y-plane_y; db=b.y-plane_y
                    if abs(da)<1e-6: hits.append(a)
                    if (da < -1e-6 and db > 1e-6) or (da > 1e-6 and db < -1e-6):
                        hits.append(a+(b-a)*(da/(da-db)))
                unique=[]
                for p in hits:
                    if not any((p-q).length<1e-5 for q in unique):
                        unique.append(p)
                if len(unique)>=2:
                    pair=max(((unique[i],unique[j]) for i in range(len(unique)) for j in range(i+1,len(unique))),
                             key=lambda ab:(ab[0]-ab[1]).length)
                    aa,bb=t50_xy(pair[0]),t50_xy(pair[1])
                    if (Vector(aa)-Vector(bb)).length>1e-5:
                        t50_segments[category].append((aa,bb))
        if not t50_segments["passage"]:
            raise RuntimeError("Task 50 section plane did not intersect north lane-2 passage vault meshes")
        if not t50_segments["radial"]:
            raise RuntimeError("Task 50 section plane did not intersect radial vault bay 21")
        def t50_material(name,color):
            m=bpy.data.materials.new("Task 50 section | "+name)
            m.diffuse_color=(*color,1); m.use_nodes=True
            nodes=m.node_tree.nodes; nodes.clear()
            out=nodes.new("ShaderNodeOutputMaterial"); em=nodes.new("ShaderNodeEmission")
            em.inputs["Color"].default_value=(*color,1); em.inputs["Strength"].default_value=1
            m.node_tree.links.new(em.outputs["Emission"],out.inputs["Surface"])
            return m
        def t50_curve(name,segs,mat,radius):
            d=bpy.data.curves.new(name+" curve","CURVE"); d.dimensions="3D"; d.bevel_depth=radius; d.bevel_resolution=1
            for a,b in segs:
                sp=d.splines.new("POLY"); sp.points.add(1)
                sp.points[0].co=(*a,1); sp.points[1].co=(*b,1)
            ob=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(ob); ob.data.materials.append(mat)
            t50_labels.append(ob); return ob
        def t50_text(body,mat):
            d=bpy.data.curves.new("Task 50 | "+body,"FONT"); d.body=body; d.size=.4; d.extrude=.001
            ob=bpy.data.objects.new("Task 50 | label | "+body,d); bpy.context.collection.objects.link(ob)
            ob.data.materials.append(mat); t50_labels.append(ob); return ob
        passage_ink=t50_material("passage vault",(1.0,.32,.08))
        radial_ink=t50_material("radial bay 21",(1.0,.78,.25))
        gallery_ink=t50_material("gallery",(0.12,.78,1.0))
        datum_ink=t50_material("procedural datum",(1.0,.22,.22))
        note_ink=t50_material("annotation",(.94,.96,1.0))
        t50_curve("Task 50 | actual lane-2 passage vault intersections",t50_segments["passage"],passage_ink,.055)
        t50_curve("Task 50 | actual radial vault bay-21 intersections",t50_segments["radial"],radial_ink,.065)
        t50_curve("Task 50 | actual gallery surface intersections",t50_segments["gallery"],gallery_ink,.065)
        # The passage wall bases encode the current procedural ramp datum.
        # Draw it as a dashed diagnostic line; do not imply a constructed floor.
        datum_samples={}
        for ob in scene.objects:
            if ob.type=="MESH" and ob.name.startswith("Vomitoria passage | lane 2 | wall "):
                # Both side walls share the same profile station; deduplicate
                # by stored parametric t rather than Blender's mutable object name.
                station=round(float(ob.get("passage_profile_t",float("nan"))),6)
                if math.isfinite(station):
                    datum_samples[station]=(float(ob.location.y),
                                            float(ob.get("passage_floor_datum_z_m",0.0)))
        if len(datum_samples)!=8:
            raise RuntimeError("Task 50 needs eight lane-2 wall-base datum stations; got %d"%len(datum_samples))
        ordered=sorted(datum_samples.items(),key=lambda item:item[0])
        datum_segments=[]
        nearest=min(ordered,key=lambda item:abs(item[1][0]-plane_y))[1]
        datum_segments.append(((-2.1,0,nearest[1]),(2.1,0,nearest[1])))
        t50_curve("Task 50 | procedural passage wall-base datum (not a floor slab)",datum_segments,datum_ink,.035)
        allpts=[p for group in t50_segments.values() for seg in group for p in seg]
        allpts.extend(p for seg in datum_segments for p in seg)
        cx=(min(p[0] for p in allpts)+max(p[0] for p in allpts))*.5
        cz=(min(p[2] for p in allpts)+max(p[2] for p in allpts))*.5
        t50_text("BAYS 20–21 / NORTH LANE 2 — TRUE MESH SECTION",note_ink)
        t50_text("ORANGE: PASSAGE VAULTS  |  GOLD: RADIAL VAULT BAYS 20–21",radial_ink)
        t50_text("CYAN: GALLERY SURFACES  |  RED DASH: PROCEDURAL WALL-BASE DATUM",datum_ink)
        t50_text("NO FLOOR SLAB IS MODELLED; DATUM IS NOT AN ARCHAEOLOGICAL SURVEY",note_ink)
        # Isolate the section contours and labels for an unambiguous plate.
        t50_visibility=[]
        keep=set(t50_labels)
        for ob in scene.objects:
            if ob.type in {"MESH","CURVE","FONT"}:
                t50_visibility.append((ob.name,ob.hide_render))
                if ob not in keep: ob.hide_render=True
        cam=setup_camera("Presentation | Task 50 bay-21 passage section",
                         (cx,-34,cz),(cx,0,cz),42,
                         OUT/"colosseum-bay21-passage-section.png")
        cam.data.type="ORTHO"; cam.data.ortho_scale=42
        for i,ob in enumerate([o for o in t50_labels if o.type=="FONT"]):
            ob.parent=cam; ob.location=(-20,13-i*1.35,-12); ob.rotation_euler=(0,0,0)
            ob.data.size=.36 if i else .42
        render_plate()
        for ob in t50_labels:
            bpy.data.objects.remove(ob,do_unlink=True)
        for name,hidden in t50_visibility:
            existing=bpy.data.objects.get(name)
            if existing is not None: existing.hide_render=hidden


    # Task 50 follow-up: inspect the actual 3D interface around north lane 2.
    # Include both neighbouring radial bays (20 and 21) plus bay 22 as context;
    # lane 2 lies on their shared angular boundary, not on bay 21's centreline.
    if RENDER_QUALITY == "preview" and PREVIEW_PROFILE != "quick":
        interface_objects=[]
        gallery_objects=[]
        for ob in scene.objects:
            if ob.type!="MESH":
                continue
            n=ob.name
            is_passage=(n.startswith("Vomitoria passage | lane 2 | wall ") or
                        n.startswith("Vomitoria passage | lane 2 | vault ") or
                        n=="Vomitoria passage | lane 2 | continuous barrel vault web")
            is_radial=(
                n.startswith("Radial vault | tier 1 | bay 20 |") or
                n.startswith("Radial vault | tier 1 | bay 21 |") or
                n.startswith("Radial vault | tier 1 | bay 22 |")
            )
            is_gallery=n.startswith((
                "Praecinctio | gallery 1 |",
                "Praecinctio | gallery 2 |",
                "Praecinctio | gallery 3 |",
            ))
            if is_passage or is_radial:
                interface_objects.append(ob)
            elif is_gallery:
                gallery_objects.append(ob)
        if sum(o.name.startswith("Vomitoria passage | lane 2 | wall ") for o in interface_objects)!=16:
            raise RuntimeError("Task 50 3D view expected 16 lane-2 passage side walls")
        if sum(o.name.startswith("Vomitoria passage | lane 2 | vault ") for o in interface_objects)!=8:
            raise RuntimeError("Task 50 3D view expected eight lane-2 transverse arch rings")
        if sum(o.name.startswith("Radial vault | tier 1 | bay ") for o in interface_objects)!=6:
            raise RuntimeError("Task 50 3D view expected arch and web meshes for bays 20-22")
        if len(gallery_objects)!=6:
            raise RuntimeError("Task 50 3D view expected six gallery returns around three radial-vomitorium openings")
        previous_camera=scene.camera
        interface_visibility=[]
        keep=set(interface_objects+gallery_objects)
        for ob in scene.objects:
            if ob.type in {"MESH","CURVE","FONT"}:
                interface_visibility.append((ob.name,ob.hide_render))
                ob.hide_render=(ob not in keep)
        # Frame the local passage/vault assembly, not the full elliptical galleries.
        local_points=[]
        for ob in interface_objects:
            local_points.extend(ob.matrix_world @ v.co for v in ob.data.vertices)
        if not local_points:
            raise RuntimeError("Task 50 3D interface selection contains no mesh vertices")
        min_v=Vector((min(p.x for p in local_points),min(p.y for p in local_points),min(p.z for p in local_points)))
        max_v=Vector((max(p.x for p in local_points),max(p.y for p in local_points),max(p.z for p in local_points)))
        center=(min_v+max_v)*.5
        camera=setup_camera(
            "Presentation | Task 50 north passage and adjacent radial bays",
            center+Vector((34,-46,25)),center,48,
            OUT/"colosseum-passage-bay-interface-3d.png")
        camera.data.type="ORTHO"
        camera.data.ortho_scale=48
        label_mat=bpy.data.materials.new("Task 50 3D interface | annotation")
        label_mat.diffuse_color=(.96,.94,.88,1)
        label_mat.use_nodes=True
        label_nodes=label_mat.node_tree.nodes
        label_nodes.clear()
        label_out=label_nodes.new("ShaderNodeOutputMaterial")
        label_emission=label_nodes.new("ShaderNodeEmission")
        label_emission.inputs["Color"].default_value=(.96,.94,.88,1)
        label_emission.inputs["Strength"].default_value=1
        label_mat.node_tree.links.new(label_emission.outputs["Emission"],label_out.inputs["Surface"])
        label_objects=[]
        for index,body in enumerate((
            "TASK 50 — NORTH PASSAGE / BAYS 20–22",
            "SOLID GEOMETRY: PASSAGE WEB + TRANSVERSE RINGS + RADIAL VAULTS",
            "GALLERY SURFACES SHOWN IN CONTEXT; NO FLOOR SLAB ADDED",
        )):
            data=bpy.data.curves.new("Task 50 3D label","FONT")
            data.body=body; data.size=.42 if index==0 else .30; data.extrude=.001
            label=bpy.data.objects.new("Task 50 3D label | "+str(index),data)
            bpy.context.collection.objects.link(label); label.data.materials.append(label_mat)
            label.parent=camera
            label.location=(-22,15-index*1.15,-12)
            label.rotation_euler=(0,0,0)
            label_objects.append(label)
        render_plate()
        for label in label_objects:
            bpy.data.objects.remove(label,do_unlink=True)
        bpy.data.objects.remove(camera,do_unlink=True)
        scene.camera=previous_camera
        for object_name,was_hidden in interface_visibility:
            existing=bpy.data.objects.get(object_name)
            if existing is not None:
                existing.hide_render=was_hidden

    # Task 51: longitudinal mesh-derived section along north lane 2.
    # The cutting plane is x=0; lane 2 advances along world Y. Actual stair
    # treads and vault faces are intersected from polygon edges. Passage wall
    # bases are sampled from their generated mesh vertices and remain labelled
    # as a procedural datum, not a constructed or surveyed floor.
    if RENDER_QUALITY == "preview" and PREVIEW_PROFILE != "quick":
        t51_curves=[]
        t51_texts=[]
        t51_segments={"passage":[],"stairs":[],"radial":[],"gallery":[]}
        lane2_wall_meshes=[]
        section_targets=[]
        for ob in scene.objects:
            if ob.type!="MESH":
                continue
            n=ob.name
            if n.startswith("Vomitoria passage | lane 2 | wall "):
                lane2_wall_meshes.append(ob)
            if (n=="Vomitoria passage | lane 2 | continuous barrel vault web" or
                    n.startswith("Vomitoria passage | lane 2 | vault ")):
                section_targets.append((ob,"passage"))
            elif n.startswith("Vomitorium | lane 2 | step "):
                section_targets.append((ob,"stairs"))
            elif (n.startswith("Radial vault | tier 1 | bay 20 |") or
                  n.startswith("Radial vault | tier 1 | bay 21 |")):
                section_targets.append((ob,"radial"))
            elif n.startswith("Praecinctio | gallery "):
                section_targets.append((ob,"gallery"))
        if len(lane2_wall_meshes)!=16:
            raise RuntimeError("Task 51 longitudinal section expected 16 lane-2 passage wall meshes")
        for ob,category in section_targets:
            world=[ob.matrix_world @ v.co for v in ob.data.vertices]
            for poly in ob.data.polygons:
                hits=[]
                ids=list(poly.vertices)
                for j,vid in enumerate(ids):
                    a=world[vid]; b=world[ids[(j+1)%len(ids)]]
                    da=a.x; db=b.x
                    if abs(da)<1e-6:
                        hits.append(a)
                    if (da < -1e-6 and db > 1e-6) or (da > 1e-6 and db < -1e-6):
                        hits.append(a+(b-a)*(da/(da-db)))
                unique=[]
                for point in hits:
                    if not any((point-other).length<1e-5 for other in unique):
                        unique.append(point)
                if len(unique)>=2:
                    pair=max(((unique[i],unique[j]) for i in range(len(unique)) for j in range(i+1,len(unique))),
                             key=lambda ab:(ab[0]-ab[1]).length)
                    aa=(0.0,pair[0].y,pair[0].z)
                    bb=(0.0,pair[1].y,pair[1].z)
                    if (Vector(aa)-Vector(bb)).length>1e-5:
                        t51_segments[category].append((aa,bb))
        if len(t51_segments["passage"])<20:
            raise RuntimeError("Task 51 longitudinal plane did not produce enough passage-vault mesh intersections")
        if len(t51_segments["stairs"])<10:
            raise RuntimeError("Task 51 longitudinal plane did not intersect the lane-2 stair treads")
        wall_bases={}
        for ob in lane2_wall_meshes:
            verts=[ob.matrix_world @ v.co for v in ob.data.vertices]
            base_z=min(p.z for p in verts)
            base=[p for p in verts if abs(p.z-base_z)<1e-5]
            station=round(ob.matrix_world.translation.y,4)
            values=wall_bases.setdefault(station,[])
            values.append((sum(p.y for p in base)/len(base),base_z))
        ordered=[]
        for station,values in wall_bases.items():
            ordered.append((sum(v[0] for v in values)/len(values),
                            sum(v[1] for v in values)/len(values)))
        ordered.sort()
        datum_segments=[((0.0,a[0],a[1]),(0.0,b[0],b[1]))
                        for a,b in zip(ordered,ordered[1:])]
        if len(datum_segments)!=7:
            raise RuntimeError("Task 51 expected eight paired wall-base stations; got %d"%len(ordered))
        def t51_material(name,color):
            m=bpy.data.materials.new("Task 51 longitudinal section | "+name)
            m.diffuse_color=(*color,1); m.use_nodes=True
            nodes=m.node_tree.nodes; nodes.clear()
            out=nodes.new("ShaderNodeOutputMaterial"); em=nodes.new("ShaderNodeEmission")
            em.inputs["Color"].default_value=(*color,1); em.inputs["Strength"].default_value=1
            m.node_tree.links.new(em.outputs["Emission"],out.inputs["Surface"])
            return m
        def t51_curve(name,segs,material,radius):
            data=bpy.data.curves.new(name+" curve","CURVE")
            data.dimensions="3D"; data.bevel_depth=radius; data.bevel_resolution=1
            for a,b in segs:
                spline=data.splines.new("POLY"); spline.points.add(1)
                spline.points[0].co=(*a,1); spline.points[1].co=(*b,1)
            obj=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(obj)
            obj.data.materials.append(material); t51_curves.append(obj)
            return obj
        def t51_text(body,material):
            data=bpy.data.curves.new("Task 51 | "+body,"FONT")
            data.body=body; data.size=.38; data.extrude=.001
            obj=bpy.data.objects.new("Task 51 | label | "+body,data)
            bpy.context.collection.objects.link(obj); obj.data.materials.append(material)
            t51_texts.append(obj); return obj
        passage_ink=t51_material("passage intrados",(1.0,.32,.08))
        stair_ink=t51_material("actual stair treads",(.98,.78,.30))
        radial_ink=t51_material("radial vaults",(.80,.55,1.0))
        datum_ink=t51_material("wall-base datum",(1.0,.20,.20))
        note_ink=t51_material("annotation",(.94,.96,1.0))
        t51_curve("Task 51 | actual passage vault longitudinal intersections",
                  t51_segments["passage"],passage_ink,.045)
        t51_curve("Task 51 | actual lane-2 stair tread intersections",
                  t51_segments["stairs"],stair_ink,.055)
        if t51_segments["radial"]:
            t51_curve("Task 51 | actual adjacent radial vault intersections",
                      t51_segments["radial"],radial_ink,.035)
        t51_curve("Task 51 | actual passage wall-base mesh datum",
                  datum_segments,datum_ink,.035)
        # The longitudinal cut is the YZ plane (X=0); keep every diagnostic
        # segment on that plane so the camera looking along -X can see it.
        section_curve_points=[p for group in t51_segments.values() for seg in group for p in seg]
        section_curve_points.extend(p for seg in datum_segments for p in seg)
        if not section_curve_points or max(abs(p[0]) for p in section_curve_points)>1e-8:
            raise RuntimeError("Task 51 longitudinal section curves must lie on the X=0 YZ cut plane")
        all_points=[p for group in t51_segments.values() for seg in group for p in seg]
        all_points.extend(p for seg in datum_segments for p in seg)
        min_y=min(p[1] for p in all_points); max_y=max(p[1] for p in all_points)
        if max_y-min_y<1.0:
            raise RuntimeError("Task 51 longitudinal section has no meaningful Y-axis extent")
        min_z=min(p[2] for p in all_points); max_z=max(p[2] for p in all_points)
        center_y=(min_y+max_y)*.5; center_z=(min_z+max_z)*.5
        t51_text("NORTH LANE 2  |  LONGITUDINAL TRUE-MESH SECTION",note_ink)
        t51_text("ORANGE: PASSAGE VAULT  |  GOLD: ACTUAL STAIR TREADS",stair_ink)
        t51_text("RED: WALL-BASE DATUM FROM GENERATED MESH; NOT A FLOOR SLAB",datum_ink)
        t51_text("GALLERY RETURNS ARE OPEN AT THIS LANE; NO SURVEY FLOOR LEVEL IMPLIED",note_ink)
        t51_visibility=[]
        keep=set(t51_curves+t51_texts)
        for ob in scene.objects:
            if ob.type in {"MESH","CURVE","FONT"}:
                t51_visibility.append((ob.name,ob.hide_render))
                if ob not in keep:
                    ob.hide_render=True
        cam=setup_camera("Presentation | Task 51 lane-2 longitudinal section",
                         (38,center_y,center_z),(0,center_y,center_z),52,
                         OUT/"colosseum-lane2-longitudinal-section.png")
        cam.data.type="ORTHO"; cam.data.ortho_scale=52
        for index,obj in enumerate(t51_texts):
            obj.parent=cam
            obj.location=(-25,18-index*1.35,-15)
            obj.rotation_euler=(0,0,0)
            obj.data.size=.34 if index else .40
        render_plate()
        for obj in t51_curves+t51_texts:
            bpy.data.objects.remove(obj,do_unlink=True)
        for name,hidden in t51_visibility:
            existing=bpy.data.objects.get(name)
            if existing is not None:
                existing.hide_render=hidden

    # Task 96: temporary local lighting for the two seating diagnostics.
    # The normal presentation lights are aimed at the monument as a whole;
    # this local rig lifts the north seating/support section without changing
    # any masonry materials or the lighting of the other presentation plates.
    task96_world_strength=world_bg.inputs["Strength"].default_value
    task96_exposure=scene.view_settings.exposure
    world_bg.inputs["Strength"].default_value=.55
    scene.view_settings.exposure=1.65
    task96_lights=[]
    for light_type,location,energy,size,target in (
        ("AREA",(118,78,82),52000,48,(0,30,12)),
        ("AREA",(72,12,38),28000,34,(0,28,9)),
    ):
        bpy.ops.object.light_add(type=light_type,location=location)
        light=bpy.context.object
        light.name="Task 96 diagnostic fill | "+str(len(task96_lights)+1)
        light.data.energy=energy
        light.data.shape="DISK"
        light.data.size=size
        aim(light,target)
        task96_lights.append(light)

    # Task 92: dedicated north cavea profile with real masonry meshes.
    # Unlike the older diagnostic section plates, this view renders the
    # generated tread, riser and retaining/support meshes themselves.
    task92_selected=[]
    task92_treads=[]
    task92_risers=[]
    task92_z_values=[]
    task92_y_values=[]
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        name=ob.name
        # Use only the north-east quarter (sector 1). Selecting both
        # northern quarters makes their mirrored seat surfaces overlap in
        # the +X projection, visually filling the stair-step silhouette.
        in_profile_sector=" sector 1 " in name
        is_tread=(name.startswith("Cavea | row ") and
                  ob.get("cavea_row_index") is not None and
                  " riser " not in name and in_profile_sector)
        is_riser=(name.startswith("Cavea | row ") and
                  " riser " in name and in_profile_sector)
        # Keep this plate strictly to one real seating quadrant. The
        # retaining web is reviewed separately in the support-connection
        # plate so neither mirrored geometry nor support masses obscure it.
        if not (is_tread or is_riser):
            continue
        world=[ob.matrix_world @ Vector(corner) for corner in ob.bound_box]
        # Sector 1 is entirely north of the arena axis by construction.
        # Do not centroid-filter narrow fragments at the axis boundary.
        task92_selected.append(ob)
        task92_z_values.extend(p.z for p in world)
        task92_y_values.extend(p.y for p in world)
        if is_tread: task92_treads.append(ob)
        elif is_riser: task92_risers.append(ob)
    expected_active_rows=set(range(P["cavea_seat_start_row"],P["cavea_seat_end_row"]))
    if {int(o["cavea_row_index"]) for o in task92_treads}!=expected_active_rows:
        raise RuntimeError("Task 92 north profile must include every configured active seating row")
    if len(task92_risers)<len(expected_active_rows):
        raise RuntimeError("Task 92 north profile is missing generated masonry risers")
    task92_visibility=[]
    for ob in scene.objects:
        if ob.type in {"MESH","CURVE","FONT"}:
            task92_visibility.append((ob.name,ob.hide_render))
            ob.hide_render=(ob not in task92_selected)
    min_z=min(task92_z_values); max_z=max(task92_z_values)
    center_z=(min_z+max_z)*.5
    min_y=min(task92_y_values); max_y=max(task92_y_values)
    center_y=(min_y+max_y)*.5
    # The north seating profile lies in the YZ plane. Look across it from
    # the east (+X), not along the radial Y axis, which edge-on compresses
    # the stepped cavea into a flat strip.
    profile_cam=setup_camera(
        "Presentation | Task 92 north cavea masonry profile",
        (178,center_y,center_z),(0,center_y,center_z),72,
        OUT/"colosseum-cavea-masonry-profile.png",
    )
    profile_cam.data.type="ORTHO"
    profile_cam.data.ortho_scale=52
    render_plate()
    for name,hidden in task92_visibility:
        existing=bpy.data.objects.get(name)
        if existing is not None:
            existing.hide_render=hidden
    task92_cavea_profile={
        "north_tread_meshes":len(task92_treads),
        "north_unique_tread_rows":len({int(o["cavea_row_index"]) for o in task92_treads}),
        "north_riser_meshes":len(task92_risers),
        "profile_support_meshes_intentionally_hidden":True,
        "profile_uses_single_north_east_quadrant":True,
        "support_junction_render":"colosseum-stair-support-connection.png",
        "render":"colosseum-cavea-masonry-profile.png",
        "uses_generated_masonry_meshes":True,
        "southern_geometry_modified":False,
        "status":"dedicated north-east quadrant profile isolates one non-overlapping set of generated cavea treads and risers; retaining support is reviewed in the separate connection render",
    }

    report["task92_cavea_masonry_profile"]=task92_cavea_profile

    # Task 97: deliberately exposed structural cutaway.
    # Keep only the first sixteen real seating courses at the north-east lane,
    # while retaining the paired full-height webs, all six gallery cross-heads,
    # both radial-vault tiers and their matching ring arches/returns. This
    # removes upper seating occlusion from the bearing junction without moving,
    # cutting or editing any architectural geometry.
    task94_selected=[]
    task94_groups={
        "cavea_treads":[],
        "cavea_risers":[],
        "retaining_webs":[],
        "gallery_crossheads":[],
        "radial_vault_meshes":[],
        "ring_arches":[],
        "gallery_returns":[],
    }
    for ob in scene.objects:
        if ob.type!="MESH":
            continue
        name=ob.name
        row_index=ob.get("cavea_row_index")
        # Show only the active Ring Wall 1–2 seating register in this cutaway.
        is_active_row=(row_index is not None and P["cavea_seat_start_row"]<=int(row_index)<P["cavea_seat_end_row"])
        is_tread=(name.startswith("Cavea | row ") and " sector 1 " in name and is_active_row)
        is_riser=(name.startswith("Cavea | row ") and " sector 1 riser " in name and is_active_row)
        is_web=(name.startswith("Radial stair support | lane 2 |")
                and "| full-height cavea retaining web" in name)
        is_head=(name.startswith("Radial stair support | lane 2 |")
                 and "| integrated gallery cross-head " in name)
        is_vault=(name.startswith(("Radial vault | tier 1 | bay 20 |",
                                   "Radial vault | tier 1 | bay 21 |",
                                   "Radial vault | tier 2 | bay 20 |",
                                   "Radial vault | tier 2 | bay 21 |"))
                  and ("| arch" in name or "| web" in name))
        is_ring_arch=(name.startswith(("Ambulacrum | level 1 | bay ",
                                       "Ambulacrum | level 2 | bay ",
                                       "Ambulacrum | level 3 | bay "))
                      and ("bay 20 |" in name or "bay 21 |" in name)
                      and "| arch" in name)
        is_gallery=name.startswith("Praecinctio | gallery ")
        keep=(is_tread or is_riser or is_web or is_head or is_vault
              or is_ring_arch or is_gallery)
        if keep:
            task94_selected.append(ob)
            if is_tread: task94_groups["cavea_treads"].append(ob)
            if is_riser: task94_groups["cavea_risers"].append(ob)
            if is_web: task94_groups["retaining_webs"].append(ob)
            if is_head: task94_groups["gallery_crossheads"].append(ob)
            if is_vault: task94_groups["radial_vault_meshes"].append(ob)
            if is_ring_arch: task94_groups["ring_arches"].append(ob)
            if is_gallery: task94_groups["gallery_returns"].append(ob)
    expected_rows={int(ob["cavea_row_index"]) for ob in task94_groups["cavea_treads"]}
    active_row_set=set(range(P["cavea_seat_start_row"],P["cavea_seat_end_row"]))
    if expected_rows!=active_row_set:
        raise RuntimeError("Task 97 exposed cutaway must include all 24 active seating courses")
    riser_rows={int(ob["cavea_row_index"]) for ob in task94_groups["cavea_risers"]}
    if riser_rows!=active_row_set:
        raise RuntimeError("Task 97 exposed cutaway must include matching risers for all active seating courses")
    if len(task94_groups["retaining_webs"])!=2:
        raise RuntimeError("Task 94 north lane must include both paired retaining webs")
    if len(task94_groups["gallery_crossheads"])!=6:
        raise RuntimeError("Task 94 north lane must include all six gallery cross-heads")
    if not task94_groups["radial_vault_meshes"] or not task94_groups["ring_arches"]:
        raise RuntimeError("Task 94 load-path view is missing radial-vault or ring-arch geometry")
    if not task94_groups["gallery_returns"]:
        raise RuntimeError("Task 94 load-path view is missing gallery return geometry")
    task94_visibility=[]
    for ob in scene.objects:
        if ob.type in {"MESH","CURVE","FONT"}:
            task94_visibility.append((ob.name,ob.hide_render))
            ob.hide_render=(ob not in task94_selected)
    task94_points=[ob.matrix_world @ Vector(corner)
                   for ob in task94_selected for corner in ob.bound_box]
    task94_min=Vector((min(p.x for p in task94_points),
                       min(p.y for p in task94_points),
                       min(p.z for p in task94_points)))
    task94_max=Vector((max(p.x for p in task94_points),
                       max(p.y for p in task94_points),
                       max(p.z for p in task94_points)))
    task94_center=(task94_min+task94_max)*.5
    task94_span=max(task94_max.y-task94_min.y,
                    task94_max.z-task94_min.z)
    # A true side-on orthographic section avoids the prior oblique view's
    # depth overlap. The reduced course set gives the web/cross-head/vault
    # junction enough pixels to read at the same output resolution.
    task94_cam=setup_camera(
        "Presentation | Task 97 exposed cavea structural cutaway",
        task94_center+Vector((178,0,0)),task94_center,72,
        OUT/"colosseum-cavea-load-path-section.png",
    )
    task94_cam.data.type="ORTHO"
    task94_cam.data.ortho_scale=max(30,task94_span*1.30)
    render_plate()
    for name,hidden in task94_visibility:
        existing=bpy.data.objects.get(name)
        if existing is not None:
            existing.hide_render=hidden
    # Restore the global presentation environment exactly after the two
    # diagnostics; temporary lights are removed before the editable model
    # is saved or exported.
    for light in task96_lights:
        bpy.data.objects.remove(light,do_unlink=True)
    world_bg.inputs["Strength"].default_value=task96_world_strength
    scene.view_settings.exposure=task96_exposure
    report["task94_cavea_load_path"]={
        "render":"colosseum-cavea-load-path-section.png",
        "selected_mesh_count":len(task94_selected),
        "cavea_tread_meshes":len(task94_groups["cavea_treads"]),
        "cavea_unique_tread_rows":len(expected_rows),
        "cavea_rows_in_exposed_cutaway":[row+1 for row in sorted(expected_rows)],
        "upper_cavea_hidden_for_diagnostic_only":True,
        "cavea_riser_meshes":len(task94_groups["cavea_risers"]),
        "cavea_unique_riser_rows":len(riser_rows),
        "north_lane_retaining_webs":len(task94_groups["retaining_webs"]),
        "north_lane_gallery_crossheads":len(task94_groups["gallery_crossheads"]),
        "radial_vault_meshes":len(task94_groups["radial_vault_meshes"]),
        "matching_ring_arches":len(task94_groups["ring_arches"]),
        "gallery_returns":len(task94_groups["gallery_returns"]),
        "uses_generated_masonry_meshes":True,
        "geometry_modified_for_render":False,
        "status":"Task 97 exposed north-east cutaway shows the 24 active Ring Wall 1–2 cavea courses with paired retaining webs, all six gallery cross-heads, both radial-vault tiers and matching ring arches/returns; geometry is unchanged",
    }

    # Task 95: validate the first active seating course (global row index 12).
    first_active_row=P["cavea_seat_start_row"]
    first_active_name="Cavea | row %02d "%(first_active_row+1)
    cavea_treads=[o for o in scene.objects if o.type=="MESH" and o.name.startswith(first_active_name) and " riser " not in o.name]
    cavea_risers=[o for o in scene.objects if o.type=="MESH" and o.name.startswith(first_active_name) and " riser " in o.name]
    tread_bearing_z=P["cavea_base_floor_top_z_m"]+first_active_row*P["cavea_row_rise"]
    # The first active riser now bears at the underside of the first
    # doubled-step tread; it no longer uses the preceding global grid row.
    riser_bearing_z=tread_bearing_z
    if not cavea_treads or not cavea_risers:
        raise RuntimeError("Task 95 requires tread and riser masonry for the first active seating row")
    tread_bottom_errors=[abs(float(o["cavea_tread_bottom_z_m"])-(tread_bearing_z+float(o.get("north_seating_lift_m",0.0)))) for o in cavea_treads]
    # The first northern riser starts directly beneath the first active
    # tread at the Ring Wall 1 arch-crown soffit (7.30 m). Southern risers
    # retain the original row-12 floor bearing datum. The north profile is
    # independent of the global 0.48 m row-rise grid, so its riser bearing
    # must not be reconstructed by adding the tread's global lift.
    riser_bottom_errors=[
        abs(float(o["cavea_riser_bottom_z_m"])-
            (north_cavea_seat_soffit_at_row(first_active_row)
             if abs(float(o.get("north_seating_lift_m",0.0)))>1e-9
             else riser_bearing_z))
        for o in cavea_risers
    ]
    if max(tread_bottom_errors+riser_bottom_errors)>.001:
        raise RuntimeError("Task 95 first active tread and riser must match their row-12 bearing datums")
    run_m=(P["outer_rx"]-8-(P["arena_rx"]+3))/P["cavea_rows"]
    report["task95_cavea_base_bearing"]={
        "first_active_row_index":first_active_row,
        "first_active_row_number":first_active_row+1,
        "first_active_tread_bearing_datum_z_m":tread_bearing_z,
        "first_active_riser_bearing_datum_z_m":riser_bearing_z,
        "first_row_tread_meshes":len(cavea_treads),
        "first_row_riser_meshes":len(cavea_risers),
        "max_tread_bearing_datum_error_m":max(tread_bottom_errors),
        "max_riser_bearing_datum_error_m":max(riser_bottom_errors),
        "tread_thickness_m":.26,
        "row_rise_m":P["cavea_row_rise"],
        "row_run_m":run_m,
        "nominal_slope_deg":math.degrees(math.atan(P["cavea_row_rise"]/run_m)),
        "north_seat_profile_start_soffit_z_m":P["north_cavea_seat_start_soffit_z_m"],
        "north_seat_profile_end_top_z_m":P["north_cavea_seat_end_top_z_m"],
        "southern_collapse_preserved":True,
        "status":"first active tread soffits and riser feet match the first doubled-step seating course datum",
    }
    (OUT/"build-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    scene.camera=hero_cam if RENDER_QUALITY == "preview" else exterior_cam
    progress("START saving editable Blender project")
    save_started = time.perf_counter()
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"colosseum.blend"))
    progress("DONE saving editable Blender project (%.1fs)" % (time.perf_counter()-save_started))
    if RENDER_QUALITY == "preview":
        full_preview_files={
            "colosseum-south.png",
            "colosseum-exterior.png",
            "colosseum-three-quarter.png",
            "colosseum-interior-wall.png",
            "colosseum-top.png",
            "colosseum-stair-supports.png",
            "colosseum-cutaway.png",
            "colosseum-inner-bearing-plan.png",
            "colosseum-inner-bearing-elevation.png",
            "colosseum-inner-bearing-closeup.png",
            "colosseum-stair-support-connection.png",
            "colosseum-radial-vault-bearing.png",
            "colosseum-radial-vault-section.png",
            "colosseum-bay21-passage-section.png",
            "colosseum-passage-bay-interface-3d.png",
            "colosseum-lane2-longitudinal-section.png",
            "colosseum-radial-vault-bearing-interface.png",
            "colosseum-cavea-masonry-profile.png",
            "colosseum-cavea-load-path-section.png",
        }
        quick_preview_files={
            "colosseum-three-quarter.png",
            "colosseum-interior-wall.png",
            "colosseum-top.png",
            "colosseum-cutaway.png",
            "colosseum-inner-bearing-plan.png",
            "colosseum-inner-bearing-elevation.png",
        }
        expected_preview_files=(
            quick_preview_files if PREVIEW_PROFILE == "quick"
            else full_preview_files
        )
        actual_preview_files={record["file"] for record in _RENDER_RECORDS}
        if actual_preview_files != expected_preview_files or len(_RENDER_RECORDS) != len(expected_preview_files):
            raise RuntimeError(
                "Preview render set incomplete. Expected %s; got %s" %
                (sorted(expected_preview_files), sorted(actual_preview_files))
            )
        preview_report={
            "quality":"preview",
            "profile":PREVIEW_PROFILE,
            "eevee_render_samples":preview_samples,
            "commit":os.environ.get("COLOSSEUM_BUILD_COMMIT","unknown"),
            "generated_at":time.time(),
            "renders":_RENDER_RECORDS,
            "all_renders_present":bool(_RENDER_RECORDS) and all(r["exists"] and r["bytes"]>10000 for r in _RENDER_RECORDS),
            "editable_blend":str(OUT/"colosseum.blend"),
            "geometry_report":str(OUT/"build-report.json"),
        }
        # Export a browser-viewable GLB for the development viewer as well as
        # the editable .blend. Section helper meshes are deliberately excluded:
        # they exist only to make the dedicated cutaway render read correctly.
        progress("START optimized GLB export")
        export_started = time.perf_counter()
        browser_export_stats=export_optimized_browser_glb(OUT/"colosseum.glb")
        glb_path = OUT/"colosseum.glb"
        if not glb_path.is_file() or glb_path.stat().st_size < 100_000:
            raise RuntimeError("Browser GLB export missing or unexpectedly small")
        preview_report["browser_model"] = {
            "file": glb_path.name,
            "bytes": glb_path.stat().st_size,
            **browser_export_stats,
        }
        (OUT/"preview-renders.json").write_text(
            json.dumps(preview_report,indent=2)+"\n",encoding="utf-8")
        progress("DONE GLB export (%.1fs; %d bytes)" %
                 (time.perf_counter()-export_started, glb_path.stat().st_size))
        progress("PREVIEW complete: saved editable .blend, browser GLB and %d review renders" % len(_RENDER_RECORDS))
        print("COLOSSEUM_BUILD_REPORT="+json.dumps(report), flush=True)
        print("COLOSSEUM_PREVIEW_REPORT="+json.dumps(preview_report), flush=True)
        return
    # The closed "Section |" rings exist only to make the cutaway render read
    # as a proper archaeological section. They are hidden in the normal render
    # but hide_render is not a glTF visibility flag, so explicitly exclude
    # these helper meshes from the browser model instead of exporting a false
    # complete outer oval.
    progress("START optimized GLB export")
    export_started = time.perf_counter()
    export_optimized_browser_glb(OUT/"colosseum.glb")
    progress("DONE optimized GLB export (%.1fs)" % (time.perf_counter()-export_started))
    print("COLOSSEUM_BUILD_REPORT="+json.dumps(report), flush=True)
    progress("BUILD COMPLETE")

if __name__=="__main__":
    main()

# Rebuild trigger: restore the earlier architectural-systems baseline for visual review.

# CI profile wiring: quick push renders and full manual structural review.