import * as THREE from "three";
import { buildInnerWallFirstStorey, createMiddleWallFootingMaterial, createMiddleWallPavingMaterial } from "./inner-wall-foundation.js";
import { DOORWAY_AXES, WALL_REGISTER, WALL_BAY_ANGLE } from "./wall-geometry-register.js";
import { getFirstStoreyCardinalEntranceArchProfile, getFirstStoreySmallPassageArchProfile } from "./inner-wall-foundation.js";

// The middle wall uses the same completed first-storey assembly as the inner
// receiving wall. Its continuous footing remains at the intermediate bearing
// ellipse. The shared outerFacade parent rotates this 210° complete arc to
// project north (+Z), leaving the 150° unfinished sector facing south (-Z).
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

function annularCorridorFloor(group, name, outerRx, outerRy, innerRx, innerRy, material) {
  // The corridor paving stops at the same 210-degree northern surviving arc
  // as both exposed walls. Its upper face meets the first-storey bearing
  // datum, so the through-arches open directly onto a continuous walkable surface.
  const start = THREE.MathUtils.degToRad(SURVIVING_ARC[0]);
  const end = THREE.MathUtils.degToRad(SURVIVING_ARC[1]);
  const segments = 320;
  const shape = new THREE.Shape();

  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * i / segments;
    const x = outerRx * Math.cos(a), z = outerRy * Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const a = start + (end - start) * i / segments;
    shape.lineTo(innerRx * Math.cos(a), innerRy * Math.sin(a));
  }
  shape.closePath();

  const floorBottom = 0.72;
  const floorTop = 1.0;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: floorTop - floorBottom,
    bevelEnabled: false,
    curveSegments: segments,
    steps: 1
  });
  // The plan outline is authored in world X/Z coordinates. A +90-degree
  // rotation preserves its north/south orientation while turning extrusion
  // depth into the vertical interval below the walking surface.
  geometry.rotateX(Math.PI / 2);

  const floor = new THREE.Mesh(geometry, material);
  floor.name = name;
  floor.position.y = floorTop;
  floor.castShadow = true;
  floor.receiveShadow = true;
  floor.userData = {
    type: "partial elliptical annular circulation floor",
    construction: "continuous stone paving between adjacent wall faces; 210-degree northern surviving arc",
    bottomY: floorBottom,
    topY: floorTop,
    survivingArcDegrees: SURVIVING_ARC,
    collapsedArcDegrees: 150
  };
  group.add(floor);
  return floor;
}


function buildAnnularStonePavers(group, name, innerRx, innerRy, outerRx, outerRy, material) {
  // Individually jointed ashlar slabs sit on the continuous corridor bed.
  // Two staggered blocks per wall bay and four radial courses create a
  // readable Roman paving bond without filling the open southern ruin.
  const start = THREE.MathUtils.degToRad(SURVIVING_ARC[0]);
  const end = THREE.MathUtils.degToRad(SURVIVING_ARC[1]);
  const bayStep = WALL_BAY_ANGLE;
  const angularSubdivisions = 2;
  const radialCourses = 4;
  const corridorWidth = (outerRx - innerRx + outerRy - innerRy) * 0.5;
  const rowWidth = corridorWidth / radialCourses;
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const pavers = new THREE.InstancedMesh(geometry, material.clone(), 640);
  pavers.name = name;
  pavers.castShadow = true;
  pavers.receiveShadow = true;
  pavers.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const colors = [
    new THREE.Color(0xe0d8c7),
    new THREE.Color(0xd5cbb8),
    new THREE.Color(0xe8dfcf),
    new THREE.Color(0xcfc5b2)
  ];
  let count = 0;
  const bayCount = Math.ceil((end - start) / bayStep);
  for (let bay = 0; bay < bayCount; bay++) {
    const bayStart = start + bay * bayStep;
    const bayEnd = Math.min(end, bayStart + bayStep);
    for (let half = 0; half < angularSubdivisions; half++) {
      const a0 = bayStart + (bayEnd - bayStart) * half / angularSubdivisions;
      const a1 = bayStart + (bayEnd - bayStart) * (half + 1) / angularSubdivisions;
      const angle = (a0 + a1) * 0.5;
      const midRx = (innerRx + outerRx) * 0.5;
      const midRy = (innerRy + outerRy) * 0.5;
      const tangentRadius = Math.hypot(midRx * Math.sin(angle), midRy * Math.cos(angle));
      const tangent = new THREE.Vector3(-midRx * Math.sin(angle), 0, midRy * Math.cos(angle)).normalize();
      const inward = tangent.clone().cross(up).normalize();
      const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
      const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
      const arcLength = tangentRadius * (a1 - a0);
      const tileLength = Math.max(0.25, arcLength - 0.045);
      for (let row = 0; row < radialCourses; row++) {
        const rowOffset = rowWidth * (row + 0.5);
        const stagger = (bay + row) % 2 ? 0.035 : -0.035;
        const centre = new THREE.Vector3(
          outerRx * Math.cos(angle), 1.0275, outerRy * Math.sin(angle)
        ).addScaledVector(inward, rowOffset);
        dummy.position.copy(centre).addScaledVector(tangent, stagger);
        dummy.quaternion.copy(rotation);
        dummy.scale.set(tileLength, 0.055, rowWidth - 0.035);
        dummy.updateMatrix();
        pavers.setMatrixAt(count, dummy.matrix);
        pavers.setColorAt(count, colors[(bay * 3 + row * 2 + half) % colors.length]);
        count++;
      }
    }
  }
  pavers.count = count;
  pavers.instanceMatrix.needsUpdate = true;
  if (pavers.instanceColor) pavers.instanceColor.needsUpdate = true;
  pavers.userData = {
    type: "staggered dressed-stone annular corridor paving",
    construction: "four radial courses of individually jointed ashlar slabs with alternating half-bay bond",
    tileCount: count,
    jointWidth: 0.035,
    topY: 1.055,
    survivingArcDegrees: SURVIVING_ARC,
    southernRuin: "150-degree collapsed sector intentionally remains unpaved"
  };
  group.add(pavers);
  return pavers;
}




function buildRadialPassageThresholds(group, materials, receivingDatum, pavingMaterial) {
  // The wall builder already supplies the full-depth jamb panels, dressed
  // imposts and archivolts. These threshold stones finish their floor-level
  // returns without adding anything inside the clear doorway width.
  const smallAxes = [
    8 * WALL_BAY_ANGLE + Math.PI,
    32 * WALL_BAY_ANGLE + Math.PI
  ];
  const passages = [
    ...DOORWAY_AXES.map((axis, index) => ({
      axis,
      label: `cardinal entrance ${index + 1}`,
      inner: getFirstStoreyCardinalEntranceArchProfile(
        receivingDatum.rx + 10.5, receivingDatum.ry + 10.5, axis,
        { continuousBearingCourse: true }
      ),
      outer: getFirstStoreyCardinalEntranceArchProfile(
        receivingDatum.rx + 19.5, receivingDatum.ry + 19.5, axis,
        { continuousBearingCourse: true }
      )
    })),
    ...smallAxes.map((axis, index) => ({
      axis,
      label: `small vomitorium ${index + 1}`,
      inner: getFirstStoreySmallPassageArchProfile(
        receivingDatum.rx + 10.5, receivingDatum.ry + 10.5, axis,
        { standardOpeningRatio: 0.64, continuousBearingCourse: true }
      ),
      outer: getFirstStoreySmallPassageArchProfile(
        receivingDatum.rx + 19.5, receivingDatum.ry + 19.5, axis,
        { standardOpeningRatio: 0.52, continuousBearingCourse: true }
      )
    }))
  ];
  const wallDepth = WALL_REGISTER.wallDepth;
  const thresholdHeight = 0.16;
  const floorTop = 1.0;
  const thresholdTop = floorTop + 0.10;
  const thresholdCentreY = thresholdTop - thresholdHeight / 2;
  const up = new THREE.Vector3(0, 1, 0);
  const thresholdMaterial = materials.pale.clone();
  thresholdMaterial.color.copy(materials.tufa.color).lerp(materials.pale.color, 0.58);
  thresholdMaterial.roughness = 0.98;

  const addThreshold = (wallLabel, rx, ry, axis, openingWidth, corridorSide) => {
    const point = new THREE.Vector3(rx * Math.cos(axis), thresholdCentreY, ry * Math.sin(axis));
    const normal = new THREE.Vector3(Math.cos(axis) / rx, 0, Math.sin(axis) / ry).normalize();
    const tangent = new THREE.Vector3(-rx * Math.sin(axis), 0, ry * Math.cos(axis)).normalize();
    const inward = tangent.clone().cross(up).normalize();
    const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
    const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
    const clearWidth = Math.max(0.5, openingWidth - 0.025);
    const acrossJoint = 0.012;
    const blockWidth = (clearWidth - acrossJoint * 2) / 3;
    const depth = wallDepth + 0.12;
    const courseDepth = (depth - 0.012) / 2;

    // Six dressed sill stones form a shallow two-course threshold. The
    // 12 mm joints are recessed; the overall width remains inside the
    // receiving arch's exact clear opening.
    for (let course = 0; course < 2; course++) {
      for (let block = 0; block < 3; block++) {
        const lateral = -clearWidth / 2 + blockWidth / 2 + block * (blockWidth + acrossJoint);
        const radial = (course === 0 ? -1 : 1) * (courseDepth / 2 + 0.006);
        const centre = point.clone()
          .addScaledVector(tangent, lateral)
          .addScaledVector(normal, radial);
        const stone = new THREE.Mesh(
          new THREE.BoxGeometry(blockWidth, thresholdHeight, courseDepth),
          thresholdMaterial
        );
        stone.name = `First storey | ${wallLabel} | ${passages.find(p => p.axis === axis)?.label ?? "radial passage"} | ${corridorSide} threshold stone | course ${course + 1} block ${block + 1}`;
        stone.position.copy(centre);
        stone.quaternion.copy(rotation);
        stone.castShadow = true;
        stone.receiveShadow = true;
        stone.userData = {
          type: "dressed radial-passage threshold stone",
          clearOpeningWidth: openingWidth,
          finishedThresholdTopY: thresholdTop,
          recessedJoint: acrossJoint,
          preservesDoorwayClearWidth: true
        };
        group.add(stone);
      }
    }

    // A matching approach strip sits only on the corridor side of the wall.
    // It overlaps the annular paving slightly, preventing a visible floor
    // seam while leaving the opposite side and passage throat unobstructed.
    const sideSign = corridorSide === "outer corridor" ? 1 : -1;
    const approachDepth = 0.34;
    const approachCentre = point.clone().addScaledVector(
      normal, sideSign * (wallDepth / 2 + approachDepth / 2 - 0.025)
    );
    const approach = new THREE.Mesh(
      new THREE.BoxGeometry(clearWidth, 0.10, approachDepth),
      pavingMaterial
    );
    approach.name = `First storey | ${wallLabel} | ${corridorSide} | ${passages.find(p => p.axis === axis)?.label ?? "radial passage"} | paving transition`;
    approach.position.copy(approachCentre);
    approach.position.y = floorTop + 0.025;
    approach.quaternion.copy(rotation);
    approach.castShadow = true;
    approach.receiveShadow = true;
    approach.userData = {
      type: "annular-corridor-to-passage paving transition",
      corridorSide,
      clearWidth: openingWidth,
      floorDatumY: floorTop,
      overlapsCorridorPaving: 0.025
    };
    group.add(approach);
  };

  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;
  for (const passage of passages) {
    addThreshold("middle wall", middleRx, middleRy, passage.axis,
      passage.inner.openingWidth, "outer corridor");
    addThreshold("outer wall", outerRx, outerRy, passage.axis,
      passage.outer.openingWidth, "inner corridor");
  }
}

export function buildIntermediateArcade(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Middle wall | independent first-storey circulation arcade";
  const footingMaterial = createMiddleWallFootingMaterial(materials);
  const pavingMaterial = createMiddleWallPavingMaterial(materials);
  parent.add(group);

  const rx = receivingDatum.rx + 10.5;
  const ry = receivingDatum.ry + 10.5;
  const wallDepth = 2.8;
  annularFooting(
    group, rx + wallDepth / 2, ry + wallDepth / 2,
    wallDepth, -0.2, 1.0, footingMaterial
  );

  // The two annular corridors are real walkable spaces, not empty radial
  // gaps. Their paving runs from the inner receiving wall to the middle wall,
  // and from the middle wall to the outer façade. The southern 150-degree
  // ruin remains unpaved and open.
  const innerWallRx = receivingDatum.rx + 1.5;
  const innerWallRy = receivingDatum.ry + 1.5;
  const outerWallRx = receivingDatum.rx + 19.5;
  const outerWallRy = receivingDatum.ry + 19.5;
  const halfMiddleDepth = wallDepth / 2;
  // All three first-storey wall rings use the shared 2.8 m register depth.
  // Keep corridor paving flush with the same facing surfaces used by the
  // annular vault shells; the former 1.5 m offsets left a 100 mm mismatch
  // at both sides of each corridor.
  const halfInnerBearingDepth = WALL_REGISTER.wallDepth / 2;
  const halfOuterBearingDepth = WALL_REGISTER.wallDepth / 2;

  annularCorridorFloor(
    group,
    "Middle wall | inner annular corridor | stone paving",
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    innerWallRx + halfInnerBearingDepth, innerWallRy + halfInnerBearingDepth,
    pavingMaterial
  );
  annularCorridorFloor(
    group,
    "Middle wall | outer annular corridor | stone paving",
    outerWallRx - halfOuterBearingDepth, outerWallRy - halfOuterBearingDepth,
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    pavingMaterial
  );

  // Finish both continuous corridor beds with a full run of detailed stone
  // slabs, rather than leaving dressed paving only at doorway thresholds.
  buildAnnularStonePavers(
    group,
    "Middle wall | inner corridor | staggered ashlar floor tiles",
    innerWallRx + halfInnerBearingDepth, innerWallRy + halfInnerBearingDepth,
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    pavingMaterial
  );
  buildAnnularStonePavers(
    group,
    "Middle wall | outer corridor | staggered ashlar floor tiles",
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    outerWallRx - halfOuterBearingDepth, outerWallRy - halfOuterBearingDepth,
    pavingMaterial
  );


  // Keep both annular corridors and radial passage throats open overhead.
  // Middle-wall vault shells are intentionally omitted; circulation paving
  // and the load-bearing through-arches remain part of the wall assembly.

  const wall = buildInnerWallFirstStorey(group, materials, rx, ry, {
    name: "Middle wall | independent circulation arcade | north-aligned",
    survivingArc: SURVIVING_ARC,
    materialStyle: "middle-wall",
    // Keep the middle-gallery pier shafts flush at their feet: the long
    // projecting plinths belong nowhere in this narrow circulation zone.
    suppressFirstStoreyPierBase: true,
    stopPierShaftAtBearingDatum: true,
    columnOrder: "doric",
    pierWidth: 2.15,
    standardOpeningRatio: 0.64,
    bothColumnFaces: true,
    profiledBothFaces: true,
    continuousBearingCourse: true,
    terminalEndReturn: {
      arc: SURVIVING_ARC,
      width: 3.8,
      depth: 3.6,
      topWidth: 3.2,
      topDepth: 2.9,
      material: "tufa"
    },
    springerReveal: 0.02,
    columnLabel: "Middle wall",
    storeyLabel: "middle-circulation-first-storey"
  });
  // This is an independent circulation arcade: broader openings than the
  // outer façade, substantial half-bay piers, darker tufa wall fields and
  // brick archivolts. Paired engaged shafts face both annular corridors,
  // while the central pier core remains continuous. Its four cardinal
  // portals stay aligned; the southern 150 degrees remain collapsed.
  buildRadialPassageThresholds(group, materials, receivingDatum, pavingMaterial);
  wall.userData.role = "intermediate structural and circulation wall";
  wall.userData.openingCharacter = "broad through-arches with full-depth springers and load-bearing jamb piers";
  wall.userData.materialHierarchy = "pale dressed-stone supports, warm dark tufa wall fields, fired-brick archivolts";
  wall.userData.columnTreatment = "paired smooth Tuscan engaged shafts on inner and outer circulation faces";
  group.userData = {
    system: "middle wall",
    orientationCorrection: "inherits 180-degree outerFacade parent rotation; complete 210-degree arc faces project north (+Z)",
    source: "independent intermediate arcade proportions and masonry finish using shared structural construction helpers",
    centreline: { rx, ry },
    footingTopY: 1.0,
    circulation: {
      innerCorridor: "paved annular passage between the inner receiving wall and middle wall",
      outerCorridor: "paved annular passage between the middle wall and outer façade",
      floorTopY: 1.0,
      floorThickness: 0.28,
      clearWidth: 9.0 - WALL_REGISTER.wallDepth,
      wallFaceAlignment: "corridor paving edges coincide with the facing surfaces of the registered 2.8 m wall rings",
      survivingArcDegrees: SURVIVING_ARC,
      southernRuin: "150-degree sector remains open and without corridor paving"
    },
    survivingArcDegrees: SURVIVING_ARC,
    collapsedArcDegrees: 150,
    vaults: { owner: "none", status: "all middle-wall annular corridor and radial passage vault shells removed; corridors remain open overhead" },
    radialPassages: { owner: "open circulation space", status: "radial passage throats remain unvaulted; wall through-arches and corridor paving are retained" },
    upperStoreys: "not built",
    orientationCorrection: "shared outerFacade parent rotates the source arc 180 degrees toward project north (+Z)"
  };
  return group;
}
