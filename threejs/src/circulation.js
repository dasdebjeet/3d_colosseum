import * as THREE from "three";

// The four cardinal stairways are authored with the cavea courses in main.js.
// The three upper annular galleries are authored with the bearing arcades in
// inner-structure.js, and the eight secondary stepped vomitoria branch from
// those galleries in main.js. This module supplies only the missing lower
// annular connector. It deliberately does NOT create a second set of radial
// tunnels, walls, stairs or vaults over the primary stairways.

function addMesh(group,name,geometry,material){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  group.add(mesh);
  return mesh;
}

function makeInnerAnnularAmbulatory(group,material){
  // Continuous 3 m wide lower ambulatory between the arena podium ellipse
  // and the inner edge of the cavea. Its top is the common 2.10 m walking
  // datum used by the first tread of each of the four cardinal stairways.
  const shape=new THREE.Shape();
  const segments=256;
  for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2;
    const x=46*Math.cos(a),z=30*Math.sin(a);
    if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  shape.closePath();

  const inner=new THREE.Path();
  for(let i=segments;i>=0;i--){
    const a=i/segments*Math.PI*2;
    const x=43*Math.cos(a),z=27*Math.sin(a);
    if(i===segments)inner.moveTo(x,z);else inner.lineTo(x,z);
  }
  inner.closePath();
  shape.holes.push(inner);

  const geometry=new THREE.ExtrudeGeometry(shape,{
    depth:.42,
    bevelEnabled:false,
    curveSegments:segments
  });
  geometry.rotateX(-Math.PI/2);
  const floor=addMesh(group,
    "Inner ambulatory | continuous 3 m annular public circulation ring",
    geometry,material);
  floor.position.y=1.68;
  floor.userData={
    outerEllipse:[46,30],
    innerEllipse:[43,27],
    width:3,
    slabThickness:.42,
    walkingSurfaceY:2.10,
    connectsTo:"all four cardinal radial stairways and first-register vomitoria"
  };
}
 
function makeArenaAxisAccess(group,material){
  // The two long-axis ceremonial gates lead directly onto the arena floor.
  // The two short-axis approaches serve the imperial/podium side. These are
  // shallow travertine threshold ramps across the inner annular ambulatory,
  // matching the arena-deck and ambulatory walking-surface datums.
  const rise=.30, run=3.0, midY=1.95, midRadius=44.5;
  const approaches=[
    {name:"west",x:-midRadius,z:0,width:run,depth:4.2,clearWidth:4.2,rx:0,rz:-Math.atan(rise/run)},
    {name:"east",x: midRadius,z:0,width:run,depth:4.2,clearWidth:4.2,rx:0,rz: Math.atan(rise/run)},
    {name:"south",x:0,z:-28.5,width:4.2,depth:run,clearWidth:4.2,rx: Math.atan(rise/run),rz:0},
    {name:"north",x:0,z: 28.5,width:4.2,depth:run,clearWidth:4.2,rx:-Math.atan(rise/run),rz:0}
  ];
  for(const gate of approaches){
    const ramp=addMesh(group,
      "Arena access | "+gate.name+" axial threshold ramp",
      new THREE.BoxGeometry(gate.width,.22,gate.depth),material);
    ramp.position.set(gate.x,midY,gate.z);
    ramp.rotation.set(gate.rx,0,gate.rz);
    ramp.userData={
      networkEdge:true,
      from:"arena timber deck",
      to:"inner annular ambulatory",
      axis:gate.name,
      walkingSurfaceLow:1.80,
      walkingSurfaceHigh:2.10,
      clearWidth:gate.clearWidth,
      ceremonialAxis:gate.name==="east"||gate.name==="west"
    };
  }
}

export function buildCirculation(group,mats){
  makeInnerAnnularAmbulatory(group,mats.concrete);
  makeArenaAxisAccess(group,mats.pale);
}
