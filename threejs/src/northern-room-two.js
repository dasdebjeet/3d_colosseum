import * as THREE from "three";
import { WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";
import { getFirstStoreySmallPassageArchProfile } from "./inner-wall-foundation.js";

const BAY_COUNT = 7;
const FIRST_NORTH_BAY = 57; // centred over Room 1's 13 bays: omit 3 bays at each end
const BASE_Y = 37.0; // Room 1 roof top
const WALL_HEIGHT = 6.0; // exactly half the 12 m Room 1 wall height
const WALL_DEPTH = 0.48;
const ROOF_THICKNESS = 0.34;
const SECTION_COUNT = 7;

/**
 * Room 2 is a compact, seven-bay-wide northern enclosure centred over Room 1.
 * It uses only the central seven bays; its blocks are not stretched across
 * Room 1's full thirteen-bay footprint. The seven sections in each long wall
 * are connected masonry, not partitions. Front and back walls are solid,
 * with arched entrances at both end walls matching Room 1.
 */
export function buildNorthernRoomTwo(parent, materials, receivingDatum) {
  const group = new THREE.Group();
  group.name = "Northern upper deck | Room 2 | centred seven-bay footprint";
  group.rotation.y = Math.PI;
  parent.add(group);

  const outerRx = receivingDatum.rx + 19.5;
  const outerRy = receivingDatum.ry + 19.5;
  const roomDepth = 9.0 - WALL_REGISTER.wallDepth;
  const outerFaceRx = outerRx - WALL_REGISTER.wallDepth / 2;
  const outerFaceRy = outerRy - WALL_REGISTER.wallDepth / 2;
  const innerFaceRx = outerFaceRx - roomDepth;
  const innerFaceRy = outerFaceRy - roomDepth;
  const centreRx = (outerFaceRx + innerFaceRx) / 2;
  const centreRy = (outerFaceRy + innerFaceRy) / 2;
  const firstEdge = (FIRST_NORTH_BAY - 0.5) * WALL_BAY_ANGLE;
  const lastEdge = (FIRST_NORTH_BAY + BAY_COUNT - 0.5) * WALL_BAY_ANGLE;
  const angleAt = fraction => firstEdge + (lastEdge - firstEdge) * fraction;

  // Solve the exact ellipse point where each terminal Room 2 panel's tangent
  // end-face plane intersects the curved footprint. The terminal wall sections
  // are boxes centred on their bay midpoints and include a 0.08 m width allowance.
  // Using their actual end-face planes avoids burying the triangular extensions
  // inside the long wall or leaving a gap at the junction.
  function getTerminalPanelEndAngle(atStart) {
    const section = atStart ? 0 : SECTION_COUNT - 1;
    const sectionStart = section / SECTION_COUNT;
    const sectionEnd = (section + 1) / SECTION_COUNT;
    const sectionMiddle = (sectionStart + sectionEnd) / 2;
    const panelAngle = angleAt(sectionMiddle);
    const panelStart = point(innerFaceRx, innerFaceRy, angleAt(sectionStart));
    const panelEnd = point(innerFaceRx, innerFaceRy, angleAt(sectionEnd));
    const panelHalfWidth = (panelStart.distanceTo(panelEnd) + 0.08) / 2;
    const panelCentre = point(innerFaceRx, innerFaceRy, panelAngle);
    const panelTangent = new THREE.Vector3(
      -innerFaceRx * Math.sin(panelAngle), 0, innerFaceRy * Math.cos(panelAngle)
    ).normalize();
    const targetRun = atStart ? -panelHalfWidth : panelHalfWidth;
    let low = atStart ? firstEdge - THREE.MathUtils.degToRad(5) : lastEdge;
    let high = atStart ? firstEdge : lastEdge + THREE.MathUtils.degToRad(5);

    for (let i = 0; i < 48; i++) {
      const middle = (low + high) / 2;
      const candidate = point(innerFaceRx, innerFaceRy, middle);
      const projectedRun = candidate.sub(panelCentre).dot(panelTangent);
      if (projectedRun < targetRun) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  const masonry = materials.pale.clone();
  masonry.color.set(0x969b96);
  masonry.roughness = 0.96;
  masonry.side = THREE.DoubleSide;
  const roofMaterial = materials.tufa.clone();
  roofMaterial.color.set(0x858b86);
  roofMaterial.roughness = 0.98;

  const point = (rx, ry, angle) => new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const up = new THREE.Vector3(0, 1, 0);

  // Seven connected sections form each long wall within the central seven bays.
  // They are full-size blocks: no stretching to Room 1's thirteen-bay width.
  for (const [faceName, rx, ry] of [
    ["front", outerFaceRx, outerFaceRy],
    ["back", innerFaceRx, innerFaceRy]
  ]) {
    for (let section = 0; section < SECTION_COUNT; section++) {
      const start = section / SECTION_COUNT;
      const end = (section + 1) / SECTION_COUNT;
      const middle = (start + end) / 2;
      const angle = angleAt(middle);
      const p0 = point(rx, ry, angleAt(start));
      const p1 = point(rx, ry, angleAt(end));
      const tangent = new THREE.Vector3(
        -rx * Math.sin(angle), 0, ry * Math.cos(angle)
      ).normalize();
      const inward = new THREE.Vector3(
        -Math.cos(angle) / rx, 0, -Math.sin(angle) / ry
      ).normalize();
      const arcWidth = p0.distanceTo(p1) + 0.08;
      const geometry = new THREE.BoxGeometry(arcWidth, WALL_HEIGHT, WALL_DEPTH);
      const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
      geometry.applyMatrix4(basis);
      const centre = point(rx, ry, angle);
      geometry.translate(centre.x, BASE_Y + WALL_HEIGHT / 2, centre.z);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, masonry);
      mesh.name = `Room 2 | ${faceName} wall | connected section ${section + 1} of 7`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        section: section + 1,
        sectionCount: SECTION_COUNT,
        construction: "connected solid wall section; not an interior partition",
        continuousOpenInterior: true
      };
      group.add(mesh);
    }
  }

  // Both end walls use the same arched doorway profile as Room 1.
  function endWall(name, angle) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const radial = new THREE.Vector3(
      Math.cos(angle) / centreRx, 0, Math.sin(angle) / centreRy
    ).normalize();
    const tangent = new THREE.Vector3(
      -centreRx * Math.sin(angle), 0, centreRy * Math.cos(angle)
    ).normalize();
    const shape = new THREE.Shape();

    // Room 2 is only 6 m high, so scale the doorway to its smaller end wall.
    const openingWidth = Math.min(profile.openingWidth * 0.75, roomDepth * 0.46);
    const half = openingWidth / 2;
    const triangleSide = name === "left" ? "left" : "right";
    const triangleJambX = triangleSide === "left" ? -half : half;
    const triangleOuterX = triangleSide === "left" ? -roomDepth / 2 - 0.06 : roomDepth / 2 + 0.06;

    // Keep the existing end wall continuous around its arched doorway.
    // The triangular walls are separate additions, not cut-outs.
    shape.moveTo(-roomDepth / 2 - 0.06, 0);
    shape.lineTo(roomDepth / 2 + 0.06, 0);
    shape.lineTo(roomDepth / 2 + 0.06, WALL_HEIGHT);
    shape.lineTo(-roomDepth / 2 - 0.06, WALL_HEIGHT);
    shape.closePath();
    const spring = WALL_HEIGHT * 0.48;
    const rise = Math.min(openingWidth * 0.5, WALL_HEIGHT - spring - 0.45);
    const opening = new THREE.Path();
    opening.moveTo(-half, 0);
    opening.lineTo(-half, spring);
    for (let step = 0; step <= 48; step++) {
      const a = Math.PI - step * Math.PI / 48;
      opening.lineTo(half * Math.cos(a), spring + rise * Math.sin(a));
    }
    opening.lineTo(half, 0);
    opening.closePath();
    shape.holes.push(opening);

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: WALL_DEPTH,
      bevelEnabled: false,
      curveSegments: 48,
      steps: 1
    });
    geometry.translate(0, BASE_Y, -WALL_DEPTH / 2);
    const basis = new THREE.Matrix4().makeBasis(radial, up, tangent);
    geometry.applyMatrix4(basis);
    const centre = point(centreRx, centreRy, angle);
    geometry.translate(centre.x, 0, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, masonry);
    mesh.name = `Room 2 | ${name} end wall | Room 1 matching arched doorway`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      entrance: "arched opening matching Room 1",
      openingWidth,
      springHeight: spring,
      archRise: rise,
      totalOpeningHeight: spring + rise,
      scaledToRoomTwoEndWall: true,
      openingProfile: "getFirstStoreySmallPassageArchProfile",
      onlyEndWallOpening: true
    };
    group.add(mesh);
  }
  endWall("left", firstEdge);
  endWall("right", lastEdge);

  // Two right-triangle extensions continue the arena-facing wall along the
  // curved footprint. Their bases follow the same elliptical arc as Room 2;
  // each extension begins exactly at the adjoining terminal panel end-face plane
  // and tapers from full wall height at its joint to floor level.
  function arenaSideTriangle(name, atStart) {
    const rx = innerFaceRx;
    const ry = innerFaceRy;
    const bayAngle = (lastEdge - firstEdge) / SECTION_COUNT;
    const joinAngle = getTerminalPanelEndAngle(atStart);
    const outerAngle = atStart ? firstEdge - bayAngle : lastEdge + bayAngle;
    const sampleCount = 16;
    const positions = [];
    const addTriangle = (a, b, c) => positions.push(
      a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z
    );
    const radialPoint = (angle, offset, y) => {
      // Offset wall thickness along the true ellipse normal, not the
      // centre-to-origin radial vector, so both faces remain parallel.
      const radial = new THREE.Vector3(
        Math.cos(angle) / rx, 0, Math.sin(angle) / ry
      ).normalize();
      const centre = point(rx, ry, angle).addScaledVector(radial, offset);
      centre.y = y;
      return centre;
    };

    for (let i = 0; i < sampleCount; i++) {
      const t0 = i / sampleCount;
      const t1 = (i + 1) / sampleCount;
      const a0 = joinAngle + (outerAngle - joinAngle) * t0;
      const a1 = joinAngle + (outerAngle - joinAngle) * t1;
      const y0 = BASE_Y + WALL_HEIGHT * (1 - t0);
      const y1 = BASE_Y + WALL_HEIGHT * (1 - t1);
      const ob0 = radialPoint(a0, -WALL_DEPTH / 2, BASE_Y);
      const ob1 = radialPoint(a1, -WALL_DEPTH / 2, BASE_Y);
      const ot0 = radialPoint(a0, -WALL_DEPTH / 2, y0);
      const ot1 = radialPoint(a1, -WALL_DEPTH / 2, y1);
      const ib0 = radialPoint(a0, WALL_DEPTH / 2, BASE_Y);
      const ib1 = radialPoint(a1, WALL_DEPTH / 2, BASE_Y);
      const it0 = radialPoint(a0, WALL_DEPTH / 2, y0);
      const it1 = radialPoint(a1, WALL_DEPTH / 2, y1);

      // Arena-facing and room-facing sloped triangular surfaces.
      addTriangle(ob0, ob1, ot1);
      addTriangle(ob0, ot1, ot0);
      addTriangle(ib0, it1, ib1);
      addTriangle(ib0, it0, it1);
      // Curved base and sloping top thickness.
      addTriangle(ob0, ib1, ob1);
      addTriangle(ob0, ib0, ib1);
      addTriangle(ot0, ot1, it1);
      addTriangle(ot0, it1, it0);
    }

    // Close the vertical joint at the existing wall and the pointed outer end.
    const join = joinAngle;
    const tip = outerAngle;
    const joinOb = radialPoint(join, -WALL_DEPTH / 2, BASE_Y);
    const joinOt = radialPoint(join, -WALL_DEPTH / 2, BASE_Y + WALL_HEIGHT);
    const joinIb = radialPoint(join, WALL_DEPTH / 2, BASE_Y);
    const joinIt = radialPoint(join, WALL_DEPTH / 2, BASE_Y + WALL_HEIGHT);
    addTriangle(joinOb, joinOt, joinIt);
    addTriangle(joinOb, joinIt, joinIb);
    const tipOb = radialPoint(tip, -WALL_DEPTH / 2, BASE_Y);
    const tipIb = radialPoint(tip, WALL_DEPTH / 2, BASE_Y);
    addTriangle(tipOb, tipIb, radialPoint(tip, 0, BASE_Y));

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, masonry);
    mesh.name = `Room 2 | arena-side ${name} | curved triangular wall extension`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      side: "arena-facing long wall only",
      shape: "right-angled triangular continuation following the curved Room 2 footprint",
      width: "one bay along the elliptical base",
      height: WALL_HEIGHT,
      thickness: WALL_DEPTH,
      base: "curved base follows the Room 2 circular/elliptical footprint at floor level",
      alignment: "curved to match the adjoining arena-facing wall and circular base",
      outerWallSideChanged: false,
      southernGeometryChanged: false
    };
    group.add(mesh);
  }
  arenaSideTriangle("first end", true);
  arenaSideTriangle("last end", false);

  // Fine architectural depth on Room 2: framed wall panels, engaged piers,
  // moulded plinth/cornice courses and deep surrounds at both entrances.
  const reliefMaterial = materials.tufa.clone();
  reliefMaterial.color.set(0xb0b3ad);
  reliefMaterial.roughness = 0.94;
  const panelMaterial = materials.pale.clone();
  panelMaterial.color.set(0x858b86);
  panelMaterial.roughness = 0.98;

  function reliefBox(name, rx, ry, angle, faceSign, width, height, depth, y, xOffset = 0, material = reliefMaterial) {
    const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
    const inward = new THREE.Vector3(
      -Math.cos(angle) / rx, 0, -Math.sin(angle) / ry
    ).normalize();
    const geometry = new THREE.BoxGeometry(width, height, depth);
    geometry.applyMatrix4(new THREE.Matrix4().makeBasis(tangent, up, inward));
    const centre = point(rx, ry, angle)
      .addScaledVector(tangent, xOffset)
      .addScaledVector(inward, faceSign * (WALL_DEPTH / 2 + depth / 2 - 0.018));
    geometry.translate(centre.x, y, centre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function endArchivolt(name, centre, xAxis, faceAxis, faceSign, openingWidth, spring, rise) {
    const outerHalf = openingWidth / 2 + 0.20;
    const outerSpring = spring + 0.16;
    const outerRise = rise + 0.16;
    const shape = new THREE.Shape();
    shape.moveTo(-outerHalf, 0);
    shape.lineTo(-outerHalf, outerSpring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      shape.lineTo(outerHalf * Math.cos(a), outerSpring + outerRise * Math.sin(a));
    }
    shape.lineTo(outerHalf, 0);
    shape.closePath();
    const innerHalf = openingWidth / 2 + 0.025;
    const opening = new THREE.Path();
    opening.moveTo(-innerHalf, 0);
    opening.lineTo(-innerHalf, spring);
    for (let step = 0; step <= 40; step++) {
      const a = Math.PI - step * Math.PI / 40;
      opening.lineTo(innerHalf * Math.cos(a), spring + rise * Math.sin(a));
    }
    opening.lineTo(innerHalf, 0);
    opening.closePath();
    shape.holes.push(opening);
    const depth = 0.10;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: false, curveSegments: 40, steps: 1
    });
    geometry.translate(0, BASE_Y, -depth / 2);
    geometry.applyMatrix4(new THREE.Matrix4().makeBasis(xAxis, up, faceAxis));
    const frameCentre = centre.clone().addScaledVector(faceAxis,
      faceSign * (WALL_DEPTH / 2 + depth / 2 - 0.012));
    geometry.translate(frameCentre.x, 0, frameCentre.z);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, reliefMaterial);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Radial joints make the end-door archivolt read as individual voussoirs.
    const jointPositions = [];
    const visibleFace = faceSign * (WALL_DEPTH / 2 + depth - 0.014);
    for (let division = 1; division < 12; division++) {
      const a = Math.PI - division * Math.PI / 12;
      const innerX = innerHalf * Math.cos(a);
      const innerY = spring + rise * Math.sin(a);
      const outerX = outerHalf * Math.cos(a);
      const outerY = outerSpring + outerRise * Math.sin(a);
      const innerPoint = centre.clone()
        .addScaledVector(xAxis, innerX)
        .addScaledVector(up, BASE_Y + innerY)
        .addScaledVector(faceAxis, visibleFace);
      const outerPoint = centre.clone()
        .addScaledVector(xAxis, outerX)
        .addScaledVector(up, BASE_Y + outerY)
        .addScaledVector(faceAxis, visibleFace);
      jointPositions.push(innerPoint.x, innerPoint.y, innerPoint.z,
        outerPoint.x, outerPoint.y, outerPoint.z);
    }
    const jointGeometry = new THREE.BufferGeometry();
    jointGeometry.setAttribute("position", new THREE.Float32BufferAttribute(jointPositions, 3));
    const jointMaterial = new THREE.LineBasicMaterial({
      color: 0x666c68, transparent: true, opacity: 0.58
    });
    const joints = new THREE.LineSegments(jointGeometry, jointMaterial);
    joints.name = `${name} | individual voussoir joints`;
    group.add(joints);
  }

  // Each solid long-wall bay gets a framed recessed panel on both faces.
  for (const [faceName, rx, ry, faceSign] of [
    ["outer", outerFaceRx, outerFaceRy, -1],
    ["arena", innerFaceRx, innerFaceRy, 1]
  ]) {
    for (let section = 0; section < SECTION_COUNT; section++) {
      const start = section / SECTION_COUNT;
      const end = (section + 1) / SECTION_COUNT;
      const angle = angleAt((start + end) / 2);
      const p0 = point(rx, ry, angleAt(start));
      const p1 = point(rx, ry, angleAt(end));
      const arcWidth = p0.distanceTo(p1) + 0.08;
      const panelWidth = arcWidth * 0.56;
      const panelBottom = BASE_Y + 1.25;
      const panelTop = BASE_Y + WALL_HEIGHT - 1.15;
      const panelHeight = panelTop - panelBottom;
      const panelMid = (panelTop + panelBottom) / 2;

      // The dark field sits behind the projecting four-sided stone frame.
      reliefBox(`Room 2 | ${faceName} face | recessed panel field ${section + 1}`,
        rx, ry, angle, faceSign, panelWidth - 0.16, panelHeight - 0.16, 0.035,
        panelMid, 0, panelMaterial);
      reliefBox(`Room 2 | ${faceName} face | panel left moulding ${section + 1}`,
        rx, ry, angle, faceSign, 0.14, panelHeight, 0.12,
        panelMid, -panelWidth / 2, reliefMaterial);
      reliefBox(`Room 2 | ${faceName} face | panel right moulding ${section + 1}`,
        rx, ry, angle, faceSign, 0.14, panelHeight, 0.12,
        panelMid, panelWidth / 2, reliefMaterial);
      reliefBox(`Room 2 | ${faceName} face | panel lower moulding ${section + 1}`,
        rx, ry, angle, faceSign, panelWidth + 0.14, 0.14, 0.12,
        panelBottom, 0, reliefMaterial);
      reliefBox(`Room 2 | ${faceName} face | panel upper moulding ${section + 1}`,
        rx, ry, angle, faceSign, panelWidth + 0.14, 0.14, 0.12,
        panelTop, 0, reliefMaterial);

      // Fine recessed joints break the panel field into individual ashlar courses.
      const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
      const inward = new THREE.Vector3(
        -Math.cos(angle) / rx, 0, -Math.sin(angle) / ry
      ).normalize();
      const panelCentre = point(rx, ry, angle).addScaledVector(
        inward, faceSign * (WALL_DEPTH / 2 + 0.035 / 2 - 0.018)
      );
      const jointPositions = [];
      for (const fraction of [1 / 3, 2 / 3]) {
        const y = panelBottom + panelHeight * fraction;
        const left = panelCentre.clone()
          .addScaledVector(tangent, -panelWidth / 2 + 0.10)
          .addScaledVector(up, y)
          .addScaledVector(inward, faceSign * (0.035 / 2 + 0.002));
        const right = panelCentre.clone()
          .addScaledVector(tangent, panelWidth / 2 - 0.10)
          .addScaledVector(up, y)
          .addScaledVector(inward, faceSign * (0.035 / 2 + 0.002));
        jointPositions.push(left.x, left.y, left.z, right.x, right.y, right.z);
      }
      const jointGeometry = new THREE.BufferGeometry();
      jointGeometry.setAttribute("position", new THREE.Float32BufferAttribute(jointPositions, 3));
      const panelJoints = new THREE.LineSegments(jointGeometry, new THREE.LineBasicMaterial({
        color: 0x646a66, transparent: true, opacity: 0.48
      }));
      panelJoints.name = `Room 2 | ${faceName} face | ashlar panel joints ${section + 1}`;
      group.add(panelJoints);

      reliefBox(`Room 2 | ${faceName} face | lower string course ${section + 1}`,
        rx, ry, angle, faceSign, arcWidth + 0.10, 0.24, 0.16,
        BASE_Y + 0.18, 0);
      reliefBox(`Room 2 | ${faceName} face | upper cornice ${section + 1}`,
        rx, ry, angle, faceSign, arcWidth + 0.12, 0.30, 0.20,
        BASE_Y + WALL_HEIGHT - 0.20, 0);
    }

    // Engaged piers sit exactly on the seven section joints.
    for (let boundary = 0; boundary <= SECTION_COUNT; boundary++) {
      const angle = angleAt(boundary / SECTION_COUNT);
      reliefBox(`Room 2 | ${faceName} face | engaged pier ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.34, WALL_HEIGHT - 0.62, 0.16,
        BASE_Y + WALL_HEIGHT / 2, 0);
      reliefBox(`Room 2 | ${faceName} face | pier base ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.52, 0.34, 0.22,
        BASE_Y + 0.22, 0);
      reliefBox(`Room 2 | ${faceName} face | pier capital ${boundary + 1}`,
        rx, ry, angle, faceSign, 0.56, 0.38, 0.24,
        BASE_Y + WALL_HEIGHT - 0.32, 0);
    }
  }

  // Match the smaller end-door proportions with a raised archivolt on each face.
  for (const [endName, angle] of [["left", firstEdge], ["right", lastEdge]]) {
    const profile = getFirstStoreySmallPassageArchProfile(
      outerRx, outerRy, angle,
      { standardOpeningRatio: 0.52, continuousBearingCourse: true }
    );
    const openingWidth = Math.min(profile.openingWidth * 0.75, roomDepth * 0.46);
    const spring = WALL_HEIGHT * 0.48;
    const rise = Math.min(openingWidth * 0.5, WALL_HEIGHT - spring - 0.45);
    const radial = new THREE.Vector3(
      Math.cos(angle) / centreRx, 0, Math.sin(angle) / centreRy
    ).normalize();
    const tangent = new THREE.Vector3(
      -centreRx * Math.sin(angle), 0, centreRy * Math.cos(angle)
    ).normalize();
    const centre = point(centreRx, centreRy, angle);
    for (const faceSign of [-1, 1]) {
      endArchivolt(`Room 2 | ${endName} entrance | deep projecting archivolt | face ${faceSign}`,
        centre, radial, tangent, faceSign, openingWidth, spring, rise);
    }
  }

  // Room 1's continuous roof is Room 2's floor; add only the new top cap.
  const roofShape = new THREE.Shape();
  const segments = BAY_COUNT * 16;
  for (let i = 0; i <= segments; i++) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / segments;
    const x = outerFaceRx * Math.cos(angle);
    const z = outerFaceRy * Math.sin(angle);
    if (i === 0) roofShape.moveTo(x, z);
    else roofShape.lineTo(x, z);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = firstEdge + (lastEdge - firstEdge) * i / segments;
    roofShape.lineTo(innerFaceRx * Math.cos(angle), innerFaceRy * Math.sin(angle));
  }
  roofShape.closePath();
  const roofGeometry = new THREE.ExtrudeGeometry(roofShape, {
    depth: ROOF_THICKNESS,
    bevelEnabled: false,
    curveSegments: segments,
    steps: 1
  });
  roofGeometry.rotateX(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.name = "Room 2 | continuous curved roof slab";
  roof.position.y = BASE_Y + WALL_HEIGHT;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Upper-storey paving uses a restrained opus-spicatum-inspired diagonal bond.
  // Each course turns in the opposite direction to its neighbour and is
  // half-brick staggered; generous joints keep the fired-clay units distinct.
  // The continuous structural slab remains untouched beneath this wearing course.
  {
    const floorY = 37 + 0.035;
    const brickGeometry = new THREE.BoxGeometry(0.50, 0.065, 0.235);
    const brickMaterial = materials.brick.clone();
    brickMaterial.color.set(0x98765d);
    brickMaterial.roughness = 0.96;
    const bricks = new THREE.InstancedMesh(brickGeometry, brickMaterial, 7 * 18 * 18);
    bricks.name = "Room 2 | opus spicatum brick wearing course";
    bricks.castShadow = true;
    bricks.receiveShadow = true;
    bricks.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const dummy = new THREE.Object3D();
    const tones = [0x96745c, 0xa08066, 0x896a55, 0x9b795f, 0x8f705b];
    let count = 0;
    for (let bay = 0; bay < 7; bay++) {
      const a0 = firstEdge + (lastEdge - firstEdge) * bay / 7;
      const a1 = firstEdge + (lastEdge - firstEdge) * (bay + 1) / 7;
      const mid = (a0 + a1) * 0.5;
      const arcRadius = (outerFaceRx + innerFaceRx + outerFaceRy + innerFaceRy) * 0.25;
      const arcLength = arcRadius * (a1 - a0);
      const alongCount = Math.max(2, Math.floor(arcLength / 0.58));
      const acrossCount = Math.max(2, Math.floor(roomDepth / 0.58));
      for (let row = 0; row < acrossCount; row++) {
        const radialOffset = 0.28 + (row + 0.5) * (roomDepth - 0.56) / acrossCount;
        for (let col = 0; col < alongCount; col++) {
          const stagger = (row % 2) * 0.5;
          const fraction = Math.min(0.985, (col + 0.5 + stagger) / alongCount);
          const angle = a0 + (a1 - a0) * fraction;
          const rx = outerFaceRx - radialOffset;
          const ry = outerFaceRy - radialOffset;
          const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
          const inward = new THREE.Vector3(-Math.cos(angle) / rx, 0, -Math.sin(angle) / ry).normalize();
          const basis = new THREE.Matrix4().makeBasis(tangent, up, inward);
          const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
          // Adjacent courses alternate their 45-degree lay, with the
          // half-brick offset above creating the diagonal fishbone rhythm.
          const turn = (row % 2) ? -Math.PI / 4 : Math.PI / 4;
          rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up, turn));
          const centre = point(rx, ry, angle);
          dummy.position.set(centre.x, floorY, centre.z);
          dummy.quaternion.copy(rotation);
          dummy.scale.set(0.50, 1, 0.235);
          dummy.updateMatrix();
          bricks.setMatrixAt(count, dummy.matrix);
          bricks.setColorAt(count, new THREE.Color(tones[(bay * 7 + row * 3 + col) % tones.length]));
          count++;
        }
      }
    }
    bricks.count = count;
    bricks.instanceMatrix.needsUpdate = true;
    if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true;
    bricks.userData = {
      floorFinish: "opus spicatum-inspired staggered diagonal brick bond",
      construction: "individual fired-clay pavers in alternating 45-degree courses over a continuous structural slab",
      topY: floorY + 0.0325,
      tileCount: count,
      retainedContinuousSubfloor: true
    };
    group.add(bricks);
  }

  group.userData = {
    side: "north only",
    footprint: "central 7 of Room 1's 13 bays; 3 bays remain uncovered at each end",
    bayCount: BAY_COUNT,
    firstBay: FIRST_NORTH_BAY,
    baseY: BASE_Y,
    wallHeight: WALL_HEIGHT,
    topY: BASE_Y + WALL_HEIGHT,
    heightReference: "6 m, exactly half of Room 1's 12 m height",
    connectedSectionsPerLongWall: SECTION_COUNT,
    longWallSectionsAreNotPartitions: true,
    interior: "one continuous open space with opus-spicatum-inspired brick floor finish",
    frontAndBackWalls: "solid, no openings",
    endEntrances: 2,
    endEntranceShape: "arched, matching Room 1",
    triangularEndWallSections: 2,
    triangularWalls: "two full-size right-triangle sections extending only the arena-facing long wall, one beyond each end of its seven sections",
    southernGeometryChanged: false
  };
  return group;
}
