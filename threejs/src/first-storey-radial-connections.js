import * as THREE from "three";
import { WALL_REGISTER, OUTER_RECEIVING_DATUM } from "./wall-geometry-register.js";

// New first-storey radial connections. These are independent passage structures,
// not re-used radial-support partitions or the previous annular web builder.
const PASSAGE_WIDTH = 3.0;
const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
const FLOOR_Y = WALL_REGISTER.seatStartY;
const FLOOR_THICKNESS = 0.42;
const SPRING_Y = 4.18;
const VAULT_RISE = 2.42;
const VAULT_THICKNESS = 0.42;
const LONGITUDINAL_STEPS = 36;
const ARCH_STEPS = 24;

function registerEllipse(row) {
  const t = row / WALL_REGISTER.rows;
  const [ax, ay] = WALL_REGISTER.arena;
  const [ox, oy] = WALL_REGISTER.outer;
  const rx0 = ax + 3;
  const ry0 = ay + 3;
  const rx1 = ox - 8;
  const ry1 = oy - 8;
  const offset = row === 12 ? -1.25 : row === 24 ? 0 : row === 36 ? 1.25 : 0;
  return {
    rx: rx0 + (rx1 - rx0) * t + offset,
    ry: ry0 + (ry1 - ry0) * t + offset
  };
}

function ellipsePoint(rx, ry, angle, y) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function ellipseTangent(rx, ry, angle) {
  return new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
}

function addPassageFloor(group, name, start, end, tangent, material) {
  const center = start.clone().add(end).multiplyScalar(0.5);
  center.y = FLOOR_Y - FLOOR_THICKNESS * 0.5;
  const length = start.distanceTo(end);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(PASSAGE_WIDTH, FLOOR_THICKNESS, length),
    material
  );
  mesh.name = name + " | continuous radial passage floor";
  mesh.position.copy(center);
  mesh.rotation.y = Math.atan2(tangent.x, tangent.z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addPassageSidewalls(group, name, start, end, tangent, material) {
  const length = start.distanceTo(end);
  const center = start.clone().add(end).multiplyScalar(0.5);
  center.y = FLOOR_Y + (SPRING_Y - FLOOR_Y) * 0.5;
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, SPRING_Y - FLOOR_Y, length),
      material
    );
    wall.name = name + (side < 0 ? " | left passage cheek" : " | right passage cheek");
    wall.position.copy(center).addScaledVector(tangent, side * (PASSAGE_WIDTH * 0.5 - 0.21));
    wall.rotation.y = Math.atan2(tangent.x, tangent.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  }
}

function addBarrelVault(group, name, start, end, tangent, material) {
  const longitudinal = end.clone().sub(start).normalize();
  const vertices = [];
  const indices = [];
  const layerSize = (LONGITUDINAL_STEPS + 1) * (ARCH_STEPS + 1);

  // A continuous extruded elliptical arch shell: intrados and extrados are
  // generated together, with closed springing edges and closed end faces.
  for (let layer = 0; layer < 2; layer++) {
    for (let uIndex = 0; uIndex <= LONGITUDINAL_STEPS; uIndex++) {
      const u = uIndex / LONGITUDINAL_STEPS;
      const axisPoint = start.clone().lerp(end, u);
      const rx = start.x + (end.x - start.x) * u;
      const rz = start.z + (end.z - start.z) * u;
      for (let vIndex = 0; vIndex <= ARCH_STEPS; vIndex++) {
        const theta = Math.PI * vIndex / ARCH_STEPS;
        const lateral = Math.cos(theta) * PASSAGE_WIDTH * 0.5;
        const rise = Math.sin(theta) * VAULT_RISE;
        const normalOffset = layer === 0 ? 0 : VAULT_THICKNESS;
        const point = axisPoint.clone()
          .addScaledVector(tangent, lateral)
          .addScaledVector(longitudinal, 0);
        point.y = SPRING_Y + rise + normalOffset;
        // Slightly taper the shell at both ends so its springing keys into
        // the receiving wall reveals instead of stopping short of the wall.
        const key = Math.sin(Math.PI * u) * 0.10;
        point.addScaledVector(tangent, Math.sign(lateral || 1) * key);
        vertices.push(point.x, point.y, point.z);
      }
    }
  }

  const index = (layer, u, v) => layer * layerSize + u * (ARCH_STEPS + 1) + v;
  for (let layer = 0; layer < 2; layer++) {
    for (let u = 0; u < LONGITUDINAL_STEPS; u++) {
      for (let v = 0; v < ARCH_STEPS; v++) {
        const a = index(layer, u, v);
        const b = index(layer, u + 1, v);
        const c = index(layer, u + 1, v + 1);
        const d = index(layer, u, v + 1);
        if (layer === 0) indices.push(a, b, c, a, c, d);
        else indices.push(a, c, b, a, d, c);
      }
    }
  }
  for (let u = 0; u < LONGITUDINAL_STEPS; u++) {
    for (const v of [0, ARCH_STEPS]) {
      const a = index(0, u, v), b = index(0, u + 1, v);
      const c = index(1, u + 1, v), d = index(1, u, v);
      indices.push(a, b, c, a, c, d);
    }
  }
  for (let v = 0; v < ARCH_STEPS; v++) {
    for (const u of [0, LONGITUDINAL_STEPS]) {
      const a = index(0, u, v), b = index(0, u, v + 1);
      const c = index(1, u, v + 1), d = index(1, u, v);
      indices.push(a, b, c, a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const vault = new THREE.Mesh(geometry, material);
  vault.name = name + " | continuous barrel-vault ceiling";
  vault.castShadow = true;
  vault.receiveShadow = true;
  vault.userData = {
    construction: "new extruded elliptical barrel-vault shell",
    passageWidth: PASSAGE_WIDTH,
    shellThickness: VAULT_THICKNESS,
    clearSpringHeight: SPRING_Y - FLOOR_Y,
    crownHeight: SPRING_Y + VAULT_RISE
  };
  group.add(vault);
}

function isBrokenSouth(angle) {
  const degrees = (THREE.MathUtils.radToDeg(angle) % 360 + 360) % 360;
  return degrees > 195 && degrees < 345;
}

export function buildFirstStoreyRadialConnections(parent, materials) {
  const group = new THREE.Group();
  group.name = "First storey | new radial vaulted wall-to-wall passages";
  parent.add(group);

  const rings = [registerEllipse(12), registerEllipse(24), registerEllipse(36),
    { rx: OUTER_RECEIVING_DATUM.rx + 19.5, ry: OUTER_RECEIVING_DATUM.ry + 19.5 }];
  const labels = ["Inner wall to middle wall", "Middle wall to outer ring", "Outer ring to monumental façade"];
  // Four cardinal wall openings are the shared first-storey radial routes.\n  const axes = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];

  for (let span = 0; span < rings.length - 1; span++) {
    const inner = rings[span];
    const outer = rings[span + 1];
    for (let axisIndex = 0; axisIndex < axes.length; axisIndex++) {
      const angle = axes[axisIndex];
      if (isBrokenSouth(angle)) continue;
      // The middle and monumental façade share the 180-degree source correction.
      // Keep cardinal axes invariant and map the secondary axes to the same
      // surviving opening positions on the rotated wall assembly.
      const alignedAngle = span === 0 ? angle : (axisIndex >= 4 ? angle + Math.PI : angle);
      if (isBrokenSouth(alignedAngle)) continue;

      const start = ellipsePoint(
        inner.rx + WALL_HALF_DEPTH + 0.10,
        inner.ry + WALL_HALF_DEPTH + 0.10,
        angle,
        FLOOR_Y
      );
      const end = ellipsePoint(
        outer.rx - WALL_HALF_DEPTH - 0.10,
        outer.ry - WALL_HALF_DEPTH - 0.10,
        alignedAngle,
        FLOOR_Y
      );
      const tangent = ellipseTangent(
        (inner.rx + outer.rx) * 0.5,
        (inner.ry + outer.ry) * 0.5,
        angle
      );
      const name = "First storey | " + labels[span] + " | route " + (axisIndex + 1);
      addPassageFloor(group, name, start, end, tangent, materials.pale);
      addPassageSidewalls(group, name, start, end, tangent, materials.tufa);
      addBarrelVault(group, name, start, end, tangent, materials.concrete);
    }
  }

  group.userData = {
    construction: "new radial passage geometry, authored independently of the former radial partition and vault builders",
    wallConnections: labels,
    passageAxesRadians: axes,
    passageWidth: PASSAGE_WIDTH,
    storey: 1
  };
  return group;
}
