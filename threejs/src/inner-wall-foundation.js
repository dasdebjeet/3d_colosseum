import * as THREE from "three";
import { OUTER_RECEIVING_DATUM, WALL_REGISTER } from "./wall-geometry-register.js";

// First-storey inner receiving wall, built independently from the dormant
// legacy wall generators. The datum is deliberately ground level, not the
// fourth radial-register elevation.
const BASE_Y = -0.2;
const PANEL_BOTTOM = BASE_Y;
// Keep this as one real storey. Later storeys will be added as separate
// bearing levels rather than stretching this arcade to the cavea height.
const STORY_TOP = 11.25;
const STANDARD_SPRING = 4.86;
const STANDARD_RISE = 2.70;
const ENTRANCE_SPRING = 4.86;
const ENTRANCE_RISE = 4.41;
const WALL_DEPTH = WALL_REGISTER.wallDepth;
// Expand the clear intrados toward the red-brick boundary while keeping the
// archivolt outer silhouette fixed. The brick ring becomes correspondingly
// slimmer instead of pushing the whole arch farther into the surrounding wall.
const ARCH_OPENING_EXPANSION = 0.24;
const ARCH_RING_BAND = 0.28;
const BAY_ANGLE = Math.PI * 2 / WALL_REGISTER.bays;
const ENTRANCE_AXES = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];

function ellipseFrame(rx, ry, angle) {
  const point = new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / ry).normalize();
  const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
  const inward = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  // At angle zero, tangent x up points toward the ellipse interior.
  return { point, normal, tangent, inward };
}

function orientOnEllipse(mesh, frame, radialDepth) {
  const basis = new THREE.Matrix4().makeBasis(
    frame.tangent,
    new THREE.Vector3(0, 1, 0),
    frame.inward
  );
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.position.copy(frame.point).addScaledVector(frame.normal, radialDepth / 2);
}



function buildFlushTravertinePiers(group, material, rx, ry) {
  // Roman strengthening piers are built as restrained ashlar courses,
  // not as projecting classical columns. Every block remains flush with
  // the tufa wall and the full radial depth remains structurally continuous.
  const pierWidth = 0.78;
  const pierHeight = STORY_TOP - PANEL_BOTTOM;
  const pierDepth = WALL_DEPTH;
  const bearingCount = 16;
  const courseCount = 9;
  const courseGap = 0.025;
  const courseHeight = pierHeight / courseCount;

  for (let i = 0; i < bearingCount; i++) {
    const angle = i * Math.PI * 2 / bearingCount + BAY_ANGLE / 2;
    if (ENTRANCE_AXES.some(axis => {
      const delta = Math.atan2(Math.sin(angle - axis), Math.cos(angle - axis));
      return Math.abs(delta) < BAY_ANGLE * 1.6;
    })) continue;

    const frame = ellipseFrame(rx, ry, angle);
    for (let courseIndex = 0; courseIndex < courseCount; courseIndex++) {
      const blockHeight = courseHeight - courseGap;
      const courseMaterial = material.clone();
      if (courseMaterial.color) {
        courseMaterial.color.multiplyScalar(courseIndex % 2 === 0 ? 0.97 : 1.035);
      }
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(pierWidth, blockHeight, pierDepth),
        courseMaterial
      );
      block.name = `Inner wall | flush travertine ashlar pier ${i + 1} | course ${courseIndex + 1}`;
      orientOnEllipse(block, frame, pierDepth);
      block.position.y = PANEL_BOTTOM + courseIndex * courseHeight + courseHeight / 2;
      block.castShadow = true;
      block.receiveShadow = true;
      block.userData = {
        type: "flush travertine ashlar strengthening course",
        finish: "alternating subtly toned Roman travertine ashlar",
        pier: i + 1,
        course: courseIndex + 1,
        courseCount,
        construction: "individual full-depth ashlar block, flush with tufa wall faces"
      };
      group.add(block);
    }
  }
}

function addBrickArchRing(group, material, keystoneMaterial, rx, ry, angle, openingWidth, springY, rise, label, followEllipse = false) {
  // Build the archivolt as individual wedge-shaped Roman brick voussoirs.
  // Small mortar joints separate the radial blocks while the ring remains
  // structurally continuous in silhouette and follows the curved wall face.
  const half = openingWidth / 2;
  const band = ARCH_RING_BAND;
  const segments = 18;
  const angularGap = 0.012;
  const frame = ellipseFrame(rx, ry, angle);
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));

  const archPoint = (theta, offset) => new THREE.Vector2(
    (half + offset) * Math.cos(theta),
    springY + (rise + offset) * Math.sin(theta)
  );

  for (let i = 0; i < segments; i++) {
    const step = Math.PI / segments;
    const thetaA = Math.PI - i * step - angularGap / 2;
    const thetaB = Math.PI - (i + 1) * step + angularGap / 2;
    if (thetaA <= thetaB) continue;
    const shape = new THREE.Shape();
    const outerSteps = 3;
    const innerSteps = 3;
    const firstOuter = archPoint(thetaA, band);
    shape.moveTo(firstOuter.x, firstOuter.y);
    for (let j = 1; j <= outerSteps; j++) {
      const t = THREE.MathUtils.lerp(thetaA, thetaB, j / outerSteps);
      const p = archPoint(t, band);
      shape.lineTo(p.x, p.y);
    }
    const lastInner = archPoint(thetaB, 0);
    shape.lineTo(lastInner.x, lastInner.y);
    for (let j = 1; j <= innerSteps; j++) {
      const t = THREE.MathUtils.lerp(thetaB, thetaA, j / innerSteps);
      const p = archPoint(t, 0);
      shape.lineTo(p.x, p.y);
    }
    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 4,
      steps: 1
    });

    if (followEllipse) {
      const positions = geometry.attributes.position;
      const point = new THREE.Vector3();
      const normal = new THREE.Vector3();
      for (let vertex = 0; vertex < positions.count; vertex++) {
        const localX = positions.getX(vertex);
        const localY = positions.getY(vertex);
        const depth = positions.getZ(vertex);
        const vertexAngle = angle + localX / tangentRadius;
        point.set(rx * Math.cos(vertexAngle), 0, ry * Math.sin(vertexAngle));
        normal.set(Math.cos(vertexAngle) / rx, 0, Math.sin(vertexAngle) / ry).normalize();
        positions.setXYZ(vertex,
          point.x + normal.x * (WALL_DEPTH / 2 + 0.025 - depth),
          localY,
          point.z + normal.z * (WALL_DEPTH / 2 + 0.025 - depth)
        );
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    } else {
      geometry.computeVertexNormals();
    }

    // A centered pair of pale travertine crown voussoirs marks the arch crown,
    // while the surrounding ring remains individual Roman brick voussoirs.
    const firstCrownIndex = segments / 2 - 1;
    const voussoirMaterial = i === firstCrownIndex || i === firstCrownIndex + 1 ? keystoneMaterial : material;
    const voussoir = new THREE.Mesh(geometry, voussoirMaterial);
    voussoir.name = label + ` | brick voussoir ${i + 1}`;
    if (!followEllipse) {
      const basis = new THREE.Matrix4().makeBasis(
        frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
      );
      voussoir.quaternion.setFromRotationMatrix(basis);
      voussoir.position.copy(frame.point).addScaledVector(frame.normal, WALL_DEPTH / 2 + 0.025);
    }
    voussoir.position.y = PANEL_BOTTOM;
    voussoir.castShadow = true;
    voussoir.receiveShadow = true;
    voussoir.userData = {
      type: "radial brick arch voussoir",
      construction: "individual wedge-shaped brick block in load-bearing archivolt",
      segment: i + 1,
      segmentCount: segments
    };
    group.add(voussoir);
  }
}

function addTravertineImposts(group, material, rx, ry, angle, openingWidth, springY, label) {
  // Squared travertine springer/impost stones mark where each brick arch
  // transfers its load into the tufa wall legs. They sit on the wall face,
  // not inside the clear opening.
  const frame = ellipseFrame(rx, ry, angle);
  const half = openingWidth / 2;
  for (const side of [-1, 1]) {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.56, 0.24),
      material
    );
    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
    );
    block.quaternion.setFromRotationMatrix(basis);
    // Keep the inner edge of each impost just outside the clear intrados.
    // The previous half + 0.34 m centre offset let this 0.86 m block overlap
    // the enlarged opening by 90 mm.
    block.position.copy(frame.point)
      .addScaledVector(frame.tangent, side * (half + 0.48))
      .addScaledVector(frame.normal, WALL_DEPTH / 2 + 0.055);
    block.position.y = PANEL_BOTTOM + springY - 0.18;
    block.name = label + (side < 0 ? " | left travertine impost" : " | right travertine impost");
    block.castShadow = true;
    block.receiveShadow = true;
    block.userData = { type: "travertine arch springer", construction: "flush-faced impost block at arch spring" };
    group.add(block);
  }
}

function buildUpperStringcourse(group, material, rx, ry) {
  // A restrained segmented travertine cornice caps the first-storey wall.
  // Short overlapping tangent blocks follow the ellipse without a faceted
  // oversized ring or a projecting ornamental balcony.
  for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
    const angle = bay * BAY_ANGLE;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const span = tangentRadius * BAY_ANGLE + 0.12;
    const frame = ellipseFrame(rx, ry, angle);
    // The crown is a genuine full-depth bearing course, not a thin outer-face
    // cornice. It ties the arcade panels and piers together before the next
    // storey rises from this level.
    const course = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.42, WALL_DEPTH + 0.18),
      material
    );
    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
    );
    course.quaternion.setFromRotationMatrix(basis);
    course.position.copy(frame.point);
    course.position.y = PANEL_BOTTOM + STORY_TOP - 0.17;
    course.name = `Inner wall | first-storey travertine crown course | bay ${bay + 1}`;
    course.castShadow = true;
    course.receiveShadow = true;
    course.userData = { type: "segmented travertine crown course", construction: "continuous ring course over the tufa arcade" };
    group.add(course);
  }
}

function addAshlarFaceJoints(group, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse, material) {
  // Fine, recessed mortar joints divide the otherwise monolithic wall panels
  // into large Roman ashlar blocks. The joints are generated on both faces
  // and follow the same ellipse as wide cardinal portals.
  const panelHeight = STORY_TOP - PANEL_BOTTOM;
  const half = openingWidth / 2;
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const courses = 8;
  const courseHeight = panelHeight / courses;
  const mapPoint = (x, y, side) => {
    const a = followEllipse ? angle + x / tangentRadius : angle;
    const localX = followEllipse ? 0 : x;
    const point = new THREE.Vector3(rx * Math.cos(a), PANEL_BOTTOM + y, ry * Math.sin(a));
    const normal = new THREE.Vector3(Math.cos(a) / rx, 0, Math.sin(a) / ry).normalize();
    if (followEllipse) point.addScaledVector(normal, side * (WALL_DEPTH / 2 + 0.075));
    else {
      const frame = ellipseFrame(rx, ry, angle);
      point.addScaledVector(frame.tangent, localX).addScaledVector(normal, side * (WALL_DEPTH / 2 + 0.075));
    }
    return point;
  };
  const strip = (x0, x1, y0, y1, side, name) => {
    if (x1 - x0 < 0.10 || y1 - y0 < 0.012) return;
    const points = [
      mapPoint(x0, y0, side), mapPoint(x1, y0, side),
      mapPoint(x1, y1, side), mapPoint(x0, y1, side)
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap(p => [p.x,p.y,p.z]), 3));
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    const joint = new THREE.Mesh(geometry, material);
    joint.name = label + " | ashlar mortar joint | " + name + " | " + (side > 0 ? "outer face" : "inner face");
    joint.userData = { type: "ashlar mortar joint", construction: "shallow recessed-looking joint on continuous load-bearing wall", face: side };
    joint.castShadow = false;
    joint.receiveShadow = true;
    group.add(joint);
  };

  for (const side of [-1, 1]) {
    // Horizontal bed joints stop at the actual arched opening instead of
    // crossing the void. The arch profile is the same curve as the portal.
    for (let course = 1; course < courses; course++) {
      const y = course * courseHeight;
      let openingHalf = 0;
      if (y < springY) openingHalf = half;
      else if (y < springY + rise) {
        const t = (y - springY) / rise;
        openingHalf = half * Math.sqrt(Math.max(0, 1 - t * t));
      }
      const seam = 0.055;
      strip(-span/2, -openingHalf, y-seam/2, y+seam/2, side, "bed course " + course + " left");
      strip(openingHalf, span/2, y-seam/2, y+seam/2, side, "bed course " + course + " right");
    }

    // Staggered vertical joints create long rectangular ashlar blocks.
    // Each joint begins above the portal intrados at its own x coordinate.
    for (let course = 0; course < courses; course++) {
      const y0 = course * courseHeight + 0.035;
      const y1 = (course + 1) * courseHeight - 0.035;
      const offset = course % 2 ? 1.30 : 0;
      for (let x = -span/2 + 1.05 + offset; x < span/2 - 0.25; x += 2.6) {
        const ax = Math.abs(x);
        let openingTop = 0;
        if (ax < half) {
          const ratio = ax / half;
          openingTop = springY + rise * Math.sqrt(Math.max(0, 1 - ratio * ratio));
        }
        const start = Math.max(y0, openingTop + 0.045);
        strip(x-0.028, x+0.028, start, y1, side, "staggered vertical joint " + course + " " + x.toFixed(2));
      }
    }
  }
}

function makeOpenArchPanel(group, material, brickMaterial, impostMaterial, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse = false) {
  const panelBottom = PANEL_BOTTOM;
  const panelTop = STORY_TOP;
  // Trace one continuous concave masonry profile around the open portal.
  // The opening is part of the outer boundary, so it remains open to ground
  // level without relying on a hole that touches/crosses the panel boundary.
  const shape = new THREE.Shape();
  const half = openingWidth / 2;
  shape.moveTo(-span / 2, 0);
  shape.lineTo(-span / 2, panelTop - panelBottom);
  shape.lineTo(span / 2, panelTop - panelBottom);
  shape.lineTo(span / 2, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, springY);
  // Match the opening intrados to the elliptical inner edge of the brick arch.
  const archCurveSegments = 28;
  for (let segment = 1; segment <= archCurveSegments; segment++) {
    const theta = Math.PI * segment / archCurveSegments;
    shape.lineTo(
      half * Math.cos(theta),
      springY + rise * Math.sin(theta)
    );
  }
  shape.lineTo(-half, 0);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH,
    bevelEnabled: false,
    curveSegments: 28,
    steps: 1
  });
  const frame = ellipseFrame(rx, ry, angle);
  if (followEllipse) {
    // Wide cardinal portals cannot be represented by one flat tangent panel:
    // its ends stand proud of the curved wall. Bend every vertex around the
    // same ellipse used by the adjoining bays so the portal is part of the
    // continuous wall rather than a projecting block.
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const positions = geometry.attributes.position;
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      const localX = positions.getX(i);
      const localY = positions.getY(i);
      const depth = positions.getZ(i);
      const vertexAngle = angle + localX / tangentRadius;
      point.set(rx * Math.cos(vertexAngle), 0, ry * Math.sin(vertexAngle));
      normal.set(Math.cos(vertexAngle) / rx, 0, Math.sin(vertexAngle) / ry).normalize();
      positions.setXYZ(i,
        point.x + normal.x * (WALL_DEPTH / 2 - depth),
        localY,
        point.z + normal.z * (WALL_DEPTH / 2 - depth)
      );
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  } else {
    geometry.computeVertexNormals();
  }

  const panel = new THREE.Mesh(geometry, material);
  panel.name = label;
  if (!followEllipse) orientOnEllipse(panel, frame, WALL_DEPTH);
  panel.position.y = panelBottom;
  panel.castShadow = true;
  panel.receiveShadow = true;
  panel.userData = {
    type: "first-storey open arcade panel",
    openingWidth,
    springY: panelBottom + springY,
    archRise: rise,
    openingTopY: panelBottom + springY + rise,
    baseY: panelBottom,
    topY: panelTop,
    radialPartitionsVisibleThroughOpening: true
  };
  group.add(panel);
  const mortar = material.clone();
  if (mortar.color) mortar.color.set(0x382b20);
  mortar.roughness = 1;
  mortar.side = THREE.DoubleSide;
  addAshlarFaceJoints(group, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse, mortar);
  addBrickArchRing(group, brickMaterial, impostMaterial, rx, ry, angle, openingWidth, springY, rise, label, followEllipse);
  addTravertineImposts(group, impostMaterial, rx, ry, angle, openingWidth, springY, label);
  return panel;
}

function buildFirstStoreyArches(group, materials, rx, ry) {
  // Cardinal axes fall on bay centres. A three-bay portal is therefore
  // required to keep its centre on the stair axis and its two outer piers
  // on the half-bay radial-partition axes.
  const entranceBaySet = new Set();
  const entranceSpecs = ENTRANCE_AXES.map((axis, index) => {
    const centreBay = Math.round(axis / BAY_ANGLE) % WALL_REGISTER.bays;
    const coveredBays = [-1, 0, 1].map(offset =>
      (centreBay + offset + WALL_REGISTER.bays) % WALL_REGISTER.bays
    );
    coveredBays.forEach(bay => entranceBaySet.add(bay));
    return { axis, index, coveredBays };
  });

  for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
    if (entranceBaySet.has(bay)) continue;
    const angle = bay * BAY_ANGLE;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    // A small positive overlap closes seams caused by tangent-oriented
    // panels following an ellipse rather than a perfect circle.
    const span = tangentRadius * BAY_ANGLE + 0.10;
    const openingWidth = span * 0.74 + ARCH_OPENING_EXPANSION * 2;
    makeOpenArchPanel(
      group, materials.tufa, materials.brick, materials.pale, rx, ry, angle, span, openingWidth,
      STANDARD_SPRING, STANDARD_RISE + ARCH_OPENING_EXPANSION,
      `Inner wall base | first storey | standard open arch | bay ${bay + 1}`
    );
  }

  for (const entrance of entranceSpecs) {
    const angle = entrance.axis;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const span = tangentRadius * BAY_ANGLE * 3 + 0.10;
    // The three-bay portal preserves the stair-axis centre and gives the
    // adjacent standard panels a clean shared boundary. Keep a generous
    // masonry shoulder on both sides of the clear stair throat.
    const openingWidth = span * 0.52 + ARCH_OPENING_EXPANSION * 2;
    makeOpenArchPanel(
      group, materials.tufa, materials.brick, materials.pale, rx, ry, angle, span, openingWidth,
      ENTRANCE_SPRING, ENTRANCE_RISE + ARCH_OPENING_EXPANSION,
      `Inner wall base | first storey | enlarged cardinal entrance arch ${entrance.index + 1}`,
      true
    );
  }

  buildUpperStringcourse(group, materials.pale, rx, ry);
}


const SECOND_STOREY_BASE = PANEL_BOTTOM + STORY_TOP;
const SECOND_STOREY_HEIGHT = 6.9;
const SECOND_STOREY_SPRING = 3.55;
const SECOND_STOREY_RISE = 2.35;

function addSecondStoreyArch(group, materials, rx, ry, angle, span, openingWidth, label, curved = false) {
  const baseY = SECOND_STOREY_BASE;
  const panelTop = SECOND_STOREY_HEIGHT;
  const half = openingWidth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, 0);
  shape.lineTo(-span / 2, panelTop);
  shape.lineTo(span / 2, panelTop);
  shape.lineTo(span / 2, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, SECOND_STOREY_SPRING);
  for (let i = 1; i <= 28; i++) {
    const theta = Math.PI * i / 28;
    shape.lineTo(half * Math.cos(theta), SECOND_STOREY_SPRING + SECOND_STOREY_RISE * Math.sin(theta));
  }
  shape.lineTo(-half, 0);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH, bevelEnabled: false, curveSegments: 28, steps: 1
  });
  const frame = ellipseFrame(rx, ry, angle);
  if (curved) {
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const positions = geometry.attributes.position;
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), depth = positions.getZ(i);
      const a = angle + x / tangentRadius;
      point.set(rx * Math.cos(a), 0, ry * Math.sin(a));
      normal.set(Math.cos(a) / rx, 0, Math.sin(a) / ry).normalize();
      positions.setXYZ(i,
        point.x + normal.x * (WALL_DEPTH / 2 - depth),
        y,
        point.z + normal.z * (WALL_DEPTH / 2 - depth)
      );
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  } else {
    geometry.computeVertexNormals();
  }
  const panel = new THREE.Mesh(geometry, materials.tufa);
  panel.name = label;
  if (!curved) {
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    panel.quaternion.setFromRotationMatrix(basis);
    panel.position.copy(frame.point);
  }
  panel.position.y = baseY;
  panel.castShadow = true;
  panel.receiveShadow = true;
  panel.userData = {
    type: "second-storey open arcade panel",
    openingWidth,
    springY: baseY + SECOND_STOREY_SPRING,
    archRise: SECOND_STOREY_RISE,
    topY: baseY + SECOND_STOREY_HEIGHT,
    fullDepthLoadBearingMasonry: true
  };
  group.add(panel);

  // Individual red-brick voussoirs form a continuous archivolt around the
  // clear opening; the outer silhouette remains within the masonry panel.
  const segments = 18, band = 0.32, step = Math.PI / segments;
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  for (let i = 0; i < segments; i++) {
    const a0 = Math.PI - i * step - 0.006;
    const a1 = Math.PI - (i + 1) * step + 0.006;
    if (a0 <= a1) continue;
    const pointAt = (a, offset) => new THREE.Vector2(
      (half + offset) * Math.cos(a),
      SECOND_STOREY_SPRING + (SECOND_STOREY_RISE + offset) * Math.sin(a)
    );
    const arch = new THREE.Shape();
    let p = pointAt(a0, band); arch.moveTo(p.x, p.y);
    for (let j = 1; j <= 3; j++) { p = pointAt(THREE.MathUtils.lerp(a0, a1, j / 3), band); arch.lineTo(p.x, p.y); }
    p = pointAt(a1, 0); arch.lineTo(p.x, p.y);
    for (let j = 1; j <= 3; j++) { p = pointAt(THREE.MathUtils.lerp(a1, a0, j / 3), 0); arch.lineTo(p.x, p.y); }
    arch.closePath();
    const voussoirGeometry = new THREE.ExtrudeGeometry(arch, { depth: 0.24, bevelEnabled: false, curveSegments: 3 });
    const voussoir = new THREE.Mesh(voussoirGeometry,
      i === 8 || i === 9 ? materials.pale : materials.brick);
    voussoir.name = label + " | brick archivolt voussoir " + (i + 1);
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    if (curved) {
      const positions = voussoirGeometry.attributes.position;
      const point = new THREE.Vector3(), normal = new THREE.Vector3();
      for (let v = 0; v < positions.count; v++) {
        const x = positions.getX(v), y = positions.getY(v), depth = positions.getZ(v);
        const a = angle + x / tangentRadius;
        point.set(rx * Math.cos(a), 0, ry * Math.sin(a));
        normal.set(Math.cos(a) / rx, 0, Math.sin(a) / ry).normalize();
        positions.setXYZ(v, point.x + normal.x * (WALL_DEPTH / 2 + 0.025 - depth), y,
          point.z + normal.z * (WALL_DEPTH / 2 + 0.025 - depth));
      }
      positions.needsUpdate = true; voussoirGeometry.computeVertexNormals();
      voussoirGeometry.computeBoundingSphere();
    } else {
      voussoir.quaternion.setFromRotationMatrix(basis);
      voussoir.position.copy(frame.point).addScaledVector(frame.normal, WALL_DEPTH / 2 + 0.025);
    }
    voussoir.position.y = baseY;
    voussoir.castShadow = true; voussoir.receiveShadow = true;
    group.add(voussoir);
  }

  // Travertine imposts sit outside the clear intrados and transfer the arch
  // thrust into the full-depth masonry legs.
  for (const side of [-1, 1]) {
    const impost = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.46, 0.24), materials.pale);
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    impost.quaternion.setFromRotationMatrix(basis);
    impost.position.copy(frame.point)
      .addScaledVector(frame.tangent, side * (half + 0.43))
      .addScaledVector(frame.normal, WALL_DEPTH / 2 + 0.055);
    impost.position.y = baseY + SECOND_STOREY_SPRING - 0.15;
    impost.name = label + (side < 0 ? " | left travertine impost" : " | right travertine impost");
    impost.castShadow = true; impost.receiveShadow = true; group.add(impost);
  }
}

function buildSecondStorey(group, materials, rx, ry) {
  const entranceBays = new Set();
  const entrances = ENTRANCE_AXES.map((axis, index) => {
    const centre = Math.round(axis / BAY_ANGLE) % WALL_REGISTER.bays;
    const bays = [-1, 0, 1].map(delta => (centre + delta + WALL_REGISTER.bays) % WALL_REGISTER.bays);
    bays.forEach(bay => entranceBays.add(bay));
    return { axis, index };
  });
  for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
    if (entranceBays.has(bay)) continue;
    const angle = bay * BAY_ANGLE;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const span = tangentRadius * BAY_ANGLE + 0.10;
    addSecondStoreyArch(group, materials, rx, ry, angle, span, span * 0.70,
      "Inner wall | second storey | standard open arch | bay " + (bay + 1));
  }
  for (const entrance of entrances) {
    const tangentRadius = Math.hypot(rx * Math.sin(entrance.axis), ry * Math.cos(entrance.axis));
    const span = tangentRadius * BAY_ANGLE * 3 + 0.10;
    addSecondStoreyArch(group, materials, rx, ry, entrance.axis, span, span * 0.48,
      "Inner wall | second storey | cardinal entrance " + (entrance.index + 1), true);
  }

  // A full-depth segmented travertine head course receives the next level.
  for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
    const angle = bay * BAY_ANGLE;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    const span = tangentRadius * BAY_ANGLE + 0.12;
    const frame = ellipseFrame(rx, ry, angle);
    const course = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.42, WALL_DEPTH + 0.18), materials.pale
    );
    const basis = new THREE.Matrix4().makeBasis(frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward);
    course.quaternion.setFromRotationMatrix(basis);
    course.position.copy(frame.point);
    course.position.y = SECOND_STOREY_BASE + SECOND_STOREY_HEIGHT - 0.17;
    course.name = "Inner wall | second-storey full-depth travertine bearing course | bay " + (bay + 1);
    course.castShadow = true; course.receiveShadow = true; group.add(course);
  }
}

export function buildInnerWallFoundation(parent, materials) {
  const foundation = new THREE.Group();
  foundation.name = "Inner wall | ground-level first-storey base and open arches";

  // Register 4 supplies the plan location only. Its elevated Y datum is
  // intentionally ignored: the new wall begins at the actual site base.
  const rx = OUTER_RECEIVING_DATUM.rx + 1.5;
  const ry = OUTER_RECEIVING_DATUM.ry + 1.5;

  // The arch panels themselves form continuous bearing legs down to the
  // foundation datum; no isolated pads or blocks remain beneath the arcade.
  buildFirstStoreyArches(foundation, materials, rx, ry);
  buildFlushTravertinePiers(foundation, materials.pale, rx, ry);
  buildSecondStorey(foundation, materials, rx, ry);

  foundation.userData = {
    phase: "inner wall first storey",
    storeyHeight: STORY_TOP - PANEL_BOTTOM,
    standardArchSpring: STANDARD_SPRING,
    standardArchRise: STANDARD_RISE,
    entranceArchSpring: ENTRANCE_SPRING,
    entranceArchRise: ENTRANCE_RISE,
    pierAlignment: "radial partition axes at half-bay centres",
    construction: "continuous first-storey masonry legs integrated to the ground foundation datum",
    planDatum: "outside end of radial partition register 4, with 1.5 m receiving overlap",
    baseY: BASE_Y,
    firstStoreyTopY: STORY_TOP,
    standardArches: WALL_REGISTER.bays - 12,
    enlargedEntrances: 4,
    flushTravertineStrengtheningPiers: 12,
    entranceBayWidth: 3,
    panelJointOverlap: 0.10,
    archOpeningExpansion: ARCH_OPENING_EXPANSION,
    brickArchivoltBand: ARCH_RING_BAND,
    archOuterProfile: "preserved while the clear intrados expands toward the red-brick boundary",
    cardinalEntranceGeometry: "curved to match continuous elliptical wall",
    entranceAxesDegrees: [0, 90, 180, 270],
    openings: "fully open through-arches; arch legs continue uninterrupted to the foundation datum; radial partitions remain visible behind them",
    secondStorey: {
      baseY: SECOND_STOREY_BASE,
      topY: SECOND_STOREY_BASE + SECOND_STOREY_HEIGHT,
      standardArchSpring: SECOND_STOREY_SPRING,
      standardArchRise: SECOND_STOREY_RISE,
      construction: "full-depth tufa arcade panels with red-brick voussoirs, travertine imposts and a continuous segmented bearing course",
      cardinalEntrances: "four aligned open three-bay portals"
    },
    upperWallStories: "second storey built; upper stories not built"
  };

  parent.add(foundation);
  return foundation;
}
