import * as THREE from "three";
import { WALL_REGISTER, DOORWAY_AXES, WALL_BAY_ANGLE, isInSouthernLossSector } from "./wall-geometry-register.js";

const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const SMALL_PASSAGE_AXES = Object.freeze([8 * WALL_BAY_ANGLE + Math.PI, 32 * WALL_BAY_ANGLE + Math.PI]);
const SPRING_Y = 1.0 + 4.26;
const VAULT_RISE = 2.74;
const SHELL_THICKNESS = 0.42;
const ARC_START = THREE.MathUtils.degToRad(165);
const ARC_END = THREE.MathUtils.degToRad(375);
const JOINT_GAP = 0.00012; // 2–3 mm construction clearance; adjacent shells should read as continuous masonry

function isWithinSurvivingArc(angle) {
  const fullTurn = Math.PI * 2;
  const normalized = (angle % fullTurn + fullTurn) % fullTurn;
  const start = ARC_START % fullTurn;
  const end = ARC_END % fullTurn;
  // The 210-degree surviving arc crosses the 0-degree north axis.
  // Treat it as a wrapped interval so the northern seam bays are kept.
  return start <= end
    ? normalized >= start && normalized <= end
    : normalized >= start || normalized <= end;
}
const ANGULAR_STEPS = 96;
const RADIAL_STEPS = 48;
const JOINT_DEPTH = 0.018;
const JOINT_HALF_WIDTH = 0.045;

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function createAnnularBayGeometry(inner, outer, a0, a1) {
  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  const surfacePoint = (u, t) => {
    const angle = a0 + (a1 - a0) * u;
    const rx = inner.rx + (outer.rx - inner.rx) * t;
    const ry = inner.ry + (outer.ry - inner.ry) * t;
    const point = ellipsePoint(rx, ry, angle, SPRING_Y);

    // Annular vault: the barrel axis follows the ellipse. Its transverse
    // arch spans radially from one wall face to the next.
    const innerEdge = ellipsePoint(inner.rx, inner.ry, angle, SPRING_Y);
    const outerEdge = ellipsePoint(outer.rx, outer.ry, angle, SPRING_Y);
    const chord = Math.max(0.001, innerEdge.distanceTo(outerEdge));
    const half = chord * 0.5;
    const radius = chord * chord / (8 * VAULT_RISE) + VAULT_RISE * 0.5;
    const localX = (t - 0.5) * chord;
    const edgeY = Math.sqrt(Math.max(0, radius * radius - half * half));
    const rise = Math.sqrt(Math.max(0, radius * radius - localX * localX)) - edgeY;
    point.y = SPRING_Y + rise;
    return point;
  };

  const intradosPoint = (u, t) => {
    const point = surfacePoint(u, t);
    // Recessed masonry joints are measured in world metres, not UV units,
    // so their width remains visually consistent around the elliptical ring.
    const angleSpan = Math.abs(a1 - a0);
    const meanRadius = (inner.rx + outer.rx + inner.ry + outer.ry) * 0.25;
    const angularDistance = Math.min(Math.abs(u - 1 / 3), Math.abs(u - 2 / 3)) * angleSpan * meanRadius;
    const radialDistance = Math.min(Math.abs(t - 0.25), Math.abs(t - 0.5), Math.abs(t - 0.75)) *
      Math.hypot(outer.rx - inner.rx, outer.ry - inner.ry);
    const groove = Math.max(
      1 - THREE.MathUtils.smoothstep(angularDistance, 0, JOINT_HALF_WIDTH),
      1 - THREE.MathUtils.smoothstep(radialDistance, 0, JOINT_HALF_WIDTH)
    );
    point.y -= JOINT_DEPTH * groove;
    return point;
  };

  for (let layer=0; layer<2; layer++) {
    for (let u=0; u<=ANGULAR_STEPS; u++) {
      for (let t=0; t<=RADIAL_STEPS; t++) {
        const point=layer === 0 ? intradosPoint(u/ANGULAR_STEPS,t/RADIAL_STEPS) : surfacePoint(u/ANGULAR_STEPS,t/RADIAL_STEPS);
        const du=surfacePoint(Math.min(1,(u+0.001)/ANGULAR_STEPS),t/RADIAL_STEPS)
          .sub(surfacePoint(Math.max(0,(u-0.001)/ANGULAR_STEPS),t/RADIAL_STEPS));
        const dt=surfacePoint(u/ANGULAR_STEPS,Math.min(1,(t+0.001)/RADIAL_STEPS))
          .sub(surfacePoint(u/ANGULAR_STEPS,Math.max(0,(t-0.001)/RADIAL_STEPS)));
        let normal=du.cross(dt).normalize();
        if (!Number.isFinite(normal.y)||normal.lengthSq()<1e-8) normal.set(0,1,0);
        if (normal.y<0) normal.negate();
        if(layer===1) point.addScaledVector(normal,SHELL_THICKNESS);
        vertices.push(point.x,point.y,point.z);
      }
    }
  }
  const idx=(layer,u,t)=>layer*layerSize+u*(RADIAL_STEPS+1)+t;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let u=0;u<ANGULAR_STEPS;u++) for(let t=0;t<RADIAL_STEPS;t++){
    quad(idx(0,u,t),idx(0,u+1,t),idx(0,u+1,t+1),idx(0,u,t+1));
    quad(idx(1,u,t+1),idx(1,u+1,t+1),idx(1,u+1,t),idx(1,u,t));
  }
  for(let u=0;u<ANGULAR_STEPS;u++){
    quad(idx(0,u,0),idx(1,u,0),idx(1,u+1,0),idx(0,u+1,0));
    quad(idx(0,u+1,RADIAL_STEPS),idx(1,u+1,RADIAL_STEPS),idx(1,u,RADIAL_STEPS),idx(0,u,RADIAL_STEPS));
  }
  for(let t=0;t<RADIAL_STEPS;t++){
    quad(idx(0,0,t+1),idx(1,0,t+1),idx(1,0,t),idx(0,0,t));
    quad(idx(0,ANGULAR_STEPS,t),idx(1,ANGULAR_STEPS,t),idx(1,ANGULAR_STEPS,t+1),idx(0,ANGULAR_STEPS,t+1));
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

export function buildFirstStoreyAnnularVaults(parent, materials, receivingDatum) {
  const group=new THREE.Group();
  group.name="First storey | circumferential annular vaults between inner, middle and outer walls";
  // This group is owned by Structure, not by the rotated outerFacade parent.
  // Apply the same half-turn so its surviving arc follows the north-facing walls.
  group.rotation.y = Math.PI;
  parent.add(group);

  const rings=WALL_CENTRELINE_OFFSETS.map(offset=>({
    rx:receivingDatum.rx+offset, ry:receivingDatum.ry+offset
  }));
  const spans=[
    {inner:{rx:rings[0].rx+WALL_HALF_DEPTH,ry:rings[0].ry+WALL_HALF_DEPTH},
     outer:{rx:rings[1].rx-WALL_HALF_DEPTH,ry:rings[1].ry-WALL_HALF_DEPTH},label:"Inner-middle annular corridor"},
    {inner:{rx:rings[1].rx+WALL_HALF_DEPTH,ry:rings[1].ry+WALL_HALF_DEPTH},
     outer:{rx:rings[2].rx-WALL_HALF_DEPTH,ry:rings[2].ry-WALL_HALF_DEPTH},label:"Middle-outer annular corridor"}
  ];
  const passageBays=new Set();
  for(const axis of DOORWAY_AXES){
    const centre=Math.round(axis/WALL_BAY_ANGLE)%WALL_REGISTER.bays;
    for(const offset of [-1,0,1]) passageBays.add((centre+offset+WALL_REGISTER.bays)%WALL_REGISTER.bays);
  }
  // Keep the two one-bay secondary vomitoria clear overhead as well.
  for(const axis of SMALL_PASSAGE_AXES){
    const centre=Math.round(axis/WALL_BAY_ANGLE)%WALL_REGISTER.bays;
    passageBays.add(centre);
  }
  const material=materials.tufa.clone();
  material.color.lerp(materials.pale.color,0.08);
  material.side=THREE.DoubleSide;
  material.roughness=0.98;
  let count=0,openings=0;
  for(const span of spans){
    for(let bay=0;bay<WALL_REGISTER.bays;bay++){
      const centre=bay*WALL_BAY_ANGLE;
      if(!isWithinSurvivingArc(centre)||isInSouthernLossSector(centre)) continue;
      if(passageBays.has(bay)){openings++;continue;}
      // Keep seam bays in the same unwrapped angular interval as the
      // surviving arc. Bays centred just east of 0° belong at 360°–375°;
      // testing them as 0°–15° would pass the arc predicate but then fail
      // the raw 165°–375° geometry clamp, silently dropping their shells.
      const unwrappedCentre = centre < ARC_START ? centre + Math.PI * 2 : centre;
      const a0=Math.max(ARC_START,unwrappedCentre-WALL_BAY_ANGLE/2)+JOINT_GAP;
      const a1=Math.min(ARC_END,unwrappedCentre+WALL_BAY_ANGLE/2)-JOINT_GAP;
      if(a1<=a0) continue;
      const mesh=new THREE.Mesh(createAnnularBayGeometry(span.inner,span.outer,a0,a1),material);
      mesh.name="First storey | "+span.label+" | circumferential vault | bay "+(bay+1);
      mesh.castShadow=false;
      mesh.receiveShadow=true;
      mesh.userData={
        construction:"curved annular barrel-vault bay, swept circumferentially and arched radially between facing wall surfaces",
        springY:SPRING_Y,crownY:SPRING_Y+VAULT_RISE,rise:VAULT_RISE,
        shellThickness:SHELL_THICKNESS,bay:bay+1,
        intradosJointLayout:"two transverse recessed joints and three longitudinal recessed joints",
        intradosJointDepth:JOINT_DEPTH
      };
      group.add(mesh); count++;
    }
  }
  group.userData={
    system:"first-storey circumferential annular corridors",
    spans:spans.map(s=>s.label),
    construction:"repeated elliptical barrel-vault bays with dressed tufa intrados, shallow recessed transverse and longitudinal masonry joints, and clear cardinal and secondary radial passage throats",
    survivingArcDegrees:[165,375],collapsedSouthernArcDegrees:150,
    springY:SPRING_Y,crownY:SPRING_Y+VAULT_RISE,
    vaultBayCount:count,radialPassageBayOpenings:openings
  };
  return group;
}
