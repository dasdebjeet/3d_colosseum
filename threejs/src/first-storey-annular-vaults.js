import * as THREE from "three";
import { WALL_REGISTER, DOORWAY_AXES, WALL_BAY_ANGLE, isInSouthernLossSector } from "./wall-geometry-register.js";

const WALL_HALF_DEPTH = WALL_REGISTER.wallDepth / 2;
const WALL_CENTRELINE_OFFSETS = [1.5, 10.5, 19.5];
const SMALL_PASSAGE_AXES = Object.freeze([
  8 * WALL_BAY_ANGLE + Math.PI,
  32 * WALL_BAY_ANGLE + Math.PI
]);
const SPRING_Y = 5.26;
const VAULT_RISE = 2.74;
const SHELL_THICKNESS = 0.55;
const ARC_START = THREE.MathUtils.degToRad(165);
const ARC_END = THREE.MathUtils.degToRad(375);
const ANGULAR_STEPS = 48;
const RADIAL_STEPS = 48;
const JOINT_DEPTH = 0.018;

function isWithinSurvivingArc(angle) {
  const turn = Math.PI * 2;
  const a = (angle % turn + turn) % turn;
  const start = ARC_START % turn;
  const end = ARC_END % turn;
  return start <= end ? a >= start && a <= end : a >= start || a <= end;
}

function ellipsePoint(rx, ry, angle, y = 0) {
  return new THREE.Vector3(rx * Math.cos(angle), y, ry * Math.sin(angle));
}

function archRise(position, span, rise) {
  const x = (position - 0.5) * 2;
  return rise * Math.sqrt(Math.max(0, 1 - x * x));
}

// A single groin-vault bay is a rectangular patch between two wall piers.
// The two orthogonal barrel profiles intersect as a height-field envelope;
// their equality curves form the four diagonal groins. The radial barrel
// springs at the wall faces, while the transverse barrel springs at the
// adjacent pier faces.
function createGroinBayGeometry(inner, outer, axis, a0, a1) {
  // Interpolate the actual bay-edge points between the two elliptical wall
  // faces. This makes adjacent vaults share identical springing coordinates
  // at every pier line instead of approximating each section with a tangent
  // offset that can leave hairline gaps around the ellipse.
  const innerLeft = ellipsePoint(inner.rx, inner.ry, a0);
  const innerRight = ellipsePoint(inner.rx, inner.ry, a1);
  const outerLeft = ellipsePoint(outer.rx, outer.ry, a0);
  const outerRight = ellipsePoint(outer.rx, outer.ry, a1);

  const surfacePoint = (u, t) => {
    const innerEdge = innerLeft.clone().lerp(innerRight, u);
    const outerEdge = outerLeft.clone().lerp(outerRight, u);
    const radialLength = innerEdge.distanceTo(outerEdge);
    const point = innerEdge.clone().lerp(outerEdge, t);
    const width = THREE.MathUtils.lerp(innerLeft.distanceTo(innerRight), outerLeft.distanceTo(outerRight), t);
    const radialArch = archRise(t, radialLength, VAULT_RISE);
    const transverseArch = archRise(u, width, VAULT_RISE);
    point.y = SPRING_Y + Math.max(radialArch, transverseArch);
    return point;
  };

  const intradosPoint = (u, t) => {
    const point = surfacePoint(u, t);
    const course = Math.min(Math.abs(t - 0.25), Math.abs(t - 0.5), Math.abs(t - 0.75));
    const block = Math.min(Math.abs(u - 0.2), Math.abs(u - 0.4), Math.abs(u - 0.6), Math.abs(u - 0.8));
    const courseGroove = 1 - THREE.MathUtils.smoothstep(course, 0, 0.006);
    const blockGroove = 1 - THREE.MathUtils.smoothstep(block, 0, 0.006);
    const edgeBlend = THREE.MathUtils.smoothstep(Math.min(u, 1 - u, t, 1 - t), 0, 0.045);
    // The grooves are shallow vertical recesses in this height-field shell;
    // avoiding per-vertex normal estimation keeps the repeated bays light.
    point.y -= JOINT_DEPTH * Math.max(courseGroove, blockGroove) * edgeBlend;
    return point;
  };

  const vertices = [];
  const indices = [];
  const layerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i <= ANGULAR_STEPS; i++) {
      const u = i / ANGULAR_STEPS;
      for (let j = 0; j <= RADIAL_STEPS; j++) {
        const t = j / RADIAL_STEPS;
        const p = layer === 0 ? intradosPoint(u, t) : surfacePoint(u, t).add(new THREE.Vector3(0, SHELL_THICKNESS, 0));
        vertices.push(p.x, p.y, p.z);
      }
    }
  }
  const index = (layer, i, j) => layer * layerSize + i * (RADIAL_STEPS + 1) + j;
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < ANGULAR_STEPS; i++) {
    for (let j = 0; j < RADIAL_STEPS; j++) {
      quad(index(0, i, j), index(0, i + 1, j), index(0, i + 1, j + 1), index(0, i, j + 1));
      quad(index(1, i, j + 1), index(1, i + 1, j + 1), index(1, i + 1, j), index(1, i, j));
    }
  }
  for (let i = 0; i < ANGULAR_STEPS; i++) {
    quad(index(0, i, 0), index(1, i, 0), index(1, i + 1, 0), index(0, i + 1, 0));
    quad(index(0, i + 1, RADIAL_STEPS), index(1, i + 1, RADIAL_STEPS), index(1, i, RADIAL_STEPS), index(0, i, RADIAL_STEPS));
  }
  for (let j = 0; j < RADIAL_STEPS; j++) {
    quad(index(0, 0, j + 1), index(1, 0, j + 1), index(1, 0, j), index(0, 0, j));
    quad(index(0, ANGULAR_STEPS, j), index(1, ANGULAR_STEPS, j), index(1, ANGULAR_STEPS, j + 1), index(0, ANGULAR_STEPS, j + 1));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  // Build the solid flat-topped masonry spandrel above the curved extrados.
  // Its top is level with the first-storey crown course (13.0 m); the vault
  // remains visible as the intrados below, while the upper surface is a
  // continuous level bearing block rather than a thin floating cap.
  const TOP_Y = 13.0;
  const infillVertices = [];
  const infillIndices = [];
  const infillLayerSize = (ANGULAR_STEPS + 1) * (RADIAL_STEPS + 1);
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i <= ANGULAR_STEPS; i++) {
      const u = i / ANGULAR_STEPS;
      for (let j = 0; j <= RADIAL_STEPS; j++) {
        const t = j / RADIAL_STEPS;
        const lower = surfacePoint(u, t).add(new THREE.Vector3(0, SHELL_THICKNESS, 0));
        const point = layer === 0 ? lower : lower.clone().setY(TOP_Y);
        infillVertices.push(point.x, point.y, point.z);
      }
    }
  }
  const infillIndex = (layer, i, j) =>
    layer * infillLayerSize + i * (RADIAL_STEPS + 1) + j;
  const infillQuad = (a, b, c, d) => infillIndices.push(a, b, c, a, c, d);
  for (let i = 0; i < ANGULAR_STEPS; i++) {
    for (let j = 0; j < RADIAL_STEPS; j++) {
      infillQuad(infillIndex(1, i, j), infillIndex(1, i + 1, j),
        infillIndex(1, i + 1, j + 1), infillIndex(1, i, j + 1));
    }
  }
  // Close the four vertical edges from the curved extrados to the flat top.
  for (let i = 0; i < ANGULAR_STEPS; i++) {
    infillQuad(infillIndex(0, i, 0), infillIndex(1, i, 0),
      infillIndex(1, i + 1, 0), infillIndex(0, i + 1, 0));
    infillQuad(infillIndex(0, i + 1, RADIAL_STEPS), infillIndex(1, i + 1, RADIAL_STEPS),
      infillIndex(1, i, RADIAL_STEPS), infillIndex(0, i, RADIAL_STEPS));
  }
  for (let j = 0; j < RADIAL_STEPS; j++) {
    infillQuad(infillIndex(0, 0, j + 1), infillIndex(1, 0, j + 1),
      infillIndex(1, 0, j), infillIndex(0, 0, j));
    infillQuad(infillIndex(0, ANGULAR_STEPS, j), infillIndex(1, ANGULAR_STEPS, j),
      infillIndex(1, ANGULAR_STEPS, j + 1), infillIndex(0, ANGULAR_STEPS, j + 1));
  }
  const topInfillGeometry = new THREE.BufferGeometry();
  topInfillGeometry.setAttribute("position", new THREE.Float32BufferAttribute(infillVertices, 3));
  topInfillGeometry.setIndex(infillIndices);
  topInfillGeometry.computeVertexNormals();
  topInfillGeometry.computeBoundingSphere();
  return { geometry, topInfillGeometry, topY: TOP_Y };
}

export function buildFirstStoreyAnnularVaults(parent, materials, receivingDatum) {
  // The first-storey passage roof is intentionally limited to the three
  // dedicated radial cross-vaults built by first-storey-radial-vault-webs.js.
  // Do not populate the annular corridors with additional bay-by-bay vaults.
  const group = new THREE.Group();
  group.name = "First storey | open annular corridors | no additional cross-vaults";
  group.userData = {
    system: "open annular corridors",
    vaultBayCount: 0,
    construction: "left open; only the one main doorway vault and two small vomitorium vaults are retained"
  };
  parent.add(group);
  return group;

  const group = new THREE.Group();
  group.name = "First storey | cross vaults between inner, middle and outer walls";
  group.rotation.y = Math.PI;
  parent.add(group);

  const rings = WALL_CENTRELINE_OFFSETS.map(offset => ({
    rx: receivingDatum.rx + offset,
    ry: receivingDatum.ry + offset
  }));
  const spans = [
    {
      inner: { rx: rings[0].rx + WALL_HALF_DEPTH, ry: rings[0].ry + WALL_HALF_DEPTH },
      outer: { rx: rings[1].rx - WALL_HALF_DEPTH, ry: rings[1].ry - WALL_HALF_DEPTH },
      label: "Inner-middle corridor"
    },
    {
      inner: { rx: rings[1].rx + WALL_HALF_DEPTH, ry: rings[1].ry + WALL_HALF_DEPTH },
      outer: { rx: rings[2].rx - WALL_HALF_DEPTH, ry: rings[2].ry - WALL_HALF_DEPTH },
      label: "Middle-outer corridor"
    }
  ];

  // The radial entrances occupy three adjacent bays; the smaller vomitoria
  // occupy one bay each. Leave their complete throats open to the dedicated
  // radial cross-vault shells rather than placing a second ceiling over them.
  const passageBays = new Set();
  for (const axis of DOORWAY_AXES) {
    const centre = Math.round(axis / WALL_BAY_ANGLE) % WALL_REGISTER.bays;
    for (const offset of [-1, 0, 1]) passageBays.add((centre + offset + WALL_REGISTER.bays) % WALL_REGISTER.bays);
  }
  for (const axis of SMALL_PASSAGE_AXES) {
    const centre = Math.round(axis / WALL_BAY_ANGLE) % WALL_REGISTER.bays;
    passageBays.add(centre);
  }

  const material = materials.tufa.clone();
  material.color.lerp(materials.pale.color, 0.08);
  material.side = THREE.DoubleSide;
  material.roughness = 0.98;
  let vaultCount = 0;
  const perSpan = {};
  for (const span of spans) {
    let spanCount = 0;
    for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
      const axis = bay * WALL_BAY_ANGLE;
      if (!isWithinSurvivingArc(axis) || isInSouthernLossSector(axis) || passageBays.has(bay)) continue;
      // Unwrap the north-crossing seam bays into the same 165°–375°
      // interval as the surviving wall arc, then trim the terminal bays
      // exactly to the broken-sector boundary.
      const unwrappedAxis = axis < ARC_START ? axis + Math.PI * 2 : axis;
      const a0 = Math.max(ARC_START, unwrappedAxis - WALL_BAY_ANGLE / 2);
      const a1 = Math.min(ARC_END, unwrappedAxis + WALL_BAY_ANGLE / 2);
      if (a1 <= a0) continue;
      const built = createGroinBayGeometry(span.inner, span.outer, axis, a0, a1);
      const mesh = new THREE.Mesh(built.geometry, material);
      mesh.name = "First storey | " + span.label + " | groin cross-vault | bay " + (bay + 1);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        construction: "intersecting orthogonal barrel webs forming a four-web groin cross-vault",
        vaultType: "groin cross vault",
        bearing: "four surrounding wall-pier springing zones",
        springY: SPRING_Y,
        crownY: SPRING_Y + VAULT_RISE,
        rise: VAULT_RISE,
        shellThickness: SHELL_THICKNESS,
        bay: bay + 1,
        intradosJoints: "shallow recessed masonry joints; no raised ribs or applied trim"
      };
      group.add(mesh);
      const cap = new THREE.Mesh(built.topInfillGeometry, material);
      cap.name = "First storey | " + span.label + " | groin cross-vault | flat masonry crown block | bay " + (bay + 1);
      cap.castShadow = true;
      cap.receiveShadow = true;
      cap.userData = {
        construction: "solid flat-topped masonry spandrel infill above the groin-vault extrados",
        topY: built.topY,
        bearing: "continuous level crown course"
      };
      group.add(cap);
      vaultCount++;
      spanCount++;
    }
    perSpan[span.label] = spanCount;
  }

  group.userData = {
    system: "first-storey groin cross-vaults in the two annular corridors",
    layout: "discrete bay-by-bay groin vaults, not continuous annular barrel shells",
    construction: "discrete groin cross-vault bays formed by intersecting radial and circumferential barrel webs",
    vaultType: "groin cross vault",
    spans: spans.map(span => span.label),
    vaultBayCount: vaultCount,
    vaultBaysPerSpan: perSpan,
    springY: SPRING_Y,
    crownY: SPRING_Y + VAULT_RISE,
    shellThickness: SHELL_THICKNESS,
    cardinalPassageBaysLeftOpen: true,
    smallVomitoriaBaysLeftOpen: true,
    southernCollapsedSectorLeftOpen: true,
    groinConstruction: "four concave web panels meeting along diagonal groin lines; no applied ribs",
    crownConstruction: "each bay receives a solid flat-topped masonry crown block level at 13.0 m above the curved extrados"
  };
  return group;
}
