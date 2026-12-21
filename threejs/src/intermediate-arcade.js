import * as THREE from "three";
import { buildInnerWallFirstStorey } from "./inner-wall-foundation.js";

// The middle wall uses the same completed first-storey assembly as the inner
// receiving wall. Its own continuous footing remains at the established
// intermediate bearing ellipse; the southern collapse is kept open above it.
const SURVIVING_ARC = Object.freeze([165, 375]);

function annularFooting(group, rx, ry, depth, y0, y1, material) {
  const segments = 640;
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2;
    const x = rx * Math.cos(a), z = ry * Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  shape.closePath();

  const hole = new THREE.Path();
  for (let i = segments; i >= 0; i--) {
    const a = i / segments * Math.PI * 2;
    const x = (rx - depth) * Math.cos(a), z = (ry - depth) * Math.sin(a);
    if (i === segments) hole.moveTo(x, z); else hole.lineTo(x, z);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0, bevelEnabled: false, curveSegments: segments
  });
  geometry.rotateX(-Math.PI / 2);
  const footing = new THREE.Mesh(geometry, material);
  footing.name = "Middle wall | continuous elliptical bearing footing";
  footing.position.y = y0;
  footing.castShadow = true;
  footing.receiveShadow = true;
  footing.userData = {
    type: "continuous annular middle-wall footing",
    construction: "continuous below-ground bearing; southern wall above remains collapsed",
    bottomY: y0,
    topY: y1,
    wallDepth: depth,
    survivingArcDegrees: 210,
    collapsedArcDegrees: 150
  };
  group.add(footing);
  return footing;
}

export function buildIntermediateArcade(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Middle wall | inner-wall-derived first storey";
  parent.add(group);

  const rx = receivingDatum.rx + 10.5;
  const ry = receivingDatum.ry + 10.5;
  const wallDepth = 2.8;
  annularFooting(
    group, rx + wallDepth / 2, ry + wallDepth / 2,
    wallDepth, -0.2, 1.0, materials.pale
  );

  const wall = buildInnerWallFirstStorey(group, materials, rx, ry, {
    name: "Middle wall | copied inner-wall first storey",
    survivingArc: SURVIVING_ARC
  });
  // Keep the middle wall in the same corrected northern orientation as the
  // monumental outer façade. Both walls are one coordinated outer-wall system.
  group.rotation.y = Math.PI;
  group.userData.orientationCorrection = "180-degree plan rotation shared with the monumental outer wall";
  wall.userData.role = "middle circulation wall; same finished first-storey grammar as inner wall";
  group.userData = {
    system: "middle wall",
    source: "finished inner-wall first-storey geometry and materials",
    centreline: { rx, ry },
    footingTopY: 1.0,
    survivingArcDegrees: SURVIVING_ARC,
    collapsedArcDegrees: 150,
    upperStoreys: "not built"
  };
  return group;
}
