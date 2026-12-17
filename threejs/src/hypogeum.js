import * as THREE from "three";

function addBox(group, name, x, y, z, sx, sy, sz, material, radius=0) {
  const geometry = new THREE.BoxGeometry(sx, sy, sz);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addRod(group, name, start, end, radius, material, segments=10) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const delta = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), segments), material);
  mesh.name = name;
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addArch(group, name, center, tangent, normal, width, rise, springY, depth, material, steps=16) {
  // Closed, thick semicircular voussoir ring. This mirrors the Blender
  // arch_ring() construction: intrados, extrados, both soffit faces and end caps.
  const vertices = [];
  const indices = [];
  const half = width / 2;
  for (const d of [-depth / 2, depth / 2]) {
    for (const ring of [0, 1]) {
      const halfWidth = half + ring * .55;
      const archRise = rise + ring * .55;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps;
        const u = halfWidth * Math.cos(a);
        const y = springY + archRise * Math.sin(a);
        vertices.push(center.x + tangent.x * u + normal.x * d, y,
          center.z + tangent.z * u + normal.z * d);
      }
    }
  }
  const stride = steps + 1, layer = 2 * stride;
  const ix = (depthIndex, ring, i) => depthIndex * layer + ring * stride + i;
  for (let i = 0; i < steps; i++) {
    indices.push(
      ix(0,0,i), ix(0,0,i+1), ix(0,1,i+1), ix(0,1,i),
      ix(1,0,i+1), ix(1,0,i), ix(1,1,i), ix(1,1,i+1),
      ix(0,0,i), ix(1,0,i), ix(1,0,i+1), ix(0,0,i+1),
      ix(0,1,i+1), ix(1,1,i+1), ix(1,1,i), ix(0,1,i)
    );
  }
  indices.push(
    ix(0,0,0), ix(0,1,0), ix(1,1,0), ix(1,0,0),
    ix(0,0,steps), ix(1,0,steps), ix(1,1,steps), ix(0,1,steps)
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function buildHypogeum(parent, mats) {
  const group = new THREE.Group();
  group.name = "Hypogeum | underground service network";
  parent.add(group);

  // Foundation raft and service floor, held below the arena datum.
  addBox(group, "Hypogeum | foundation raft", 0, -5.65, 0, 78, .8, 43, mats.concrete);
  addBox(group, "Hypogeum | perimeter service floor", 0, -5.32, 0, 76, .18, 41, mats.tufa);

  // Longitudinal walls: 1.8 m doorways are reserved at every transverse crossing.
  const wallBottom = -5.25, wallHeight = 4.5, doorWidth = 1.8;
  const zLimits = [-19, 19], zCrossings = [-12, -4, 4, 12];
  for (let x = -32; x <= 32; x += 8) {
    let cursor = zLimits[0];
    for (const crossing of zCrossings) {
      const edge = crossing - doorWidth / 2;
      if (edge > cursor) {
        addBox(group, "Hypogeum | longitudinal chamber wall", x, wallBottom + wallHeight / 2,
          (cursor + edge) / 2, .65, wallHeight, edge - cursor, mats.tufa);
      }
      cursor = crossing + doorWidth / 2;
    }
    if (cursor < zLimits[1]) {
      addBox(group, "Hypogeum | longitudinal chamber wall", x, wallBottom + wallHeight / 2,
        (cursor + zLimits[1]) / 2, .65, wallHeight, zLimits[1] - cursor, mats.tufa);
    }
  }

  // Transverse walls with matching door openings, making a connected service grid.
  const xLimits = [-36, 36], xCrossings = [-28, -20, -12, -4, 4, 12, 20, 28];
  for (let z = -16; z <= 16; z += 8) {
    // Keep the central long-axis service spine open; the lift bays discharge into it.
    if (z === 0) continue;
    let cursor = xLimits[0];
    for (const crossing of xCrossings) {
      const edge = crossing - doorWidth / 2;
      if (edge > cursor) {
        addBox(group, "Hypogeum | transverse chamber wall", (cursor + edge) / 2,
          wallBottom + wallHeight / 2, z, edge - cursor, wallHeight, .65, mats.tufa);
      }
      cursor = crossing + doorWidth / 2;
    }
    if (cursor < xLimits[1]) {
      addBox(group, "Hypogeum | transverse chamber wall", (cursor + xLimits[1]) / 2,
        wallBottom + wallHeight / 2, z, xLimits[1] - cursor, wallHeight, .65, mats.tufa);
    }
  }

  // Door jambs and shallow voussoir arches make the intersections legible.
  for (let x = -32; x <= 32; x += 8) {
    for (const z of zCrossings) {
      for (const side of [-1, 1]) {
        addBox(group, "Hypogeum | longitudinal doorway jamb", x,
          -4.38, z + side * (doorWidth / 2 - .08), .78, 1.74, .16, mats.pale);
      }
      addArch(group, "Hypogeum | longitudinal doorway arch",
        { x, z }, { x: 0, z: 1 }, { x: 1, z: 0 },
        doorWidth, .88, -3.55, .78, mats.concrete, 14);
    }
  }
  for (let z = -16; z <= 16; z += 8) {
    for (const x of xCrossings) {
      for (const side of [-1, 1]) {
        addBox(group, "Hypogeum | transverse doorway jamb",
          x + side * (doorWidth / 2 - .08), -4.38, z, .16, 1.74, .78, mats.pale);
      }
      addArch(group, "Hypogeum | transverse doorway arch",
        { x, z }, { x: 1, z: 0 }, { x: 0, z: 1 },
        doorWidth, .88, -3.55, .78, mats.concrete, 14);
    }
  }

  // Paved circulation strips and darker chamber floors.
  for (let x = -32; x <= 32; x += 8) {
    addBox(group, "Hypogeum | longitudinal corridor paving", x, -5.12, 0,
      1.55, .18, 37.5, mats.pale);
  }
  for (let z = -16; z <= 16; z += 8) {
    const corridorWidth = z === 0 ? 3.4 : 1.9;
    addBox(group, z === 0 ? "Hypogeum | primary axial service spine paving" : "Hypogeum | transverse corridor paving",
      0, -5.12, z, 71.5, .18, corridorWidth, mats.pale);
  }
  for (let x = -28; x <= 28; x += 8) {
    for (const z of zCrossings) {
      addBox(group, "Hypogeum | chamber floor", x, -5.25, z,
        5.8, .16, 5.5, mats.dark);
    }
  }

  // Recessed service niches in the long outer chamber walls.
  for (const [side, label] of [[-1, "south"], [1, "north"]]) {
    const wallZ = side * 16, faceZ = side * 15.62, backZ = side * 15.18;
    for (let x = -24; x <= 24; x += 8) {
      addBox(group, "Hypogeum | " + label + " service niche inset", x, -3.72, backZ,
        2.05, 1.82, .16, mats.dark);
      for (const jambSide of [-1, 1]) {
        addBox(group, "Hypogeum | " + label + " service niche jamb",
          x + jambSide * 1.12, -3.82, faceZ, .22, 1.92, .42, mats.pale);
      }
      addArch(group, "Hypogeum | " + label + " service niche arch",
        { x, z: wallZ }, { x: 1, z: 0 }, { x: 0, z: side },
        2.24, .92, -4.72, .42, mats.concrete, 14);
    }
  }

  // Eight lift shafts follow the Blender 2.6 m envelope. Their masonry
  // sides run continuously from the hypogeum floor datum (-5.25 m)
  // through the arena interface, rather than beginning 2.1 m above the floor.
  for (let i = 0; i < 8; i++) {
    const x = -28 + i * 8, shaftY = -1.45, shaftH = 7.6, outer = 2.6, wall = .18;
    for (const side of [-1, 1]) {
      addBox(group, "Hypogeum lift " + (i + 1) + " | shaft side wall",
        x + side * (outer / 2 - wall / 2), shaftY, 0, wall, shaftH, outer, mats.concrete);
      addBox(group, "Hypogeum lift " + (i + 1) + " | shaft end wall",
        x, shaftY, side * (outer / 2 - wall / 2), outer - 2 * wall, shaftH, wall, mats.concrete);
    }
    for (const guideY of [-4.4, -3.5, -2.6, -1.7]) {
      addBox(group, "Hypogeum lift " + (i + 1) + " | cage guide",
        x, guideY, 0, .12, .9, .12, mats.pale);
    }
  }

  // Eight representative timber hoists, with framed cages, axles, paired ropes and handwheels.
  for (let i = 0; i < 8; i++) {
    const x = -28 + i * 8;
    for (const dx of [-1.45, 1.45]) {
      for (const dz of [-1.45, 1.45]) {
        addBox(group, "Hypogeum lift " + (i + 1) + " | timber upright",
          x + dx, -1.55, dz, .24, 7.4, .24, (mats.wood || mats.brick));
      }
    }
    for (const y of [-4.75, 1.85]) {
      addBox(group, "Hypogeum lift " + (i + 1) + " | cross frame",
        x, y, 0, 3.25, .24, 3.25, (mats.wood || mats.brick));
    }
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1]) {
        addRod(group, "Hypogeum lift " + (i + 1) + " | diagonal brace",
          [x + side * 1.34, -3.95, sign * 1.34],
          [x + side * 1.34, 1.42, -sign * 1.34], .095, (mats.wood || mats.brick), 10);
      }
    }
    addBox(group, "Hypogeum lift " + (i + 1) + " | cage platform",
      x, -1.85, 0, 2.35, .22, 2.35, (mats.wood || mats.brick));
    for (let slat = 0; slat < 5; slat++) {
      addBox(group, "Hypogeum lift " + (i + 1) + " | cage floor slat",
        x, -1.70, -.92 + slat * .46, 2.22, .08, .12, mats.pale);
    }
    for (const dx of [-1.05, 1.05]) {
      for (const dz of [-1.05, 1.05]) {
        addBox(group, "Hypogeum lift " + (i + 1) + " | cage corner",
          x + dx, -.65, dz, .14, 2.8, .14, (mats.wood || mats.brick));
      }
    }
    for (const y of [-1.65, .25]) {
      addBox(group, "Hypogeum lift " + (i + 1) + " | cage rail",
        x, y, 0, 2.2, .13, .13, mats.pale);
    }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 3.1, 16), (mats.wood || mats.brick));
    axle.name = "Hypogeum lift " + (i + 1) + " | winding axle";
    axle.position.set(x, 1.65, 0);
    axle.rotation.z = Math.PI / 2;
    axle.castShadow = true; group.add(axle);
    for (const dx of [-1.05, 1.05]) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .24, 20), (mats.wood || mats.brick));
      drum.name = "Hypogeum lift " + (i + 1) + " | pulley drum";
      drum.position.set(x + dx, 1.65, 0);
      drum.rotation.z = Math.PI / 2;
      drum.castShadow = true; group.add(drum);
      addRod(group, "Hypogeum lift " + (i + 1) + " | hemp hoist rope",
        [x + dx, 1.48, 0], [x + dx, -1.72, 0], .05, mats.dark, 12);
    }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.68, .065, 8, 32), (mats.wood || mats.brick));
    wheel.name = "Hypogeum lift " + (i + 1) + " | handwheel rim";
    wheel.position.set(x + 1.85, 1.65, 0);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true; group.add(wheel);
    addRod(group, "Hypogeum lift " + (i + 1) + " | handwheel hub",
      [x + 1.70, 1.65, 0], [x + 2.0, 1.65, 0], .15, (mats.wood || mats.brick), 16);
    for (let spoke = 0; spoke < 8; spoke++) {
      const a = spoke * Math.PI / 4;
      addRod(group, "Hypogeum lift " + (i + 1) + " | handwheel spoke",
        [x + 1.85, 1.65, 0],
        [x + 1.85, 1.65 + Math.cos(a) * .64, Math.sin(a) * .64],
        .065, mats.pale, 8);
    }
    addBox(group, "Hypogeum lift " + (i + 1) + " | crank grip",
      x + 2.05, 1.65, -.82, .16, .16, .48, (mats.wood || mats.brick));
    addBox(group, "Hypogeum lift " + (i + 1) + " | trapdoor sill",
      x, .34, 0, 3.2, .18, 3.2, mats.concrete);
  }

  return group;
}
