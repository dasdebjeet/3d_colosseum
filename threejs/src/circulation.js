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

export function buildCirculation(group,mats){
  makeInnerAnnularAmbulatory(group,mats.concrete);
}
