import * as THREE from "three";
import { WALL_REGISTER } from "./wall-geometry-register.js";
import { buildInnerWallFirstStorey, createMiddleWallFootingMaterial, createMiddleWallPavingMaterial } from "./inner-wall-foundation.js";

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




function buildRadialVaultRibs(
  group, name, innerRx, innerRy, outerRx, outerRy, materials
) {
  // The radial structure is a vault rib, not a full-height partition wall.
  // Each rib spans radially between the annular rings, has a narrow 1.35 m
  // tangential thickness, and leaves the circulation space open below it.
  const bayCount = WALL_REGISTER.bays;
  const bayAngle = Math.PI * 2 / bayCount;
  const survivingArc = SURVIVING_ARC;
  const ribDepth = 1.35;
  const faceDepth = 0.10;
  const springY = 9.5;
  const crownY = 12.16;
  const outerRise = crownY - springY;
  const innerRise = outerRise - 0.48;
  const routeAxes = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  // World-space vomitoria axes transformed into this 180-degree-rotated
  // wall group's local coordinates.
  const secondaryVomitoria = [0.62 + Math.PI, 2.50 + Math.PI];

  const ribMaterial = materials.tufa.clone();
  ribMaterial.roughness = 0.98;
  ribMaterial.side = THREE.DoubleSide;
  const facingMaterial = materials.brick;

  const routeIsClear = (angle, midRx, midRy) => {
    const tangentRadius = Math.hypot(
      midRx * Math.sin(angle),
      midRy * Math.cos(angle)
    );
    const routeIsNear = axis => {
      const delta = Math.atan2(Math.sin(angle - axis), Math.cos(angle - axis));
      const halfClear = 3.25 + ribDepth / 2;
      const clearance = Math.asin(Math.min(0.99, halfClear / tangentRadius));
      return Math.abs(delta) < clearance + bayAngle * 0.5;
    };
    return routeAxes.some(routeIsNear) || secondaryVomitoria.some(routeIsNear);
  };

  const midRx = (innerRx + outerRx) / 2;
  const midRy = (innerRy + outerRy) / 2;
  let ribCount = 0;
  for (let bay = 0; bay < bayCount; bay++) {
    // Vault ribs bear on the middle of each pair of arcade piers.
    const angle = (bay + 0.5) * bayAngle;
    const degrees = (THREE.MathUtils.radToDeg(angle) % 360 + 360) % 360;
    const onSurvivingArc = survivingArc[1] > 360
      ? degrees >= survivingArc[0] || degrees <= survivingArc[1] - 360
      : degrees >= survivingArc[0] && degrees <= survivingArc[1];
    if (!onSurvivingArc || routeIsClear(angle, midRx, midRy)) continue;

    const innerPoint = new THREE.Vector3(
      innerRx * Math.cos(angle), 0, innerRy * Math.sin(angle)
    );
    const outerPoint = new THREE.Vector3(
      outerRx * Math.cos(angle), 0, outerRy * Math.sin(angle)
    );
    const radial = outerPoint.clone().sub(innerPoint);
    const corridorSpan = radial.length();
    const outerHalfSpan = corridorSpan / 2 + 0.12;
    const innerHalfSpan = corridorSpan / 2 - 0.42;
    const radialDirection = radial.clone().normalize();
    const tangentDirection = new THREE.Vector3(
      -radialDirection.z, 0, radialDirection.x
    );
    const rotationY = Math.atan2(-radialDirection.z, radialDirection.x);
    const center = innerPoint.clone().add(outerPoint).multiplyScalar(0.5);

    // A curved arch-ring section in the radial/vertical plane. Extruding it
    // only 1.35 m tangentially creates a real radial vault rib, not a broad
    // rectangular web or a long top coping pad.
    const shape = new THREE.Shape();
    shape.moveTo(-outerHalfSpan, springY);
    for (let step = 1; step <= 32; step++) {
      const theta = Math.PI - Math.PI * step / 32;
      shape.lineTo(
        outerHalfSpan * Math.cos(theta),
        springY + outerRise * Math.sin(theta)
      );
    }
    shape.lineTo(innerHalfSpan, springY);
    for (let step = 1; step <= 32; step++) {
      const theta = Math.PI * step / 32;
      shape.lineTo(
        innerHalfSpan * Math.cos(theta),
        springY + innerRise * Math.sin(theta)
      );
    }
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: ribDepth,
      bevelEnabled: false,
      curveSegments: 32,
      steps: 1
    });
    geometry.translate(0, 0, -ribDepth / 2);
    geometry.computeVertexNormals();

    const rib = new THREE.Mesh(geometry, ribMaterial);
    rib.name = name + " | bay " + (bay + 1) + " | radial vault rib";
    rib.position.set(center.x, 0, center.z);
    rib.rotation.y = rotationY;
    rib.castShadow = true;
    rib.receiveShadow = true;
    rib.userData = {
      type: "first-storey radial vault rib",
      bay: bay + 1,
      radialSpan: corridorSpan + 0.24,
      tangentialDepth: ribDepth,
      springY,
      crownY,
      archRise: outerRise,
      innerArchRise: innerRise,
      keyedIntoAdjacentWalls: 0.12,
      supportedOnArcadePierAxes: true,
      openCirculationBelowSpring: true,
      fullHeightRadialPartition: false,
      separateTopCopingPad: false,
      separatePierFootPlinth: false
    };
    group.add(rib);

    // Brick facing sits flush inside the rib's two tangential faces.
    const faceGeometry = new THREE.ExtrudeGeometry(shape, {
      depth: faceDepth,
      bevelEnabled: false,
      curveSegments: 32,
      steps: 1
    });
    faceGeometry.translate(0, 0, -faceDepth / 2);
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(faceGeometry, facingMaterial);
      face.name = name + " | bay " + (bay + 1) + " | radial vault rib brick facing";
      const faceCenter = center.clone().addScaledVector(
        tangentDirection, side * (ribDepth / 2 - faceDepth / 2)
      );
      face.position.set(faceCenter.x, 0, faceCenter.z);
      face.rotation.y = rotationY;
      face.castShadow = true;
      face.receiveShadow = true;
      group.add(face);
    }
    ribCount++;
  }
  return {
    count: ribCount,
    tangentialDepth: ribDepth,
    springY,
    crownY,
    topBearingY: crownY,
    openCorridorBelowSpring: true,
    excludedRoutes: [...routeAxes, ...secondaryVomitoria]
  };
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


  // Rebuilt first-storey radial gallery webs. Their arch axes align with
  // the arcade openings, the side jambs key into adjacent wall piers, and
  // their upper edges meet the underside of the bearing course without caps.
  const innerVaultSystem = buildRadialVaultRibs(
    group,
    "Middle wall | inner corridor radial vault",
    innerWallRx + halfInnerBearingDepth,
    innerWallRy + halfInnerBearingDepth,
    rx - halfMiddleDepth,
    ry - halfMiddleDepth,
    materials
  );
  const outerVaultSystem = buildRadialVaultRibs(
    group,
    "Middle wall | outer corridor radial vault",
    rx + halfMiddleDepth,
    ry + halfMiddleDepth,
    outerWallRx - halfOuterBearingDepth,
    outerWallRy - halfOuterBearingDepth,
    materials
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
    radialVaultRibs: { inner: innerVaultSystem, outer: outerVaultSystem },
    upperStoreys: "not built",
    orientationCorrection: "shared outerFacade parent rotates the source arc 180 degrees toward project north (+Z)"
  };
  return group;
}
