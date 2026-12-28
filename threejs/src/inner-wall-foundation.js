import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DOORWAY_AXES, OUTER_RECEIVING_DATUM, WALL_BAY_ANGLE, WALL_REGISTER } from "./wall-geometry-register.js";

// First-storey inner receiving wall, built independently from the dormant
// legacy wall generators. It is carried by one continuous elliptical base
// ring and deliberately starts above the fourth radial-register elevation.
const RING_BASE_BOTTOM = -0.2;
const RING_BASE_HEIGHT = 1.2;
const BASE_Y = RING_BASE_BOTTOM + RING_BASE_HEIGHT;
const PANEL_BOTTOM = BASE_Y;
// Keep this as one real storey. Later storeys will be added as separate
// bearing levels rather than stretching this arcade to the cavea height.
const STOREY_HEIGHT = 12;
const STORY_TOP = PANEL_BOTTOM + STOREY_HEIGHT;
const CROWN_COURSE_HEIGHT = 0.84;
const SECOND_STOREY_PADDING_HEIGHT = 1.5;
const STANDARD_SPRING = 4.26;
const STANDARD_RISE = 2.50;
const ENTRANCE_SPRING = 4.26;
const ENTRANCE_RISE = 4.21;
const WALL_DEPTH = WALL_REGISTER.wallDepth;

const ASHLAR_MORTAR_MATERIAL_CACHE = new WeakMap();
const TRAVERTINE_IMPOST_BATCHES = new WeakMap();

// Repeated springer blocks and window reveals share exact dimensions. Keep
// separate meshes/transforms for architectural placement, but share immutable
// BoxGeometry buffers to reduce CPU allocations and GPU geometry memory.
const sharedBoxGeometries = new Map();
function getSharedBoxGeometry(width, height, depth) {
  const key = [width, height, depth].join("|");
  let geometry = sharedBoxGeometries.get(key);
  if (!geometry) {
    geometry = new THREE.BoxGeometry(width, height, depth);
    sharedBoxGeometries.set(key, geometry);
  }
  return geometry;
}
// Expand the clear intrados toward the red-brick boundary while keeping the
// archivolt outer silhouette fixed. The brick ring becomes correspondingly
// slimmer instead of pushing the whole arch farther into the surrounding wall.
const ARCH_OPENING_EXPANSION = 0.24;
const ARCH_RING_BAND = 0.42;
const BAY_ANGLE = WALL_BAY_ANGLE;
const ENTRANCE_AXES = DOORWAY_AXES;

/**
 * Shared geometry contract for the three-bay cardinal doorway.
 * Both the wall opening and the connecting cross-vault consume this profile,
 * so the vault's bearing edge reproduces the doorway intrados exactly.
 */
/**
 * Shared profile for the narrow one-bay vomitoria in the first-storey arcade.
 * Ratios are supplied by each receiving wall (middle and outer walls differ),
 * matching the standard open-arch construction exactly.
 */
export function getFirstStoreySmallPassageArchProfile(rx, ry, axis, options = {}) {
  const tangentRadius = Math.hypot(rx * Math.sin(axis), ry * Math.cos(axis));
  const span = tangentRadius * BAY_ANGLE + 0.10;
  const openingRatio = options.standardOpeningRatio ?? 0.52;
  return Object.freeze({
    span,
    openingWidth: span * openingRatio + ARCH_OPENING_EXPANSION * 2,
    springY: PANEL_BOTTOM + STANDARD_SPRING,
    rise: STANDARD_RISE + ARCH_OPENING_EXPANSION,
    panelBottomY: PANEL_BOTTOM,
    panelTopY: options.continuousBearingCourse === true
      ? STORY_TOP - CROWN_COURSE_HEIGHT
      : STORY_TOP
  });
}

export function getFirstStoreyCardinalEntranceArchProfile(rx, ry, axis, options = {}) {
  const tangentRadius = Math.hypot(rx * Math.sin(axis), ry * Math.cos(axis));
  const span = tangentRadius * BAY_ANGLE * 3 + 0.10;
  const openingWidth = span * 0.52 + ARCH_OPENING_EXPANSION * 2;
  const panelTopY = options.continuousBearingCourse === true
    ? STORY_TOP - CROWN_COURSE_HEIGHT
    : STORY_TOP;
  const availableRise = Math.max(
    0.5,
    panelTopY - PANEL_BOTTOM - ENTRANCE_SPRING - 0.9
  );
  return Object.freeze({
    span,
    openingWidth,
    springY: PANEL_BOTTOM + ENTRANCE_SPRING,
    rise: Math.min(openingWidth * 0.5, availableRise),
    localSpringY: ENTRANCE_SPRING,
    panelBottomY: PANEL_BOTTOM,
    panelTopY
  });
}

const masonrySurfaceMapCache = new Map();
function createMasonrySurfaceMap(seed) {
  const cached = masonrySurfaceMapCache.get(seed);
  if (cached) return cached;
  // A seamless, multi-scale stone surface: broad mineral clouds, finer
  // granular variation and sparse elongated pores. This reads as cut and
  // weathered masonry at close range without relying on expensive geometry.
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const colorData = new Uint8Array(size * size * 4);
  const hash = (x, y, offset) => {
    const value = Math.sin(x * 127.1 + y * 311.7 + (seed + offset) * 74.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const smooth = value => value * value * (3 - 2 * value);
  const valueNoise = (x, y, period, offset) => {
    const gx = x / period, gy = y / period;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const tx = smooth(gx - x0), ty = smooth(gy - y0);
    const a = hash(x0, y0, offset), b = hash(x0 + 1, y0, offset);
    const c = hash(x0, y0 + 1, offset), d = hash(x0 + 1, y0 + 1, offset);
    const top = a + (b - a) * tx;
    const bottom = c + (d - c) * tx;
    return top + (bottom - top) * ty;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const broad = valueNoise(x, y, 40, 0);
      const middle = valueNoise(x, y, 11, 1);
      const fine = hash(x, y, 2);
      const pore = hash(Math.floor(x / 2), Math.floor(y / 18), 3);
      const mineral = hash(x, y, 4);
      let grain = 228 + (broad - 0.5) * 20 + (middle - 0.5) * 15 + (fine - 0.5) * 10;
      if (pore > 0.988) grain -= 15 + mineral * 13;
      else if (mineral > 0.997) grain += 7;
      grain = THREE.MathUtils.clamp(grain, 178, 250);
      const index = (y * size + x) * 4;
      data[index] = grain;
      data[index + 1] = grain;
      data[index + 2] = grain;
      data[index + 3] = 255;
      // Keep the bump map neutral, but give the albedo map a barely perceptible
      // mineral colour drift. This breaks the synthetic flat-grey finish
      // without pushing travertine toward yellow or orange.
      const mineralTint = (broad - 0.5) * 2.4 + (middle - 0.5) * 1.6 + (mineral - 0.5) * 1.2;
      colorData[index] = THREE.MathUtils.clamp(grain + mineralTint * 0.65 + 1.2, 0, 255);
      colorData[index + 1] = THREE.MathUtils.clamp(grain + mineralTint * 0.15 + 0.6, 0, 255);
      colorData[index + 2] = THREE.MathUtils.clamp(grain - mineralTint * 0.45 - 0.4, 0, 255);
      colorData[index + 3] = 255;
    }
  }
  const colorMap = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  bumpMap.colorSpace = THREE.NoColorSpace;
  for (const texture of [colorMap, bumpMap]) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }
  const maps = { colorMap, bumpMap };
  masonrySurfaceMapCache.set(seed, maps);
  return maps;
}

function createInnerWallMaterials(materials) {
  // The inner ring is a weathered mix of local limestone, tufa and darker
  // volcanic masonry rather than a single grey-painted surface. Keep the
  // structural roles legible: pale cut-stone supports, warm mid-tone ashlar,
  // and deeper shadowed archivolts with their own grain and relief.
  return {
    ...materials,
    pale: createArchitecturalGreyMaterial(materials.pale, 0x969995, 13, 0.052, 0.94),
    tufa: createArchitecturalGreyMaterial(materials.tufa, 0x898d89, 29, 0.068, 0.97),
    brick: createArchitecturalGreyMaterial(materials.brick, 0x7f8481, 47, 0.074, 0.98)
  };
}

export function createArchitecturalGreyMaterial(source, color, seed, bumpScale = 0.045, roughness = 0.96) {
  const material = source.clone();
  const maps = createMasonrySurfaceMap(seed);
  material.map = maps.colorMap;
  material.bumpMap = maps.bumpMap;
  material.bumpScale = bumpScale;
  material.color.set(color);
  material.roughness = roughness;
  material.needsUpdate = true;
  return material;
}

function createOuterFacadeMaterials(materials) {
  // Preserve a layered architectural-grey finish: pale dressed supports,
  // medium ashlar wall fields and darker archivolts. Fine grain and shallow
  // bump relief keep the masonry legible rather than looking spray-painted.
  return {
    ...materials,
    pale: createArchitecturalGreyMaterial(materials.pale, 0x969995, 71, 0.046, 0.94),
    tufa: createArchitecturalGreyMaterial(materials.tufa, 0x898d89, 83, 0.060, 0.97),
    brick: createArchitecturalGreyMaterial(materials.brick, 0x7f8481, 97, 0.058, 0.98)
  };
}

export function createMiddleWallFootingMaterial(materials) {
  return createArchitecturalGreyMaterial(materials.pale, 0x909590, 109, 0.045, 0.96);
}

export function createMiddleWallPavingMaterial(materials) {
  // Annular galleries are finished stone walking surfaces, not dark structural
  // concrete. A fine travertine grain and restrained mid-value tone keep both
  // corridor bands legible beside the pale wall bases without competing with
  // the dressed arch surrounds.
  return createArchitecturalGreyMaterial(materials.concrete, 0xd8d9d3, 127, 0.034, 0.99);
}

function createMiddleWallMaterials(materials) {
  // The intermediate arcade shares the grey family but remains tonally
  // distinct: lighter engaged supports, a mid-grey masonry body and darker
  // voussoirs/archivolts. Each role keeps its own grain and bump response.
  return {
    ...materials,
    pale: createArchitecturalGreyMaterial(materials.pale, 0x969b96, 109, 0.052, 0.95),
    tufa: createArchitecturalGreyMaterial(materials.tufa, 0x858b86, 127, 0.068, 0.98),
    brick: createArchitecturalGreyMaterial(materials.brick, 0x747a76, 149, 0.062, 0.98)
  };
}

function ellipseFrame(rx, ry, angle) {
  const point = new THREE.Vector3(rx * Math.cos(angle), 0, ry * Math.sin(angle));
  const normal = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / ry).normalize();
  const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
  const inward = tangent.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  // At angle zero, tangent x up points toward the ellipse interior.
  return { point, normal, tangent, inward };
}


function buildContinuousRingBase(group, material, rx, ry) {
  // A complete annular bearing ring replaces the detached wall footing and
  // raises every arch, pier and bearing course above the site datum together.
  const shape = new THREE.Shape();
  const outerRx = rx + WALL_DEPTH / 2 + 0.10;
  const outerRy = ry + WALL_DEPTH / 2 + 0.10;
  const innerRx = rx - WALL_DEPTH / 2 - 0.10;
  const innerRy = ry - WALL_DEPTH / 2 - 0.10;
  const segments = 192;

  for (let i = 0; i <= segments; i++) {
    const angle = i / segments * Math.PI * 2;
    const x = outerRx * Math.cos(angle);
    const z = outerRy * Math.sin(angle);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();

  const opening = new THREE.Path();
  for (let i = segments; i >= 0; i--) {
    const angle = i / segments * Math.PI * 2;
    const x = innerRx * Math.cos(angle);
    const z = innerRy * Math.sin(angle);
    if (i === segments) opening.moveTo(x, z);
    else opening.lineTo(x, z);
  }
  opening.closePath();
  shape.holes.push(opening);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: RING_BASE_HEIGHT,
    bevelEnabled: false,
    curveSegments: segments,
    steps: 1
  });
  geometry.rotateX(-Math.PI / 2);

  const ring = new THREE.Mesh(geometry, material);
  ring.name = "Inner wall | continuous elliptical ring base";
  ring.position.y = RING_BASE_BOTTOM;
  ring.castShadow = true;
  ring.receiveShadow = true;
  ring.userData = {
    type: "continuous elliptical inner-wall ring base",
    baseY: RING_BASE_BOTTOM,
    topY: BASE_Y,
    height: RING_BASE_HEIGHT,
    outerWidth: outerRx - innerRx,
    construction: "single full-depth annular bearing course beneath every first-storey wall component"
  };
  group.add(ring);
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



function orientCenteredOnEllipse(mesh, frame) {
  const basis = new THREE.Matrix4().makeBasis(
    frame.tangent,
    new THREE.Vector3(0, 1, 0),
    frame.inward
  );
  mesh.quaternion.setFromRotationMatrix(basis);
  // BoxGeometry is centred around its origin; unlike ExtrudeGeometry it
  // must sit on the ellipse centreline so its depth projects equally inward
  // and outward from the receiving-wall core.
  mesh.position.copy(frame.point);
}

function buildProjectingTravertinePiers(group, material, rx, ry, options = {}) {
  // Every arcade opening is carried by a substantial radial-axis pier.
  // The pier is a real projecting masonry mass on both faces, not a flush
  // strip hidden inside the receiving-wall thickness. The four stair portals
  // retain their full three-bay clear width; only their two jamb piers remain.
  const pierWidth = options.pierWidth ?? 2.0;
  const pierDepth = WALL_DEPTH + 0.12; // key the pier deeply into the wall core; only 0.06 m remains proud on each face
  // When a continuous crown bearing course is present, the pier shafts
  // terminate at its underside. The course then caps them without coplanar
  // top faces or z-fighting at the storey datum.
  const pierTopY = options.continuousBearingCourse === true
    ? STORY_TOP - CROWN_COURSE_HEIGHT
    : STORY_TOP;
  // The outer pier plinth is a visible one-metre architectural base above
  // the finished annular floor. The foundation ring remains continuous
  // beneath it, but no longer hides most of the moulded base courses.
  const outerPierPlinthHeight = 1.00;
  // Sink the structural pier shaft 6 cm into the top plinth course.
  // Avoid a coplanar butt joint: the overlap guarantees a solid masonry
  // connection and removes the dark hairline seam at the pier foot.
  const pierShaftBaseY = options.restoreFirstStoreyPierBase === true
    ? PANEL_BOTTOM + outerPierPlinthHeight - 0.06
    : PANEL_BOTTOM;
  const pierHeight = pierTopY - pierShaftBaseY;
  const courseCount = 8;
  const courseGap = 0.035;
  const courseHeight = pierHeight / courseCount;
  const supports = [];

  for (let i = 0; i < WALL_REGISTER.bays; i++) {
    const angle = (i + 0.5) * BAY_ANGLE;
    // The cardinal stair portal spans three bays. Omit the two internal
    // half-bay supports within each portal, but keep both outer jamb piers.
    const insideStairPortal = ENTRANCE_AXES.some(axis => {
      const delta = Math.atan2(Math.sin(angle - axis), Math.cos(angle - axis));
      return Math.abs(delta) < BAY_ANGLE * 1.5 - 1e-5;
    });
    const isExcludedPier = options.excludedPierAngles?.some(excludedAngle =>
      Math.abs(Math.atan2(Math.sin(angle - excludedAngle), Math.cos(angle - excludedAngle))) < 1e-6
    );
    if (!insideStairPortal && !isExcludedPier && (!options.survivingArc || isWithinSurvivingArc(angle, options.survivingArc))) {
      supports.push({ index: i + 1, frame: ellipseFrame(rx, ry, angle) });
    }
  }

  // The lower arcade keeps each three-bay entrance completely clear. On the
  // second storey those same spans contain three regular arches, so their two
  // internal arch junctions need their own bearing piers. Place one at each
  // half-bay axis, directly over the lower entrance shoulders, without
  // narrowing or filling any of the four ground-level doorways.
  if (options.restoreEntranceIntermediatePiers === true) {
    for (let entranceIndex = 0; entranceIndex < ENTRANCE_AXES.length; entranceIndex++) {
      const axis = ENTRANCE_AXES[entranceIndex];
      for (const side of [-1, 1]) {
        const angle = axis + side * BAY_ANGLE * 0.5;
        if (options.excludedPierAngles?.some(excludedAngle =>
          Math.abs(Math.atan2(Math.sin(angle - excludedAngle), Math.cos(angle - excludedAngle))) < 1e-6
        )) continue;
        if (options.survivingArc && !isWithinSurvivingArc(angle, options.survivingArc)) continue;
        supports.push({
          index: `entrance ${entranceIndex + 1} inner pier ${side < 0 ? "A" : "B"}`,
          frame: ellipseFrame(rx, ry, angle),
          entranceIntermediate: true
        });
      }
    }
  }

  // Use instancing for the repeated stonework: the 72 structural piers remain
  // detailed without adding more than three draw calls per arcade storey.
  const dummy = new THREE.Object3D();
  const basisFor = frame => new THREE.Matrix4().makeBasis(
    frame.tangent,
    new THREE.Vector3(0, 1, 0),
    frame.inward
  );
  const setInstance = (mesh, slot, frame, y, verticalScale = 1) => {
    dummy.position.copy(frame.point);
    dummy.position.y = y;
    dummy.quaternion.setFromRotationMatrix(basisFor(frame));
    // Reset scale for every instance: the first/last pier courses are
    // extended to the exact bearing datums, while all intermediate courses
    // retain their recessed horizontal mortar joints.
    dummy.scale.set(1, verticalScale, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(slot, dummy.matrix);
  };

  // The first-storey pier feet must pass through the full height of the
  // annular bearing ring. A shallow 0.20 m overlap left the dressed-stone
  // plinths visually perched on the ring's top face.
  const isFirstStorey = options.restoreEntranceIntermediatePiers !== true;
  const pierFootHeight = isFirstStorey ? RING_BASE_HEIGHT + 0.12 : 1.08;
  const pierFootCenterY = isFirstStorey
    ? RING_BASE_BOTTOM + pierFootHeight / 2
    : PANEL_BOTTOM + 0.34;
  if (options.restoreFirstStoreyPierBase === true && options.suppressFirstStoreyPierBase !== true) {
    // Restore the compact four-course dressed-stone base only where explicitly
    // requested. The intermediate arcade and inner receiving wall retain
    // their uninterrupted shaft-to-foundation treatment.
    const engagedColumnSupportDepth = pierDepth + 1.00;
    const baseCourses = [
      // Centre every course on the structural pier itself so the whole
      // plinth bears directly beneath the pier shaft. The extra radial
      // depth reaches beneath the outward engaged column base as well.
      // The visible steps are deliberately broader at the floor and
      // reduce into the full-width pier shaft without a detached toe pad.
      { label: "lower plinth spread", width: pierWidth + 0.96, depth: engagedColumnSupportDepth + 0.30, height: 0.30 },
      { label: "lower torus course", width: pierWidth + 0.64, depth: engagedColumnSupportDepth + 0.22, height: 0.26 },
      { label: "upper moulded course", width: pierWidth + 0.32, depth: engagedColumnSupportDepth + 0.12, height: 0.22 },
      { label: "shaft transition", width: pierWidth, depth: engagedColumnSupportDepth, height: 0.22 }
    ];
    let courseBottom = PANEL_BOTTOM;
    for (const course of baseCourses) {
      const mesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(course.width, course.height, course.depth),
        material,
        supports.length
      );
      mesh.name = `Inner wall | first-storey pier base | ${course.label}`;
      const centerY = courseBottom + course.height / 2;
      supports.forEach(({ frame }, slot) => {
        // Keep the stepped base exactly on the pier centreline. Its wider
        // footprint overlaps the complete structural pier shaft while the
        // extended radial depth also supports the engaged column base.
        setInstance(mesh, slot, frame, centerY);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        type: "stepped first-storey travertine pier base course",
        count: supports.length,
        construction: "one-metre-high visible four-course travertine plinth with broad 48 cm lower-course projection; centred beneath the complete structural pier and extended radially beneath the engaged column; structural shaft overlaps the top course by 6 cm to eliminate any joint gap"
      };
      group.add(mesh);
      courseBottom += course.height;
    }
  } else if (!isFirstStorey) {
    const foot = new THREE.InstancedMesh(
      new THREE.BoxGeometry(pierWidth + 0.12, pierFootHeight, pierDepth + 0.12),
      material,
      supports.length
    );
    foot.name = "Inner wall | projecting travertine pier base plinths";
    supports.forEach(({ frame }, slot) => setInstance(foot, slot, frame, pierFootCenterY));
    foot.instanceMatrix.needsUpdate = true;
    foot.castShadow = true;
    foot.receiveShadow = true;
    foot.userData = {
      type: "projecting travertine pier plinths",
      count: supports.length,
      construction: "stepped ashlar bases keyed into the continuous annular bearing ring"
    };
    group.add(foot);
  }

  // The two intermediate piers above each cardinal entrance stand over the
  // solid spandrel masonry above the lower portal arch, not over a ground
  // pier. Give that load a visible stepped bearing spread: two full-depth
  // travertine corbel courses widen at the wall and reduce into the pier.
  // This is a transfer detail, not an extension of the doorway jambs, and it
  // leaves the lower three-bay entrance throat completely unobstructed.
  const entranceTransferSupports = supports.filter(support => support.entranceIntermediate);
  if (entranceTransferSupports.length && options.disableEntranceTransferCorbels !== true) {
    const addTransferCourse = (name, width, height, depth, y) => {
      const course = new THREE.InstancedMesh(
        new THREE.BoxGeometry(width, height, depth),
        material,
        entranceTransferSupports.length
      );
      course.name = name;
      entranceTransferSupports.forEach(({ frame }, slot) => setInstance(course, slot, frame, y));
      course.instanceMatrix.needsUpdate = true;
      course.castShadow = true;
      course.receiveShadow = true;
      course.userData = {
        type: "stepped travertine entrance-pier transfer corbel",
        count: entranceTransferSupports.length,
        construction: "two-course full-depth corbel spreads upper intermediate pier load into the solid masonry spandrel above the lower entrance arch"
      };
      group.add(course);
    };

    addTransferCourse(
      "Inner wall | cardinal entrance intermediate-pier lower transfer corbels",
      pierWidth + 0.62,
      0.48,
      pierDepth + 0.82,
      PANEL_BOTTOM + 0.34
    );
    addTransferCourse(
      "Inner wall | cardinal entrance intermediate-pier upper transfer corbels",
      pierWidth + 0.30,
      0.42,
      pierDepth + 0.48,
      PANEL_BOTTOM + 0.72
    );
  }

  const shaft = new THREE.InstancedMesh(
    new THREE.BoxGeometry(pierWidth, courseHeight - courseGap, pierDepth),
    material,
    supports.length * courseCount
  );
  shaft.name = "Inner wall | projecting travertine pier ashlar shafts";
  let shaftSlot = 0;
  for (const support of supports) {
    for (let courseIndex = 0; courseIndex < courseCount; courseIndex++) {
      const terminalCourse = courseIndex === 0 || courseIndex === courseCount - 1;
      const fullCourseScale = courseHeight / (courseHeight - courseGap);
      // The middle arcade stands on its own continuous annular footing.
      // Its pier shafts must begin at the finished floor datum rather than
      // descend through the footing and emerge as long rectangular toe pads.
      // The outer façade and inner receiving wall retain their full-depth
      // first course, which keys through their bearing ring as designed.
      const stopAtBearingDatum = options.stopPierShaftAtBearingDatum === true;
      const startsOnPierPlinth = options.restoreFirstStoreyPierBase === true;
      const firstCourseHeight = stopAtBearingDatum || startsOnPierPlinth
        ? courseHeight
        : courseHeight + (PANEL_BOTTOM - RING_BASE_BOTTOM);
      const firstCourseCenterY = startsOnPierPlinth
        ? pierShaftBaseY + courseHeight / 2
        : stopAtBearingDatum
          ? PANEL_BOTTOM + courseHeight / 2
          : (RING_BASE_BOTTOM + PANEL_BOTTOM + courseHeight) / 2;
      setInstance(
        shaft,
        shaftSlot,
        support.frame,
        courseIndex === 0
          ? firstCourseCenterY
          : pierShaftBaseY + courseIndex * courseHeight + courseHeight / 2,
        courseIndex === 0
          ? firstCourseHeight / (courseHeight - courseGap)
          : terminalCourse ? fullCourseScale : 1
      );
      shaft.setColorAt(
        shaftSlot,
        new THREE.Color().setScalar(courseIndex % 2 === 0 ? 0.94 : 1.025)
      );
      shaftSlot++;
    }
  }
  shaft.instanceMatrix.needsUpdate = true;
  if (shaft.instanceColor) shaft.instanceColor.needsUpdate = true;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  shaft.userData = {
    type: "projecting travertine structural pier ashlar",
    finish: "eight alternating dressed travertine block courses; recessed joints between courses, with bottom and top terminal courses closed flush to their bearing datums",
    count: supports.length,
    courseCount,
    construction: "thickened full-height load-bearing piers keyed into the receiving wall; terminal ashlar courses close flush to the continuous base and upper bearing course, while recessed joints remain only between courses; second-storey entrance piers restore the two missing intermediate arch bearings at every cardinal portal"
  };
  group.add(shaft);

  // Three shallow, stepped travertine courses form a readable impost
  // profile at each arch springing instead of one oversized plain block.
  const impostCourses = [
    // Keep the springing profile within the pier footprint. The former
    // oversized courses projected 15–23 cm beyond the pier on every side,
    // reading as detached pads rather than a compact impost capital.
    { name: "lower neck", width: pierWidth, depth: pierDepth, height: 0.16, y: PANEL_BOTTOM + STANDARD_SPRING - 0.40 },
    { name: "projecting echinus", width: pierWidth + 0.06, depth: pierDepth + 0.06, height: 0.28, y: PANEL_BOTTOM + STANDARD_SPRING - 0.18 },
    { name: "upper abacus", width: pierWidth + 0.10, depth: pierDepth + 0.10, height: 0.16, y: PANEL_BOTTOM + STANDARD_SPRING + 0.04 }
  ];
  for (const course of impostCourses) {
    const impost = new THREE.InstancedMesh(
      new THREE.BoxGeometry(course.width, course.height, course.depth),
      material,
      supports.length
    );
    impost.name = "Inner wall | travertine pier impost " + course.name;
    supports.forEach(({ frame }, slot) => setInstance(impost, slot, frame, course.y));
    impost.instanceMatrix.needsUpdate = true;
    impost.castShadow = true;
    impost.receiveShadow = true;
    impost.userData = {
      type: "stepped travertine arch impost course",
      count: supports.length,
      construction: "distinct dressed-stone bearing course in a three-step arch springing capital"
    };
    group.add(impost);
  }

  // Engaged Roman-order columns give each arcade pier a legible profile.
  // Their fluted shafts project from both wall faces while remaining embedded
  // in the structural pier, so they read as attached columns rather than props.
  // The monumental outer façade and inner receiving wall keep their
  // established one-sided engaged order. The intermediate arcade is exposed
  // to circulation on both sides, so it receives paired engaged shafts on
  // both corridor faces without changing the load-bearing pier core.
  const columnSides = options.bothColumnFaces === true ? [-1, 1] : [1];
  const columnFaces = supports.flatMap(({ frame }) =>
    columnSides.map(side => ({ frame, side }))
  );
  const columnLabel = options.columnLabel ?? (
    options.columnOrder === "doric" ? "Outer wall" : "Inner wall"
  );
  // Keep the engaged shaft's upper end fixed beneath its existing neck
  // rings and capital, but carry the first-storey shaft down to the top of
  // its stepped pier base. This removes the exposed break above the plinth
  // without moving the imposts, arch springing or capital assembly.
  const firstStoreyPierBaseTop = PANEL_BOTTOM + 1.00;
  // The middle circulation arcade has no projecting pier plinths. Its engaged
  // columns therefore start directly at the finished floor datum; only walls
  // with a real first-storey base retain the historical plinth overlap.
  const columnBottomY = options.stopPierShaftAtBearingDatum === true
    ? PANEL_BOTTOM
    : options.restoreFirstStoreyPierBase === true
      // Sink the shaft 8 cm into the engaged column-base cylinder. This
      // deliberate overlap removes the dark hairline seam visible in the
      // close-up captures while keeping the whole column seated on the plinth.
      ? firstStoreyPierBaseTop + 0.38
      : isFirstStorey
        ? firstStoreyPierBaseTop - 0.30
        : PANEL_BOTTOM + 0.80;
  const columnTopY = STORY_TOP - 0.80;
  const columnHeight = columnTopY - columnBottomY;
  const columnRadius = 0.92;
  const columnDepth = pierDepth / 2 - columnRadius * 0.5; // thicken the engaged pillars while keeping them keyed into the pier faces
  const columnMaterial = material.clone();
  columnMaterial.color.multiplyScalar(1.08);
  columnMaterial.roughness = 0.88;

  const flutedColumnGeometry = new THREE.CylinderGeometry(
    columnRadius * 0.94,
    columnRadius,
    columnHeight,
    48,
    12,
    false
  );
  // The monumental exterior's ground order is Tuscan/Doric: keep its
  // engaged shafts smooth. The inner receiving wall retains its twelve-flute
  // enriched shafts, so the two concentric walls remain visually distinct.
  if (options.columnOrder !== "doric") {
    const columnPositions = flutedColumnGeometry.attributes.position;
    for (let vertex = 0; vertex < columnPositions.count; vertex++) {
      const x = columnPositions.getX(vertex);
      const z = columnPositions.getZ(vertex);
      const angle = Math.atan2(z, x);
      const radius = Math.hypot(x, z);
      const flute = 1 - 0.17 * (0.5 + 0.5 * Math.cos(angle * 12));
      const scale = (radius * flute) / Math.max(radius, 1e-6);
      columnPositions.setXYZ(vertex, x * scale, columnPositions.getY(vertex), z * scale);
    }
    columnPositions.needsUpdate = true;
  }
  flutedColumnGeometry.computeVertexNormals();
  flutedColumnGeometry.computeBoundingBox();
  flutedColumnGeometry.computeBoundingSphere();

  const makeColumnInstances = (name, geometry, y, count = columnFaces.length) => {
    const mesh = new THREE.InstancedMesh(geometry, columnMaterial, count);
    mesh.name = name;
    columnFaces.forEach(({ frame, side }, slot) => {
      dummy.position.copy(frame.point)
        .addScaledVector(frame.normal, side * columnDepth);
      dummy.position.y = y;
      dummy.quaternion.identity();
      dummy.updateMatrix();
      mesh.setMatrixAt(slot, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      type: "engaged Roman-order travertine column component",
      count,
      construction: (options.columnOrder === "doric"
        ? "smooth Tuscan/Doric stone shaft"
        : "twelve-flute enriched stone shaft") +
        (options.bothColumnFaces === true
          ? ", keyed into both exposed faces of the projecting arcade pier"
          : ", keyed into the outward-facing side of the projecting arcade pier")
    };
    group.add(mesh);
  };

  makeColumnInstances(
    columnLabel + (options.columnOrder === "doric"
      ? " | smooth Tuscan engaged column shafts"
      : " | twelve-flute engaged column shafts"),
    flutedColumnGeometry,
    columnBottomY + columnHeight / 2
  );
  if (options.stopPierShaftAtBearingDatum !== true) {
    const columnBaseTop = options.restoreFirstStoreyPierBase === true
      ? firstStoreyPierBaseTop
      : isFirstStorey ? PANEL_BOTTOM + 0.58 : PANEL_BOTTOM + 0.88;
    // The outer engaged columns rise directly from the top of their own
    // stepped pier plinths. Previously their cylindrical bases sat down at
    // floor level, partly buried in the plinth and visually detached from
    // the square pier-base profile.
    makeColumnInstances(
      columnLabel + " | engaged column bases",
      new THREE.CylinderGeometry(0.86, 0.92, 0.46, 48, 1, false),
      columnBaseTop + 0.23
    );
  }
  makeColumnInstances(
    columnLabel + " | engaged column neck rings",
    new THREE.CylinderGeometry(0.78, 0.78, 0.18, 48, 1, false),
    options.restoreFirstStoreyPierBase === true
      ? columnBottomY + 0.10
      : PANEL_BOTTOM + 0.94
  );
  makeColumnInstances(
    columnLabel + " | engaged column necking rings",
    new THREE.CylinderGeometry(0.80, 0.80, 0.12, 48, 1, false),
    STORY_TOP - 0.75
  );
  makeColumnInstances(
    columnLabel + " | engaged column flared capitals",
    new THREE.CylinderGeometry(1.00, 0.80, 0.30, 48, 1, false),
    STORY_TOP - 0.53
  );
  if (options.columnOrder === "ionic" || options.columnOrder === "doric" || options.columnOrder === "corinthian" || options.bothColumnFaces === true) {
    // Ionic and paired Tuscan orders use a square bearing abacus. The Ionic
    // abacus sits over the paired volutes; the Tuscan abacus remains plain.
    const abacus = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.22, 0.18, 0.82),
      columnMaterial,
      columnFaces.length
    );
    abacus.name = options.columnOrder === "ionic" ? columnLabel + " | Ionic square abaci" : options.columnOrder === "corinthian" ? columnLabel + " | Corinthian square abaci" : columnLabel + " | paired square Tuscan abaci";
    columnFaces.forEach(({ frame, side }, slot) => {
      const faceNormal = frame.normal.clone().multiplyScalar(side);
      const faceTangent = frame.tangent.clone().multiplyScalar(side);
      const basis = new THREE.Matrix4().makeBasis(
        faceTangent,
        new THREE.Vector3(0, 1, 0),
        faceNormal
      );
      dummy.position.copy(frame.point)
        .addScaledVector(frame.normal, side * columnDepth);
      dummy.position.y = STORY_TOP - 0.31;
      dummy.quaternion.setFromRotationMatrix(basis);
      dummy.updateMatrix();
      abacus.setMatrixAt(slot, dummy.matrix);
    });
    abacus.instanceMatrix.needsUpdate = true;
    abacus.castShadow = true;
    abacus.receiveShadow = true;
    abacus.userData = {
      type: options.columnOrder === "corinthian" ? "square Corinthian column abacus" : "square Tuscan column abacus",
      count: columnFaces.length,
      construction: options.columnOrder === "corinthian" ? "square travertine abacus above the acanthus-enriched Corinthian capital" : "shallow square travertine bearing slab over the smooth flared echinus, repeated on both exposed faces of the intermediate circulation arcade"
    };
    group.add(abacus);
  } else {
    makeColumnInstances(
      columnLabel + " | engaged column abaci",
      new THREE.CylinderGeometry(1.08, 1.00, 0.14, 48, 1, false),
      STORY_TOP - 0.31
    );
  }

  // The exterior ground order uses a restrained Tuscan/Doric capital:
  // retain the flared stone neck and plain abacus above, but omit the inner
  // wall's Composite acanthus leaves and corner volutes.
  if (options.columnOrder !== "doric" && options.columnOrder !== "ionic") {
    // Corinthian/Composite capital enrichment: two tiers of pointed
    // acanthus leaves with small corner volutes beneath the square abacus.
    // The relief is repeated on both exposed faces of every engaged column.
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(-0.19, 0.20, -0.14, 0.47);
    leafShape.quadraticCurveTo(-0.10, 0.62, 0, 0.72);
    leafShape.quadraticCurveTo(0.10, 0.62, 0.14, 0.47);
    leafShape.quadraticCurveTo(0.19, 0.20, 0, 0);
    const leafGeometry = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      curveSegments: 8
    });
    leafGeometry.translate(0, 0, -0.0375);
    const leafInstances = new THREE.InstancedMesh(
      leafGeometry,
      columnMaterial,
      columnFaces.length * 10
    );
    leafInstances.name = columnLabel + " | paired tiers of carved acanthus capital leaves";
    let leafSlot = 0;
    for (const { frame, side } of columnFaces) {
      const faceNormal = frame.normal.clone().multiplyScalar(side);
      const faceTangent = frame.tangent.clone().multiplyScalar(side);
      const faceBasis = new THREE.Matrix4().makeBasis(
        faceTangent,
        new THREE.Vector3(0, 1, 0),
        faceNormal
      );
      const faceQuaternion = new THREE.Quaternion().setFromRotationMatrix(faceBasis);
      for (let tier = 0; tier < 2; tier++) {
        for (let leaf = 0; leaf < 5; leaf++) {
          const x = (leaf - 2) * 0.34 + (tier === 1 ? 0.17 : 0);
          const angle = (leaf - 2) * 0.10;
          dummy.position.copy(frame.point)
            .addScaledVector(frame.normal, side * (columnDepth + columnRadius + 0.045))
            .addScaledVector(faceTangent, x);
          dummy.position.y = STORY_TOP - 0.96 + tier * 0.34;
          dummy.rotation.set(0, 0, angle);
          dummy.quaternion.copy(faceQuaternion).multiply(
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle)
          );
          dummy.scale.set(1, tier === 0 ? 0.92 : 0.82, 1);
          dummy.updateMatrix();
          leafInstances.setMatrixAt(leafSlot++, dummy.matrix);
        }
      }
    }
    leafInstances.count = leafSlot;
    leafInstances.instanceMatrix.needsUpdate = true;
    leafInstances.castShadow = true;
    leafInstances.receiveShadow = true;
    group.add(leafInstances);
  
    // Paired spiral volutes sit at the outer corners of each capital, above
    // the foliage, as a clear Composite-order silhouette from oblique views.
    const voluteGeometry = new THREE.TorusGeometry(0.22, 0.075, 10, 24);
    const volutes = new THREE.InstancedMesh(
      voluteGeometry,
      columnMaterial,
      columnFaces.length * 2
    );
    volutes.name = columnLabel + " | paired capital corner volutes";
    let voluteSlot = 0;
    for (const { frame, side } of columnFaces) {
      const faceNormal = frame.normal.clone().multiplyScalar(side);
      const faceTangent = frame.tangent.clone().multiplyScalar(side);
      const basis = new THREE.Matrix4().makeBasis(
        faceTangent,
        new THREE.Vector3(0, 1, 0),
        faceNormal
      );
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis);
      for (const corner of [-1, 1]) {
        dummy.position.copy(frame.point)
          .addScaledVector(frame.normal, side * (columnDepth + columnRadius + 0.09))
          .addScaledVector(faceTangent, corner * 0.49);
        dummy.position.y = STORY_TOP - 0.39;
        dummy.quaternion.copy(quaternion);
        dummy.scale.set(1, 1, 0.65);
        dummy.updateMatrix();
        volutes.setMatrixAt(voluteSlot++, dummy.matrix);
      }
    }
    volutes.instanceMatrix.needsUpdate = true;
    volutes.castShadow = true;
    volutes.receiveShadow = true;
    group.add(volutes);
  
    }

  if (options.columnOrder === "ionic") {
    // Paired spiral volutes distinguish the upper Ionic order from the
    // smooth Tuscan ground tier and from the richer Composite inner order.
    // Their planes face outward and their axes remain centred on each engaged
    // shaft, so the capitals read correctly in elevation and oblique views.
    const voluteGeometry = new THREE.TorusGeometry(0.30, 0.085, 12, 32);
    const volutes = new THREE.InstancedMesh(
      voluteGeometry,
      columnMaterial,
      columnFaces.length * 2
    );
    volutes.name = columnLabel + " | paired Ionic capital volutes";
    let slot = 0;
    for (const { frame, side } of columnFaces) {
      const faceNormal = frame.normal.clone().multiplyScalar(side);
      const faceTangent = frame.tangent.clone().multiplyScalar(side);
      const basis = new THREE.Matrix4().makeBasis(
        faceTangent,
        new THREE.Vector3(0, 1, 0),
        faceNormal
      );
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis);
      for (const corner of [-1, 1]) {
        dummy.position.copy(frame.point)
          .addScaledVector(frame.normal, side * (columnDepth + columnRadius + 0.10))
          .addScaledVector(faceTangent, corner * 0.52);
        dummy.position.y = STORY_TOP - 0.40;
        dummy.quaternion.copy(quaternion);
        dummy.scale.set(1, 1, 0.72);
        dummy.updateMatrix();
        volutes.setMatrixAt(slot++, dummy.matrix);
      }
    }
    volutes.instanceMatrix.needsUpdate = true;
    volutes.castShadow = true;
    volutes.receiveShadow = true;
    volutes.userData = {
      type: "paired Ionic capital volutes",
      count: columnFaces.length * 2,
      construction: "two outward-facing spiral scrolls flank each Ionic capital beneath its square abacus"
    };
    group.add(volutes);

    // A restrained torus-and-plinth base gives the Ionic shafts a proper
    // Attic-style footing instead of the plain Tuscan cylinder used below.
    const baseRingGeometry = new THREE.TorusGeometry(0.82, 0.075, 10, 40);
    baseRingGeometry.rotateX(Math.PI / 2);
    const baseRings = new THREE.InstancedMesh(
      baseRingGeometry,
      columnMaterial,
      columnFaces.length * 2
    );
    baseRings.name = columnLabel + " | Attic base moulding rings";
    let baseSlot = 0;
    for (const { frame, side } of columnFaces) {
      for (const offset of [0.10, 0.31]) {
        dummy.position.copy(frame.point)
          .addScaledVector(frame.normal, side * columnDepth);
        dummy.position.y = columnBottomY + offset;
        dummy.quaternion.identity();
        dummy.updateMatrix();
        baseRings.setMatrixAt(baseSlot++, dummy.matrix);
      }
    }
    baseRings.instanceMatrix.needsUpdate = true;
    baseRings.castShadow = true;
    baseRings.receiveShadow = true;
    baseRings.userData = {
      type: "Attic-style Ionic column base moulding",
      count: baseSlot,
      construction: "paired torus mouldings seated on the upper-storey pier bearing"
    };
    group.add(baseRings);
  }

  // The inner wall retains its engaged-column cornice. The monumental
  // exterior receives one continuous bay-spanning entablature from the
  // upper bearing course instead of isolated cornice blocks on each pier.
  if (options.columnOrder !== "doric") {
    // One continuous profiled stone cornice replaces the former stack of
    // rectangular blocks. Its section is drawn in radial-depth/elevation and
    // extruded across the pier width, giving a real ovolo, fascia, corona and
    // crowning cyma silhouette. Each face gets its own mirrored radial basis.
    const corniceWidth = 2.22;
    const corniceProfile = new THREE.Shape();
    corniceProfile.moveTo(-0.88, 0.00);
    corniceProfile.lineTo(0.88, 0.00);
    corniceProfile.lineTo(0.96, 0.10);
    corniceProfile.lineTo(0.96, 0.20);
    corniceProfile.lineTo(0.86, 0.27);
    corniceProfile.lineTo(0.80, 0.34);
    corniceProfile.lineTo(0.80, 0.43);
    corniceProfile.lineTo(0.94, 0.49);
    corniceProfile.lineTo(0.94, 0.59);
    corniceProfile.lineTo(0.82, 0.66);
    corniceProfile.lineTo(0.76, 0.75);
    corniceProfile.lineTo(0.90, 0.82);
    corniceProfile.lineTo(0.90, 0.91);
    corniceProfile.lineTo(0.76, 0.98);
    corniceProfile.lineTo(-0.76, 0.98);
    corniceProfile.closePath();
    const corniceGeometry = new THREE.ExtrudeGeometry(corniceProfile, {
      depth: corniceWidth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      curveSegments: 8
    });
    // Centre the extrusion over the column/pier axis.
    corniceGeometry.translate(0, 0, -corniceWidth / 2);
    const cornice = new THREE.InstancedMesh(
      corniceGeometry,
      columnMaterial,
      columnFaces.length
    );
    cornice.name = "Inner wall | continuous moulded Roman cornice with ovolo fascia corona and cyma";
    columnFaces.forEach(({ frame, side }, slot) => {
      const faceNormal = frame.normal.clone().multiplyScalar(side);
      const faceTangent = frame.tangent.clone().multiplyScalar(side);
      // Local X is the outward radial direction, Y is vertical, and Z follows
      // the local tangent. This mirrors the profile correctly on both faces.
      const faceBasis = new THREE.Matrix4().makeBasis(
        faceNormal,
        new THREE.Vector3(0, 1, 0),
        faceTangent
      );
      dummy.position.copy(frame.point)
        .addScaledVector(frame.normal, side * columnDepth);
      dummy.position.y = STORY_TOP - 0.24;
      dummy.quaternion.setFromRotationMatrix(faceBasis);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cornice.setMatrixAt(slot, dummy.matrix);
    });
    cornice.instanceMatrix.needsUpdate = true;
    cornice.castShadow = true;
    cornice.receiveShadow = true;
    cornice.userData = {
      type: "extruded profiled Roman stone cornice",
      construction: "single continuous moulded section centred on the engaged pillar axis, with lower ovolo, recessed fascia, projecting corona and upper cyma; mirrored to the outward normal of each inner-wall face",
      width: corniceWidth,
      radialCentre: 0,
      profileHeight: 0.98
    };
    group.add(cornice);
    }

}

function addBrickArchRing(group, material, keystoneMaterial, rx, ry, angle, openingWidth, springY, rise, label, followEllipse = false) {
  // Keep the 18 wedge-shaped voussoirs and their mortar gaps as separate
  // geometry islands, but submit each material as one mesh per arch ring.
  // This preserves every block's shape and placement while avoiding 18 draw
  // calls (and 18 scene objects) for each individual opening.
  const half = openingWidth / 2;
  const band = ARCH_RING_BAND;
  const segments = 18;
  const angularGap = 0.012;
  const frame = ellipseFrame(rx, ry, angle);
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const buckets = new Map();

  let placementMatrix = null;
  if (!followEllipse) {
    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
    );
    const rotation = new THREE.Quaternion().setFromRotationMatrix(basis);
    const position = frame.point.clone()
      .addScaledVector(frame.normal, WALL_DEPTH / 2 + 0.025);
    position.y = PANEL_BOTTOM;
    placementMatrix = new THREE.Matrix4().compose(
      position, rotation, new THREE.Vector3(1, 1, 1)
    );
  }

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
      depth: WALL_DEPTH + 0.12,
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
      geometry.translate(0, PANEL_BOTTOM, 0);
    } else {
      geometry.computeVertexNormals();
      geometry.applyMatrix4(placementMatrix);
    }

    // A centered pair of pale travertine crown voussoirs marks the arch crown,
    // while the surrounding ring remains individual Roman brick voussoirs.
    const firstCrownIndex = segments / 2 - 1;
    const voussoirMaterial = i === firstCrownIndex || i === firstCrownIndex + 1
      ? keystoneMaterial : material;
    let bucket = buckets.get(voussoirMaterial);
    if (!bucket) {
      bucket = { material: voussoirMaterial, geometries: [], segmentLabels: [], segmentNumbers: [] };
      buckets.set(voussoirMaterial, bucket);
    }
    bucket.geometries.push(geometry);
    bucket.segmentLabels.push(label + ` | brick voussoir ${i + 1}`);
    bucket.segmentNumbers.push(i + 1);
  }

  for (const bucket of buckets.values()) {
    let merged = null;
    try {
      merged = bucket.geometries.length > 1
        ? mergeGeometries(bucket.geometries, false)
        : bucket.geometries[0];
    } catch (error) {
      console.warn("Arch voussoir batch skipped; preserving individual blocks:", error);
    }

    if (!merged) {
      // A geometry-attribute mismatch must never remove architectural blocks.
      // Fall back to the original individual-mesh representation.
      bucket.geometries.forEach((geometry, index) => {
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const voussoir = new THREE.Mesh(geometry, bucket.material);
        voussoir.name = bucket.segmentLabels[index];
        voussoir.castShadow = true;
        voussoir.receiveShadow = true;
        voussoir.userData = {
          type: "radial brick arch voussoir",
          construction: "individual wedge-shaped Roman brick block in full-depth load-bearing archivolt spanning the inner receiving wall",
          segment: bucket.segmentNumbers[index],
          segmentCount: segments
        };
        group.add(voussoir);
      });
      continue;
    }

    if (merged !== bucket.geometries[0]) {
      for (const geometry of bucket.geometries) geometry.dispose();
    }
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const voussoirBatch = new THREE.Mesh(merged, bucket.material);
    voussoirBatch.name = label + ` | radial brick archivolt | ${bucket.segmentLabels.length} voussoirs`;
    voussoirBatch.castShadow = true;
    voussoirBatch.receiveShadow = true;
    voussoirBatch.userData = {
      type: "radial brick arch voussoir",
      construction: "individually shaped wedge voussoirs merged as disconnected geometry islands; original mortar gaps and pale crown stones retained",
      segmentCount: bucket.segmentLabels.length,
      segmentLabels: bucket.segmentLabels,
      segments: bucket.segmentNumbers,
      staticBatch: true
    };
    group.add(voussoirBatch);
  }
}
const TRAVERTINE_IMPOST_COURSES = [
  { name: "lower bearing", width: 1.00, height: 0.18, yOffset: -0.37 },
  { name: "projecting springer", width: 1.14, height: 0.20, yOffset: -0.18 },
  { name: "upper transition", width: 1.04, height: 0.16, yOffset: -0.01 }
];

function addTravertineImposts(group, material, rx, ry, angle, openingWidth, springY, label, springerReveal = 0.06) {
  // Collect all springer blocks for this wall group into three static
  // InstancedMeshes (one per course), rather than creating three draw calls
  // for every individual doorway.
  let materialBatches = TRAVERTINE_IMPOST_BATCHES.get(group);
  if (!materialBatches) {
    materialBatches = new Map();
    TRAVERTINE_IMPOST_BATCHES.set(group, materialBatches);
  }
  let courseBatches = materialBatches.get(material.uuid);
  if (!courseBatches) {
    courseBatches = new Map();
    for (const course of TRAVERTINE_IMPOST_COURSES) {
      const imposts = new THREE.InstancedMesh(
        getSharedBoxGeometry(course.width, course.height, WALL_DEPTH + 0.12),
        material,
        WALL_REGISTER.bays * 2
      );
      imposts.name = "Paired stepped travertine arch springers | " + course.name + " | batched";
      imposts.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      imposts.castShadow = true;
      imposts.receiveShadow = true;
      imposts.userData = {
        type: "paired stepped travertine arch springers",
        course: course.name,
        count: 0,
        instanceLabels: [],
        construction: "paired full-depth dressed-stone bearing blocks, independently transformed to the curved wall at each arch springing"
      };
      group.add(imposts);
      courseBatches.set(course.name, { mesh: imposts, count: 0, instanceLabels: [] });
    }
    materialBatches.set(material.uuid, courseBatches);
  }

  const half = openingWidth / 2;
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const dummy = new THREE.Object3D();
  for (const course of TRAVERTINE_IMPOST_COURSES) {
    const batch = courseBatches.get(course.name);
    for (const side of [-1, 1]) {
      if (batch.count >= batch.mesh.instanceMatrix.count) {
        throw new Error("Travertine impost instance capacity exceeded for " + course.name);
      }
      const tangentOffset = side * (half + course.width / 2 + springerReveal);
      const blockAngle = angle + tangentOffset / tangentRadius;
      const blockFrame = ellipseFrame(rx, ry, blockAngle);
      const basis = new THREE.Matrix4().makeBasis(
        blockFrame.tangent, new THREE.Vector3(0, 1, 0), blockFrame.inward
      );
      dummy.position.copy(blockFrame.point)
        .addScaledVector(blockFrame.normal, 0.055);
      dummy.position.y = PANEL_BOTTOM + springY + course.yOffset;
      dummy.quaternion.setFromRotationMatrix(basis);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      batch.mesh.setMatrixAt(batch.count, dummy.matrix);
      batch.instanceLabels.push(label + (side < 0 ? " | left " : " | right ")
        + "travertine impost | " + course.name);
      batch.count++;
    }
  }
}

function finalizeTravertineImpostBatches(group) {
  const materialBatches = TRAVERTINE_IMPOST_BATCHES.get(group);
  if (!materialBatches) return;
  for (const courseBatches of materialBatches.values()) {
    for (const batch of courseBatches.values()) {
      batch.mesh.count = batch.count;
      batch.mesh.instanceMatrix.needsUpdate = true;
      batch.mesh.userData.count = batch.count;
      batch.mesh.userData.instanceLabels = batch.instanceLabels;
      batch.mesh.computeBoundingSphere();
    }
  }
  TRAVERTINE_IMPOST_BATCHES.delete(group);
}

function buildUpperStringcourse(
  group,
  material,
  rx,
  ry,
  height = CROWN_COURSE_HEIGHT,
  onTop = false,
  storeyLabel = "first-storey",
  survivingArc = null,
  profiledOuterFace = false,
  profiledBothFaces = false,
  continuousBearingCourse = false,
  bearingCourseArc = null,
  bearingCourseExcludedArc = null,
  corniceProjectionReduction = 0,
  bearingCourseProjectionReduction = 0
) {
  // The wall crown is a full-depth bearing course. Use one continuous
  // extruded annular strip for the outer/middle arcades so the upper surface
  // has no 80-bay box seams, overlaps or patchwork gaps.
  const corniceFrames = [];
  if (continuousBearingCourse) {
    // bearingCourseArc is supplied in radians for the outer arcade extension.
    // The legacy survivingArc used by the inner wall is expressed in degrees.
    const courseArc = bearingCourseArc ?? (survivingArc
      ? survivingArc.map(angle => THREE.MathUtils.degToRad(angle))
      : null);
    const halfDepth = (WALL_DEPTH + 0.18) / 2;
    const segments = Math.max(320, Math.ceil(WALL_REGISTER.bays * 8 *
      (courseArc ? (courseArc[1] - courseArc[0]) / (Math.PI * 2) : 1)));
    const start = courseArc?.[0] ?? 0;
    const end = courseArc?.[1] ?? Math.PI * 2;
    const pointAt = (angle, offset) => {
      const frame = ellipseFrame(rx, ry, angle);
      return [frame.point.x + frame.normal.x * offset,
        frame.point.z + frame.normal.z * offset];
    };
    const intervals = bearingCourseExcludedArc
      ? [
          [start, Math.max(start, bearingCourseExcludedArc[0])],
          [Math.min(end, bearingCourseExcludedArc[1]), end]
        ].filter(([a, b]) => b - a > 1e-5)
      : [[start, end]];
    const courseGeometries = intervals.map(([arcStart, arcEnd]) => {
      const shape = new THREE.Shape();
      const intervalSegments = Math.max(16, Math.ceil(segments * (arcEnd - arcStart) / (end - start)));
      for (let i = 0; i <= intervalSegments; i++) {
        const angle = arcStart + (arcEnd - arcStart) * i / intervalSegments;
        const [x, z] = pointAt(angle, halfDepth - bearingCourseProjectionReduction);
        if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z);
      }
      for (let i = intervalSegments; i >= 0; i--) {
        const angle = arcStart + (arcEnd - arcStart) * i / intervalSegments;
        const [x, z] = pointAt(angle, -halfDepth - bearingCourseProjectionReduction);
        shape.lineTo(x, z);
      }
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: false,
        curveSegments: 8,
        steps: 1
      });
      // Shape coordinates are X/Z; extrusion depth becomes vertical and runs
      // down from the exact upper bearing datum. Each surviving arc is a
      // separate closed solid, so the excluded southern bay cannot be filled
      // by a triangulated hole or a continuous moulding.
      geometry.rotateX(Math.PI / 2);
      return geometry;
    });
    const bearingMaterial = material.clone();
    bearingMaterial.map = null;
    bearingMaterial.bumpMap = null;
    bearingMaterial.bumpScale = 0;
    bearingMaterial.needsUpdate = true;
    courseGeometries.forEach((geometry, index) => {
      const course = new THREE.Mesh(geometry, bearingMaterial);
      course.position.y = PANEL_BOTTOM + STOREY_HEIGHT;
      course.name = `Wall | ${storeyLabel} continuous travertine crown bearing course | surviving segment ${index + 1}`;
      course.castShadow = false;
      course.receiveShadow = false;
      course.userData = {
        type: "continuous annular travertine crown bearing course",
        height,
        radialDepth: WALL_DEPTH + 0.18,
        survivingArcRadians: intervals[index],
        construction: "separate closed extruded bearing segment; southern empty-bay interval omitted entirely"
      };
      group.add(course);
    });
    if (profiledOuterFace || profiledBothFaces) {
      for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
        const angle = bay * BAY_ANGLE;
        if (survivingArc && !isWithinSurvivingArc(angle, survivingArc)) continue;
        const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
        corniceFrames.push({
          frame: ellipseFrame(rx, ry, angle),
          span: tangentRadius * BAY_ANGLE + 0.12
        });
      }
    }
  } else {
    for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
      const angle = bay * BAY_ANGLE;
      if (survivingArc && !isWithinSurvivingArc(angle, survivingArc)) continue;
      const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
      const span = tangentRadius * BAY_ANGLE + 0.12;
      const frame = ellipseFrame(rx, ry, angle);
      const course = new THREE.Mesh(
        new THREE.BoxGeometry(span, height, WALL_DEPTH + 0.18),
        material
      );
      const basis = new THREE.Matrix4().makeBasis(
        frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
      );
      course.quaternion.setFromRotationMatrix(basis);
      course.position.copy(frame.point);
      course.position.y = PANEL_BOTTOM + STOREY_HEIGHT + (onTop ? height / 2 : -height / 2);
      course.name = `Inner wall | ${storeyLabel} travertine crown course | bay ${bay + 1}`;
      course.castShadow = true;
      course.receiveShadow = true;
      course.userData = {
        type: "segmented travertine crown course",
        height,
        construction: "overlapping tangent bearing blocks over the arcade"
      };
      group.add(course);
      if (profiledOuterFace || profiledBothFaces) corniceFrames.push({ frame, span });
    }
  }

  if ((profiledOuterFace || profiledBothFaces) && corniceFrames.length) {
    // Build each exposed entablature as one continuous swept solid, rather
    // than instancing one short moulding per bay. The profile is sampled along
    // the exact elliptical wall path, so there are no butt joints or gaps
    // between the 80 structural bays.
    // A deliberately legible three-part Roman cornice: deep lower bed,
    // broad projecting fascia and a pronounced corona/drip edge. The old
    // shallow stepped strip read as several thin lines at elevation; this
    // profile gives the arcade a substantial architectural crown without
    // turning the arches below into flat spans.
    const profile = [
      [-0.92, 0.00], [0.92, 0.00],
      [1.00, 0.10], [1.00, 0.23],
      [0.88, 0.31], [0.86, 0.43],
      [1.02, 0.50], [1.02, 0.88],
      [1.16, 0.98], [1.20, 1.10],
      [1.20, 1.22], [1.08, 1.30],
      [-1.08, 1.30], [-1.08, 1.18],
      [-0.96, 1.08], [-0.96, 0.98],
      [-0.86, 0.88], [-0.86, 0.50],
      [-0.78, 0.43], [-0.78, 0.31],
      [-0.92, 0.23]
    ].map(([x, y]) => new THREE.Vector2(x - corniceProjectionReduction, y));
    const faceSides = profiledBothFaces ? [-1, 1] : [1];
    // End the moulded cornice at the same tangent planes as the actual
    // terminal wall panels. Using the nominal surviving-arc angles here
    // leaves a short projecting shelf beyond the broken Storey 2/3 ends.
    // bearingCourseArc is already expressed in radians and is shared with
    // the full-depth crown course; retain the legacy degree arc elsewhere.
    const profileArc = bearingCourseArc ?? [
      THREE.MathUtils.degToRad(survivingArc?.[0] ?? 0),
      THREE.MathUtils.degToRad(survivingArc?.[1] ?? 360)
    ];
    const startAngle = profileArc[0];
    const endAngle = profileArc[1];
    const arcDegrees = Math.abs(endAngle - startAngle) * 180 / Math.PI;
    // Four samples per structural bay keep the elliptical sweep smooth
    // while avoiding an unnecessarily dense shadow/render mesh.
    const pathSegments = Math.max(160, Math.ceil(WALL_REGISTER.bays * 4 * arcDegrees / 360));
    const capTriangles = THREE.ShapeUtils.triangulateShape(profile, []);
    const profileCount = profile.length;
    const topY = PANEL_BOTTOM + STOREY_HEIGHT;
    const mouldingBaseY = topY - 1.30;

    const excluded = bearingCourseExcludedArc
      ? [bearingCourseExcludedArc[0], bearingCourseExcludedArc[1]]
      : null;
    const sweepIntervals = excluded
      ? [[startAngle, Math.max(startAngle, excluded[0])], [Math.min(endAngle, excluded[1]), endAngle]]
          .filter(([a, b]) => b - a > 1e-5)
      : [[startAngle, endAngle]];

    for (const side of faceSides) {
      for (const [sweepStart, sweepEnd] of sweepIntervals) {
        const intervalSegments = Math.max(2, Math.ceil(pathSegments * (sweepEnd - sweepStart) / (endAngle - startAngle)));
        const positions = [];
        const indices = [];
        for (let pathIndex = 0; pathIndex <= intervalSegments; pathIndex++) {
          const angle = THREE.MathUtils.lerp(sweepStart, sweepEnd, pathIndex / intervalSegments);
          const frame = ellipseFrame(rx, ry, angle);
          for (const point of profile) {
            const radialOffset = side * (WALL_DEPTH / 2 + point.x);
            positions.push(
              frame.point.x + frame.normal.x * radialOffset,
              mouldingBaseY + point.y,
              frame.point.z + frame.normal.z * radialOffset
            );
          }
        }
        for (let pathIndex = 0; pathIndex < intervalSegments; pathIndex++) {
          const row = pathIndex * profileCount;
          const nextRow = (pathIndex + 1) * profileCount;
          for (let profileIndex = 0; profileIndex < profileCount; profileIndex++) {
            const nextProfile = (profileIndex + 1) % profileCount;
            const a = row + profileIndex, b = nextRow + profileIndex;
            const c = nextRow + nextProfile, d = row + nextProfile;
            indices.push(a, b, d, b, c, d);
          }
        }
        const lastRow = intervalSegments * profileCount;
        for (const triangle of capTriangles) {
          indices.push(triangle[2], triangle[1], triangle[0]);
          indices.push(lastRow + triangle[0], lastRow + triangle[1], lastRow + triangle[2]);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const faceMaterial = material.clone();
        faceMaterial.map = null;
        faceMaterial.bumpMap = null;
        faceMaterial.bumpScale = 0;
        faceMaterial.side = THREE.DoubleSide;
        faceMaterial.needsUpdate = true;
        const entablature = new THREE.Mesh(geometry, faceMaterial);
        entablature.name = profiledBothFaces
          ? `Middle wall | continuous swept travertine entablature | face ${side < 0 ? "inner" : "outer"}`
          : "Outer wall | continuous swept travertine entablature";
        entablature.castShadow = false;
        entablature.receiveShadow = true;
        entablature.userData = {
          type: "continuous swept moulded travertine entablature",
          construction: "swept elliptical moulding split around the explicitly excluded southern bay; each remaining arc has closed end faces",
          profileHeight: 1.30,
          pathSegments: intervalSegments,
          profileVertices: profileCount,
          faceSide: side,
          survivingArcDegrees: [THREE.MathUtils.radToDeg(sweepStart), THREE.MathUtils.radToDeg(sweepEnd)]
        };
        group.add(entablature);
      }
    }
  }
}

function addAshlarFaceJoints(group, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse, material, panelTopY = STORY_TOP) {
  // Fine, recessed mortar joints divide the otherwise monolithic wall panels
  // into large Roman ashlar blocks. The joints are generated on both faces
  // and follow the same ellipse as wide cardinal portals.
  const panelHeight = panelTopY - PANEL_BOTTOM;
  const half = openingWidth / 2;
  // Keep face joints inside the panel-to-pier reveal. The structural panels
  // overlap their neighbouring pier axes slightly to close curved-wall seams;
  // the decorative mortar overlays must not share that overlap.
  const jointHalfSpan = Math.max(0, span / 2 - 0.16);
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  const courses = 9;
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
      const seam = 0.038;
      strip(-jointHalfSpan, -openingHalf, y-seam/2, y+seam/2, side, "bed course " + course + " left");
      strip(openingHalf, jointHalfSpan, y-seam/2, y+seam/2, side, "bed course " + course + " right");
    }

    // Staggered vertical joints create long rectangular ashlar blocks.
    // Each joint begins above the portal intrados at its own x coordinate.
    for (let course = 0; course < courses; course++) {
      const y0 = course * courseHeight + 0.035;
      const y1 = (course + 1) * courseHeight - 0.035;
      const offset = course % 2 ? 0.85 : 0;
      for (let x = -jointHalfSpan + 0.78 + offset; x < jointHalfSpan - 0.25; x += 1.7) {
        const ax = Math.abs(x);
        let openingTop = 0;
        if (ax < half) {
          const ratio = ax / half;
          openingTop = springY + rise * Math.sqrt(Math.max(0, 1 - ratio * ratio));
        }
        const start = Math.max(y0, openingTop + 0.045);
        strip(x-0.020, x+0.020, start, y1, side, "staggered vertical joint " + course + " " + x.toFixed(2));
      }
    }
  }
}

function getAshlarMortarMaterial(group, sourceMaterial) {
  let groupCache = ASHLAR_MORTAR_MATERIAL_CACHE.get(group);
  if (!groupCache) {
    groupCache = new Map();
    ASHLAR_MORTAR_MATERIAL_CACHE.set(group, groupCache);
  }
  const signature = [
    sourceMaterial.type,
    sourceMaterial.map?.uuid,
    sourceMaterial.bumpMap?.uuid,
    sourceMaterial.normalMap?.uuid,
    sourceMaterial.roughnessMap?.uuid,
    sourceMaterial.metalnessMap?.uuid,
    sourceMaterial.aoMap?.uuid,
    sourceMaterial.alphaMap?.uuid,
    sourceMaterial.roughness,
    sourceMaterial.metalness,
    sourceMaterial.side
  ].join("|");
  let mortar = groupCache.get(signature);
  if (!mortar) {
    mortar = sourceMaterial.clone();
    if (mortar.color) mortar.color.set(0x756d61);
    mortar.roughness = 1;
    mortar.side = THREE.DoubleSide;
    mortar.transparent = true;
    mortar.opacity = 0.58;
    mortar.depthWrite = false;
    mortar.polygonOffset = true;
    mortar.polygonOffsetFactor = -1;
    mortar.polygonOffsetUnits = -1;
    groupCache.set(signature, mortar);
  }
  return mortar;
}

function makeOpenArchPanel(group, material, brickMaterial, impostMaterial, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse = false, panelTopY = STORY_TOP, springerReveal = 0.06) {
  const panelBottom = PANEL_BOTTOM;
  const panelTop = panelTopY;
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
  const mortar = getAshlarMortarMaterial(group, material);
  addAshlarFaceJoints(group, rx, ry, angle, span, openingWidth, springY, rise, label, followEllipse, mortar, panelTop);
  addBrickArchRing(group, brickMaterial, impostMaterial, rx, ry, angle, openingWidth, springY, rise, label, followEllipse);
  addTravertineImposts(group, impostMaterial, rx, ry, angle, openingWidth, springY, label, springerReveal);
  return panel;
}

function makeSolidStandardPanel(group, material, rx, ry, angle, span, openingWidth, label) {
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, 0);
  shape.lineTo(-span / 2, STORY_TOP - PANEL_BOTTOM);
  shape.lineTo(span / 2, STORY_TOP - PANEL_BOTTOM);
  shape.lineTo(span / 2, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH,
    bevelEnabled: false,
    steps: 1
  });
  geometry.computeVertexNormals();
  const panel = new THREE.Mesh(geometry, material);
  panel.name = label;
  orientOnEllipse(panel, ellipseFrame(rx, ry, angle), WALL_DEPTH);
  panel.position.y = PANEL_BOTTOM;
  panel.castShadow = true;
  panel.receiveShadow = true;
  panel.userData = {
    type: "first-storey open arcade panel",
    openingWidth,
    baseY: PANEL_BOTTOM,
    topY: STORY_TOP,
    openingFilledWithMasonry: true
  };
  group.add(panel);
  return panel;
}

function buildFirstStoreyArches(group, materials, rx, ry, options = {}) {
  const useStandardArchesAtEntrances = options.useStandardArchesAtEntrances === true;
  const archivoltMaterial = options.archivoltMaterial ?? materials.brick;
  const standardOpeningRatio = options.standardOpeningRatio ?? 0.74;
  const bayTufaCache = new Map();
  const getBayTufa = tone => {
    const key = Number(tone.toFixed(3));
    let tinted = bayTufaCache.get(key);
    if (!tinted) {
      tinted = materials.tufa.clone();
      tinted.color.multiplyScalar(key);
      bayTufaCache.set(key, tinted);
    }
    return tinted;
  };
  // The shared doorway register keeps cardinal portals centred on the same
  // integer-bay axes used by the intermediate arcade and outer façade. The
  // jamb piers sit on the half-bay axes between adjacent openings.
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
    if (!useStandardArchesAtEntrances && entranceBaySet.has(bay)) continue;
    const angle = bay * BAY_ANGLE;
    if (options.survivingArc && !isWithinSurvivingArc(angle, options.survivingArc)) continue;
    // A removed radial-vault bay must not retain a matching middle-wall arch.
    // The exclusion is opt-in so every other wall/storey keeps its register.
    const isExcludedArch = options.excludedStandardArchAxes?.some(axis =>
      Math.abs(THREE.MathUtils.euclideanModulo(angle - axis + Math.PI, Math.PI * 2) - Math.PI) < 1e-6
    );
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    // A small positive overlap closes seams caused by tangent-oriented
    // panels following an ellipse rather than a perfect circle.
    const terminalBay = bay === options.terminalBayIndex;
    const terminalSpanExtra = terminalBay && Number.isFinite(options.terminalBaySpanExtra)
      ? options.terminalBaySpanExtra
      : 0.10;
    const span = tangentRadius * BAY_ANGLE + terminalSpanExtra;
    const openingWidth = span * standardOpeningRatio + ARCH_OPENING_EXPANSION * 2;
    const bayTone = 0.965 + ((bay * 7 + 2) % 9) * 0.009;
    const bayTufa = getBayTufa(bayTone);
    if (isExcludedArch && options.fillExcludedStandardArchWithMasonry === true) {
      makeSolidStandardPanel(
        group, bayTufa, rx, ry, angle, span, openingWidth,
        `Inner wall base | first storey | solid masonry infill | bay ${bay + 1}`
      );
      continue;
    }
    if (isExcludedArch) continue;
    makeOpenArchPanel(
      group, bayTufa, archivoltMaterial, materials.pale, rx, ry, angle, span, openingWidth,
      STANDARD_SPRING, STANDARD_RISE + ARCH_OPENING_EXPANSION,
      `Inner wall base | first storey | standard open arch | bay ${bay + 1}`,
      false,
      options.continuousBearingCourse === true ? STORY_TOP - CROWN_COURSE_HEIGHT : STORY_TOP,
      options.springerReveal ?? 0.06
    );
  }

  if (!useStandardArchesAtEntrances) for (const entrance of entranceSpecs) {
    const angle = entrance.axis;
    if (options.survivingArc && !isWithinSurvivingArc(angle, options.survivingArc)) continue;
    // Derive the opening from the same profile consumed by the connecting
    // vault. This keeps both wall faces and the vault bearings on one curve.
    const entranceProfile = typeof options.cardinalEntranceProfile === "function"
      ? options.cardinalEntranceProfile(rx, ry, angle, options)
      : options.cardinalEntranceProfile
        ?? getFirstStoreyCardinalEntranceArchProfile(rx, ry, angle, options);
    const { span, openingWidth } = entranceProfile;
    const entranceArchRise = entranceProfile.rise;
    const entranceTufa = getBayTufa(0.985 + entrance.index * 0.012);
    makeOpenArchPanel(
      group, entranceTufa, archivoltMaterial, materials.pale, rx, ry, angle, span, openingWidth,
      ENTRANCE_SPRING, entranceArchRise,
      `Inner wall base | first storey | enlarged cardinal entrance arch ${entrance.index + 1}`,
      true,
      options.continuousBearingCourse === true ? STORY_TOP - CROWN_COURSE_HEIGHT : STORY_TOP,
      options.springerReveal ?? 0.06
    );
  }

  if (options.suppressUpperStringcourse !== true) {
    buildUpperStringcourse(
      group,
      options.upperCourseMaterial ?? materials.pale,
      rx,
      ry,
      options.upperCourseHeight ?? CROWN_COURSE_HEIGHT,
      options.upperCourseOnTop === true,
      options.storeyLabel ?? "first-storey",
      options.upperCourseArc ?? options.survivingArc ?? null,
      options.profiledOuterFace === true,
      options.profiledBothFaces === true,
      options.continuousBearingCourse === true,
      options.bearingCourseArc ?? null,
      options.bearingCourseExcludedArc ?? null,
      options.corniceProjectionReduction ?? 0,
      options.bearingCourseProjectionReduction ?? 0
    );
  }
  finalizeTravertineImpostBatches(group);
}



const ATTIC_HEIGHT = 12;
const SECOND_STOREY_TOP_COURSE_EXTRA_HEIGHT = 0.8;
const SECOND_STOREY_COMBINED_PADDING_HEIGHT = SECOND_STOREY_PADDING_HEIGHT + SECOND_STOREY_TOP_COURSE_EXTRA_HEIGHT;
const ATTIC_WALL_BOTTOM = PANEL_BOTTOM + STOREY_HEIGHT * 2 + SECOND_STOREY_COMBINED_PADDING_HEIGHT;
const ATTIC_LEVEL_SPLIT = ATTIC_WALL_BOTTOM + ATTIC_HEIGHT * 0.52;
const ATTIC_BODY_BOTTOM = ATTIC_WALL_BOTTOM;
const ATTIC_LEVEL_ONE_TOP = ATTIC_LEVEL_SPLIT;
const ATTIC_LEVEL_TWO_BOTTOM = ATTIC_LEVEL_SPLIT;
const ATTIC_BODY_TOP = ATTIC_WALL_BOTTOM + ATTIC_HEIGHT;
const ATTIC_LEVEL_ONE_WINDOW_HEIGHT = 4;
const ATTIC_LEVEL_TWO_WINDOW_WIDTH = 1;
const ATTIC_LEVEL_TWO_WINDOW_HEIGHT = 2.5;

// One arched opening, followed by one uninterrupted masonry bay.
// This is a repeating one-plus-one rhythm, not a grouped window pattern.
function isAtticLowerArchBay(bay) {
  return bay % 2 === 0;
}

// Attic masonry finish: shallow, staggered ashlar joints are laid on both
// faces of each full-depth panel. Courses terminate at the true window profile,
 // preserving the through-openings and their exposed reveals. The treatment
// follows the masonry legibility in the repository's interior/cutaway and
// structural-section references without changing the established wall geometry.
function addAtticAshlarJoints(group, rx, ry, bay, options) {
  const frame = options.sharedJointFrameAngle === undefined
    ? ellipseFrame(rx, ry, bay * BAY_ANGLE)
    : ellipseFrame(rx, ry, options.sharedJointFrameAngle);
  const sharedJointOffset = options.sharedJointOffset ?? 0;
  const span = options.span;
  const bottom = options.bottom;
  const wallHeight = options.top - bottom;
  const triangleSide = options.triangleSide;
  const openings = options.openings.map(opening => {
    const radius = opening.windowWidth / 2;
    const localBottom = opening.windowBottom - bottom;
    const localTop = localBottom + opening.windowHeight;
    return {
      radius,
      localBottom,
      localTop,
      archTop: opening.archTop,
      archSpring: localTop - radius
    };
  });
  const courseCount = 10;
  const courseHeight = wallHeight / courseCount;
  const halfSpan = span / 2;
  // Bed joints run across the full bay and therefore read strongly even
  // when fine; keep them softer. Vertical perpends are shorter and need a
  // slightly broader, darker cut to remain legible at normal viewing distance.
  const bedSeamWidth = 0.030;
  const perpendSeamWidth = 0.068;
  const makeJointMaterial = (color, opacity) => new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const bedMaterial = makeJointMaterial(0x817667, 0.70);
  const perpendMaterial = makeJointMaterial(0x62584c, 0.90);

  const openingHalfAtY = y => {
    return openings.reduce((half, opening) => {
      if (y < opening.localBottom || y > opening.localTop) return half;
      if (!opening.archTop || y <= opening.archSpring) return Math.max(half, opening.radius);
      const t = THREE.MathUtils.clamp(
        (y - opening.archSpring) / opening.radius,
        0,
        1
      );
      return Math.max(half, opening.radius * Math.sqrt(Math.max(0, 1 - t * t)));
    }, 0);
  };
  for (const side of [-1, 1]) {
    // Offset outside the panel faces: placing these planes inside the
    // extrusion makes the masonry surface occlude every joint.
    const z = side > 0 ? -0.035 : WALL_DEPTH + 0.035;
    const bedVertices = [];
    const perpendVertices = [];
    const quad = (vertices, x0, x1, y0, y1) => {
      if (triangleSide === "opening-right") {
        x1 = Math.min(x1, halfSpan - span * THREE.MathUtils.clamp(y1 / wallHeight, 0, 1) - 0.025);
      } else if (triangleSide === "opening-left") {
        x0 = Math.max(x0, -halfSpan + span * THREE.MathUtils.clamp(y1 / wallHeight, 0, 1) + 0.025);
      }
      if (x1 - x0 < 0.06 || y1 - y0 < 0.012) return;
      vertices.push(
        x0,y0,z, x1,y0,z, x1,y1,z,
        x0,y0,z, x1,y1,z, x0,y1,z
      );
    };

    // Horizontal bed joints form broad masonry courses but break around
    // window jambs and follow the semicircular crown of arched lower lights.
    for (let course = 1; course < courseCount; course++) {
      const y = course * courseHeight;
      const openingHalf = openingHalfAtY(y);
      const y0 = y - bedSeamWidth / 2;
      const y1 = y + bedSeamWidth / 2;
      quad(bedVertices, -halfSpan, -openingHalf, y0, y1);
      quad(bedVertices, openingHalf, halfSpan, y0, y1);
    }

    // Vertical perpends are staggered by course and stop at each actual window.
    for (let course = 0; course < courseCount; course++) {
      const y0 = course * courseHeight + 0.045;
      const y1 = (course + 1) * courseHeight - 0.045;
      const offset = course % 2 ? 0.78 : 0;
      for (let x = -halfSpan + 0.95 + offset; x < halfSpan - 0.35; x += 1.45) {
        let segments = [[y0, y1]];
        for (const opening of openings) {
          if (Math.abs(x) > opening.radius) continue;
          const openingTop = opening.archTop
            ? opening.archSpring + Math.sqrt(Math.max(0, opening.radius * opening.radius - x * x))
            : opening.localTop;
          const openingBottom = opening.localBottom - 0.035;
          const openingEnd = openingTop + 0.035;
          const remaining = [];
          for (const [segmentBottom, segmentTop] of segments) {
            if (openingEnd <= segmentBottom || openingBottom >= segmentTop) {
              remaining.push([segmentBottom, segmentTop]);
              continue;
            }
            if (openingBottom > segmentBottom) {
              remaining.push([segmentBottom, Math.min(openingBottom, segmentTop)]);
            }
            if (openingEnd < segmentTop) {
              remaining.push([Math.max(openingEnd, segmentBottom), segmentTop]);
            }
          }
          segments = remaining;
        }
        for (const [segmentBottom, segmentTop] of segments) {
          quad(
            perpendVertices,
            x - perpendSeamWidth / 2,
            x + perpendSeamWidth / 2,
            segmentBottom,
            segmentTop
          );
        }
      }
    }

    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
    );
    const addJointMesh = (vertices, material, kind) => {
      if (!vertices.length) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      geometry.computeVertexNormals();
      const joints = new THREE.Mesh(geometry, material);
      joints.quaternion.setFromRotationMatrix(basis);
      joints.position.copy(frame.point)
        .addScaledVector(frame.normal, WALL_DEPTH / 2)
        .addScaledVector(frame.tangent, sharedJointOffset);
      joints.position.y = bottom;
      joints.name = `Inner wall | attic ashlar ${kind} joints | bay ${bay + 1} | ${side > 0 ? "outer" : "inner"} face`;
      joints.userData = {
        type: `staggered attic ashlar ${kind} joints`,
        construction: "shallow face joints in ten continuous masonry courses, clipped to panel openings and sloped boundaries",
        face: side,
        courseCount
      };
      joints.castShadow = false;
      joints.receiveShadow = true;
      group.add(joints);
    };
    addJointMesh(bedVertices, bedMaterial, "bed");
    addJointMesh(perpendVertices, perpendMaterial, "perpend");
  }
}

function buildThirdStoreyBay(group, materials, rx, ry, bay, options = {}) {
  const angle = bay * BAY_ANGLE;
  const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
  // The two attic triangles and their immediate neighbour bays share exact
  // nominal bay spans. Do not apply the normal masonry oversail at these four
  // panels: it would push their end faces into one another at the opening.
  const span = tangentRadius * BAY_ANGLE + (options.flushTriangleJoint ? 0 : 0.14);
  const frame = ellipseFrame(
    rx, ry,
    options.sharedJointFrameAngle === undefined ? angle : options.sharedJointFrameAngle
  );
  const sharedJointOffset = options.sharedJointOffset ?? 0;
  const bottom = options.bottom;
  const top = options.top;
  const wallHeight = top - bottom;
  const openings = options.openings ?? [];
  const hasWindows = openings.length > 0;
  const halfWidth = span / 2;

  const shape = new THREE.Shape();
  if (options.triangleSide === "opening-right") {
    // Left boundary wedge: its diagonal hypotenuse slopes down toward the gap.
    shape.moveTo(-halfWidth, 0);
    shape.lineTo(-halfWidth, wallHeight);
    shape.lineTo(halfWidth, 0);
  } else if (options.triangleSide === "opening-left") {
    // Right boundary wedge mirrors the left and presents its hypotenuse to the gap.
    shape.moveTo(halfWidth, 0);
    shape.lineTo(halfWidth, wallHeight);
    shape.lineTo(-halfWidth, 0);
  } else {
    shape.moveTo(-halfWidth, 0);
    shape.lineTo(-halfWidth, wallHeight);
    shape.lineTo(halfWidth, wallHeight);
    shape.lineTo(halfWidth, 0);
  }
  shape.closePath();

  for (const window of openings) {
    const windowLeft = -window.windowWidth / 2;
    const windowRight = window.windowWidth / 2;
    const opening = new THREE.Path();
    const localBottom = window.windowBottom - bottom;
    const localTop = localBottom + window.windowHeight;
    if (window.archTop) {
      // Narrow arched lights: straight jambs rise to the spring line,
      // then a shallow semicircular crown closes the opening.
      const radius = window.windowWidth / 2;
      const springY = localTop - radius;
      opening.moveTo(windowLeft, localBottom);
      opening.lineTo(windowRight, localBottom);
      opening.lineTo(windowRight, springY);
      opening.absarc(0, springY, radius, 0, Math.PI, false);
      opening.lineTo(windowLeft, localBottom);
      opening.closePath();
    } else {
      opening.moveTo(windowLeft, localBottom);
      opening.lineTo(windowRight, localBottom);
      opening.lineTo(windowRight, localTop);
      opening.lineTo(windowLeft, localTop);
      opening.closePath();
    }
    shape.holes.push(opening);
  }

  // Every bay is a full-depth brick panel. Window bays contain a true
  // through-opening; the intervening bays remain solid masonry.
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: WALL_DEPTH,
    bevelEnabled: false,
    // Keep the arched lower-window crowns smooth in the unified wall mesh.
    curveSegments: openings.some(window => window.archTop) ? 18 : 2,
    steps: 1
  });
  // Subtle deterministic block-to-block tone variation gives the neutral
  // stone attic the irregularity of dressed masonry without changing its form.
  const panelMaterial = (materials.attic ?? materials.brick).clone();
  const tone = 0.965 + ((bay * 17 + (options.level === 3 ? 3 : 0)) % 8) * 0.009;
  if (panelMaterial.color) panelMaterial.color.multiplyScalar(tone);
  panelMaterial.roughness = 0.94;
  const panel = new THREE.Mesh(geometry, panelMaterial);
  if (options.sharedJointFrameAngle === undefined) {
    orientOnEllipse(panel, frame, WALL_DEPTH);
  } else {
    const basis = new THREE.Matrix4().makeBasis(
      frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
    );
    panel.quaternion.setFromRotationMatrix(basis);
    panel.position.copy(frame.point)
      .addScaledVector(frame.normal, WALL_DEPTH / 2)
      .addScaledVector(frame.tangent, sharedJointOffset);
  }
  panel.position.y = bottom;
  panel.name = options.triangleSide
    ? `Inner wall | northern broken-opening triangular end wall | bay ${bay + 1} | storey ${options.level}`
    : hasWindows
      ? `Inner wall | third-storey unified window bay ${bay + 1}`
      : `Inner wall | third-storey solid masonry bay ${bay + 1}`;
  panel.castShadow = true;
  panel.receiveShadow = true;
  panel.userData = {
    type: options.triangleSide
      ? "full-depth right-triangle masonry end wall"
      : hasWindows
        ? "full-depth third-storey masonry panel with through-window openings"
        : "full-depth solid brick masonry panel",
    hypotenuseFacing: options.triangleSide === "opening-right" ? "northern broken opening, toward increasing bay angle" : options.triangleSide === "opening-left" ? "northern broken opening, toward decreasing bay angle" : undefined,
    rightAngleDegrees: options.triangleSide ? 90 : undefined,
    rightAngleVertex: options.triangleSide === "opening-right" ? "lower-left corner" : options.triangleSide === "opening-left" ? "lower-right corner" : undefined,
    perpendicularLegs: options.triangleSide ? ["vertical wall leg", "horizontal base leg"] : undefined,
    level: options.level,
    windows: openings.map(window => ({
      shape: window.archTop ? "arched" : "rectangular",
      width: window.windowWidth,
      height: window.windowHeight
    })),
    construction: options.triangleSide
      ? "full-height triangular masonry panel with ashlar joints clipped flush to its sloped edge"
      : "one continuous full-height third-storey panel with its window openings cut through the full depth"
  };
  group.add(panel);

  addAtticAshlarJoints(group, rx, ry, bay, {
    span,
    bottom,
    top,
    openings,
    triangleSide: options.triangleSide,
    sharedJointFrameAngle: options.sharedJointFrameAngle,
    sharedJointOffset
  });

  for (const [windowIndex, window] of openings.entries()) {
    // Rectangular windows also receive a lintel; arched windows keep their crown unobstructed.
    const trims = [["window sill", window.windowBottom + 0.09]];
    if (!window.archTop) {
      trims.push(["window lintel", window.windowBottom + window.windowHeight - 0.09]);
    }
    for (const [label, y] of trims) {
      const trim = new THREE.Mesh(
        getSharedBoxGeometry(window.windowWidth + 0.22, 0.18, WALL_DEPTH + 0.18),
        materials.pale
      );
      const basis = new THREE.Matrix4().makeBasis(
        frame.tangent, new THREE.Vector3(0, 1, 0), frame.inward
      );
      trim.quaternion.setFromRotationMatrix(basis);
      trim.position.copy(frame.point)
        .addScaledVector(frame.tangent, sharedJointOffset);
      trim.position.y = y;
      trim.name = `Inner wall | third-storey ${label} | bay ${bay + 1} | window ${windowIndex + 1}`;
      trim.castShadow = true;
      trim.receiveShadow = true;
      trim.userData = {
        type: "travertine attic window reveal",
        construction: "stone sill/lintel spanning the full-depth through-opening"
      };
      group.add(trim);
    }
  }
}



function buildInnerWallAttic(group, materials, rx, ry) {
  // Keep the seven-bay third-storey break open on the north side.
  // Match the north-facing Ring 3 opening at 112.5°–139.5° (bays 25–31).
  // Bay 65–71 lies on the negative-Z southern side and displaced the two
  // triangular end walls away from the receiving opening they must frame.
  const northernOpeningStart = 25;
  const northernOpeningBayCount = 7;
  const omittedNorthernOpeningBays = new Set(
    Array.from({ length: northernOpeningBayCount }, (_, index) => northernOpeningStart + index)
  );
  const openingBoundaryWalls = new Map([
    [northernOpeningStart - 1, "opening-right"],
    [northernOpeningStart + northernOpeningBayCount, "opening-left"]
  ]);

  const lowerWallHeight = ATTIC_LEVEL_ONE_TOP - ATTIC_BODY_BOTTOM;
  const lowerWindowBottom = ATTIC_BODY_BOTTOM
    + (lowerWallHeight - ATTIC_LEVEL_ONE_WINDOW_HEIGHT) / 2;
  // Lower the complete inner third-storey wall on both the northern and
  // southern sides to the same crown elevation as outer Storey 3.
  const storeyTop = PANEL_BOTTOM + STOREY_HEIGHT * 3;

  // Keep the two opening rows, but cut both into one uninterrupted storey panel.
  for (let bay = 0; bay < WALL_REGISTER.bays; bay++) {
    if (omittedNorthernOpeningBays.has(bay)) continue;
    const angle = bay * BAY_ANGLE;
    const top = storeyTop;
    const upperWallHeight = top - ATTIC_LEVEL_TWO_BOTTOM;
    const upperWindowBottom = ATTIC_LEVEL_TWO_BOTTOM
      + (upperWallHeight - ATTIC_LEVEL_TWO_WINDOW_HEIGHT) / 2;
    const tangentRadius = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle));
    // Keep the standard slight panel oversail at every attic bay joint.
    // This closes curved tangent-panel seams around both triangular returns.
    const baySpan = tangentRadius * BAY_ANGLE + 0.14;
    if (openingBoundaryWalls.has(bay)) continue;
    const openings = [];
    if (isAtticLowerArchBay(bay)) {
      openings.push({
        windowWidth: (baySpan * 0.74 + ARCH_OPENING_EXPANSION * 2) * 0.5 * 1.5,
        windowHeight: ATTIC_LEVEL_ONE_WINDOW_HEIGHT,
        windowBottom: lowerWindowBottom,
        archTop: true
      });
    }
    openings.push({
      windowWidth: ATTIC_LEVEL_TWO_WINDOW_WIDTH,
      windowHeight: ATTIC_LEVEL_TWO_WINDOW_HEIGHT,
      windowBottom: upperWindowBottom,
      archTop: false
    });
    buildThirdStoreyBay(group, materials, rx, ry, bay, {
      bottom: ATTIC_BODY_BOTTOM,
      top,
      openings,
      level: 3
    });
  }

  // Each broken-opening boundary is part of the continuous third-storey wall.
  for (const [bay, triangleSide] of openingBoundaryWalls) {
    const angle = bay * BAY_ANGLE;
    const top = storeyTop;
    buildThirdStoreyBay(group, materials, rx, ry, bay, {
      bottom: ATTIC_BODY_BOTTOM,
      top,
      triangleSide,
      level: 3
    });
  }


  group.userData.northernAtticTriangleGeometry = {
    shape: "two full-depth right-angled triangular masonry panels",
    leftRightAngle: "lower-left corner of left end panel",
    rightRightAngle: "lower-right corner of right end panel",
    hypotenuse: "faces the seven-bay northern opening",
    junctions: "no secondary bridge mesh; end panels retain their exact right-triangle profiles"
  };
}


function isWithinSurvivingArc(angle, arc) {
  const degrees = (angle * 180 / Math.PI % 360 + 360) % 360;
  const [start, end] = arc;
  if (end > 360) return degrees >= start || degrees <= end - 360;
  return degrees >= start && degrees <= end;
}

// Reuse the exact finished inner-wall first-storey assembly at another ellipse.
// The caller supplies the outer receiving centreline and the same bearing base;
// optional survivingArc keeps the southern ruin open without changing the design.
function buildTerminalWallReturns(group, materials, rx, ry, options = {}) {
  // Close the two exposed ends of a surviving 210-degree wall run with
  // full-height, battered masonry returns. These are structural end masses,
  // not detached decorative columns or projecting foot pads.
  const width = options.width ?? 3.4;
  const depth = options.depth ?? WALL_DEPTH + 0.8;
  const topWidth = options.topWidth ?? width * 0.78;
  const topDepth = options.topDepth ?? WALL_DEPTH;
  const bottomY = PANEL_BOTTOM;
  const topY = STORY_TOP;
  const endAngles = options.arc ?? [165, 375];
  const material = options.material === "brick"
    ? materials.brick
    : options.material === "pale"
      ? materials.pale
      : materials.tufa;
  const up = new THREE.Vector3(0, 1, 0);

  for (let endIndex = 0; endIndex < endAngles.length; endIndex++) {
    const angle = THREE.MathUtils.degToRad(endAngles[endIndex]);
    const frame = ellipseFrame(rx, ry, angle);
    const vertices = [];
    const corners = [
      [-width / 2, -depth / 2], [width / 2, -depth / 2],
      [width / 2, depth / 2], [-width / 2, depth / 2]
    ];
    for (const [x, z] of corners) {
      vertices.push(
        frame.point.x + frame.tangent.x * x + frame.inward.x * z,
        bottomY,
        frame.point.z + frame.tangent.z * x + frame.inward.z * z
      );
    }
    for (const [x, z] of [
      [-topWidth / 2, -topDepth / 2], [topWidth / 2, -topDepth / 2],
      [topWidth / 2, topDepth / 2], [-topWidth / 2, topDepth / 2]
    ]) {
      vertices.push(
        frame.point.x + frame.tangent.x * x + frame.inward.x * z,
        topY,
        frame.point.z + frame.tangent.z * x + frame.inward.z * z
      );
    }
    const indices = [
      0, 1, 2, 0, 2, 3,
      4, 6, 5, 4, 7, 6,
      0, 5, 1, 0, 4, 5,
      1, 6, 2, 1, 5, 6,
      2, 7, 3, 2, 6, 7,
      3, 4, 0, 3, 7, 4
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mass = new THREE.Mesh(geometry, material);
    mass.name = `Wall | southern terminal battered return | ${endIndex === 0 ? "west" : "east"} end`;
    mass.castShadow = true;
    mass.receiveShadow = true;
    mass.userData = {
      type: "integrated battered masonry wall-end return",
      bottomWidth: width,
      topWidth,
      bottomDepth: depth,
      topDepth,
      bottomY,
      topY,
      arcEndDegrees: endAngles[endIndex],
      construction: "full-height tapered solid keyed into the exposed end of the surviving arcade; no detached footing pad"
    };
    group.add(mass);
  }
}

export function buildInnerWallFirstStorey(parent, materials, rx, ry, options = {}) {
  const group = new THREE.Group();
  group.name = options.name ?? "Outer wall | inner-wall-derived first storey";
  const wallMaterials = options.materialStyle === "outer-facade"
    ? createOuterFacadeMaterials(materials)
    : options.materialStyle === "middle-wall"
      ? createMiddleWallMaterials(materials)
      : createInnerWallMaterials(materials);
  buildFirstStoreyArches(group, wallMaterials, rx, ry, {
    survivingArc: options.survivingArc ?? null,
    storeyLabel: options.storeyLabel ?? "outer-first-storey",
    upperCourseMaterial: wallMaterials.pale,
    archivoltMaterial: options.materialStyle === "outer-facade" ? wallMaterials.pale : wallMaterials.brick,
    standardOpeningRatio: options.standardOpeningRatio,
    cardinalEntranceProfile: options.cardinalEntranceProfile,
    profiledOuterFace: options.materialStyle === "outer-facade",
    profiledBothFaces: options.materialStyle === "middle-wall",
    springerReveal: options.springerReveal,
    terminalBayIndex: options.terminalBayIndex,
    terminalBaySpanExtra: options.terminalBaySpanExtra,
    continuousBearingCourse: options.continuousBearingCourse === true,
    bearingCourseArc: options.bearingCourseArc ?? null,
    bearingCourseExcludedArc: options.bearingCourseExcludedArc ?? null,
    useStandardArchesAtEntrances: options.useStandardArchesAtEntrances === true,
    excludedStandardArchAxes: options.excludedStandardArchAxes ?? [],
    fillExcludedStandardArchWithMasonry: options.fillExcludedStandardArchWithMasonry === true,
    upperCourseHeight: options.upperCourseHeight,
    upperCourseOnTop: options.upperCourseOnTop === true,
    corniceProjectionReduction: options.corniceProjectionReduction ?? 0,
    bearingCourseProjectionReduction: options.bearingCourseProjectionReduction ?? 0
  });
  buildProjectingTravertinePiers(group, wallMaterials.pale, rx, ry, {
    survivingArc: options.survivingArc ?? null,
    excludedPierAngles: options.excludedPierAngles ?? [],
    restoreEntranceIntermediatePiers: options.restoreEntranceIntermediatePiers === true,
    columnOrder: options.columnOrder,
    pierWidth: options.pierWidth,
    // Forward wall-specific bearing details into the shared pier builder.
    // The monumental outer façade keeps its compact stepped bases, while the
    // intermediate circulation arcade stops its shafts at the floor datum.
    restoreFirstStoreyPierBase: options.restoreFirstStoreyPierBase === true,
    suppressFirstStoreyPierBase: options.suppressFirstStoreyPierBase === true,
    continuousBearingCourse: options.continuousBearingCourse === true,
    stopPierShaftAtBearingDatum: options.stopPierShaftAtBearingDatum === true,
    bothColumnFaces: options.bothColumnFaces === true,
    columnLabel: options.columnLabel
  });
  if (options.terminalEndReturn) {
    buildTerminalWallReturns(group, wallMaterials, rx, ry, options.terminalEndReturn);
  }
  group.userData = {
    source: options.materialStyle === "outer-facade"
      ? "shared first-storey structural geometry with dedicated monumental exterior materials and Tuscan/Doric ground-order capitals"
      : options.materialStyle === "middle-wall"
        ? "independent intermediate circulation arcade with its own tufa masonry palette, brick archivolts and restrained structural order"
        : "finished inner wall first-storey geometry and materials",
    architecturalStyle: options.materialStyle === "outer-facade"
      ? "monumental outer façade | first arcade level"
      : options.materialStyle === "middle-wall"
        ? "intermediate structural and circulation arcade"
        : "inner receiving wall",
    columnOrder: options.columnOrder ?? "composite",
    stage: "storey 1 only",
    centreline: { rx, ry },
    survivingArcDegrees: options.survivingArc ?? [0, 360],
    upperStoreys: "not built"
  };
  parent.add(group);
  return group;
}

export function buildInnerWallFoundation(parent, materials) {
  const foundation = new THREE.Group();
  foundation.name = "Inner wall | raised first-storey base and open arches";
  const wallMaterials = createInnerWallMaterials(materials);

  // Register 4 supplies the plan location only. Its elevated Y datum is
  // intentionally ignored: the new wall begins at the actual site base.
  const rx = OUTER_RECEIVING_DATUM.rx + 1.5;
  const ry = OUTER_RECEIVING_DATUM.ry + 1.5;

  buildContinuousRingBase(foundation, wallMaterials.pale, rx, ry);

  // The arch panels themselves form continuous bearing legs down to the
  // raised ring datum; no isolated pads or blocks remain beneath the arcade.
  buildFirstStoreyArches(foundation, wallMaterials, rx, ry);
  buildProjectingTravertinePiers(foundation, wallMaterials.pale, rx, ry);
  const atticMaterials = {
    ...wallMaterials,
    attic: wallMaterials.brick.clone()
  };
  atticMaterials.attic.color.set(0x929692);

  // Repeat the first-storey assembly as a second storey, with a taller top
  // bearing course to lift the attic above it.
  const secondStorey = new THREE.Group();
  secondStorey.name = "Inner wall | second storey";
  secondStorey.position.y = STOREY_HEIGHT;
  // The second storey keeps the same overall three-bay entrance spans,
  // but replaces each enlarged single portal with three regular arches.
  // Each opening therefore matches the standard arch width and height;
  // the first storey remains unchanged.
  buildFirstStoreyArches(secondStorey, wallMaterials, rx, ry, {
    useStandardArchesAtEntrances: true,
    upperCourseHeight: SECOND_STOREY_COMBINED_PADDING_HEIGHT,
    upperCourseMaterial: atticMaterials.attic,
    upperCourseOnTop: true,
    storeyLabel: "second-storey"
  });
  buildProjectingTravertinePiers(secondStorey, wallMaterials.pale, rx, ry, { restoreEntranceIntermediatePiers: true });
  foundation.add(secondStorey);

  // One continuous brick third storey rises from the second arcade's crown.
  // Both window rows and the northern triangular break belong to this wall.
  const attic = new THREE.Group();
  attic.name = "Inner wall | continuous third storey with two window rows and triangular end walls";
  // Rotate only the top third-storey attic wall; the first and second storeys
  // remain in their original orientation.
  attic.rotation.y = Math.PI;
  buildInnerWallAttic(attic, atticMaterials, rx, ry);
  foundation.add(attic);

  foundation.userData = {
    phase: "unified grey inner wall ring base, two arcades and upper masonry storey",
    ringBaseBottomY: RING_BASE_BOTTOM,
    ringBaseTopY: BASE_Y,
    ringBaseHeight: RING_BASE_HEIGHT,
    storeyHeight: STOREY_HEIGHT,
    standardArchSpring: STANDARD_SPRING,
    standardArchRise: STANDARD_RISE,
    entranceArchSpring: ENTRANCE_SPRING,
    entranceArchRise: ENTRANCE_RISE,
    doorwayRegistration: "four cardinal portals use the shared integer-bay axes; adjacent regular openings follow the same register and structural piers sit between doorway axes",
    pierAlignment: "radial partition axes at half-bay centres",
    construction: "continuous first-storey masonry legs integrated to the continuous raised elliptical ring base",
    planDatum: "outside end of radial partition register 4, with 1.5 m receiving overlap",
    baseY: BASE_Y,
    firstStoreyTopY: STORY_TOP,
    standardArches: WALL_REGISTER.bays - 12,
    enlargedEntrances: 4,
    projectingTravertineStructuralPiers: 2 * WALL_REGISTER.bays - 8,
    entranceBayWidth: 3,
    panelJointOverlap: 0.10,
    archOpeningExpansion: ARCH_OPENING_EXPANSION,
    brickArchivoltBand: ARCH_RING_BAND,
    archOuterProfile: "preserved while the clear intrados expands toward the red-brick boundary",
    cardinalEntranceGeometry: "curved to match continuous elliptical wall",
    entranceAxesDegrees: [0, 90, 180, 270],
    openings: "fully open through-arches; arch legs continue uninterrupted to the foundation datum; radial partitions remain visible behind them",
    secondStorey: {
      baseY: PANEL_BOTTOM + STOREY_HEIGHT,
      topY: PANEL_BOTTOM + STOREY_HEIGHT * 2,
      paddingHeight: SECOND_STOREY_COMBINED_PADDING_HEIGHT,
      construction: "translated copy of the first-storey arches, grey archivolts, stepped stone imposts and flush ashlar piers, capped by a matching grey bearing course",
      cardinalEntrances: "four matching open three-bay portals aligned directly above the lower entrances; each portal has two restored intermediate bearing piers between its three arches"
    },
    attic: {
      baseY: ATTIC_WALL_BOTTOM,
      topY: ATTIC_WALL_BOTTOM + ATTIC_HEIGHT,
      height: ATTIC_HEIGHT,
      raisedBySecondStoreyPadding: SECOND_STOREY_COMBINED_PADDING_HEIGHT,
      levels: 1,
      windowRows: {
        lower: {
          windowBays: Math.ceil(WALL_REGISTER.bays / 2),
          solidBayGap: 1,
          windowShape: "large arched through-openings"
        },
        upper: {
          windowBays: WALL_REGISTER.bays,
          windowWidth: ATTIC_LEVEL_TWO_WINDOW_WIDTH,
          windowHeight: ATTIC_LEVEL_TWO_WINDOW_HEIGHT,
          windowShape: "portrait rectangular through-openings"
        }
      },
      wallFinish: "unified warm architectural-grey stone palette with subtle tonal variation",
      construction: "one continuous full-height third-storey wall with both window rows and full-height triangular end walls"
    },
    upperWallStories: "two open arcade storeys and one continuous third storey with two window rows; no third arcade"
  };

  parent.add(foundation);
  return foundation;
}
