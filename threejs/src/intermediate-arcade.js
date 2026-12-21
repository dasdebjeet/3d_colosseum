import * as THREE from "three";
import { buildInnerWallFirstStorey, createMiddleWallFootingMaterial, createMiddleWallPartitionMaterial, createMiddleWallPavingMaterial } from "./inner-wall-foundation.js";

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


function radialCorridorPartitions(group, name, innerRx, innerRy, outerRx, outerRy, material, revealMaterial) {
  // Radial walls key the middle arcade into the neighbouring concentric wall.
  // Their half-bay axes sit beneath the existing wall piers; the arched
  // through-openings preserve movement around the annular corridors.
  const bayAngle = Math.PI * 2 / 80;
  const startDegrees = SURVIVING_ARC[0];
  const endDegrees = SURVIVING_ARC[1];
  const isInSurvivingArc = angle => {
    const degrees = (THREE.MathUtils.radToDeg(angle) % 360 + 360) % 360;
    return endDegrees > 360
      ? degrees >= startDegrees || degrees <= endDegrees - 360
      : degrees >= startDegrees && degrees <= endDegrees;
  };
  // Keep radial partitions visually subordinate to the arcade piers:
  // slimmer than the 2.15 m middle-wall pier bays, with a proportionate
  // through-opening and substantial, but not oversized, masonry jambs.
  const wallWidth = 1.9;
  // Sink the partition 28 cm into the corridor paving slab. At the top,
  // stop it at the underside of the 84 cm arcade crown-bearing course. The
  // course then caps the radial wall cleanly instead of leaving exposed
  // rectangular partition ends above the finished wall bands.
  const floorEmbedDepth = 0.28;
  const crownBearingCourseHeight = 0.84;
  const wallHeight = 12.0 - crownBearingCourseHeight + floorEmbedDepth;
  // Match the cross-gallery passage proportions to the principal first-storey
  // arcade: a generous 2.90 m clear width and a 6.76 m arch crown. The former
  // low 3.47 m openings left excessive solid masonry above each route, making
  // the radial partitions read as obstructing fins instead of open galleries.
  const openingHalf = 1.45;
  const spring = 4.26;
  const rise = 2.50;

  // A shallow dressed-stone arch ring gives each passage a readable reveal
  // on both corridor faces. It is kept outside the clear opening and does
  // not alter the partition width, spring line, or through-route dimensions.
  const revealShape = new THREE.Shape();
  const revealOuterHalf = openingHalf + 0.22;
  const revealOuterSpring = spring + 0.12;
  const revealOuterRise = rise + 0.18;
  revealShape.moveTo(-revealOuterHalf, 0);
  revealShape.lineTo(-revealOuterHalf, revealOuterSpring);
  revealShape.quadraticCurveTo(0, revealOuterSpring + revealOuterRise, revealOuterHalf, revealOuterSpring);
  revealShape.lineTo(revealOuterHalf, 0);
  revealShape.closePath();
  const revealOpening = new THREE.Path();
  revealOpening.moveTo(-openingHalf, -0.04);
  revealOpening.lineTo(-openingHalf, spring);
  revealOpening.quadraticCurveTo(0, spring + rise, openingHalf, spring);
  revealOpening.lineTo(openingHalf, -0.04);
  revealOpening.closePath();
  revealShape.holes.push(revealOpening);
  const revealThickness = 0.12;
  const revealGeometry = new THREE.ExtrudeGeometry(revealShape, {
    depth: revealThickness,
    bevelEnabled: false,
    curveSegments: 24
  });
  revealGeometry.translate(0, 0, -revealThickness / 2);

  for (let bay = 0; bay < 80; bay++) {
    const angle = (bay + 0.5) * bayAngle;
    // The northern surviving sector wraps through 360°/0°; use the same
    // inclusive arc rule as the inner-wall opening and pier builders.
    if (!isInSurvivingArc(angle)) continue;
    const depth = Math.hypot(
      (outerRx - innerRx) * Math.cos(angle),
      (outerRy - innerRy) * Math.sin(angle)
    );
    // Let each partition key 12 cm into both neighbouring concentric walls.
    // The overlap is buried inside their masonry, avoiding a visible butt seam.
    const keyedDepth = depth + 0.24;

    // Keep the four principal stair axes and both secondary vomitoria clear.
    const routeAngles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5, 0.62, 2.50];
    const tangentRadius = Math.hypot(
      (innerRx + outerRx) * 0.5 * Math.sin(angle),
      (innerRy + outerRy) * 0.5 * Math.cos(angle)
    );
    const nearRoute = routeAngles.some(route => {
      const delta = Math.atan2(Math.sin(angle - route), Math.cos(angle - route));
      return Math.abs(delta) < Math.asin(Math.min(0.99, 3.35 / tangentRadius)) + bayAngle * 0.5;
    });
    if (nearRoute) continue;

    const shape = new THREE.Shape();
    shape.moveTo(-wallWidth / 2, -floorEmbedDepth);
    shape.lineTo(wallWidth / 2, -floorEmbedDepth);
    shape.lineTo(wallWidth / 2, wallHeight);
    shape.lineTo(-wallWidth / 2, wallHeight);
    shape.closePath();

    const opening = new THREE.Path();
    opening.moveTo(-openingHalf, -0.04);
    opening.lineTo(-openingHalf, spring);
    opening.quadraticCurveTo(0, spring + rise, openingHalf, spring);
    opening.lineTo(openingHalf, -0.04);
    opening.closePath();
    shape.holes.push(opening);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: keyedDepth,
      bevelEnabled: false,
      curveSegments: 20
    });
    geometry.translate(0, 0, -keyedDepth / 2);

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name + " | radial partition bay " + (bay + 1) + " | arched passage";
    mesh.position.set(
      (innerRx + outerRx) * 0.5 * Math.cos(angle),
      1.0 - floorEmbedDepth,
      (innerRy + outerRy) * 0.5 * Math.sin(angle)
    );
    // Aim the extrusion along the actual line joining corresponding points
    // on the two ellipses. A circular angle-only rotation is inaccurate when
    // the X and Z corridor offsets differ.
    const radialX = (outerRx - innerRx) * Math.cos(angle);
    const radialZ = (outerRy - innerRy) * Math.sin(angle);
    mesh.rotation.y = Math.atan2(radialX, radialZ);

    // Place a matching ring just proud of each exposed face. The extrusion
    // sits wholly outside the partition body, leaving the passage clear.
    for (const side of [-1, 1]) {
      const reveal = new THREE.Mesh(revealGeometry, revealMaterial);
      reveal.name = name + " | travertine passage reveal | bay " + (bay + 1) + " | face " + side;
      reveal.position.copy(mesh.position);
      // Keep the reveal jambs terminating at the finished walking surface;
      // only the structural partition is embedded into the paving slab.
      reveal.position.y = 1.0;
      // The partition extends 12 cm beyond the nominal corridor span
      // at each keyed end. Place the reveal just outside that actual face:
      // its inner edge meets the masonry, while the full 12 cm ring projects
      // into the corridor instead of being buried inside the partition.
      const revealFaceOffset = keyedDepth / 2 + revealThickness / 2;
      reveal.position.add(new THREE.Vector3(
        radialX / depth,
        0,
        radialZ / depth
      ).multiplyScalar(side * revealFaceOffset));
      reveal.rotation.y = mesh.rotation.y;
      reveal.castShadow = true;
      reveal.receiveShadow = true;
      reveal.userData = {
        type: "dressed-stone radial passage archivolt",
        construction: "shallow continuous arch ring with full-height jamb returns on both corridor faces",
        face: side,
        clearOpeningWidth: openingHalf * 2,
        clearSpringHeight: spring,
        clearArchRise: rise
      };
      group.add(reveal);
    }

    // The radial partition's upper edge is exposed in the open annular
    // span between the two concentric arcades. Finish that edge with a
    // restrained travertine coping stone; its ends key beneath the arcade
    // crown courses so no raw tufa top face remains visible.
    const copingHeight = 0.18;
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 0.16, copingHeight, keyedDepth),
      revealMaterial
    );
    coping.name = name + " | travertine radial partition coping | bay " + (bay + 1);
    coping.position.copy(mesh.position);
    coping.position.y = 1.0 - floorEmbedDepth + wallHeight + copingHeight / 2;
    coping.rotation.y = mesh.rotation.y;
    coping.castShadow = true;
    coping.receiveShadow = true;
    coping.userData = {
      type: "radial partition travertine coping",
      construction: "single restrained cap course, keyed beneath adjoining arcade crown courses",
      bay: bay + 1,
      height: copingHeight
    };
    group.add(coping);

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      type: "radial masonry partition",
      bay: bay + 1,
      opening: "arched through-passage",
      clearOpeningWidth: openingHalf * 2,
      clearSpringHeight: spring,
      clearArchRise: rise,
      bottomY: 1.0 - floorEmbedDepth,
      topY: 1.0 + wallHeight - floorEmbedDepth,
      termination: "underside of the neighbouring first-storey crown-bearing course",
      connectsConcentricWalls: true
    };
    group.add(mesh);
  }
}

export function buildIntermediateArcade(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Middle wall | independent first-storey circulation arcade";
  const partitionMaterial = createMiddleWallPartitionMaterial(materials);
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
  const halfInnerBearingDepth = 1.5;
  const halfOuterBearingDepth = 1.5;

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


  // Radial partitions turn the two paved annular strips into real circulation
  // galleries. Each wall keys into adjacent concentric masonry and retains an
  // arched through-route; the principal stair and vomitorium axes stay clear.
  radialCorridorPartitions(
    group,
    "Middle wall | inner radial corridor partition",
    innerWallRx + halfInnerBearingDepth,
    innerWallRy + halfInnerBearingDepth,
    rx - halfMiddleDepth,
    ry - halfMiddleDepth,
    partitionMaterial,
    footingMaterial
  );
  radialCorridorPartitions(
    group,
    "Middle wall | outer radial corridor partition",
    rx + halfMiddleDepth,
    ry + halfMiddleDepth,
    outerWallRx - halfOuterBearingDepth,
    outerWallRy - halfOuterBearingDepth,
    partitionMaterial,
    footingMaterial
  );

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
    columnLabel: "Middle wall",
    storeyLabel: "middle-circulation-first-storey"
  });
  // This is an independent circulation arcade: broader openings than the
  // outer façade, substantial half-bay piers, darker tufa wall fields and
  // brick archivolts. Paired engaged shafts face both annular corridors,
  // while the central pier core remains continuous. Its four cardinal
  // portals stay aligned; the southern 150 degrees remain collapsed.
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
      survivingArcDegrees: SURVIVING_ARC,
      southernRuin: "150-degree sector remains open and without corridor paving"
    },
    survivingArcDegrees: SURVIVING_ARC,
    collapsedArcDegrees: 150,
    upperStoreys: "not built",
    orientationCorrection: "shared outerFacade parent rotates the source arc 180 degrees toward project north (+Z)"
  };
  return group;
}
