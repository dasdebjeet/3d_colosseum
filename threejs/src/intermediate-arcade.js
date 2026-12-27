import * as THREE from "three";
import {
  buildInnerWallFirstStorey,
  createArchitecturalGreyMaterial,
  createMiddleWallFootingMaterial,
  createMiddleWallPavingMaterial,
  getFirstStoreyCardinalEntranceArchProfile,
  getFirstStoreySmallPassageArchProfile
} from "./inner-wall-foundation.js";
import { DOORWAY_AXES, WALL_REGISTER, WALL_BAY_ANGLE, isInSouthernLossSector } from "./wall-geometry-register.js";

// The middle wall extends around the two added inner-to-middle vault bays
// at 157.5° and 162°. Its terminal edge is aligned to the first bay's exact
// 155.25° half-bay boundary, shared by the vault shell and inner-corridor floor.
// The shared parent rotation keeps this extension on the north side only.
const SURVIVING_ARC = Object.freeze([165, 375]);
const MIDDLE_WALL_ARC = Object.freeze([155.25, 375]);

function annularFooting(group, rx, ry, depth, y0, y1, material, startAngleDegrees) {
  const startAngle = THREE.MathUtils.degToRad(startAngleDegrees);
  const endAngle = THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[1]);
  const segments = Math.ceil(640 * (endAngle - startAngle) / (Math.PI * 2));
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + (endAngle - startAngle) * i / segments;
    const x = rx * Math.cos(a), z = -ry * Math.sin(a);
    if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
  }
  const innerRx = rx - depth;
  const innerRy = ry - depth;
  for (let i = segments; i >= 0; i--) {
    const a = startAngle + (endAngle - startAngle) * i / segments;
    shape.lineTo(innerRx * Math.cos(a), -innerRy * Math.sin(a));
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: y1 - y0, bevelEnabled: false, curveSegments: segments
  });
  geometry.rotateX(-Math.PI / 2);
  const footing = new THREE.Mesh(geometry, material);
  footing.name = "Middle wall | surviving-bay elliptical bearing footing";
  footing.position.y = y0;
  footing.castShadow = true;
  footing.receiveShadow = true;
  footing.userData = {
    type: "partial annular middle-wall footing",
    construction: "continuous beneath the surviving middle-wall bay arc only",
    bottomY: y0,
    topY: y1,
    wallDepth: depth,
    survivingArcDegrees: [startAngleDegrees, MIDDLE_WALL_ARC[1]],
    collapsedArcDegrees: 360 - (MIDDLE_WALL_ARC[1] - startAngleDegrees)
  };
  group.add(footing);
  return footing;
}


function buildContinuousMiddleWallHaunch(group, rx, ry, wallDepth, material) {
  // A small triangular masonry haunch keys into the outer face of the
  // northern middle wall and bears on the finished outer-corridor paving.
  // Sweep the same section along the wall's registered surviving arc so it
  // reads as one continuous wall-base transition, not as separate buttresses.
  const start = THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[0]);
  const end = THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[1]);
  const baseY = 1.08;
  const rise = 0.72;
  const projection = 0.72;
  const wallOverlap = 0.03;
  const averageRadius = (rx + ry) * 0.5;
  const segments = Math.ceil((end - start) * averageRadius / 0.5);
  const vertices = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const angle = start + (end - start) * i / segments;
    const normal = new THREE.Vector3(
      Math.cos(angle) / rx, 0, Math.sin(angle) / ry
    ).normalize();
    const centre = new THREE.Vector3(
      rx * Math.cos(angle), baseY, ry * Math.sin(angle)
    );
    const wallFace = centre.clone().addScaledVector(normal, wallDepth / 2 - wallOverlap);
    const toe = wallFace.clone().addScaledVector(normal, projection);
    const crown = wallFace.clone();
    crown.y += rise;
    vertices.push(
      wallFace.x, wallFace.y, wallFace.z,
      toe.x, toe.y, toe.z,
      crown.x, crown.y, crown.z
    );
  }

  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  for (let i = 0; i < segments; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    // Horizontal bearing face, exposed sloping face and wall-keyed vertical face.
    quad(a, b, b + 1, a + 1);
    quad(a + 1, b + 1, b + 2, a + 2);
    quad(a + 2, b + 2, b, a);
  }
  // Close the two ends of the swept masonry at the registered arc limits.
  indices.push(0, 1, 2);
  const last = segments * 3;
  indices.push(last, last + 2, last + 1);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const haunchMaterial = material.clone();
  haunchMaterial.side = THREE.DoubleSide;
  haunchMaterial.roughness = 0.96;
  const haunch = new THREE.Mesh(geometry, haunchMaterial);
  haunch.name = "Middle wall | continuous northern outer-face triangular base haunch";
  haunch.castShadow = true;
  haunch.receiveShadow = true;
  haunch.userData = {
    type: "continuous triangular masonry wall-base haunch",
    side: "outer-corridor face only",
    survivingArcDegrees: MIDDLE_WALL_ARC,
    baseY,
    rise,
    outwardProjection: projection,
    construction: "one swept triangular section keyed 30 mm into the middle-wall face and bearing on the outer-corridor paving; southern sector excluded"
  };
  group.add(haunch);
  return haunch;
}

function annularCorridorFloor(group, name, outerRx, outerRy, innerRx, innerRy, material, verticalOffset = 0, survivingArc = SURVIVING_ARC, startAngleAtInnerRadius = survivingArc[0], omittedAxes = []) {
  // The corridor paving follows the selected surviving arc and meets the
  // matching wall footprint. Optional omitted axes leave a real opening in
  // the floor bed where the storey below has no supporting cross-vault.
  const outerStart = THREE.MathUtils.degToRad(survivingArc[0]);
  const innerStart = THREE.MathUtils.degToRad(startAngleAtInnerRadius);
  const end = THREE.MathUtils.degToRad(survivingArc[1]);
  const omittedIntervals = omittedAxes
    .map(axis => [Math.max(outerStart, axis - WALL_BAY_ANGLE / 2), Math.min(end, axis + WALL_BAY_ANGLE / 2)])
    .filter(([a, b]) => b - a > 1e-7)
    .sort((a, b) => a[0] - b[0]);
  const keptIntervals = [];
  let cursor = outerStart;
  for (const [gapStart, gapEnd] of omittedIntervals) {
    if (gapStart > cursor + 1e-7) keptIntervals.push([cursor, gapStart]);
    cursor = Math.max(cursor, gapEnd);
  }
  if (cursor < end - 1e-7) keptIntervals.push([cursor, end]);

  const floorBottom = 0.72 + verticalOffset;
  const floorTop = 1.0 + verticalOffset;
  const floorGroup = new THREE.Group();
  floorGroup.name = name;
  const totalArc = Math.max(1e-7, end - outerStart);

  for (const [segmentStart, segmentEnd] of keptIntervals) {
    const segmentInnerStart = innerStart + (segmentStart - outerStart);
    const segmentInnerEnd = innerStart + (segmentEnd - outerStart);
    const segmentCount = Math.max(2, Math.ceil(320 * (segmentEnd - segmentStart) / totalArc));
    const shape = new THREE.Shape();
    for (let i = 0; i <= segmentCount; i++) {
      const a = segmentStart + (segmentEnd - segmentStart) * i / segmentCount;
      const x = outerRx * Math.cos(a), z = outerRy * Math.sin(a);
      if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
    }
    for (let i = segmentCount; i >= 0; i--) {
      const a = segmentInnerStart + (segmentInnerEnd - segmentInnerStart) * i / segmentCount;
      shape.lineTo(innerRx * Math.cos(a), innerRy * Math.sin(a));
    }
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: floorTop - floorBottom,
      bevelEnabled: false,
      curveSegments: segmentCount,
      steps: 1
    });
    // Preserve the original world X/Z outline and vertical extrusion datum.
    geometry.rotateX(Math.PI / 2);
    // Give the slab's exposed underside a softer ivory limestone finish,
    // while keeping its edge courses in the cooler grey used by the walking
    // surface. ExtrudeGeometry assigns cap faces to material 0 and sides to 1.
    const ceilingMaterial = material.clone();
    ceilingMaterial.color.set(0xecebe3);
    ceilingMaterial.needsUpdate = true;
    const floor = new THREE.Mesh(geometry, [ceilingMaterial, material]);
    floor.position.y = floorTop;
    floor.castShadow = true;
    floor.receiveShadow = true;
    floorGroup.add(floor);
  }

  floorGroup.userData = {
    type: "partial elliptical annular circulation floor",
    construction: omittedIntervals.length
      ? "stone floor bed split around unsupported vault bays"
      : "continuous stone paving between adjacent wall faces on the selected surviving arc",
    bottomY: floorBottom,
    topY: floorTop,
    survivingArcDegrees: survivingArc,
    startAngleAtInnerRadiusDegrees: startAngleAtInnerRadius,
    omittedBayIntervalsDegrees: omittedIntervals.map(([a, b]) => [
      THREE.MathUtils.radToDeg(a), THREE.MathUtils.radToDeg(b)
    ]),
    collapsedArcDegrees: 360 - (survivingArc[1] - survivingArc[0])
  };
  group.add(floorGroup);
  return floorGroup;
}

function getSingleUnsupportedThirdStoreyBayCoverage() {
  const isSameAxis = (a, b) =>
    Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-6;
  const northernAxes = Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
    .filter(axis => {
      const arcAxis = axis < THREE.MathUtils.degToRad(155.25) ? axis + Math.PI * 2 : axis;
      return arcAxis >= THREE.MathUtils.degToRad(155.25) - 1e-6 &&
        arcAxis <= THREE.MathUtils.degToRad(384) + 1e-6;
    });
  const omittedAxes = [THREE.MathUtils.degToRad(166.5)];
  return {
    regularAxes: new Set(northernAxes
      .filter(axis => !omittedAxes.some(omitted => isSameAxis(axis, omitted)))
      .map(axis => Math.round(axis / WALL_BAY_ANGLE))),
    omittedAxes,
    wideAxes: []
  };
}

function getOuterPassageVaultCoverage(vaultStorey) {
  const northernAxes = Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
    .filter(axis => {
      const arcAxis = axis < THREE.MathUtils.degToRad(155.25) ? axis + Math.PI * 2 : axis;
      return arcAxis >= THREE.MathUtils.degToRad(155.25) - 1e-6 &&
        arcAxis <= THREE.MathUtils.degToRad(384) + 1e-6;
    });
  const stairAxes = [Math.PI, Math.PI * 1.5, Math.PI * 2];
  const cutawayAxes = [157.5, 162, 18, 22.5].map(degrees =>
    THREE.MathUtils.degToRad(degrees)
  );
  const isSameAxis = (a, b) =>
    Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-6;

  // Storey 2 paving sits directly over Storey 1 vaults. Reproduce the
  // vault builder's small-passage register, its three-bay stair portals,
  // and its four explicitly removed terminal modules.
  if (vaultStorey === 1) {
    const smallPassageAxes = northernAxes.filter(axis =>
      !stairAxes.concat([Math.PI / 2]).some(stairAxis =>
        Math.abs(Math.atan2(Math.sin(axis - stairAxis), Math.cos(axis - stairAxis))) <=
          WALL_BAY_ANGLE * 1.5 + 1e-6
      )
    );
    return {
      regularAxes: new Set(smallPassageAxes
        .filter(axis => !cutawayAxes.some(cutaway => isSameAxis(axis, cutaway)))
        .map(axis => Math.round(axis / WALL_BAY_ANGLE))),
      wideAxes: stairAxes
    };
  }

  // Storey 3 paving sits over Storey 2 vaults. That storey uses every
  // northern bay except the four cutaways and the 166.5-degree outer
  // terminal bay; stair portals are ordinary one-bay vault modules here.
  const omittedAxes = [...cutawayAxes, THREE.MathUtils.degToRad(166.5)];
  return {
    regularAxes: new Set(northernAxes
      .filter(axis => !omittedAxes.some(omitted => isSameAxis(axis, omitted)))
      .map(axis => Math.round(axis / WALL_BAY_ANGLE))),
    // Preserve the exact one-bay no-vault intervals as well as the axis set.
    // The floor's three-block bond is offset from the 4.5-degree wall grid;
    // checking only a rounded tile-centre index can leave a boundary tile
    // behind in an omitted bay.
    omittedAxes,
    wideAxes: []
  };
}

function getVaultCoveredTileSegments(start, end, vaultCoverage) {
  const intervals = [];
  const addAxisInterval = (axis, halfWidth) => {
    for (const turn of [-1, 0, 1]) {
      const centre = axis + turn * Math.PI * 2;
      const a = Math.max(start, centre - halfWidth);
      const b = Math.min(end, centre + halfWidth);
      if (b - a > 1e-7) intervals.push([a, b]);
    }
  };
  for (const bayIndex of vaultCoverage.regularAxes || []) {
    addAxisInterval(bayIndex * WALL_BAY_ANGLE, WALL_BAY_ANGLE * 0.5);
  }
  for (const axis of vaultCoverage.wideAxes || []) {
    addAxisInterval(axis, WALL_BAY_ANGLE * 1.5);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const interval of intervals) {
    const last = merged[merged.length - 1];
    if (last && interval[0] <= last[1] + 1e-7) {
      last[1] = Math.max(last[1], interval[1]);
    } else {
      merged.push([...interval]);
    }
  }
  return merged;
}

function buildAnnularStonePavers(group, name, innerRx, innerRy, outerRx, outerRy, material, verticalOffset = 0, survivingArc = SURVIVING_ARC, startAngleAtInnerRadius = survivingArc[0], vaultCoverage = null, clipTilesToVaultCoverage = false) {
  // Full-coverage dressed ashlar paving runs continuously beneath the large
  // stair-vault axes and the smaller vomitoria as well as between them.
  // The two corridor fields are independent, one on each face of the middle
  // arcade. A tighter three-block bay bond and five radial courses make the
  // floor read as individual stone slabs rather than a lightly scored sheet.
  const outerStart = THREE.MathUtils.degToRad(survivingArc[0]);
  const innerStart = THREE.MathUtils.degToRad(startAngleAtInnerRadius);
  const end = THREE.MathUtils.degToRad(survivingArc[1]);
  const bayStep = WALL_BAY_ANGLE;
  const angularSubdivisions = 3;
  const radialCourses = 5;
  const corridorWidth = (outerRx - innerRx + outerRy - innerRy) * 0.5;
  const rowWidth = corridorWidth / radialCourses;
  const rowOffsets = Array.from({ length: radialCourses }, (_, row) => rowWidth * (row + 0.5));
  const rowStarts = rowOffsets.map(offset =>
    outerStart + (innerStart - outerStart) * offset / corridorWidth
  );
  const rowBayCounts = rowStarts.map(start => Math.ceil((end - start) / bayStep));
  const capacity = rowBayCounts.reduce(
    (total, bayCount) => total + bayCount * angularSubdivisions, 0
  );
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const pavers = new THREE.InstancedMesh(geometry, material.clone(), clipTilesToVaultCoverage ? capacity * 2 : capacity);
  pavers.name = name;
  pavers.castShadow = true;
  pavers.receiveShadow = true;
  pavers.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  // Slightly varied cool-grey ashlar blocks preserve individual stone
  // identity and joints instead of flattening the corridor into one tint.
  const colors = [
    new THREE.Color(0xa0a49f),
    new THREE.Color(0x929792),
    new THREE.Color(0xa7aaa5),
    new THREE.Color(0x858b86),
    new THREE.Color(0x989d98)
  ];
  let count = 0;
  for (let row = 0; row < radialCourses; row++) {
    const rowOffset = rowOffsets[row];
    const rowStart = rowStarts[row];
    const bayCount = rowBayCounts[row];
    for (let bay = 0; bay < bayCount; bay++) {
      const bayStart = rowStart + bay * bayStep;
      const bayEnd = Math.min(end, bayStart + bayStep);
      for (let block = 0; block < angularSubdivisions; block++) {
        const a0 = bayStart + (bayEnd - bayStart) * block / angularSubdivisions;
        const a1 = bayStart + (bayEnd - bayStart) * (block + 1) / angularSubdivisions;
        const angle = (a0 + a1) * 0.5;
        let tileSegments = [[a0, a1]];
        if (vaultCoverage && clipTilesToVaultCoverage) {
          tileSegments = getVaultCoveredTileSegments(a0, a1, vaultCoverage);
        } else if (vaultCoverage) {
          const belongsToOmittedBay = (vaultCoverage.omittedAxes || []).some(axis =>
            Math.abs(Math.atan2(Math.sin(angle - axis), Math.cos(angle - axis))) <=
              WALL_BAY_ANGLE * 0.5 + 1e-6
          );
          if (belongsToOmittedBay) continue;
          const bayIndex = Math.round(angle / WALL_BAY_ANGLE);
          const hasRegularVault = vaultCoverage.regularAxes.has(
            THREE.MathUtils.euclideanModulo(bayIndex, WALL_REGISTER.bays)
          );
          const hasWideVault = vaultCoverage.wideAxes.some(axis =>
            Math.abs(Math.atan2(Math.sin(angle - axis), Math.cos(angle - axis))) <=
              WALL_BAY_ANGLE * 1.5 + 1e-6
          );
          if (!hasRegularVault && !hasWideVault) continue;
        }
        for (const [tileStart, tileEnd] of tileSegments) {
          const segmentLength = tileEnd - tileStart;
          if (segmentLength <= 1e-5) continue;
          const tileAngle = (tileStart + tileEnd) * 0.5;
          const midRx = (innerRx + outerRx) * 0.5;
          const midRy = (innerRy + outerRy) * 0.5;
          const tangentRadius = Math.hypot(midRx * Math.sin(tileAngle), midRy * Math.cos(tileAngle));
          const tangent = new THREE.Vector3(-midRx * Math.sin(tileAngle), 0, midRy * Math.cos(tileAngle)).normalize();
          const inward = tangent.clone().cross(up).normalize();
          const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
          const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
          const arcLength = tangentRadius * segmentLength;
          const tileLength = Math.max(0.04, arcLength - 0.055);
          let stagger = clipTilesToVaultCoverage ? 0 : ((bay + row + block) % 2 ? 0.035 : -0.035);
          if (!clipTilesToVaultCoverage && bay === 0 && block === 0 && stagger < 0) stagger = 0;
          if (!clipTilesToVaultCoverage && bay === bayCount - 1 && block === angularSubdivisions - 1 && stagger > 0) stagger = 0;
          const centre = new THREE.Vector3(
            outerRx * Math.cos(tileAngle), 1.04 + verticalOffset, outerRy * Math.sin(tileAngle)
          ).addScaledVector(inward, rowOffset);
          dummy.position.copy(centre).addScaledVector(tangent, stagger);
          dummy.quaternion.copy(rotation);
          dummy.scale.set(tileLength, 0.08, rowWidth - 0.045);
          dummy.updateMatrix();
          pavers.setMatrixAt(count, dummy.matrix);
          pavers.setColorAt(count, colors[(bay * 3 + row * 2 + block) % colors.length]);
          count++;
        }
      }
    }
  }
  pavers.count = count;
  pavers.instanceMatrix.needsUpdate = true;
  if (pavers.instanceColor) pavers.instanceColor.needsUpdate = true;
  pavers.userData = {
    type: "staggered dressed-stone annular corridor paving",
    construction: "five full-width radial courses of individually jointed ashlar slabs; three blocks per wall bay with alternating running bond",
    coverage: "continuous across both middle-wall corridors, including floor beneath the large stair-vault and small vomitorium alignments",
    tileCount: count,
    jointWidth: 0.045,
    topY: 1.08 + verticalOffset,
    survivingArcDegrees: survivingArc,
    startAngleAtInnerRadiusDegrees: startAngleAtInnerRadius,
    southernRuin: `${360 - (survivingArc[1] - survivingArc[0])}-degree collapsed sector intentionally remains unpaved`
  };
  group.add(pavers);
  return pavers;
}



function buildRadialPassageThresholds(middleWallGroup, materials, receivingDatum, options = {}) {
  const storey = options.storey ?? 1;
  const isSecondStorey = storey >= 2;
  const passageArc = storey <= 2 ? MIDDLE_WALL_ARC : SURVIVING_ARC;
  const southernLossStart = passageArc[1] - 360;
  const southernLossEnd = passageArc[0];
  // Storey 1 retains its broad cardinal portal sills. Upper storeys have three
  // separate one-bay arches at each stair portal, so every surviving upper
  // bay receives its own threshold stone and the intermediate piers stay clear.
  let passages;
  if (isSecondStorey) {
    const upperAxes = Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
      .filter(axis => {
        const arcAxis = axis < THREE.MathUtils.degToRad(passageArc[0]) ? axis + Math.PI * 2 : axis;
        return arcAxis >= THREE.MathUtils.degToRad(passageArc[0]) - 1e-6 &&
          arcAxis <= THREE.MathUtils.degToRad(passageArc[1]) + 1e-6;
      });
    passages = upperAxes.map((axis, index) => ({
      axis,
      label: `upper one-bay opening ${index + 1}`,
      inner: getFirstStoreySmallPassageArchProfile(
        receivingDatum.rx + 10.5, receivingDatum.ry + 10.5, axis,
        { standardOpeningRatio: 0.64, continuousBearingCourse: true }
      )
    }));
  } else {
    const entranceBaySet = new Set();
    for (const axis of DOORWAY_AXES) {
      const centreBay = Math.round(axis / WALL_BAY_ANGLE) % WALL_REGISTER.bays;
      for (const offset of [-1, 0, 1]) {
        entranceBaySet.add((centreBay + offset + WALL_REGISTER.bays) % WALL_REGISTER.bays);
      }
    }
    const smallAxes = Array.from({ length: WALL_REGISTER.bays }, (_, bay) => bay * WALL_BAY_ANGLE)
      .filter((axis, bay) => {
        const degrees = (THREE.MathUtils.radToDeg(axis) % 360 + 360) % 360;
        const inExtendedSouthernLoss = degrees > southernLossStart && degrees < southernLossEnd;
        return !entranceBaySet.has(bay) && !inExtendedSouthernLoss;
      });
    passages = [
      ...DOORWAY_AXES.map((axis, index) => ({
        axis,
        label: `cardinal entrance ${index + 1}`,
        inner: getFirstStoreyCardinalEntranceArchProfile(
          receivingDatum.rx + 10.5, receivingDatum.ry + 10.5, axis,
          { continuousBearingCourse: true }
        )
      })),
      ...smallAxes.map((axis, index) => ({
        axis,
        label: `small vomitorium ${index + 1}`,
        inner: getFirstStoreySmallPassageArchProfile(
          receivingDatum.rx + 10.5, receivingDatum.ry + 10.5, axis,
          { standardOpeningRatio: 0.64, continuousBearingCourse: true }
        )
      }))
    ];
  }
  const wallDepth = WALL_REGISTER.wallDepth;
  const thresholdHeight = 0.12;
  // Match the finished ashlar paving exactly: no proud lip or recessed step.
  const thresholdTop = 1.08;
  const thresholdCentreY = thresholdTop - thresholdHeight / 2;
  const up = new THREE.Vector3(0, 1, 0);
  const stoneTones = [0xa0a49f, 0x929792, 0xa7aaa5, 0x858b86, 0x989d98];
  const addThreshold = (targetGroup, wallLabel, rx, ry, axis, openingWidth, corridorSide, passageLabel) => {
    // Use the ellipse's exact local tangent and surface normal. The sill is
    // centred on the registered wall centreline and spans the full wall depth.
    const point = new THREE.Vector3(rx * Math.cos(axis), thresholdCentreY, ry * Math.sin(axis));
    const normal = new THREE.Vector3(Math.cos(axis) / rx, 0, Math.sin(axis) / ry).normalize();
    const tangent = new THREE.Vector3(-rx * Math.sin(axis), 0, ry * Math.cos(axis)).normalize();
    const inward = tangent.clone().cross(up).normalize();
    const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
    const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
    const clearWidth = Math.max(0.5, openingWidth - 0.06);
    const totalDepth = wallDepth + 0.08;
    const courseDepth = totalDepth / 2;
    const joint = 0.018;
    const addStone = (course, block, lateralCentre, blockWidth) => {
      const radial = (course === 0 ? -1 : 1) * courseDepth / 2;
      const centre = point.clone()
        .addScaledVector(tangent, lateralCentre)
        .addScaledVector(normal, radial);
      const material = materials.pale.clone();
      material.color.set(stoneTones[(Math.round(axis / WALL_BAY_ANGLE) * 3 + course * 2 + block) % stoneTones.length]);
      material.roughness = 0.96;
      const stone = new THREE.Mesh(
        new THREE.BoxGeometry(blockWidth, thresholdHeight, courseDepth - joint),
        material
      );
      stone.name = `Storey ${storey} | ${wallLabel} | ${passageLabel} | ${corridorSide} sill | course ${course + 1} block ${block + 1}`;
      stone.position.copy(centre);
      stone.quaternion.copy(rotation);
      stone.castShadow = true;
      stone.receiveShadow = true;
      stone.userData = {
        type: "dressed ashlar middle-wall doorway sill",
        storey,
        course: course + 1,
        block: block + 1,
        clearOpeningWidth: openingWidth,
        finishedThresholdTopY: thresholdTop,
        flushWithCorridorPavers: true,
        recessedMortarJoint: joint,
        preservesDoorwayClearWidth: true
      };
      targetGroup.add(stone);
    };

    // Two full-depth courses with genuinely staggered joints. The upper
    // course uses half-width end stones and one central stretcher, keeping
    // every block inside the jambs without overlap or clipped edge pieces.
    for (let course = 0; course < 2; course++) {
      const usable = clearWidth - joint * 2;
      const widths = course === 0
        ? [usable / 3, usable / 3, usable / 3]
        : [usable / 4, usable / 2, usable / 4];
      let cursor = -clearWidth / 2;
      for (let block = 0; block < widths.length; block++) {
        const blockWidth = widths[block];
        const lateralCentre = cursor + blockWidth / 2;
        addStone(course, block, lateralCentre, blockWidth);
        cursor += blockWidth + joint;
      }
    }
  };

  const middleRx = receivingDatum.rx + 10.5;
  const middleRy = receivingDatum.ry + 10.5;
  for (const passage of passages) {
    // The source-coordinate southern loss sector becomes project south after
    // the shared 180-degree parent rotation. Never place threshold masonry
    // in a doorway that belongs to the collapsed side of the middle wall.
    const passageDegrees = (THREE.MathUtils.radToDeg(passage.axis) % 360 + 360) % 360;
    if (passageDegrees > southernLossStart && passageDegrees < southernLossEnd) continue;

    // Keep each sill inside its own arch opening. On Storey 2 this is critical:
    // three individual sills sit between the two aligned intermediate piers.
    addThreshold(middleWallGroup, "middle wall", middleRx, middleRy, passage.axis,
      passage.inner.openingWidth, "outer corridor", passage.label);
  }
}


function getMiddleWallPanelEndAngle(rx, ry, axis, span, side) {
  const tangentRadius = Math.hypot(rx * Math.sin(axis), ry * Math.cos(axis));
  const centre = new THREE.Vector3(rx * Math.cos(axis), 0, ry * Math.sin(axis));
  const tangent = new THREE.Vector3(
    -rx * Math.sin(axis) / tangentRadius,
    0,
    ry * Math.cos(axis) / tangentRadius
  );
  const target = side * span / 2;
  const projection = angle => {
    const point = new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
    return point.sub(centre).dot(tangent);
  };
  let low = axis - 0.12;
  let high = axis + 0.12;
  for (let i = 0; i < 48; i++) {
    const middle = (low + high) / 2;
    if (projection(middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}


function addMiddleWallTerminalTriangle(group, wall, materials, terminal, rx, ry, panelOverride = null) {
  const isStart = terminal === "start";
  const degreesPerBay = THREE.MathUtils.radToDeg(WALL_BAY_ANGLE);
  const terminalBay = isStart
    ? Math.ceil(MIDDLE_WALL_ARC[0] / degreesPerBay)
    : Math.floor(MIDDLE_WALL_ARC[1] / degreesPerBay);
  const bayIndex = THREE.MathUtils.euclideanModulo(terminalBay, WALL_REGISTER.bays);
  const wallPanel = panelOverride || wall.children.find(child =>
    child.userData.type === "first-storey open arcade panel" &&
    child.name.endsWith(`bay ${bayIndex + 1}`)
  );
  if (!wallPanel) {
    throw new Error(`Missing middle-wall terminal panel for bay ${bayIndex + 1}.`);
  }
  const axis = Math.atan2(wallPanel.position.z / ry, wallPanel.position.x / rx);
  wallPanel.geometry.computeBoundingBox();
  const panelBounds = wallPanel.geometry.boundingBox;
  const tangent = new THREE.Vector3(1, 0, 0)
    .applyQuaternion(wallPanel.quaternion)
    .normalize();
  const inward = new THREE.Vector3(0, 0, 1)
    .applyQuaternion(wallPanel.quaternion)
    .normalize();
  const wallOverlap = 0.0;
  const outwardDirection = isStart ? -1 : 1;
  const terminalPanelX = isStart ? panelBounds.min.x : panelBounds.max.x;
  let terminalPanelAngleDegrees;
  let terminalFootAngleDegrees;
  const terminalFace = new THREE.Vector3(
    terminalPanelX,
    0,
    (panelBounds.min.z + panelBounds.max.z) / 2
  )
    .applyQuaternion(wallPanel.quaternion)
    .add(wallPanel.position)
    .addScaledVector(tangent, -outwardDirection * wallOverlap);
  const halfDoorway = wallPanel.userData.openingWidth / 2;
  const triangleWidth = halfDoorway * (isStart ? 2 : 1);
  const triangleDepth = WALL_REGISTER.wallDepth;
  const halfDepth = triangleDepth / 2;
  const baseY = 1.0;
  const topY = 13.0;

  const vertices = [];
  let indices = [];
  if (isStart) {
    const baseAngle = Math.atan2(terminalFace.z / ry, terminalFace.x / rx);
    terminalPanelAngleDegrees = THREE.MathUtils.radToDeg(baseAngle);
    const ellipsePoint = new THREE.Vector3(
      rx * Math.cos(baseAngle), 0, ry * Math.sin(baseAngle)
    );
    const radialNormal = new THREE.Vector3(
      Math.cos(baseAngle) / rx, 0, Math.sin(baseAngle) / ry
    ).normalize();
    const panelOffset = terminalFace.clone().sub(ellipsePoint);
    const centerlineOffset = panelOffset.dot(radialNormal);
    const tangentCorrection = panelOffset.addScaledVector(radialNormal, -centerlineOffset);
    const tangentRadius = Math.hypot(rx * Math.sin(baseAngle), ry * Math.cos(baseAngle));
    const segmentCount = Math.max(8, Math.ceil(triangleWidth / 0.18));
    const sections = [];

    for (let i = 0; i <= segmentCount; i++) {
      const progress = i / segmentCount;
      const angle = baseAngle - triangleWidth * progress / tangentRadius;
      const normal = new THREE.Vector3(
        Math.cos(angle) / rx, 0, Math.sin(angle) / ry
      ).normalize();
      const center = new THREE.Vector3(
        rx * Math.cos(angle), 0, ry * Math.sin(angle)
      ).add(tangentCorrection).addScaledVector(normal, centerlineOffset);
      // Start on the panel's exact end plane, then rotate the section onto
      // the ellipse normal so the return abuts without entering the wall.
      const innerDirection = inward.clone().negate().lerp(normal, progress).normalize();
      const outerDirection = inward.clone().lerp(normal.clone().negate(), progress).normalize();
      const innerBase = center.clone().addScaledVector(innerDirection, halfDepth);
      const outerBase = center.clone().addScaledVector(outerDirection, halfDepth);
      const sectionHeight = baseY + (topY - baseY) * (1 - progress);
      const innerTop = innerBase.clone();
      const outerTop = outerBase.clone();
      innerTop.y = sectionHeight;
      outerTop.y = sectionHeight;
      innerBase.y = baseY;
      outerBase.y = baseY;
      sections.push({ innerBase, outerBase, innerTop, outerTop });
    }
    const triangleFoot = sections[sections.length - 1].innerBase
      .clone()
      .add(sections[sections.length - 1].outerBase)
      .multiplyScalar(0.5);
    terminalFootAngleDegrees = THREE.MathUtils.radToDeg(
      Math.atan2(triangleFoot.z / ry, triangleFoot.x / rx)
    );
    const addTriangle = (a, b, c) => {
      const first = vertices.length / 3;
      for (const point of [a, b, c]) vertices.push(point.x, point.y, point.z);
      indices.push(first, first + 1, first + 2);
    };
    const addQuad = (a, b, c, d) => {
      addTriangle(a, b, c);
      addTriangle(a, c, d);
    };
    for (let i = 0; i < segmentCount; i++) {
      const current = sections[i];
      const next = sections[i + 1];
      if (i === segmentCount - 1) {
        // The terminal section tapers to the base datum, so the inner and
        // outer side quads each become one triangle. Skip their collapsed
        // halves instead of emitting two zero-area faces at the apex.
        addTriangle(current.innerBase, next.innerBase, current.innerTop);
        addTriangle(current.outerBase, current.outerTop, next.outerTop);
      } else {
        addQuad(current.innerBase, next.innerBase, next.innerTop, current.innerTop);
        addQuad(current.outerBase, current.outerTop, next.outerTop, next.outerBase);
      }
      addQuad(current.innerTop, current.outerTop, next.outerTop, next.innerTop);
      addQuad(current.innerBase, current.outerBase, next.outerBase, next.innerBase);
    }
    const start = sections[0];
    addQuad(start.innerBase, start.innerTop, start.outerTop, start.outerBase);
  } else {
    const a = terminalFace.clone().addScaledVector(inward, halfDepth);
    const b = terminalFace.clone().addScaledVector(inward, -halfDepth);
    const c = a.clone().addScaledVector(tangent, outwardDirection * triangleWidth);
    for (const y of [baseY, topY]) {
      for (const point of [a, b, c]) vertices.push(point.x, y, point.z);
    }
    indices = [
      0, 2, 1, 3, 4, 5,
      0, 1, 4, 0, 4, 3,
      1, 2, 5, 1, 5, 4,
      2, 0, 3, 2, 3, 5
    ];
  }

  const uvs = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2];
    // This terminal is a custom BufferGeometry; give every face stable
    // world-projected masonry coordinates so its colour and bump maps render.
    uvs.push((x + z) * 0.34, y * 0.34);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  // Match the outer return's faceted stone shading instead of blending
  // normals across the small triangle's shared vertices.
  const flatGeometry = geometry.toNonIndexed();
  geometry.dispose();
  flatGeometry.computeVertexNormals();
  flatGeometry.computeBoundingBox();
  flatGeometry.computeBoundingSphere();

  // Match the neighbouring middle-wall tufa ashlar, not the previous
  // cold grey tint. Reuse its palette seed for a continuous stone finish.
  const material = createArchitecturalGreyMaterial(
    materials.travertine, 0x858b86, 241, 0.068, 0.98
  );
  material.side = THREE.DoubleSide;
  const triangle = new THREE.Mesh(flatGeometry, material);
  triangle.name = isStart
    ? "Middle wall | southern right-side terminal | solid full-height right-triangle return"
    : "Middle wall | northern left-side section | full-height right-angled triangular masonry";
  triangle.castShadow = true;
  triangle.receiveShadow = true;
  triangle.userData = {
    type: isStart
      ? "solid full-height right-triangle terminal return"
      : "integrated northern middle-wall terminal triangle",
    side: isStart
      ? "southern right-hand terminal end of the middle wall"
      : "left-hand terminal end of the middle wall when viewed from the arena",
    sourceAngleDegrees: THREE.MathUtils.radToDeg(axis),
    worldAngleDegrees: THREE.MathUtils.radToDeg(axis) + 180,
    terminalPanelX,
    height: topY - baseY,
    baseY,
    topY,
    profile: isStart
      ? "vertical wall leg, horizontal half-doorway base and sloped hypotenuse, extruded through the wall depth"
      : undefined,
    width: triangleWidth,
    terminalPanelAngleDegrees,
    terminalFootAngleDegrees,
    widthDefinition: isStart
      ? "three times half the registered Storey 1 middle-wall small-doorway clear opening"
      : "half the registered Storey 1 middle-wall small-doorway clear opening",
    wallDepth: triangleDepth,
    baseFollowsCircularWall: isStart,
    wallOverlap,
    attachment: isStart
      ? "first section matches the actual terminal arch panel end face with zero overlap; the footing stops with the surviving middle-wall bay arc"
      : "right-angle base is aligned to the actual final Storey 1 arch panel end face; hypotenuse extends beyond that face",
    southernGeometryChanged: isStart
  };
  group.add(triangle);
  return triangle;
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

  // The two annular corridors are real walkable spaces, not empty radial
  // gaps. Their paving runs from the inner receiving wall to the middle wall,
  // and from the middle wall to the outer façade. The southern 132-degree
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
    pavingMaterial, 0, MIDDLE_WALL_ARC
  );
  annularCorridorFloor(
    group,
    "Middle wall | outer annular corridor | stone paving",
    outerWallRx - halfOuterBearingDepth, outerWallRy - halfOuterBearingDepth,
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    pavingMaterial, 0, SURVIVING_ARC
  );

  // Finish both continuous corridor beds with a full run of detailed stone
  // slabs, rather than leaving dressed paving only at doorway thresholds.
  buildAnnularStonePavers(
    group,
    "Middle wall | inner corridor | staggered ashlar floor tiles",
    innerWallRx + halfInnerBearingDepth, innerWallRy + halfInnerBearingDepth,
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    pavingMaterial, 0, MIDDLE_WALL_ARC
  );
  buildAnnularStonePavers(
    group,
    "Middle wall | outer corridor | staggered ashlar floor tiles",
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    outerWallRx - halfOuterBearingDepth, outerWallRy - halfOuterBearingDepth,
    pavingMaterial, 0, SURVIVING_ARC
  );


  // Keep both annular corridors and radial passage throats open overhead.
  // Middle-wall vault shells are intentionally omitted; circulation paving
  // and the load-bearing through-arches remain part of the wall assembly.

  const wall = buildInnerWallFirstStorey(group, materials, rx, ry, {
    name: "Middle wall | independent circulation arcade | north-aligned",
    survivingArc: MIDDLE_WALL_ARC,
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
    excludedPierAngles: [THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[0])],

    springerReveal: 0.02,
    columnLabel: "Middle wall",
    storeyLabel: "middle-circulation-first-storey"
  });
  buildContinuousMiddleWallHaunch(group, rx, ry, wallDepth, footingMaterial);
  // This is an independent circulation arcade: broader openings than the
  // outer façade, substantial half-bay piers, darker tufa wall fields and
  // brick archivolts. Paired engaged shafts face both annular corridors,
  // while the central pier core remains continuous. Its four cardinal
  // portals stay aligned; the southern 141 degrees remain collapsed.
  buildRadialPassageThresholds(group, materials, receivingDatum);
  const terminalTriangle = addMiddleWallTerminalTriangle(group, wall, materials, "start", rx, ry);
  annularFooting(
    group, rx + wallDepth / 2, ry + wallDepth / 2,
    wallDepth, -0.2, 1.0, footingMaterial,
    terminalTriangle.userData.terminalFootAngleDegrees
  );
  wall.userData.role = "intermediate structural and circulation wall";
  wall.userData.openingCharacter = "broad through-arches with full-depth springers and load-bearing jamb piers";
  wall.userData.materialHierarchy = "light grey dressed-stone supports, mid-grey ashlar wall fields, darker grey archivolts with textured stone relief";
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
    survivingArcDegrees: MIDDLE_WALL_ARC,
    collapsedArcDegrees: 141,
    vaults: { owner: "none", status: "all middle-wall annular corridor and radial passage vault shells removed; corridors remain open overhead" },
    radialPassages: { owner: "open circulation space", status: "radial passage throats remain unvaulted; wall through-arches and corridor paving are retained" },
    upperStoreys: "not built",
    orientationCorrection: "shared outerFacade parent rotates the source arc 180 degrees toward project north (+Z)"
  };
  return group;
}


export function buildIntermediateArcadeSecondStorey(parent, materials, receivingDatum) {
  const level = new THREE.Group();
  level.name = "Middle wall | independent second-storey circulation arcade | north only";
  level.position.y = 12;
  level.userData = {
    system: "middle wall",
    storey: 2,
    datum: "12 m above the first-storey base datum",
    structuralAlignment: "same ellipse, 80-bay register and pier centrelines as the first storey",
    entranceTreatment: "each three-bay stair portal resolves into three regular one-bay arches with two aligned intermediate bearing piers",
    circulationFloor: "two fully paved northern annular corridors with staggered ashlar slabs, raised to the second-storey datum",
    floorDatum: 13.0,
    architecturalOrder: "continues the first-storey middle-wall tufa, brick archivolt and paired engaged-shaft treatment",
    survivingArcDegrees: MIDDLE_WALL_ARC,
    southernSector: "unfinished; the middle-wall terminal end is extended only two bays to meet the added inner-to-middle vaults"
  };
  parent.add(level);

  const rx = receivingDatum.rx + 10.5;
  const ry = receivingDatum.ry + 10.5;
  const excludedStandardArchAxes = [THREE.MathUtils.degToRad(157.5)];
  let terminalPanelBayIndex = Math.ceil(
    MIDDLE_WALL_ARC[0] / THREE.MathUtils.radToDeg(WALL_BAY_ANGLE)
  );
  while (excludedStandardArchAxes.some(axis =>
    Math.abs(Math.atan2(
      Math.sin(terminalPanelBayIndex * WALL_BAY_ANGLE - axis),
      Math.cos(terminalPanelBayIndex * WALL_BAY_ANGLE - axis)
    )) < 1e-6
  )) {
    terminalPanelBayIndex++;
  }
  terminalPanelBayIndex = THREE.MathUtils.euclideanModulo(
    terminalPanelBayIndex, WALL_REGISTER.bays
  );
  const terminalPanelAxis = terminalPanelBayIndex * WALL_BAY_ANGLE;
  const terminalPanelTangentRadius = Math.hypot(
    rx * Math.sin(terminalPanelAxis), ry * Math.cos(terminalPanelAxis)
  );
  const terminalPanelSpan = terminalPanelTangentRadius * WALL_BAY_ANGLE + 0.10;
  const terminalCourseArcStart = getMiddleWallPanelEndAngle(
    rx, ry, terminalPanelAxis, terminalPanelSpan, -1
  );
  const terminalPierAngle = terminalPanelAxis - WALL_BAY_ANGLE / 2;

  // Give the second-storey arcade continuous annular walking surfaces at
  // world Y=13 m, directly beneath its piers and arches. The top bearing
  // course remains clear for the future third storey.
  const pavingMaterial = createMiddleWallPavingMaterial(materials);
  const innerWallRx = receivingDatum.rx + 1.5;
  const innerWallRy = receivingDatum.ry + 1.5;
  const outerWallRx = receivingDatum.rx + 19.5;
  const outerWallRy = receivingDatum.ry + 19.5;
  const halfMiddleDepth = WALL_REGISTER.wallDepth / 2;
  const halfBearingDepth = WALL_REGISTER.wallDepth / 2;

  const wall = buildInnerWallFirstStorey(level, materials, rx, ry, {
    name: "Middle wall | second-storey circulation arcade",
    survivingArc: MIDDLE_WALL_ARC,
    materialStyle: "middle-wall",
    suppressFirstStoreyPierBase: true,
    stopPierShaftAtBearingDatum: true,
    columnOrder: "doric",
    pierWidth: 2.15,
    standardOpeningRatio: 0.64,
    bothColumnFaces: true,
    profiledBothFaces: true,
    continuousBearingCourse: true,
    excludedPierAngles: [
      THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[0]),
      terminalPierAngle
    ],
    bearingCourseArc: [
      terminalCourseArcStart,
      THREE.MathUtils.degToRad(MIDDLE_WALL_ARC[1])
    ],
    useStandardArchesAtEntrances: true,
    excludedStandardArchAxes,
    restoreEntranceIntermediatePiers: true,
    springerReveal: 0.02,
    columnLabel: "Middle wall | second-storey paired circulation order",
    storeyLabel: "middle-circulation-second-storey"
  });
  const firstTerminalPanel = wall.children.find(child =>
    child.userData.type === "first-storey open arcade panel" &&
    child.name.endsWith(`bay ${terminalPanelBayIndex + 1}`)
  );
  if (!firstTerminalPanel) {
    throw new Error("Missing first open panel for the second-storey middle-wall terminal triangle.");
  }
  addMiddleWallTerminalTriangle(level, wall, materials, "start", rx, ry, firstTerminalPanel);
  const terminalTriangle = level.children.find(child =>
    child.userData.type === "solid full-height right-triangle terminal return"
  );
  const terminalFootAngle = terminalTriangle?.userData.terminalFootAngleDegrees;
  if (typeof terminalFootAngle !== "number") {
    throw new Error("Missing second-storey triangle foot datum for corridor paving.");
  }
  const innerCorridorArc = [terminalFootAngle, MIDDLE_WALL_ARC[1]];
  const innerWallTerminalAngle = SURVIVING_ARC[0];

  annularCorridorFloor(
    level,
    "Middle wall | second-storey inner annular corridor | stone bed",
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    pavingMaterial, 0, innerCorridorArc, innerWallTerminalAngle
  );
  annularCorridorFloor(
    level,
    "Middle wall | second-storey outer annular corridor | stone bed",
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    pavingMaterial, 0, SURVIVING_ARC
  );
  buildAnnularStonePavers(
    level,
    "Middle wall | second-storey inner corridor | staggered ashlar floor tiles",
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    pavingMaterial, 0, innerCorridorArc, innerWallTerminalAngle
  );
  buildAnnularStonePavers(
    level,
    "Middle wall | second-storey outer corridor | staggered ashlar floor tiles",
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    pavingMaterial, 0, SURVIVING_ARC, SURVIVING_ARC[0], getOuterPassageVaultCoverage(1), true
  );

  // Dress every upper doorway threshold flush with the corridor paving.
  buildRadialPassageThresholds(level, materials, receivingDatum, { storey: 2 });

  wall.userData.role = "second-storey intermediate structural and circulation wall";
  wall.userData.openingCharacter = "three regular one-bay arches over each lower stair portal, plus aligned standard through-arches";
  wall.userData.columnTreatment = "paired smooth Tuscan engaged shafts on both corridor faces, aligned with first-storey piers";
  level.userData.upperStoreys = "second storey built; third storey not started";
  parent.userData.upperStoreys = "second storey built; third storey not started";
  parent.userData.secondStorey = level.userData;
  return level;
}

/**
 * Third-storey northern circulation paving, copied from the first-storey
 * annular stone-floor construction. This adds only the floor beds and
 * staggered ashlar pavers; it does not create or modify any wall geometry.
 */
export function buildNorthernThirdStoreyPaving(parent, materials, receivingDatum) {
  const secondStorey = parent.children.find(child => child.userData.storey === 2);
  const terminalTriangle = secondStorey?.children.find(child =>
    child.userData.type === "solid full-height right-triangle terminal return"
  );
  const terminalPanelAngle = terminalTriangle?.userData.terminalPanelAngleDegrees;
  if (typeof terminalPanelAngle !== "number") {
    throw new Error("Missing second-storey terminal triangle datum for third-storey paving.");
  }
  const innerCorridorArc = [terminalPanelAngle, MIDDLE_WALL_ARC[1]];
  const innerWallTerminalAngle = SURVIVING_ARC[0];
  const pavingMaterial = createMiddleWallPavingMaterial(materials);
  const rx = receivingDatum.rx + 10.5;
  const ry = receivingDatum.ry + 10.5;
  const innerWallRx = receivingDatum.rx + 1.5;
  const innerWallRy = receivingDatum.ry + 1.5;
  const outerWallRx = receivingDatum.rx + 19.5;
  const outerWallRy = receivingDatum.ry + 19.5;
  const halfMiddleDepth = WALL_REGISTER.wallDepth / 2;
  const halfBearingDepth = WALL_REGISTER.wallDepth / 2;
  const verticalOffset = 24;

  annularCorridorFloor(
    parent,
    "Middle wall | third-storey inner annular corridor | stone bed",
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    pavingMaterial, verticalOffset, innerCorridorArc, innerWallTerminalAngle
  );
  annularCorridorFloor(
    parent,
    "Middle wall | third-storey outer annular corridor | stone bed",
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    pavingMaterial, verticalOffset, SURVIVING_ARC, SURVIVING_ARC[0],
    getSingleUnsupportedThirdStoreyBayCoverage().omittedAxes
  );
  buildAnnularStonePavers(
    parent,
    "Middle wall | third-storey inner corridor | staggered ashlar floor tiles",
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    pavingMaterial, verticalOffset, innerCorridorArc, innerWallTerminalAngle
  );
  buildAnnularStonePavers(
    parent,
    "Middle wall | third-storey outer corridor | staggered ashlar floor tiles",
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    pavingMaterial, verticalOffset, SURVIVING_ARC, SURVIVING_ARC[0], getSingleUnsupportedThirdStoreyBayCoverage()
  );

  // A continuous curved pale-stone band, finished as staggered ashlar
  // tiles like the Storey 1/2 corridor paving. The joints articulate the
  // surface, while the full band remains uninterrupted along the north arc.
  const stripTop = 1.08 + verticalOffset;
  const stripThickness = 0.12;
  const stripInnerRx = rx - WALL_REGISTER.wallDepth / 2 - 0.04;
  const stripInnerRy = ry - WALL_REGISTER.wallDepth / 2 - 0.04;
  const stripOuterRx = rx + WALL_REGISTER.wallDepth / 2 + 0.04;
  const stripOuterRy = ry + WALL_REGISTER.wallDepth / 2 + 0.04;
  const startAngle = THREE.MathUtils.degToRad(innerCorridorArc[0]);
  const endAngle = THREE.MathUtils.degToRad(innerCorridorArc[1]);
  const bayCount = Math.ceil((endAngle - startAngle) / WALL_BAY_ANGLE);
  const blocksPerBay = 3;
  const radialCourses = 2;
  const joint = 0.035;
  const bandWidth = (stripOuterRx - stripInnerRx + stripOuterRy - stripInnerRy) * 0.5;
  const courseWidth = bandWidth / radialCourses;
  const capacity = bayCount * blocksPerBay * radialCourses;
  const tileGeometry = new THREE.BoxGeometry(1, 1, 1);
  const paleTiles = new THREE.InstancedMesh(tileGeometry, pavingMaterial.clone(), capacity);
  paleTiles.name = "Middle wall | third-storey | continuous pale-stone band | staggered ashlar tiles";
  paleTiles.castShadow = true;
  paleTiles.receiveShadow = true;
  paleTiles.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const tileTones = [
    new THREE.Color(0xa0a49f),
    new THREE.Color(0x929792),
    new THREE.Color(0xa7aaa5),
    new THREE.Color(0x858b86),
    new THREE.Color(0x989d98)
  ];
  let tileCount = 0;
  for (let bay = 0; bay < bayCount; bay++) {
    const bayStart = startAngle + bay * WALL_BAY_ANGLE;
    const bayEnd = Math.min(endAngle, bayStart + WALL_BAY_ANGLE);
    for (let course = 0; course < radialCourses; course++) {
      for (let block = 0; block < blocksPerBay; block++) {
        const a0 = bayStart + (bayEnd - bayStart) * block / blocksPerBay;
        const a1 = bayStart + (bayEnd - bayStart) * (block + 1) / blocksPerBay;
        const angle = (a0 + a1) * 0.5;
        const midRx = (stripInnerRx + stripOuterRx) * 0.5;
        const midRy = (stripInnerRy + stripOuterRy) * 0.5;
        const tangentRadius = Math.hypot(midRx * Math.sin(angle), midRy * Math.cos(angle));
        const tangent = new THREE.Vector3(-midRx * Math.sin(angle), 0, midRy * Math.cos(angle)).normalize();
        const inward = tangent.clone().cross(up).normalize();
        const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
        const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
        const arcLength = tangentRadius * (a1 - a0);
        const tileLength = Math.max(0.16, arcLength - joint);
        const radialCentre = (course + 0.5) * courseWidth;
        const centre = new THREE.Vector3(
          stripOuterRx * Math.cos(angle), stripTop - stripThickness / 2,
          stripOuterRy * Math.sin(angle)
        ).addScaledVector(inward, radialCentre);
        dummy.position.copy(centre).addScaledVector(tangent, course % 2 ? arcLength * 0.5 : 0);
        dummy.quaternion.copy(rotation);
        dummy.scale.set(tileLength, stripThickness, courseWidth - joint);
        dummy.updateMatrix();
        paleTiles.setMatrixAt(tileCount, dummy.matrix);
        paleTiles.setColorAt(tileCount, tileTones[(bay * 3 + block + course * 2) % tileTones.length]);
        tileCount++;
      }
    }
  }
  paleTiles.count = tileCount;
  paleTiles.instanceMatrix.needsUpdate = true;
  if (paleTiles.instanceColor) paleTiles.instanceColor.needsUpdate = true;
  paleTiles.userData = {
    type: "continuous pale-stone annular band with staggered ashlar tile joints",
    storey: 3,
    topY: stripTop,
    thickness: stripThickness,
    construction: "uninterrupted curved northern band, dressed as two staggered courses of individually jointed pale-stone tiles",
    tileCount,
    jointWidth: joint,
    survivingArcDegrees: innerCorridorArc
  };
  parent.add(paleTiles);
}
 
export function buildIntermediateArcadeThirdStorey(parent, materials, receivingDatum) {
  const level = new THREE.Group();
  level.name = "Middle wall | independent third-storey circulation arcade | north only";
  level.position.y = 24;
  level.userData = {
    system: "middle wall",
    storey: 3,
    datum: "24 m above the first-storey base datum",
    structuralAlignment: "same ellipse, 80-bay register and pier centrelines as the first storey",
    entranceTreatment: "each three-bay stair portal resolves into three regular one-bay arches with two aligned intermediate bearing piers",
    circulationFloor: "two fully paved northern annular corridors with staggered ashlar slabs, raised to the third-storey datum",
    floorDatum: 25.0,
    architecturalOrder: "continues the first-storey middle-wall tufa, brick archivolt and paired engaged-shaft treatment",
    survivingArcDegrees: SURVIVING_ARC,
    southernSector: "excluded; no third-storey geometry generated"
  };
  parent.add(level);

  const rx = receivingDatum.rx + 10.5;
  const ry = receivingDatum.ry + 10.5;

  // Give the third-storey arcade the same two continuous annular walking
  // surfaces as the completed lower level. Geometry stays at the local
  // floor datum (Y=1 m); the parent level's +24 m transform places it at
  // world Y=25 m, directly beneath the third-storey piers and arches.
  // The top bearing course remains clear for a future roof or attic-level treatment.
  const pavingMaterial = createMiddleWallPavingMaterial(materials);
  const innerWallRx = receivingDatum.rx + 1.5;
  const innerWallRy = receivingDatum.ry + 1.5;
  const outerWallRx = receivingDatum.rx + 19.5;
  const outerWallRy = receivingDatum.ry + 19.5;
  const halfMiddleDepth = WALL_REGISTER.wallDepth / 2;
  const halfBearingDepth = WALL_REGISTER.wallDepth / 2;

  annularCorridorFloor(
    level,
    "Middle wall | third-storey inner annular corridor | stone bed",
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    pavingMaterial
  );
  annularCorridorFloor(
    level,
    "Middle wall | third-storey outer annular corridor | stone bed",
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    pavingMaterial, 0, SURVIVING_ARC, SURVIVING_ARC[0],
    getSingleUnsupportedThirdStoreyBayCoverage().omittedAxes
  );
  buildAnnularStonePavers(
    level,
    "Middle wall | third-storey inner corridor | staggered ashlar floor tiles",
    innerWallRx + halfBearingDepth, innerWallRy + halfBearingDepth,
    rx - halfMiddleDepth, ry - halfMiddleDepth,
    pavingMaterial
  );
  buildAnnularStonePavers(
    level,
    "Middle wall | third-storey outer corridor | staggered ashlar floor tiles",
    rx + halfMiddleDepth, ry + halfMiddleDepth,
    outerWallRx - halfBearingDepth, outerWallRy - halfBearingDepth,
    pavingMaterial, 0, SURVIVING_ARC, SURVIVING_ARC[0], getSingleUnsupportedThirdStoreyBayCoverage()
  );

  // Dress every upper doorway threshold flush with the corridor paving.
  buildRadialPassageThresholds(level, materials, receivingDatum, { storey: 3 });

  const wall = buildInnerWallFirstStorey(level, materials, rx, ry, {
    name: "Middle wall | third-storey circulation arcade",
    survivingArc: SURVIVING_ARC,
    materialStyle: "middle-wall",
    suppressFirstStoreyPierBase: true,
    stopPierShaftAtBearingDatum: true,
    columnOrder: "doric",
    pierWidth: 2.15,
    standardOpeningRatio: 0.64,
    bothColumnFaces: true,
    profiledBothFaces: true,
    continuousBearingCourse: true,
    useStandardArchesAtEntrances: true,
    restoreEntranceIntermediatePiers: true,
    springerReveal: 0.02,
    columnLabel: "Middle wall | third-storey paired circulation order",
    storeyLabel: "middle-circulation-third-storey"
  });
  wall.userData.role = "third-storey intermediate structural and circulation wall";
  wall.userData.openingCharacter = "three regular one-bay arches over each lower stair portal, plus aligned standard through-arches";
  wall.userData.columnTreatment = "paired smooth Tuscan engaged shafts on both corridor faces, aligned with first-storey piers";
  level.userData.upperStoreys = "third storey built";
  parent.userData.upperStoreys = "third storey built";
  parent.userData.thirdStorey = level.userData;
  return level;
}
