import * as THREE from "three";
import { OUTER_RECEIVING_DATUM, WALL_REGISTER } from "./wall-geometry-register.js";

const BAYS=80, ROWS=48, OUTER=[99,83], ARENA=[43,27];
const SPACING=1.25, BEARING=.72, RISE=.48;
const BASE_Z=1.84;
// Every annular floor must stop at the inside face of the separately-built
// inner receiving wall. Keep this datum tied to that wall's own register and
// 1.5 m centreline offset so no gallery slab projects through its masonry.
const INNER_WALL_CENTER_RX=OUTER_RECEIVING_DATUM.rx+1.5;
const INNER_WALL_CENTER_RY=OUTER_RECEIVING_DATUM.ry+1.5;
const INNER_WALL_INNER_RX=INNER_WALL_CENTER_RX-WALL_REGISTER.wallDepth/2;
const INNER_WALL_INNER_RY=INNER_WALL_CENTER_RY-WALL_REGISTER.wallDepth/2;
// Secondary seating vomitoria share the annular circulation system with the four main radial routes.
const SMALL_VOMITORIA_ANGLES=[.62,2.50];
// Upper-storey elevations follow the actual bearing datums:
// Level 4 / inner ring starts on the Level 2 annular wall head;
// its outer ring starts on the crown of the Level 4 radial vault;
// Level 5 starts on the Level 4 outer-ring wall head.
const STACK_OFFSETS={ring2:6.62,ring3:7.48,upperRing3:14.10};
const mat=(m)=>m;
// The archaeological southern collapse removes the two outer ambulatory rings.
// Keep the innermost ring as the surviving inner structure; outer rings, vaults,
// galleries and upper cavea are clipped to the same documented open sector.
const SOUTHERN_COLLAPSE=[THREE.MathUtils.degToRad(195),THREE.MathUtils.degToRad(345)];
// The two continuous attic end triangles are at inner-wall bays 24 and 32.
// Remove only the intervening Ring 3 arcade span (bays 25–31), leaving
// both triangular end walls and every neighbouring ring bay intact.
const NORTHERN_TRIANGLE_OPENING=[THREE.MathUtils.degToRad(112.5),THREE.MathUtils.degToRad(139.5)];
function isAngleInSector(angle,sector){
  const a=(angle%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  return a>=sector[0]&&a<=sector[1];
}
function isSouthernCollapseAngle(angle){
  const degrees=(THREE.MathUtils.radToDeg(angle)%360+360)%360;
  return degrees>=195&&degrees<=345;
}

function mesh(group,name,vertices,indices,material){
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const o=new THREE.Mesh(g,material);o.name=name;o.castShadow=true;o.receiveShadow=true;group.add(o);return o;
}
function ellipse(rx,ry,a,y=0){return new THREE.Vector3(rx*Math.cos(a),y,ry*Math.sin(a));}
function ringRadii(row){
  const t=row/ROWS,rx0=ARENA[0]+3,ry0=ARENA[1]+3,rx1=OUTER[0]-8,ry1=OUTER[1]-8;
  const offset=row===12?-SPACING:row===24?0:SPACING;
  return [rx0+(rx1-rx0)*t+offset,ry0+(ry1-ry0)*t+offset];
}
function normalAt(rx,ry,a){
  const n=new THREE.Vector3(Math.cos(a)/rx,0,Math.sin(a)/ry);return n.normalize();
}
function tangentAt(rx,ry,a){
  return new THREE.Vector3(-rx*Math.sin(a),0,ry*Math.cos(a)).normalize();
}
// Reuse immutable box buffers for repeated inner-structure masonry sizes.
// Each block remains a separate mesh with its own transform, name and shadows.
const innerBoxGeometryCache = new Map();
function sharedInnerBoxGeometry(width, height, depth) {
  const key = [width, height, depth].join("|");
  let geometry = innerBoxGeometryCache.get(key);
  if (!geometry) {
    geometry = new THREE.BoxGeometry(width, height, depth);
    innerBoxGeometryCache.set(key, geometry);
  }
  return geometry;
}
function addBlock(group,name,center,tangent,normal,w,d,h,material){
  const o=new THREE.Mesh(sharedInnerBoxGeometry(w,h,d),material);o.name=name;
  o.position.copy(center);o.rotation.y=Math.atan2(-tangent.z,tangent.x);
  o.castShadow=true;o.receiveShadow=true;group.add(o);return o;
}
function annularFloor(group,name,rx0,ry0,rx1,ry1,y,thickness,material,segments=640,radialThroat=false,openSector=null,includeSector=null,excludeSectors=[],clipSector=null,clippedOuterRadii=null){
  const v=[],idx=[],stride=segments+1;
  for(const yy of [y-thickness,y]){
    for(const [ri,[rx,ry]] of [[rx0,ry0],[rx1,ry1]].entries()){
      for(let i=0;i<=segments;i++){
        const a=i/segments*Math.PI*2;
        const clipped=ri===1&&clipSector&&clippedOuterRadii&&a>=clipSector[0]&&a<=clipSector[1];
        const sourceRx=clipped?clippedOuterRadii[0]:rx;
        const sourceRy=clipped?clippedOuterRadii[1]:ry;
        // Bound both edges, not just the outer loop: a floor that already
        // reaches the wall line must collapse cleanly rather than reverse
        // its triangles or pass through the receiving wall.
        const drawRx=Math.min(sourceRx,INNER_WALL_INNER_RX);
        const drawRy=Math.min(sourceRy,INNER_WALL_INNER_RY);
        v.push(drawRx*Math.cos(a),yy,drawRy*Math.sin(a));
      }
    }
  }
  const f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  // Keep a 6.2 m clear radial throat at each cardinal stair axis. This
  // option is used only for the vault springing courses, never for the
  // annular gallery walking floors that must remain continuous.
  // Use the local transverse ellipse radius: ry east/west, rx north/south.
  // Match the radial-vault web exclusions exactly: both the four cardinal
  // stairways and the secondary vomitoria need an uninterrupted 6.2 m
  // springing-course throat. Use each axis's local transverse ellipse radius
  // so oblique passages receive the same measured clear width.
  const passageAxes=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  // The opening width is measured perpendicular to the radial passage
  // centreline, not along the ellipse tangent. For an ellipse point
  // (rx*cos(a), ry*sin(a)), that transverse radius is rx*ry divided by
  // the centreline's radial distance. This also reproduces the cardinal
  // rule (ry east/west, rx north/south) without an oblique-axis shortcut.
  const passageHalfAngleAt=axis=>{
    const innerRadial=Math.hypot(rx0*Math.cos(axis),ry0*Math.sin(axis));
    const outerRadial=Math.hypot(rx1*Math.cos(axis),ry1*Math.sin(axis));
    const innerTransverse=rx0*ry0/innerRadial;
    const outerTransverse=rx1*ry1/outerRadial;
    return Math.asin(Math.min(.99,3.10/Math.min(innerTransverse,outerTransverse)));
  };
  const passageCuts=radialThroat?passageAxes.map(axis=>({
    axis,halfAngle:passageHalfAngleAt(axis)
  })):[];
  const blockedSegments=Array(segments).fill(false);
  for(let i=0;i<segments;i++){
    const a=(i+.5)/segments*Math.PI*2;
    const inOpenSector=openSector&&a>=openSector[0]&&a<=openSector[1];
    const outsideIncludedSector=includeSector&&(a<includeSector[0]||a>includeSector[1]);
    const inExcludedSector=excludeSectors.some(([start,end])=>a>=start&&a<=end);
    if(inOpenSector||outsideIncludedSector||inExcludedSector)continue;
    const blocked=passageCuts.some(({axis,halfAngle})=>{
      const delta=Math.atan2(Math.sin(a-axis),Math.cos(a-axis));
      return Math.abs(delta)<halfAngle;
    });
    blockedSegments[i]=!!blocked;
    if(blocked)continue;
    const j=i+1;
    f(i,j,stride+j,stride+i);f(2*stride+i,2*stride+j,3*stride+j,3*stride+i);
    f(i,2*stride+i,2*stride+j,j);f(stride+j,3*stride+j,3*stride+i,stride+i);
  }
  // A skipped throat segment leaves a real radial cut through the springing
  // course. Cap each transition so its four exposed masonry layers terminate
  // cleanly instead of leaving open, flickering cross-sections at the passage.
  if(radialThroat){
    for(let i=0;i<segments;i++){
      const previous=blockedSegments[(i-1+segments)%segments];
      const current=blockedSegments[i];
      if(previous===current)continue;
      const innerBottom=i,outerBottom=stride+i;
      const innerTop=2*stride+i,outerTop=3*stride+i;
      if(previous&&!current){
        f(innerBottom,innerTop,outerTop,outerBottom);
      }else{
        f(innerBottom,outerBottom,outerTop,innerTop);
      }
    }
  }
  if(includeSector){
    const first=Math.max(0,Math.ceil(includeSector[0]/(Math.PI*2)*segments));
    const last=Math.min(segments,Math.floor(includeSector[1]/(Math.PI*2)*segments));
    f(first,2*stride+first,3*stride+first,stride+first);
    f(last,stride+last,3*stride+last,2*stride+last);
  }else{
    f(0,stride,3*stride,2*stride);const e=segments;f(e,2*stride+e,3*stride+e,stride+e);
  }
  return mesh(group,name,v,idx,material);
}
function annularWall(group,name,rx,ry,innerOffset,outerOffset,z0,z1,material,segments=640,openSector=null,additionalOpenSectors=[]){
  // Build the annular bearing wall as individual curved masonry bays.
  // Each segment follows the same 80-bay register as the radial partitions,
  // while passage throats and the southern collapse remain fully open.
  const passageAngles=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  // Leave the northern half of this bearing ring to the matching 80-bay
  // masonry segments built by southern-interior.js. The south remains open
  // for the collapsed-sector fragments; cardinal and secondary passages stay clear.
  const northSector=[THREE.MathUtils.degToRad(15),THREE.MathUtils.degToRad(165)];
  const cuts=passageAngles.map(a=>{
    // Measure the clear width perpendicular to each radial passage axis.
    // The ellipse's transverse radius is rx*ry divided by its radial radius.
    const radialRadius=Math.hypot(rx*Math.cos(a),ry*Math.sin(a));
    const transverseRadius=rx*ry/radialRadius;
    const halfAngle=Math.asin(Math.min(.99,3.10/transverseRadius));
    return [a-halfAngle,a+halfAngle];
  });
  const bayAngle=2*Math.PI/BAYS;
  for(let bay=0;bay<BAYS;bay++){
    const bayStart=bay*bayAngle+.0018;
    const bayEnd=(bay+1)*bayAngle-.0018;
    const bayMid=(bayStart+bayEnd)/2;
    if((openSector&&isAngleInSector(bayMid,openSector))||
       additionalOpenSectors.some(sector=>isAngleInSector(bayMid,sector))||
       (bayMid>=northSector[0]&&bayMid<=northSector[1]))continue;
    let pieces=[[bayStart,bayEnd]];
    const allCuts=[...cuts,northSector,...(openSector?[openSector]:[])];
    for(const [cut0,cut1] of allCuts){
      for(const shift of [-Math.PI*2,0,Math.PI*2]){
        const lo=cut0+shift,hi=cut1+shift;
        pieces=pieces.flatMap(([p0,p1])=>{
          if(hi<=p0||lo>=p1)return [[p0,p1]];
          const remain=[];
          if(lo>p0)remain.push([p0,lo]);
          if(hi<p1)remain.push([hi,p1]);
          return remain;
        });
      }
    }
    for(let part=0;part<pieces.length;part++){
      const [a0,a1]=pieces[part];
      if(a1-a0<.001)continue;
      const steps=Math.max(3,Math.ceil(segments*(a1-a0)/(Math.PI*2)));
      const v=[],idx=[],loops=[[innerOffset,z0],[outerOffset,z0],[innerOffset,z1],[outerOffset,z1]];
      for(const [offset,z] of loops)for(let i=0;i<=steps;i++){
        const a=a0+(a1-a0)*i/steps,n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,offset);
        v.push(p.x,z,p.z);
      }
      const stride=steps+1,f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
      for(let i=0;i<steps;i++){const j=i+1;
        f(i,j,stride+j,stride+i);f(2*stride+i,3*stride+i,3*stride+j,2*stride+j);
        f(i,2*stride+i,2*stride+j,j);f(stride+j,3*stride+j,3*stride+i,stride+i);
      }
      f(0,stride,3*stride,2*stride);const e=steps;f(e,2*stride+e,3*stride+e,stride+e);
      const wall=mesh(group,name,v,idx,material);
      wall.name=name+` | radial bay ${bay+1} | segment ${part+1}`;
    }
  }
}
function archRing(group,name,center,tangent,normal,width,rise,spring,depth,material,steps=16){
  const v=[],idx=[],half=width/2;
  for(const side of [-1,1])for(const r of [0,1]){
    // A deep voussoir ring: the extrados grows outward from the intrados,
    // while the separate depth below gives the arch a real masonry barrel.
    // Keep the extrados within the same span as the intrados. The former
    // 820 mm widening at each end created short radial beam-like projections
    // beyond the annular boundary in the northern top view.
    // Retain a modest springing bearing at both ends. With identical
    // intrados/extrados half-spans, the two curves collapse onto the same
    // points at the spring line, creating zero-area triangles and a
    // mathematically zero-thickness arch tip. A 180 mm radial bearing keeps
    // the voussoir ring closed without restoring the former 820 mm overhang.
    const hw=half+r*.18,h=rise+r*.82;
    for(let i=0;i<=steps;i++){
      const a=Math.PI*i/steps,u=hw*Math.cos(a),z=spring+h*Math.sin(a);
      v.push(center.x+tangent.x*u+normal.x*side*depth/2,z,center.z+tangent.z*u+normal.z*side*depth/2);
    }
  }
  const n=steps+1,L=2*n,ix=(side,r,i)=>side*L+r*n+i,f=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  for(let i=0;i<steps;i++){
    f(ix(0,0,i),ix(0,0,i+1),ix(0,1,i+1),ix(0,1,i));
    f(ix(1,0,i+1),ix(1,0,i),ix(1,1,i),ix(1,1,i+1));
    f(ix(0,0,i),ix(1,0,i),ix(1,0,i+1),ix(0,0,i+1));
    f(ix(0,1,i+1),ix(1,1,i+1),ix(1,1,i),ix(0,1,i));
  }
  f(ix(0,0,0),ix(0,1,0),ix(1,1,0),ix(1,0,0));
  f(ix(0,0,steps),ix(1,0,steps),ix(1,1,steps),ix(0,1,steps));
  return mesh(group,name,v,idx,material);
}
function buildAnnularGalleryEdge(group,name,rx,ry,offset,y,mats,openSector=null,additionalOpenSectors=[]){
  // Low masonry parapets define the annular walking galleries. Their gaps
  // are cut around the exact radial-passage centre-lines, not approximated
  // by omitting whichever 80-bay block happens to be nearest a cardinal axis.
  // Keep a clear 6.2 m throat so the passage floor, cheek walls and vault
  // can meet the ambulatory without a parapet, pier or return blocking it.
  const height=1.12,thickness=.62,bayAngle=2*Math.PI/BAYS;
  const passageAngles=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  const openingHalfAngle=(angle)=>{
    // Keep parapet openings measured across the radial passage centreline,
    // matching the bearing-wall and springing-course throat calculations.
    const radialRadius=Math.hypot(rx*Math.cos(angle),ry*Math.sin(angle));
    const transverseRadius=rx*ry/radialRadius;
    return Math.asin(Math.min(.99,3.10/transverseRadius));
  };
  for(let i=0;i<BAYS;i++){
    const bayStart=i*bayAngle+.0018,bayEnd=(i+1)*bayAngle-.0018;
    const bayMid=(bayStart+bayEnd)/2;
    if((openSector&&isAngleInSector(bayMid,openSector))||
       additionalOpenSectors.some(sector=>isAngleInSector(bayMid,sector)))continue;
    let pieces=[[bayStart,bayEnd]];
    for(const angle of passageAngles){
      const half=openingHalfAngle(angle);
      // Test adjacent 2π copies as well: the +X opening straddles the
      // 0/2π seam, so clipping only its negative-angle copy leaves the final
      // parapet bay intact and projecting into the stair mouth.
      for(const shift of [-Math.PI*2,0,Math.PI*2]){
        const cutStart=angle-half+shift,cutEnd=angle+half+shift;
        pieces=pieces.flatMap(([lo,hi])=>{
          if(cutEnd<=lo||cutStart>=hi)return [[lo,hi]];
          const remaining=[];
          if(cutStart>lo)remaining.push([lo,cutStart]);
          if(cutEnd<hi)remaining.push([cutEnd,hi]);
          return remaining;
        });
      }
    }
    for(let piece=0;piece<pieces.length;piece++){
      const [a0,a1]=pieces[piece];
      if(a1-a0<.001)continue;
      const a=(a0+a1)/2;
      const tangent=tangentAt(rx,ry,a),normal=normalAt(rx,ry,a);
      const p=ellipse(rx,ry,a).addScaledVector(normal,offset);
      const arcLength=(a1-a0)*Math.hypot(rx*Math.sin(a),ry*Math.cos(a));
      if(arcLength<.35)continue;
      const center=new THREE.Vector3(p.x,y+height/2,p.z);
      addBlock(group,name+` | masonry parapet bay ${i+1} segment ${piece+1}`,center,tangent,normal,
        arcLength-.12,thickness,height,mats.tufa);
    }
  }
}
function buildArcadeStory(group,level,offsetY,mats){
  const row=level*12, [rx,ry]=ringRadii(row);
  // Clear every annular level across the southern sector for a clean rebuild.
  const openSector=SOUTHERN_COLLAPSE;
  const removeRing3FrontSpan=level===3&&offsetY<.01?[NORTHERN_TRIANGLE_OPENING]:[];
  // Each arcade storey is tied to its own 12-row structural datum.
  // Keep the independent stacked-story offset separate and apply it once.
  const storeyBase=(level-1)*12*RISE+offsetY;
  const galleryZ=1.8+row*RISE+.04+offsetY;
  const spring=galleryZ-3, floorTop=1.84+storeyBase;
  // Extend the ground-level Ring Wall 3 base across the southern span and
  // out to the inner face of the inner wall, at the level-one storey break.
  const ring3LevelOneBase=level===3&&offsetY<.01;
  const centralBearingOpenSector=(level===2&&offsetY<.01)||ring3LevelOneBase?null:openSector;
  const centralBearingOuterRx=ring3LevelOneBase?INNER_WALL_INNER_RX:rx+BEARING+1.55;
  const centralBearingOuterRy=ring3LevelOneBase?INNER_WALL_INNER_RY:ry+BEARING+1.55;
  // Ring Wall 3 has three stacked base courses (Levels 1–3). Keep their
  // finish consistently pure white without recolouring the surrounding walls.
  const ringWall3BaseMaterial=mats.pale.clone();
  ringWall3BaseMaterial.color.setHex(0xffffff);
  annularFloor(group,ring3LevelOneBase
    ? "Ring Wall 3 | level 1 pure-white base to inner-wall inner face"
    : `Ring Wall ${level} | level base | central annular bearing floor`,
    rx+BEARING-1.55,ry+BEARING-1.55,centralBearingOuterRx,centralBearingOuterRy,
    floorTop,1.06,level===3?ringWall3BaseMaterial:mats.tufa,Math.max(640,BAYS*8),false,centralBearingOpenSector);
  // The radial vomitoria rise with the cavea. Set each annular walking
  // surface from the same radial/elevation profile so the corridor junction
  // meets the radial passage at its actual height rather than the lower
  // foundation datum of the arcade piers.
  const corridorY=galleryZ+.26;
  // Keep only the lowest raised-storey southern bay infill.
  // Remove the next higher infill as well as the three stacked upper extensions.
  if(level===2&&offsetY<.01){
    const [partition2Rx,partition2Ry]=ringRadii(24);
    const [partition4Rx,partition4Ry]=ringRadii(36);
    annularFloor(group,`South | L${level} | register 3 floor between radial partitions 2 and 4`,
      partition2Rx+BEARING+1.4,partition2Ry+BEARING+1.4,
      partition4Rx+BEARING-1.4,partition4Ry+BEARING-1.4,
      corridorY,.52,mats.pale,Math.max(960,BAYS*12),false,null,SOUTHERN_COLLAPSE);
  }
  // Distinct inner and outer ambulatory routes: continuous 3.0 m wide,
  // 520 mm deep masonry walking slabs, with a small overlap into the
  // central bearing floor and no infill across the arcade openings.
  annularFloor(group,`Ambulacrum L${level} | inner annular corridor walking floor`,
    rx+BEARING-4.4,ry+BEARING-4.4,rx+BEARING-1.4,ry+BEARING-1.4,
    corridorY,.52,mats.pale,Math.max(640,BAYS*8),false,openSector);
  if(level===3){

    // The outermost ring's ambulatory is the final annular passage between
    // the third concentric bearing wall and the inner face of the primary
    // façade. The two inner ring galleries remain separate: their radial
    // vault tiers already connect them to the next bearing wall inward.
    // Map this stacked gallery datum to the matching façade storey.
    const facadeLevelIndex=offsetY<1?1:offsetY<10?2:3;
    const facadeScale=1-facadeLevelIndex*.006;
    const facadeInnerRx=99*facadeScale-3.2;
    const facadeInnerRy=83*facadeScale-3.2;
    const ambulatoryInnerRx=rx+BEARING+1.4;
    const ambulatoryInnerRy=ry+BEARING+1.4;
    // In the north, keep the outer ambulatory deck only as far as the
    // outside edge of the seating/cavea. The unsupported strip beyond that
    // boundary is removed, while the floor inside the seating edge remains.
    const northSeatingEdge=[THREE.MathUtils.degToRad(15),THREE.MathUtils.degToRad(165)];
    // This clip belongs only to the outer ambulatory walking deck.
    // Keep it independent of the three 3.45 m bearing-base courses.
    const northSeatOuterRx=OUTER[0]-6,northSeatOuterRy=OUTER[1]-6;
    // The ground-level Ring Wall 3 outer-side base directly below the seating
    // is intentionally omitted. Keep the upper Ring 3 ambulatory decks intact.
    if(!(level===3&&offsetY<.01)){
      annularFloor(group,`Ambulacrum L${level} | outer ambulatory floor to façade inner face`,
        ambulatoryInnerRx,ambulatoryInnerRy,facadeInnerRx,facadeInnerRy,
        corridorY,.52,mats.pale,Math.max(960,BAYS*12),false,openSector,null,[],northSeatingEdge,[northSeatOuterRx,northSeatOuterRy]);
    }

    // No radial relieving arches are added between the outer ambulatory
    // and façade; the gallery floor remains clear beneath its ring-wall edge.
  }else{
    // Complete the Level 2 outer ambulatory between radial partition
    // registers 3 and 4 as a single 360-degree circulation circuit.
    // This is the existing 3 m walking floor, at its original corridor
    // datum and thickness; do not fill the neighbouring collapsed rings.
    const outerGalleryOpenSector=(level===2&&offsetY<.01)?null:openSector;
    annularFloor(group,`Ambulacrum L${level} | outer annular corridor walking floor`,
      rx+BEARING+1.4,ry+BEARING+1.4,rx+BEARING+4.4,ry+BEARING+4.4,
      corridorY,.52,mats.pale,Math.max(640,BAYS*8),false,outerGalleryOpenSector);

  }
  // The annular bearing ring starts just above the arch extrados, not midway
  // through the arch crown. This gives the crown a positive masonry overlap
  // while preserving the open arcade below it.
  const wallBottom=galleryZ+.12;
  const wallTop=galleryZ+.86;
  // A substantial 2.1 m annular parapet/bearing wall. It remains above the
  // arcade crown so the arch openings stay visibly open through the gallery.
  annularWall(group,`Ambulacrum L${level} | 2.8 m thick annular bearing wall`,rx,ry,BEARING-1.4,BEARING+1.4,
    wallBottom,wallTop,mats.tufa,Math.max(640,BAYS*8),openSector,removeRing3FrontSpan);
  const passageAngles=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  const throatHalfAngleAt=(angle)=>{
    // Use the radial passage's perpendicular clearance, consistent with
    // the annular wall, parapet and springing-course openings.
    const radialRadius=Math.hypot(rx*Math.cos(angle),ry*Math.sin(angle));
    const transverseRadius=rx*ry/radialRadius;
    return Math.asin(Math.min(.99,3.10/transverseRadius));
  };
  for(let i=0;i<BAYS;i++){
    const a=2*Math.PI*i/BAYS;
    if(isAngleInSector(a,openSector)||removeRing3FrontSpan.some(sector=>isAngleInSector(a,sector)))continue;
    const pierBlocked=passageAngles.some(angle=>{
      const delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
      return Math.abs(delta)<throatHalfAngleAt(angle)+.035;
    });
    if(!pierBlocked){
      const t=tangentAt(rx,ry,a),n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,BEARING);
      // Continue the existing lowest-ring arcade piers—not a new solid
      // annular wall—through the ground-level bearing slab into the foundation.
      // Upper ring piers remain supported by their existing radial vaults and
      // annular bearing courses; only the ground-storey piers reach site datum.
      const pierTop=spring+.15,pierBase=level===1?-.2:floorTop-.30;
      const pierCenter=new THREE.Vector3(p.x,(pierTop+pierBase)/2,p.z);
      addBlock(group,`Ambulacrum L${level} | full-depth bearing pier ${i+1}`,pierCenter,t,n,2.0,2.55,pierTop-pierBase,mats.tufa);
    }
    const aa=2*Math.PI*(i+.5)/BAYS;
    if(isAngleInSector(aa,openSector)||removeRing3FrontSpan.some(sector=>isAngleInSector(aa,sector)))continue;
    const archBlocked=passageAngles.some(angle=>{
      const delta=Math.atan2(Math.sin(aa-angle),Math.cos(aa-angle));
      return Math.abs(delta)<throatHalfAngleAt(angle)+.055;
    });
    if(archBlocked)continue;
    const tt=tangentAt(rx,ry,aa),nn=normalAt(rx,ry,aa),c=ellipse(rx,ry,aa).addScaledVector(nn,BEARING);
    const spacing=2*Math.PI/BAYS*Math.hypot(rx*Math.sin(aa),ry*Math.cos(aa));
    const gap=Math.min(.95,Math.max(.35,spacing-1.35)),width=spacing-gap;
    archRing(group,`Ambulacrum L${level} | bay ${i+1} | 2.6 m deep voussoir arch`,c,tt,nn,width,2.15,spring,2.6,mats.concrete,24);
    const crown=spring+2.15+.82;
    const sb=crown-.08,st=wallBottom+.10;
    const blockCenter=c.clone();blockCenter.y=(sb+st)/2;
    addBlock(group,`Ambulacrum L${level} | bay ${i+1} | keyed spandrel masonry`,blockCenter,tt,nn,spacing-.35,2.65,st-sb,mats.tufa);
  }
  // Sixteen heavy radial buttresses continue the annular wall down to the
  // bearing floor. They are deliberately aligned with arcade piers, so the
  // upper ring cannot read as a detached floating band.
  for(let i=0;i<16;i++){
    const bay=i*(BAYS/16),a=2*Math.PI*bay/BAYS;
    if(isAngleInSector(a,openSector)||removeRing3FrontSpan.some(sector=>isAngleInSector(a,sector)))continue;
    const blocked=passageAngles.some(angle=>{
      const delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
      return Math.abs(delta)<throatHalfAngleAt(angle)+.05;
    });
    if(blocked)continue;
    const n=normalAt(rx,ry,a),p=ellipse(rx,ry,a).addScaledVector(n,BEARING);
    const t=tangentAt(rx,ry,a);
    const c=new THREE.Vector3(p.x,(floorTop+wallTop)/2,p.z);
    addBlock(group,`Ambulacrum L${level} | floor-to-ring radial buttress ${i+1}`,
      c,t,n,2.35,2.85,wallTop-floorTop,mats.tufa);
  }
  // Bound the annular walking surfaces with substantial parapet masonry.
  // The central bearing wall divides the paired galleries; these outer edges
  // complete their enclosure while retaining four radial-vomitorium openings.
  buildAnnularGalleryEdge(group,`Ambulacrum L${level} | inner gallery parapet`,
    rx,ry,BEARING-4.4,corridorY,mats,openSector,removeRing3FrontSpan);
  if(level!==3){
    buildAnnularGalleryEdge(group,`Ambulacrum L${level} | outer gallery parapet`,
      rx,ry,BEARING+4.4,corridorY,mats,openSector,removeRing3FrontSpan);
  }
}
function buildVaultTier(group,tier,mats){
  const lower=tier*12,upper=(tier+1)*12;
  const [rx0,ry0]=ringRadii(lower),[rx1,ry1]=ringRadii(upper);
  const bearing=(rx,ry,a)=>ellipse(rx,ry,a).addScaledVector(normalAt(rx,ry,a),BEARING);
  // The three ambulacra share a normalized first-storey bearing datum.
  // The radial vault webs span between their concentric bearing rings.
  const galleryDatum=1.8+lower*RISE+.04;
  const spring=galleryDatum-1.10;
  const meanRibRise=.20;
  // Radial voussoir ribs are intentionally omitted. They created exposed
  // spoke-like arch members at the inner/outer edges and directly beneath
  // the annular gallery floors. The continuous double-curved vault webs below
  // remain, supported by the inner and outer annular springing courses.
  // Double-curved intrados panels form the continuous vault surface.
  const angularSteps=16,radialSteps=24;
  const layerSize=(angularSteps+1)*(radialSteps+1);
  for(let i=0;i<BAYS;i++){
    const a0=2*Math.PI*(i+.5)/BAYS,a1=2*Math.PI*(i+1.5)/BAYS;
    const bayCenter=(a0+a1)/2;
    if(isSouthernCollapseAngle(bayCenter))continue;
    // Apply the same full-bay exclusion to the web panels as to their ribs.
    // Skipping only the rib leaves a solid double-curved shell across the
    // passage axis, which closes the vomitorium overhead.
    const passageAxes=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
    // Clear the complete web bay wherever it overlaps the required throat;
    // testing only its centre leaves the adjacent panel corners in the route.
    const passageHalfAngle=(a)=>Math.asin(Math.min(.99,3.10/
      Math.hypot(rx0*Math.sin(a),ry0*Math.cos(a))));
    const halfBay=(a1-a0)/2;
    const passageBay=passageAxes.some(a=>
      Math.abs(Math.atan2(Math.sin(bayCenter-a),Math.cos(bayCenter-a)))<
        passageHalfAngle(a)+halfBay);
    if(passageBay)continue;
    const lo0=bearing(rx0,ry0,a0),lo1=bearing(rx0,ry0,a1);
    const hi0=bearing(rx1,ry1,a0),hi1=bearing(rx1,ry1,a1);
    const vertices=[],indices=[];
    const surfacePoint=(u,t)=>{
      const low=lo0.clone().lerp(lo1,u);
      const high=hi0.clone().lerp(hi1,u);
      const p=low.lerp(high,t);
      const radialProfile=Math.sqrt(Math.max(0,1-(2*t-1)**2));
      const bayProfile=Math.sqrt(Math.max(0,1-(2*u-1)**2));
      const radialRib=meanRibRise*radialProfile;
      const radialCrown=.60*radialProfile*bayProfile;
      const crossBayCrown=.80*radialProfile*bayProfile;
      return new THREE.Vector3(p.x,spring+radialRib+radialCrown+crossBayCrown,p.z);
    };
    // Offset the extrados along the actual curved-shell normal, not vertically.
    // This keeps the concrete web a consistent 720 mm thick through its crown
    // and springing transitions instead of producing a leaning sheet edge.
    for(let layer=0;layer<2;layer++){
      for(let ai=0;ai<=angularSteps;ai++){
        const u=ai/angularSteps;
        for(let ri=0;ri<=radialSteps;ri++){
          const t=ri/radialSteps;
          const p=surfacePoint(u,t);
          const du=surfacePoint(Math.min(1,u+.001),t).sub(surfacePoint(Math.max(0,u-.001),t));
          const dt=surfacePoint(u,Math.min(1,t+.001)).sub(surfacePoint(u,Math.max(0,t-.001)));
          // The max-envelope groin surface has degenerate derivatives at
          // its springing corners. Guard the raw cross product before
          // normalizing so zero/invalid normals cannot collapse the shell
          // thickness or create spikes at the vault bearings.
          const normal=du.cross(dt);
          if(!Number.isFinite(normal.x)||!Number.isFinite(normal.y)||
            !Number.isFinite(normal.z)||normal.lengthSq()<1e-8){
            normal.set(0,1,0);
          }else{
            normal.normalize();
          }
          if(normal.y<0)normal.negate();
          p.addScaledVector(normal,layer===0?.36:-.36);
          vertices.push(p.x,p.y,p.z);
        }
      }
    }
    const ix=(layer,a,r)=>layer*layerSize+a*(radialSteps+1)+r;
    for(let a=0;a<angularSteps;a++)for(let r=0;r<radialSteps;r++){
      indices.push(ix(0,a,r),ix(0,a,r+1),ix(0,a+1,r+1),ix(0,a,r+1),ix(0,a+1,r+1),ix(0,a+1,r));
      indices.push(ix(1,a,r),ix(1,a+1,r),ix(1,a+1,r+1),ix(1,a,r),ix(1,a+1,r+1),ix(1,a,r+1));
    }
    for(let r=0;r<radialSteps;r++){
      indices.push(ix(0,0,r),ix(1,0,r),ix(1,0,r+1),ix(0,0,r),ix(1,0,r+1),ix(0,0,r+1));
      indices.push(ix(0,angularSteps,r+1),ix(1,angularSteps,r+1),ix(1,angularSteps,r),ix(0,angularSteps,r+1),ix(1,angularSteps,r),ix(0,angularSteps,r));
    }
    for(let a=0;a<angularSteps;a++){
      indices.push(ix(0,a+1,0),ix(1,a+1,0),ix(1,a,0),ix(0,a+1,0),ix(1,a,0),ix(0,a,0));
      indices.push(ix(0,a,radialSteps),ix(1,a,radialSteps),ix(1,a+1,radialSteps),ix(0,a,radialSteps),ix(1,a+1,radialSteps),ix(0,a+1,radialSteps));
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const web=new THREE.Mesh(geometry,mats.concrete);
    web.name=`Radial vault T${tier} | bay ${i+1} | double-curved masonry web`;
    web.castShadow=true;web.receiveShadow=true;group.add(web);
  }
  // Both springing edges need a continuous annular bearing course.
  // Previously only the outer edge had one, leaving the inner radial-vault
  // springing without a receiving ring. The course overlaps the web shell by
  // design so the load path closes into both annular walls.
  // Ring Wall 1 and Ring Wall 2 bases: pure white, isolated from the
  // seating rows and from the surrounding radial-vault masonry.
  const seatingRingBaseMaterial = mats.pale.clone();
  seatingRingBaseMaterial.color.setHex(0xffffff);
  annularFloor(group,`Radial vault T${tier} | inner annular springing course`,
    rx0-1.1,ry0-1.1,rx0+1.1,ry0+1.1,galleryDatum-.34,.74,seatingRingBaseMaterial,640,true,SOUTHERN_COLLAPSE);
  annularFloor(group,`Radial vault T${tier} | outer annular springing course`,
    rx1-1.1,ry1-1.1,rx1+1.1,ry1+1.1,galleryDatum-.34,.74,seatingRingBaseMaterial,640,true,SOUTHERN_COLLAPSE);
}
function buildUpperTimberCavea(group,mats){
  // The historical summa cavea was the upper wooden seating register,
  // beneath the colonnaded portico. Keep it on the Level 4 radial-vault deck.
  const [rx0,ry0]=ringRadii(24),[rx1,ry1]=ringRadii(36);
  const rows=12,baseY=1.84+2*12*RISE+STACK_OFFSETS.ring3;
  const topY=1.84+2*12*RISE+STACK_OFFSETS.upperRing3;
  const bayAngle=2*Math.PI/BAYS;
  const passages=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  // Four secondary radial aisles divide the upper wooden seating into
  // manageable blocks. Their gaps remain continuous from the lower to the
  // upper edge and do not replace or narrow the six existing vomitoria.
  const aisleStart=Math.PI/8+bayAngle/2;
  const aisleAngles=[aisleStart,aisleStart+Math.PI/2,aisleStart+Math.PI,aisleStart+Math.PI*1.5];
  const seatTopAt=row=>baseY+.28+(topY-baseY-.56)*(row/(rows-1));
  for(let row=0;row<rows;row++){
    const t0=row/rows,t1=(row+1)/rows;
    const innerRx=rx0+(rx1-rx0)*t0,innerRy=ry0+(ry1-ry0)*t0;
    const outerRx=rx0+(rx1-rx0)*t1,outerRy=ry0+(ry1-ry0)*t1;
    const seatTop=seatTopAt(row);
    for(let bay=0;bay<BAYS;bay++){
      const angle=(bay+.5)*bayAngle;
      // Preserve the southern collapse sector as an open, visibly broken area.
      if(isSouthernCollapseAngle(angle))continue;
      const blocked=passages.some(passage=>{
        const delta=Math.atan2(Math.sin(angle-passage),Math.cos(angle-passage));
        const radialRadius=Math.hypot(innerRx*Math.cos(passage),innerRy*Math.sin(passage));
        const transverseRadius=innerRx*innerRy/radialRadius;
        return Math.abs(delta)<Math.asin(Math.min(.99,3.35/transverseRadius))+.012;
      })||aisleAngles.some(aisle=>{
        const delta=Math.atan2(Math.sin(angle-aisle),Math.cos(angle-aisle));
        const tangentRadius=Math.hypot(innerRx*Math.sin(aisle),innerRy*Math.cos(aisle));
        return Math.abs(delta)<Math.asin(Math.min(.99,1.65/tangentRadius))+.012;
      });
      if(blocked)continue;
      const midRx=(innerRx+outerRx)/2,midRy=(innerRy+outerRy)/2;
      const tangent=tangentAt(midRx,midRy,angle),normal=normalAt(midRx,midRy,angle);
      const center=ellipse(midRx,midRy,angle);center.y=seatTop-.14;
      const arcLength=bayAngle*Math.hypot(midRx*Math.sin(angle),midRy*Math.cos(angle));
      addBlock(group,`Summa cavea | timber seating tier ${row+1} | bay ${bay+1}`,
        center,tangent,normal,arcLength-.14,
        Math.hypot(outerRx-innerRx,outerRy-innerRy)-.12,.28,mats.wood);
      // Two timber sleepers under each tread make the support legible in section.
      for(const supportT of [.28,.72]){
        const support=ellipse(innerRx+(outerRx-innerRx)*supportT,
          innerRy+(outerRy-innerRy)*supportT,angle);
        support.y=seatTop-.28-.09;
        addBlock(group,`Summa cavea | timber bearer tier ${row+1} | bay ${bay+1} | sleeper ${supportT}`,
          support,tangent,normal,arcLength-.48,.20,.18,mats.wood);
      }
    }
    // Stone treads continue the four radial cross-aisles across the rising seat profile.
    for(let aisle=0;aisle<aisleAngles.length;aisle++){
      const angle=aisleAngles[aisle];
      if(isSouthernCollapseAngle(angle))continue;
      const midRx=(innerRx+outerRx)/2,midRy=(innerRy+outerRy)/2;
      const tangent=tangentAt(midRx,midRy,angle),normal=normalAt(midRx,midRy,angle);
      const center=ellipse(midRx,midRy,angle);center.y=seatTop-.12;
      const radialDepth=Math.hypot(outerRx-innerRx,outerRy-innerRy)-.10;
      addBlock(group,`Summa cavea | stone cross-aisle ${aisle+1} | step ${row+1}`,
        center,tangent,normal,3.0,radialDepth,.24,mats.pale);
    }
  }
}
function buildLevel5Portico(group,mats){
  // The upper colonnaded portico stands directly on the existing Level 5
  // annular bearing wall. Each half-round pier is centred over an existing
  // radial buttress. Its curved half faces outward; the flat radial back is
  // buried into the supporting masonry, plinth and capital rather than
  // projecting as a complete freestanding circular column.
  const [rx,ry]=ringRadii(36),baseY=1.8+36*RISE+.04+STACK_OFFSETS.upperRing3+.86;
  const passages=[0,Math.PI/2,Math.PI,3*Math.PI/2,...SMALL_VOMITORIA_ANGLES];
  const columns=[];
  for(let i=0;i<16;i++){
    const angle=2*Math.PI*i/16;
    // The southern perimeter is intentionally incomplete in this reconstruction.
    if(isSouthernCollapseAngle(angle))continue;
    const blocked=passages.some(passage=>{
      const delta=Math.atan2(Math.sin(angle-passage),Math.cos(angle-passage));
      const radialRadius=Math.hypot(rx*Math.cos(passage),ry*Math.sin(passage));
      const transverseRadius=rx*ry/radialRadius;
      return Math.abs(delta)<Math.asin(Math.min(.99,3.10/transverseRadius))+.035;
    });
    if(blocked)continue;
    const normal=normalAt(rx,ry,angle);
    const p=ellipse(rx,ry,angle).addScaledVector(normal,BEARING);
    const plinth=new THREE.Mesh(new THREE.BoxGeometry(1.72,.38,1.72),mats.pale);
    plinth.name=`Level 5 portico | aligned column plinth ${i+1} | existing radial buttress`;
    plinth.position.set(p.x,baseY+.19,p.z);plinth.rotation.y=-angle;
    plinth.castShadow=true;plinth.receiveShadow=true;group.add(plinth);
    const shaftHeight=2.85;
    // Keep the intended outward-facing half-round profile, but close its
    // radial cut with a fitted backing face. The partial cylinder supplies
    // the curved intrados plus its top/bottom caps; this trapezoid closes the
    // flat back so the pier is a solid half-cylinder rather than an open shell.
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.56,.68,shaftHeight,16,1,false,0,Math.PI),mats.tufa);
    shaft.name=`Level 5 portico | closed solid half-round pier ${i+1}`;
    shaft.position.set(p.x,baseY+.38+shaftHeight/2,p.z);
    // Keep the flat backing radial and aligned with the wall, plinth and capital.
    shaft.rotation.y=-angle;
    shaft.castShadow=true;shaft.receiveShadow=true;group.add(shaft);
    const backGeometry=new THREE.BufferGeometry();
    backGeometry.setAttribute("position",new THREE.Float32BufferAttribute([
      0,-shaftHeight/2,-.68, 0,-shaftHeight/2,.68,
      0,shaftHeight/2,.56, 0,shaftHeight/2,-.56
    ],3));
    backGeometry.setIndex([0,1,2,0,2,3]);
    backGeometry.computeVertexNormals();
    const back=new THREE.Mesh(backGeometry,mats.tufa);
    back.name=`Level 5 portico | closed radial backing face ${i+1}`;
    back.position.copy(shaft.position);back.rotation.y=-angle;
    back.castShadow=true;back.receiveShadow=true;group.add(back);
    const capital=new THREE.Mesh(new THREE.BoxGeometry(1.62,.42,1.62),mats.pale);
    capital.name=`Level 5 portico | column capital ${i+1}`;
    capital.position.set(p.x,baseY+.38+shaftHeight+.21,p.z);capital.rotation.y=-angle;
    capital.castShadow=true;capital.receiveShadow=true;group.add(capital);
    columns.push({angle,x:p.x,z:p.z});
  }
  // Build the Level 5 architrave as short tangent-aligned masonry voussoirs.
  // Each segment follows the elliptical perimeter instead of cutting a straight chord.
  // Missing southern bays and stair openings remain genuinely open.
  const step=Math.PI*2/16,beamY=baseY+.38+2.85+.42+.28;
  for(let i=0;i<columns.length;i++){
    const a=columns[i],b=columns[(i+1)%columns.length];
    let delta=b.angle-a.angle;if(delta<=0)delta+=Math.PI*2;
    if(delta>step*1.55)continue;
    const subdivisions=Math.max(3,Math.ceil(delta/(step/4)));
    for(let segment=0;segment<subdivisions;segment++){
      const a0=a.angle+delta*segment/subdivisions;
      const a1=a.angle+delta*(segment+1)/subdivisions;
      const mid=(a0+a1)/2;
      const tangent=tangentAt(rx,ry,mid),normal=normalAt(rx,ry,mid);
      const center=ellipse(rx,ry,mid).addScaledVector(normal,BEARING);
      center.y=beamY;
      const arcLength=(a1-a0)*Math.hypot(rx*Math.sin(mid),ry*Math.cos(mid));
      addBlock(group,`Level 5 portico | curved architrave span ${i+1} | voussoir ${segment+1}`,
        center,tangent,normal,arcLength+.12,1.42,.56,mats.tufa);
    }
  }
}
function buildUpperLevelSeatingTies(group,mats){
  // Southern side only: retain the same radial support language as the
  // northern structure, but let the long ties descend with the cavea toward
  // the inner/arena-side bearing piers instead of reading as level bridges.
  const lanes=[Math.PI*1.5],seatRx0=ARENA[0]+3,seatRy0=ARENA[1]+3;
  const seatRx1=OUTER[0]-8,seatRy1=OUTER[1]-8,seatT=.8,halfWidth=8.2;
  const [ringRx,ringRy]=ringRadii(36);
  const passageAngles=[0,Math.PI/2,Math.PI,Math.PI*1.5,...SMALL_VOMITORIA_ANGLES];
  const throatHalfAngleAt=(angle)=>Math.asin(Math.min(.99,
    3.10/Math.hypot(ringRx*Math.sin(angle),ringRy*Math.cos(angle))));
  const bearingPiers=[];
  for(let i=0;i<BAYS;i++){
    const angle=2*Math.PI*i/BAYS;
    const blocked=passageAngles.some(passage=>{
      const delta=Math.atan2(Math.sin(angle-passage),Math.cos(angle-passage));
      return Math.abs(delta)<throatHalfAngleAt(passage)+.035;
    });
    if(blocked)continue;
    const p=ellipse(ringRx,ringRy,angle).addScaledVector(normalAt(ringRx,ringRy,angle),BEARING);
    bearingPiers.push({angle,x:p.x,z:p.z});
  }
  for(let lane=0;lane<lanes.length;lane++){
    const angle=lanes[lane],lift=0;
    const rx=seatRx0+(seatRx1-seatRx0)*seatT;
    const ry=seatRy0+(seatRy1-seatRy0)*seatT;
    const tangent=tangentAt(rx,ry,angle);
    for(const side of [-1,1]){
      const seatX=rx*Math.cos(angle)+tangent.x*side*halfWidth;
      const seatZ=ry*Math.sin(angle)+tangent.z*side*halfWidth;
      const seatTop=1.8+seatT*(ROWS*RISE)+lift-.02;
      const target=bearingPiers.reduce((best,p)=>{
        const d=Math.hypot(p.x-seatX,p.z-seatZ);
        return d<best.distance?{...p,distance:d}:best;
      },{distance:Infinity});
      if(!target||target.distance<.5||target.distance>5)continue;
      const targetT=36/ROWS;
      const targetTop=1.8+targetT*(ROWS*RISE)+lift-.02;
      const dx=target.x-seatX,dz=target.z-seatZ,dy=targetTop-seatTop;
      const length=Math.hypot(dx,dy,dz);
      const beam=new THREE.Mesh(new THREE.BoxGeometry(length+.90,.70,2.0),mats.tufa);
      beam.name=`South | Level 4 | sloped tie beam | outer seating pier down to inner annular pier | side ${side<0?"left":"right"}`;
      beam.position.set((seatX+target.x)/2,(seatTop+targetTop)/2,(seatZ+target.z)/2);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(dx,dy,dz).normalize());
      beam.castShadow=true;beam.receiveShadow=true;group.add(beam);
    }
  }
}
export function buildInnerStructure(group,mats){
  // Keep the first-storey bearing system independently inspectable. The
  // original combined group mixed the three first-storey annular arcades,
  // their radial vault webs, and all upper-storey construction together.
  const firstStoreyArcades=new THREE.Group();
  firstStoreyArcades.name="First storey | three annular bearing arcades";
  group.add(firstStoreyArcades);
  buildArcadeStory(firstStoreyArcades,1,0,mats);
  buildArcadeStory(firstStoreyArcades,2,0,mats);
  buildArcadeStory(firstStoreyArcades,3,0,mats);

  const firstStoreyVaults=new THREE.Group();
  firstStoreyVaults.name="First storey | radial vault webs and springing courses";
  group.add(firstStoreyVaults);
  buildVaultTier(firstStoreyVaults,1,mats);
  buildVaultTier(firstStoreyVaults,2,mats);

  const upperStoreys=new THREE.Group();
  upperStoreys.name="Upper storeys | Level 4 and Level 5 structure";
  group.add(upperStoreys);

  // Level 4: the inner ring bears on the existing Level 2 wall head;
  // the outer ring bears on the Level 4 radial-vault crown.
  buildArcadeStory(upperStoreys,2,STACK_OFFSETS.ring2,mats);
  buildArcadeStory(upperStoreys,3,STACK_OFFSETS.ring3,mats);

  // Level 5 continues only above the outer ring, directly on its bearing-wall
  // head. Its piers remain vertically aligned with the Level 4 outer arcade.
  buildArcadeStory(upperStoreys,3,STACK_OFFSETS.upperRing3,mats);

  // Matching upper tier ties the Level 4 inner and outer annular rings together.
  const upperVault=new THREE.Group();
  upperVault.name="Level 4 | radial vault | Ring 2 to Ring 3";
  upperVault.position.y=STACK_OFFSETS.ring2;
  upperStoreys.add(upperVault);
  buildVaultTier(upperVault,2,mats);

  // Upper wooden summa-cavea seating and Level 5 portico remain upper-only.
  buildUpperTimberCavea(upperStoreys,mats);
  buildLevel5Portico(upperStoreys,mats);

  // Long southern radial ties remain in the separately built radial-support
  // system, where their outer-to-inner downward slope remains visible.
  group.userData.firstStoreyArcades=firstStoreyArcades;
  group.userData.firstStoreyVaults=firstStoreyVaults;
  group.userData.upperStoreys=upperStoreys;
  return {firstStoreyArcades,firstStoreyVaults,upperStoreys};
}