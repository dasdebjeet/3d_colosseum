import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildInnerStructure } from "./inner-structure.js";
import { buildRadialSupports } from "./radial-supports.js";
import { buildSouthernInterior } from "./southern-interior.js";
import { buildSouthernInterwallGroundRemnants } from "./southern-interwall-remnants.js";
import { buildArenaSystem } from "./arena-system.js";
import { buildInnerWallFoundation, createArchitecturalGreyMaterial } from "./inner-wall-foundation.js";
import { OUTER_RECEIVING_DATUM, WALL_REGISTER } from "./wall-geometry-register.js";
import { buildIntermediateArcade, buildIntermediateArcadeSecondStorey, buildIntermediateArcadeThirdStorey, buildNorthernThirdStoreyPaving } from "./intermediate-arcade.js";
import { buildFirstStoreyRadialVaultWebs } from "./first-storey-radial-vault-webs.js";
import { buildFirstStoreyAnnularVaults } from "./first-storey-annular-vaults.js";
import { buildOuterFacadeFirstStorey, buildOuterFacadeSecondStorey, buildOuterFacadeThirdStorey, buildOuterFacadeFourthStorey, buildSouthernOuterTriangleFirstStorey, buildSouthernOuterTriangleSecondStorey, buildSouthernOuterTriangleThirdStorey, buildSouthernOuterTriangleFourthStorey } from "./outer-facade.js";
import { buildNorthernRoomOne } from "./northern-room-one.js";
import { buildNorthernRoomTwo } from "./northern-room-two.js";
import { buildNorthernUpperDeckPlatform } from "./northern-upper-deck.js";
import { buildColosseumSetting } from "./site-environment.js";
import { batchStaticMasonryMeshes } from "./static-mesh-batching.js";

// Three.js expects every BufferGeometry to expose a morphAttributes map.
// Some procedural geometry paths supply null; these meshes have no morph
// targets, so normalise that empty map before the Mesh constructor inspects it.
const updateMorphTargets = THREE.Mesh.prototype.updateMorphTargets;
THREE.Mesh.prototype.updateMorphTargets = function () {
  if (this.geometry && this.geometry.morphAttributes == null) {
    this.geometry.morphAttributes = {};
  }
  return updateMorphTargets.call(this);
};

const captureParams = new URLSearchParams(window.location.search);
const visualCapture = captureParams.has("visual-capture");
// Camera-stability capture keeps the real damping and interaction lifecycle active.
const cameraStabilityCapture = visualCapture && captureParams.has("camera-stability");
const quickCapture = visualCapture && captureParams.get("capture-scope") === "quick";
const viewport = document.querySelector("#viewport");
const status = document.querySelector("#model-status");
const loading = document.querySelector("#loading");
const loadingTitle = document.querySelector("#loading-title");
const loadingProgress = document.querySelector("#loading-progress");
let completedBuildStages = 0;
const totalBuildStages = 14;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#282c2b");
scene.fog = new THREE.Fog("#282c2b", 300, 760);
let activeTheme = "dark";

// A 0.5 near plane materially improves depth-buffer precision across the
// amphitheatre while remaining comfortably inside the 14-unit zoom limit.
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1400);
camera.position.set(0, 180, -440);
const hasCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ||
  (navigator.maxTouchPoints || 0) > 0;
const isPhoneViewport = (width = window.innerWidth, height = window.innerHeight) =>
  width < 700 || (hasCoarsePointer && Math.min(width, height) < 600);
const isTabletViewport = (width = window.innerWidth) =>
  hasCoarsePointer && width <= 1100;
const isMobileViewport = isPhoneViewport();
const isTabletViewportAtLoad = !isMobileViewport && isTabletViewport();
const idlePixelRatio = Math.min(
  window.devicePixelRatio || 1,
  isMobileViewport ? 1.0 : isTabletViewportAtLoad ? 1.6 : 1.8
);
// Keep the same framebuffer resolution throughout camera movement. Changing
// pixel ratio mid-gesture caused visible softness and a drawing-buffer resize
// exactly while OrbitControls was processing pointer input.
// Phones use a 1x framebuffer and disable multisampling; touch tablets retain
// antialiasing with a modest 1.6x cap. Desktop and deterministic capture quality
// remain unchanged, including after portrait/landscape orientation changes.
const renderer = new THREE.WebGLRenderer({
  antialias: !visualCapture && !isMobileViewport,
  powerPreference: "high-performance",
  preserveDrawingBuffer: visualCapture
});
renderer.localClippingEnabled = true;
renderer.setPixelRatio(visualCapture ? 1 : idlePixelRatio);
renderer.shadowMap.enabled = !quickCapture;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Directional shadows are calculated in light space, so camera-only movement
// cannot change them. Cache the map during orbit/auto-rotation and invalidate
// it only when sunlight or scene visibility changes. Visual captures retain
// Three.js' default per-render shadow updates.
if (!visualCapture) {
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
const compassNeedle = document.querySelector("#compass-needle");
function updateCompassHeading() {
  if (!compassNeedle) return;
  const dx = controls.target.x - camera.position.x;
  const dz = controls.target.z - camera.position.z;
  const heading = Math.atan2(dx, dz) * 180 / Math.PI;
  compassNeedle.style.transform = `translate(-50%,-50%) rotate(${heading}deg)`;
  const degrees = (Math.round((heading + 360) % 360) + 360) % 360;
  document.querySelector("#orientation-compass")?.setAttribute("aria-label", `Camera heading ${degrees} degrees; arrow shows viewing direction`);
}
// Camera motion updates only the compass; the directional shadow map is
// unchanged because neither the sun nor the scene geometry moved.
controls.addEventListener("change", updateCompassHeading);
controls.target.set(0, 18, 0);
updateCompassHeading();

let compassTurnFrame = 0;
let compassControlsState = null;
function rotateCameraToCardinal(direction) {
  if (compassTurnFrame) {
    cancelAnimationFrame(compassTurnFrame);
    compassTurnFrame = 0;
    if (compassControlsState) {
      controls.enabled = compassControlsState.enabled;
      controls.enableDamping = compassControlsState.damping;
      compassControlsState = null;
    }
  }
  const startOffset = camera.position.clone().sub(controls.target);
  const horizontalRadius = Math.max(controls.minDistance, Math.hypot(startOffset.x, startOffset.z));
  const startAzimuth = Math.atan2(startOffset.x, startOffset.z);
  const targetAzimuth = Math.atan2(direction.x, direction.z);
  const deltaAzimuth = Math.atan2(Math.sin(targetAzimuth - startAzimuth), Math.cos(targetAzimuth - startAzimuth));
  const startHeight = startOffset.y;
  compassControlsState = { enabled: controls.enabled, damping: controls.enableDamping };
  controls.enabled = false;
  controls.enableDamping = false;
  const began = performance.now();
  const duration = 950;
  function animateCompassTurn(now) {
    const t = THREE.MathUtils.clamp((now - began) / duration, 0, 1);
    // Quintic smoothstep has zero velocity and acceleration at both ends.
    const eased = t * t * t * (t * (t * 6 - 15) + 10);
    const azimuth = startAzimuth + deltaAzimuth * eased;
    camera.position.set(
      controls.target.x + Math.sin(azimuth) * horizontalRadius,
      controls.target.y + startHeight,
      controls.target.z + Math.cos(azimuth) * horizontalRadius
    );
    camera.lookAt(controls.target);
    updateCompassHeading();
    // This compass handler is outside initializeScene(), where the
    // demand-render requestRender() helper is scoped. Render this animation
    // frame directly so every camera step is visible without a missing symbol.
    renderer.render(scene, camera);
    if (t < 1) compassTurnFrame = requestAnimationFrame(animateCompassTurn);
    else {
      compassTurnFrame = 0;
      camera.position.set(
        controls.target.x + Math.sin(targetAzimuth) * horizontalRadius,
        controls.target.y + startHeight,
        controls.target.z + Math.cos(targetAzimuth) * horizontalRadius
      );
      camera.lookAt(controls.target);
      controls.enabled = compassControlsState?.enabled ?? true;
      controls.enableDamping = false;
      controls.update(); // synchronise OrbitControls' internal spherical state
      controls.enableDamping = compassControlsState?.damping ?? true;
      compassControlsState = null;
      updateCompassHeading();
        renderer.render(scene, camera);
    }
  }
  compassTurnFrame = requestAnimationFrame(animateCompassTurn);
}
document.querySelectorAll("[data-compass-direction]").forEach(button => {
  button.addEventListener("click", () => {
    const directions = {N:new THREE.Vector3(0,0,-1),S:new THREE.Vector3(0,0,1),E:new THREE.Vector3(-1,0,0),W:new THREE.Vector3(1,0,0)};
    const direction = directions[button.dataset.compassDirection];
    if (direction) rotateCameraToCardinal(direction);
  });
});
controls.enableDamping = !visualCapture || cameraStabilityCapture;
controls.autoRotate = false; // Enabled after the loading veil is removed.
controls.autoRotateSpeed = 2.0; // Double the previous orbit speed.
const autoRotateButton = document.querySelector("#toggle-auto-rotate");
function setAutoRotate(enabled){
  controls.autoRotate = Boolean(enabled) && (!visualCapture || cameraStabilityCapture);
  autoRotateButton.setAttribute("aria-pressed",String(Boolean(enabled)));
  autoRotateButton.setAttribute("aria-label",enabled?"Turn auto-rotate off":"Turn auto-rotate on");
  autoRotateButton.title=enabled?"Auto-rotate on":"Auto-rotate off";
  if(!visualCapture || cameraStabilityCapture)requestRender();
}
autoRotateButton.addEventListener("click",()=>{
  setAutoRotate(!controls.autoRotate);
});
// A stronger damping factor lets touch-driven camera movement catch up sooner
// on mobile GPUs without changing the desktop orbit feel.
controls.dampingFactor = isMobileViewport ? 0.10 : 0.075;
controls.target.set(0, 18, 0);
controls.minDistance = 14;
controls.maxDistance = 800;
controls.maxPolarAngle = Math.PI * 0.49;

// Keep the full configured render resolution while interacting. This avoids
// reallocating the WebGL drawing buffer and changing apparent model sharpness
// during OrbitControls gestures.

const daylight = new THREE.HemisphereLight(0xf0f4f6, 0x858b8e, 1.22);
scene.add(daylight);
const sun = new THREE.DirectionalLight(0xfffaf2, 2.15);
sun.position.set(180, 190, 80);
sun.castShadow = !quickCapture;
sun.shadow.mapSize.set(isMobileViewport ? 1024 : 2048, isMobileViewport ? 1024 : 2048);
// A modest PCF kernel softens contact edges without switching to the much
// heavier multi-pass VSM blur path. Normal bias reduces self-shadow acne on
// the Colosseum's closely layered stone courses and vaults.
sun.shadow.radius = isMobileViewport ? 2.5 : 3.5;
sun.shadow.bias = -0.00008;
sun.shadow.normalBias = 0.035;
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);
const moon = new THREE.DirectionalLight(0x9bb8e8, 0.0);
moon.position.set(-180, 150, -80);
scene.add(moon);
const fill = new THREE.DirectionalLight(0xeaf0f3, 0.30);
fill.position.set(-140, 90, -160); scene.add(fill);
const skyUniforms = {
  uZenith:{value:new THREE.Color(0x3977a4)}, uHorizon:{value:new THREE.Color(0xb8cbd2)},
  uSunDirection:{value:new THREE.Vector3(1,.5,.2).normalize()},
  uMoonDirection:{value:new THREE.Vector3(-1,-.5,-.2).normalize()},
  uSunColor:{value:new THREE.Color(0xffd39b)}, uSunGlow:{value:1}, uMoonOpacity:{value:0}
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(1100,48,24),new THREE.ShaderMaterial({
  uniforms:skyUniforms,
  vertexShader:`varying vec3 vSkyDirection; void main(){vSkyDirection=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec3 uZenith,uHorizon,uSunDirection,uMoonDirection,uSunColor;uniform float uSunGlow,uMoonOpacity;varying vec3 vSkyDirection;
  void main(){vec3 d=normalize(vSkyDirection);float e=clamp(d.y*.5+.5,0.0,1.0);
  vec3 c=mix(uHorizon,uZenith,pow(e,.72));
  // Fixed angular discs: moon is 2x its former diameter; sun is 4x the moon.
  // Angular bounds keep both discs independent of camera zoom.
  float sunDot=dot(d,normalize(uSunDirection));
  // Use angular distance on the unit sky sphere and a narrow derivative-
  // aware antialias band. This produces true circular silhouettes at every
  // camera angle/resolution instead of faceted polygon-like disc edges.
  float sunAngle=acos(clamp(dot(d,normalize(uSunDirection)),-1.0,1.0));
  float sunRadius=0.0437;
  float sunEdge=max(fwidth(sunAngle)*1.35,0.00018);
  float solarDisc=(1.0-smoothstep(sunRadius-sunEdge,sunRadius+sunEdge,sunAngle))*uSunGlow;
  c=mix(c,uSunColor,solarDisc);
  float moonAngle=acos(clamp(dot(d,normalize(uMoonDirection)),-1.0,1.0));
  float moonRadius=0.01094;
  float moonEdge=max(fwidth(moonAngle)*1.5,0.00012);
  float lunarDisc=(1.0-smoothstep(moonRadius-moonEdge,moonRadius+moonEdge,moonAngle))*uMoonOpacity;
  c=mix(c,vec3(.88,.91,.94),lunarDisc);
  gl_FragColor=vec4(c,1.0);\n  #include <tonemapping_fragment>
  #include <colorspace_fragment>}`,
  side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false
}));
sky.name="Environment | dynamic atmospheric sky";sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky);
const starPositions=[];
for(let i=0;i<900;i++){const y=.035+((i*73.17)% .965),a=i*2.399963,r=Math.sqrt(1-y*y)*1080;starPositions.push(Math.cos(a)*r,y*1080,Math.sin(a)*r);}
const starGeometry=new THREE.BufferGeometry();
starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xe6efff,size:1.65,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false}));
stars.name="Environment | night sky stars";stars.renderOrder=-900;scene.add(stars);

const architecture = new THREE.Group(); architecture.name = "Colosseum architecture";
const seating = new THREE.Group(); seating.name = "Cavea circulation and landings";
const caveaCourses = new THREE.Group(); caveaCourses.name = "Cavea seating courses";
const caveaAisles = new THREE.Group(); caveaAisles.name = "Cavea praecinctiones | retained circulation landings";
seating.add(caveaCourses, caveaAisles);
// Restore the seating courses around the dedicated radial vomitoria openings.
caveaCourses.visible = true;
const structural = new THREE.Group(); structural.name = "Structural system";
const structuralVaults = new THREE.Group(); structuralVaults.name = "Annular galleries and radial vault webs";
const radialSupports = new THREE.Group(); radialSupports.name = "Cavea radial support masonry";
const southernInterior = new THREE.Group(); southernInterior.name = "Southern exposed radial structure";
structural.add(structuralVaults, radialSupports, southernInterior);
const outerFacade = new THREE.Group(); outerFacade.name = "Outer wall assembly";
// North is the complete architectural side (+Z). The source wall builders' 210°
// surviving arc faces -Z, so rotate this shared parent by 180° to place both the
// middle arcade and monumental outer façade on the complete northern side.
// Their 150° unfinished/collapsed sector consequently faces south (-Z).
outerFacade.rotation.y = Math.PI;
outerFacade.userData = {
  northSide: "complete infrastructure (+Z)",
  southSide: "unfinished and broken infrastructure (-Z)",
  sharedSurvivingArcCorrection: "180-degree parent rotation"
};
const outerWall = new THREE.Group(); outerWall.name = "Monumental outer wall and bearing base";
outerFacade.add(outerWall);
const innerWall = new THREE.Group(); innerWall.name = "Inner receiving wall";
architecture.add(outerFacade);
scene.add(innerWall);
let groundMesh, hypogeum, arenaMesh, podiumMesh, middleWall, middleOuterCrossVault;
scene.add(architecture, seating, structural);
// Publish capture handles before the expensive procedural geometry build.
// The groups are populated in-place by site(), so references remain valid.
if (visualCapture) {
  window.__colosseumVisualCapture = {
    THREE, camera, controls, renderer, architecture, seating, caveaCourses, caveaAisles, structural, structuralVaults, radialSupports, southernInterior, outerFacade, outerWall, innerWall,
    get firstStoreyArcades() { return structuralVaults.userData.firstStoreyArcades; },
    get firstStoreyVaults() { return structuralVaults.userData.firstStoreyVaults; },
    get firstStoreyAnnularVaults() { return structuralVaults.getObjectByName("First storey | cross vaults between inner, middle and outer walls"); },
    get upperStoreys() { return structuralVaults.userData.upperStoreys; },
    get middleWall() { return middleWall; },
    get middleOuterCrossVault() { return middleOuterCrossVault; },
    get groundMesh() { return groundMesh; },
    get hypogeum() { return hypogeum; },
    get arena() { return arenaMesh; },
    get podium() { return podiumMesh; },
    get sky() { return sky; }
  };
}

const texturedMasonry = (color, seed, bumpScale, roughness) =>
  createArchitecturalGreyMaterial(
    new THREE.MeshStandardMaterial({ color, roughness }),
    color, seed, bumpScale, roughness
  );
const mats = {
  travertine: texturedMasonry(0xb89a6b, 5, 0.034, 0.90),
  pale: texturedMasonry(0xd0b68a, 13, 0.028, 0.86),
  tufa: texturedMasonry(0x766653, 29, 0.058, 0.97),
  concrete: texturedMasonry(0x655744, 43, 0.045, 0.98),
  brick: texturedMasonry(0x98583c, 59, 0.052, 0.96),
  wood: texturedMasonry(0x65452b, 71, 0.026, 0.92),
  sand: texturedMasonry(0xd0b68a, 83, 0.012, 1.0),
  dark: new THREE.MeshStandardMaterial({ color: 0x30271d, roughness: 1 }),
  ground: texturedMasonry(0x77766b, 97, 0.018, 1)
};

// Stair-specific mineral finishes remain isolated from shared masonry.
// Muted blue-grey creates readable distance contrast while staying within
// the Colosseum's limestone, silver-grey and pale blue-grey colour language.
const stairMaterials = {
  tread: texturedMasonry(0x91b9c8, 401, 0.030, 0.94),
  edge: texturedMasonry(0x718f9d, 403, 0.038, 0.97),
  landing: texturedMasonry(0xd5e5e9, 407, 0.024, 0.96)
};

const P = {
  outerRx: 99, outerRy: 83, arenaRx: 43, arenaRy: 27,
  bays: 80, facadeDepth: 4.2, facadeLevels: [0, 12, 24, 36],
  levelHeights: [12, 12, 12, 12.5],
  caveaRows: 48, seatStart: 0, seatEnd: 48, seatRadialSpan: 45,
  seatStartSoffit: 1.84, seatEndTop: 24.66, seatRows: 48,
  ringWall1Crown: 7.30, ringWall2Head: 17.21,
  ringWallSpacingExtra: 1.25
};

function ellipsePoint(rx, ry, a, y=0) {
  return new THREE.Vector3(rx * Math.cos(a), y, ry * Math.sin(a));
}

// Measure vomitorium clear width in the local tangent plane of the elliptical
// seating course. This keeps every course opening exactly registered to the
// 2.30 m passage, including the oblique east/west branches.
// Secondary vomitoria are deliberately splayed outward in plan: the
// right-hand branch turns toward +X, while the left-hand branch turns toward
// -X. Apply the same yaw to the tunnel axis and the seating-course cut axis.
const SMALL_VOMITORIA_SPLAY = THREE.MathUtils.degToRad(8);
function smallVomitoriumBasis(rx, ry, angle) {
  const yaw = Math.cos(angle) >= 0 ? SMALL_VOMITORIA_SPLAY : -SMALL_VOMITORIA_SPLAY;
  const tangent = new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle)).normalize();
  const radial = new THREE.Vector3(Math.cos(angle) / rx, 0, Math.sin(angle) / ry).normalize();
  tangent.applyAxisAngle(new THREE.Vector3(0,1,0), yaw).normalize();
  radial.applyAxisAngle(new THREE.Vector3(0,1,0), yaw).normalize();
  return { tangent, radial };
}

function ellipseAngleBoundsForTangentWidth(rx, ry, angle, halfWidth, referenceTangent=null) {
  const center = ellipsePoint(rx, ry, angle);
  // Every row cut must use the same parallel side planes as its passage.
  // Recomputing the tangent from each row's ellipse creates a small angular
  // drift because the row radii differ from the tunnel's centreline radii.
  const tangent = (referenceTangent || new THREE.Vector3(-rx * Math.sin(angle), 0, ry * Math.cos(angle))).clone().normalize();
  const solve = direction => {
    let lo = 0, hi = Math.min(Math.PI / 3, halfWidth / Math.min(rx, ry) * 2);
    for (let i = 0; i < 36; i++) {
      const mid = (lo + hi) / 2;
      const point = ellipsePoint(rx, ry, angle + direction * mid);
      const projected = point.clone().sub(center).dot(tangent) * direction;
      if (projected < halfWidth) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  // An ellipse is not locally symmetric around its angular parameter.
  // Solve each side independently so the opening stays centred on the
  // actual doorway axis in the tangent plane.
  return [solve(-1), solve(1)];
}

// The two uppermost small vomitoria (row 36) and their descending stairs
// are omitted with the removed Ring Wall 3 Level 1 outer base.
const SMALL_VOMITORIA_DOORWAYS = [0, 12, 24].flatMap(rowStart =>
  [.62, 2.50].map(angle => ({ angle, rowStart }))
);
// Many circulation elements are dimension-identical boxes. Share their
// immutable vertex/index buffers while retaining separate meshes, transforms,
// names, materials and shadow behaviour for every architectural element.
const sharedBoxGeometryCache = new Map();
function getSharedBoxGeometry(width, height, depth) {
  const key = [width, height, depth].join("|");
  let geometry = sharedBoxGeometryCache.get(key);
  if (!geometry) {
    geometry = new THREE.BoxGeometry(width, height, depth);
    sharedBoxGeometryCache.set(key, geometry);
  }
  return geometry;
}

function addMesh(group, geometry, material, name, position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  if (position) mesh.position.copy(position);
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh); return mesh;
}
function box(group, name, x, y, z, sx, sy, sz, material) {
  const mesh = addMesh(group, getSharedBoxGeometry(sx, sy, sz), material, name);
  mesh.position.set(x, y, z); return mesh;
}
function partialAnnularWall(group, name, rx, ry, thickness, z0, z1, material, startAngle, endAngle, segments=640) {
  if (!Number.isFinite(startAngle) || !Number.isFinite(endAngle) || endAngle <= startAngle) {
    throw new RangeError("Outer-wall footing arc must have finite, increasing angles.");
  }
  const arcSegments = Math.ceil(segments * (endAngle - startAngle) / (Math.PI * 2));
  const shape = new THREE.Shape();
  for (let i=0;i<=arcSegments;i++) {
    const a = startAngle + (endAngle - startAngle) * i / arcSegments;
    const x=rx*Math.cos(a), z=-ry*Math.sin(a);
    if (!i) shape.moveTo(x,z); else shape.lineTo(x,z);
  }
  for (let i=arcSegments;i>=0;i--) {
    const a = startAngle + (endAngle - startAngle) * i / arcSegments;
    const x=(rx-thickness)*Math.cos(a), z=-(ry-thickness)*Math.sin(a);
    shape.lineTo(x,z);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape,{depth:z1-z0,bevelEnabled:false,curveSegments:arcSegments});
  geometry.rotateX(-Math.PI/2);
  const mesh=addMesh(group,geometry,material,name);
  mesh.position.y=z0;
  return mesh;
}
function buildOuterWallBase(group, materials, terminalFootAngleDegrees, southernTriangleEndAngleDegrees) {
  // This is the live outer-wall footing builder. Give its annular wall a real
  // masonry color/bump map; the custom partial geometry has UVs for the map.
  const outerWallBaseMaterial = createArchitecturalGreyMaterial(
    materials.pale, 0x9da19d, 71, 0.052, 0.94
  );
  // Match the existing inner receiving-wall base dimensions and datum.
  // The footing follows the bay arc and the base of the southern triangular return.
  const baseWidth = WALL_REGISTER.wallDepth + 0.20;
  const clearGap = baseWidth * 5;
  const innerWallCenterRx = OUTER_RECEIVING_DATUM.rx + 1.5;
  const innerWallCenterRy = OUTER_RECEIVING_DATUM.ry + 1.5;
  const innerBaseOuterRx = innerWallCenterRx + baseWidth / 2;
  const innerBaseOuterRy = innerWallCenterRy + baseWidth / 2;
  const outerBaseOuterRx = innerBaseOuterRx + clearGap + baseWidth;
  const outerBaseOuterRy = innerBaseOuterRy + clearGap + baseWidth;
  const baseBottom = -0.2;
  const baseTop = 1.0;

  const base = partialAnnularWall(
    group,
    "Outer wall | bay-and-triangle elliptical bearing base",
    outerBaseOuterRx,
    outerBaseOuterRy,
    baseWidth,
    baseBottom,
    baseTop,
    outerWallBaseMaterial,
    THREE.MathUtils.degToRad(terminalFootAngleDegrees),
    THREE.MathUtils.degToRad(southernTriangleEndAngleDegrees),
    640
  );
  base.userData = {
    type: "partial elliptical outer-wall bearing base",
    construction: "continuous beneath the surviving outer-wall bays and southern triangular return",
    baseWidth,
    clearGapToInnerWallBase: clearGap,
    bottomY: baseBottom,
    topY: baseTop,
    survivingArcDegrees: [terminalFootAngleDegrees, southernTriangleEndAngleDegrees],
    collapsedArcDegrees: 360 - (southernTriangleEndAngleDegrees - terminalFootAngleDegrees),
    innerBoundary: {
      rx: outerBaseOuterRx - baseWidth,
      ry: outerBaseOuterRy - baseWidth
    },
    outerBoundary: {
      rx: outerBaseOuterRx,
      ry: outerBaseOuterRy
    },
    alignment: "same ground datum and bearing height as the existing inner-wall ring base, following the outer-wall bays and southern triangular return"
  };
  return base;
}
// The triangular return junction is the right-hand terminal of the southern
// façade arc (source angle 165° before the outerFacade's 180° rotation).

function makeArch(group, name, center, tangent, normal, width, rise, springY, depth, material, steps=24) {
  const verts=[], indices=[];
  const half=width/2;
  for (const d of [-depth/2,depth/2]) {
    for (const r of [0,1]) {
      const hw=half+r*0.48, h=rise+r*0.48;
      for(let i=0;i<=steps;i++){
        const a=Math.PI*i/steps, u=hw*Math.cos(a);
        const v=springY+h*Math.sin(a);
        verts.push(center.x+tangent.x*u+normal.x*d,v,center.z+tangent.z*u+normal.z*d);
      }
    }
  }
  const n=steps+1, layer=n*2;
  const ix=(side,ring,i)=>side*layer+ring*n+i;
  for(let side=0;side<2;side++){
    for(let i=0;i<steps;i++){
      const a=ix(side,0,i),b=ix(side,0,i+1),c=ix(side,1,i+1),d=ix(side,1,i);
      indices.push(a,b,c,a,c,d);
    }
  }
  // Close the intrados, extrados and both springing ends across the full
  // depth. The two arch faces alone form a paper-thin open shell.
  for(let i=0;i<steps;i++){
    const inner0=ix(0,0,i),inner1=ix(1,0,i);
    const innerNext0=ix(0,0,i+1),innerNext1=ix(1,0,i+1);
    indices.push(inner0,inner1,innerNext1,inner0,innerNext1,innerNext0);
    const outer0=ix(0,1,i),outer1=ix(1,1,i);
    const outerNext0=ix(0,1,i+1),outerNext1=ix(1,1,i+1);
    indices.push(outerNext0,outerNext1,outer1,outerNext0,outer1,outer0);
  }
  for(const i of [0,steps]){
    const a=ix(0,0,i),b=ix(0,1,i),c=ix(1,1,i),d=ix(1,0,i);
    indices.push(a,b,c,a,c,d);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return addMesh(group,geometry,material,name);
}
function makeVomitoriumPortal(group,name,center,tangent,radial,material){
  // A true masonry portal surround: one solid wall panel with a real arched
  // aperture, rather than a floating arch trim and detached jamb blocks.
  const clearWidth=2.20,jambHeight=1.90,archRise=.85;
  const wallWidth=4.10,wallHeight=3.20,wallDepth=.72,half=clearWidth/2;
  const shape=new THREE.Shape();
  shape.moveTo(-wallWidth/2,0);shape.lineTo(wallWidth/2,0);
  shape.lineTo(wallWidth/2,wallHeight);shape.lineTo(-wallWidth/2,wallHeight);
  shape.closePath();
  const opening=new THREE.Path();
  opening.moveTo(-half,0);opening.lineTo(-half,jambHeight);
  for(let i=0;i<=48;i++){
    const a=Math.PI-i*Math.PI/48;
    opening.lineTo(half*Math.cos(a),jambHeight+archRise*Math.sin(a));
  }
  opening.lineTo(half,0);opening.closePath();
  shape.holes.push(opening);
  const geometry=new THREE.ExtrudeGeometry(shape,{
    depth:wallDepth,bevelEnabled:false,curveSegments:48,steps:1
  });
  geometry.translate(0,0,-wallDepth/2);
  const up=new THREE.Vector3(0,1,0);
  const inward=radial.clone().negate();
  const basis=new THREE.Matrix4().makeBasis(tangent,up,inward);
  geometry.applyMatrix4(basis);
  geometry.translate(center.x,center.y,center.z);
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const panel=addMesh(group,geometry,material,name);
  panel.userData={clearWidth,clearHeight:jambHeight+archRise,wallWidth,wallHeight,
    wallDepth,opening:"arched through-aperture",integratedMasonry:true};
  return panel;
}
function makeSmallSeatingDoorway(group,name,center,tangent,radial,material){
  // A real short radial branch tunnel through the seating block, not a
  // freestanding doorway panel. Seating courses are removed around this
  // entire volume; the floor, cheeks and barrel roof define the passage.
  const inward=radial.clone().negate();
  const basis=new THREE.Matrix4().makeBasis(tangent,new THREE.Vector3(0,1,0),inward);
  const length=3.75, halfWidth=1.15, wallThickness=.18, spring=1.20, roofRise=1.21;
  const tunnel=new THREE.Group();
  tunnel.name=name+" | recessed radial branch passage";
  tunnel.position.copy(center);
  tunnel.quaternion.setFromRotationMatrix(basis);
  group.add(tunnel);

  // Five solid stepped blocks create four real risers across the five-course opening.
  // Keep a 120 mm reveal beside both passage cheeks, matching the visible
  // side separation used on the main northern radial stairway.
  const treadCount=5, treadDepth=length/treadCount, treadRise=.48, baseThickness=.18;
  const treadSideGap=.12;
  const treadWidth=2*(halfWidth-wallThickness-treadSideGap);
  for(let i=0;i<treadCount;i++){
    const top=baseThickness+i*treadRise;
    const blockHeight=baseThickness+i*treadRise;
    const tread=new THREE.Mesh(getSharedBoxGeometry(treadWidth,blockHeight,treadDepth+.025),mats.concrete);
    tread.name=name+" | solid stair step "+(i+1)+" of 5";
    tread.position.set(0,top-blockHeight/2,length/2-(i+.5)*treadDepth);
    tread.castShadow=true;tread.receiveShadow=true;tunnel.add(tread);
  }

  // Cheeks follow the four-riser stair profile without obstructing the route.
  const cheekRise=treadRise*(treadCount-1);
  for(const side of [-1,1]){
    const cheekGeometry=new THREE.BoxGeometry(wallThickness,spring,length);
    const positions=cheekGeometry.attributes.position;
    for(let vertex=0;vertex<positions.count;vertex++){
      const z=positions.getZ(vertex);
      positions.setY(vertex,positions.getY(vertex)+spring/2+cheekRise*(.5-z/length));
    }
    positions.needsUpdate=true;cheekGeometry.computeVertexNormals();cheekGeometry.computeBoundingSphere();
    const cheek=new THREE.Mesh(cheekGeometry,material);
    cheek.name=name+" | continuous floor-following passage cheek "+(side<0?"left":"right");
    cheek.position.set(side*(halfWidth-wallThickness/2),0,0);
    cheek.castShadow=true;cheek.receiveShadow=true;tunnel.add(cheek);
  }

  // Continuous curved barrel roof, extruded along the radial passage axis.
  const steps=40, along=12, vertices=[],indices=[];
  for(let layer=0;layer<2;layer++){
    const radius=layer===0?halfWidth:halfWidth-wallThickness;
    for(let z=0;z<=along;z++){
      const longitudinal=-length/2+length*z/along;
      for(let i=0;i<=steps;i++){
        const theta=Math.PI*i/steps;
        const x=radius*Math.cos(theta);
        const verticalRadius=layer===0?roofRise:roofRise-wallThickness;
        const stairDatum=cheekRise*(0.5-longitudinal/length);
        // The concentric profiles differ by the actual 180 mm masonry thickness.
        const y=spring+verticalRadius*Math.sin(theta)+stairDatum;
        vertices.push(x,y,longitudinal);
      }
    }
  }
  const stride=steps+1, layerSize=(along+1)*stride;
  const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
  for(let z=0;z<along;z++){
    for(let i=0;i<steps;i++){
      const a=z*stride+i,b=(z+1)*stride+i;
      quad(a,a+1,b+1,b);
      const c=layerSize+z*stride+i,d=layerSize+(z+1)*stride+i;
      quad(c,d,d+1,c+1);
    }
    // Close both springing edges between the outer and inner vault skins.
    // The longitudinal mouths remain open for circulation, but the two
    // side edges must meet the passage cheeks as masonry rather than leave
    // a visibly exposed 180 mm shell cross-section.
    for(const edge of [0,steps]){
      const outerStart=z*stride+edge;
      const outerEnd=(z+1)*stride+edge;
      const innerStart=layerSize+z*stride+edge;
      const innerEnd=layerSize+(z+1)*stride+edge;
      quad(outerStart,outerEnd,innerEnd,innerStart);
    }
  }
  // Leave both longitudinal ends open: these are the actual vomitorium
  // mouths through the seating masonry. Capping the curved shell here turns
  // the passage into a sealed box and prevents any spectator circulation.
  const roofGeometry=new THREE.BufferGeometry();
  roofGeometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  roofGeometry.setIndex(indices);roofGeometry.computeVertexNormals();roofGeometry.computeBoundingSphere();
  const roofMaterial=material.clone();roofMaterial.side=THREE.DoubleSide;
  const roof=new THREE.Mesh(roofGeometry,roofMaterial);
  roof.name=name+" | continuous barrel-vault roof";
  roof.castShadow=true;roof.receiveShadow=true;tunnel.add(roof);

  // Solid masonry crown infill closes the sightline above the small
  // vomitorium vault. It follows the same rising stair datum as the vault,
  // while staying above the barrel shell so the walking passage and both
  // arched mouths remain open.
  const crownHeight=1.20;
  const crownGeometry=new THREE.BoxGeometry(2*halfWidth,crownHeight,length);
  const crownPositions=crownGeometry.attributes.position;
  for(let vertex=0;vertex<crownPositions.count;vertex++){
    const z=crownPositions.getZ(vertex);
    const roofCrown=spring+roofRise+cheekRise*(0.5-z/length);
    crownPositions.setY(vertex,crownPositions.getY(vertex)+roofCrown+crownHeight/2);
  }
  crownPositions.needsUpdate=true;
  crownGeometry.computeVertexNormals();crownGeometry.computeBoundingSphere();
  const crown=new THREE.Mesh(crownGeometry,material);
  crown.name=name+" | solid masonry crown infill above barrel vault";
  crown.castShadow=true;crown.receiveShadow=true;tunnel.add(crown);

  // A real arched stone portal marks the branch mouth at the annular-aisle
  // end. The aperture matches the tunnel's clear width and remains open.
  const portalWidth=2*halfWidth,portalHeight=2.45,clearWidth=2*halfWidth-2*wallThickness;
  const jambHeight=1.45,archRise=.60,portalDepth=.34;
  const portalShape=new THREE.Shape();
  portalShape.moveTo(-portalWidth/2,0);
  portalShape.lineTo(portalWidth/2,0);
  portalShape.lineTo(portalWidth/2,portalHeight);
  portalShape.lineTo(-portalWidth/2,portalHeight);
  portalShape.closePath();
  const portalOpening=new THREE.Path();
  portalOpening.moveTo(-clearWidth/2,0);
  portalOpening.lineTo(-clearWidth/2,jambHeight);
  for(let i=0;i<=40;i++){
    const theta=Math.PI-i*Math.PI/40;
    portalOpening.lineTo(clearWidth/2*Math.cos(theta),jambHeight+archRise*Math.sin(theta));
  }
  portalOpening.lineTo(clearWidth/2,0);
  portalOpening.closePath();
  portalShape.holes.push(portalOpening);
  const portalGeometry=new THREE.ExtrudeGeometry(portalShape,{
    depth:portalDepth,bevelEnabled:false,curveSegments:40
  });
  portalGeometry.translate(0,0,-portalDepth/2);
  const portal=new THREE.Mesh(portalGeometry,material);
  portal.name=name+" | open arched portal to annular aisle";
  portal.castShadow=true;portal.receiveShadow=true;
  // The inner portal opens onto a continuous annular gallery: the three
  // upper registers use their praecinctiones, while register one meets the
  // inner ambulatory that is joined to the extended radial access routes.
  // The outer portal rises to the final tread and opens directly into seats.
  portal.position.set(0,.18,length/2);
  tunnel.add(portal);
  const seatingPortal=portal.clone();
  seatingPortal.name=name+" | open arched portal into seating";
  seatingPortal.position.set(0,.18+cheekRise,-length/2);
  tunnel.add(seatingPortal);

  tunnel.userData={type:"stepped seating vomitorium branch",clearWidth,
    clearHeight:2.05,passageLength:length,stairTreads:treadCount,risers:treadCount-1,
    risePerTread:treadRise,throughSeating:true,
    innerEnd:"arched portal to annular aisle",outerEnd:"raised arched portal into seating"};
  return tunnel;
}
function cavea() {
  // Complete 48-row cavea: lower, middle and upper seating tiers extend
  // across the full radial seating envelope, with praecinctiones at rows
  // 12, 24 and 36. Every tread is a full-depth stone course.
  const rows=P.caveaRows, rx0=P.arenaRx+3, ry0=P.arenaRy+3;
  const rx1=P.outerRx-8, ry1=P.outerRy-8;
  // Cavea seating uses weathered pale limestone rather than the warmer
  // architectural travertine palette. A restrained per-course mix prevents
  // the 48 rows from reading as one flat colour while retaining a coherent
  // Roman stone appearance.
  const seatingStone = {
    main: createArchitecturalGreyMaterial(mats.travertine, 0xc8c5b9, 311, 0.030, 0.97),
    secondary: createArchitecturalGreyMaterial(mats.travertine, 0xb5b5ac, 313, 0.034, 0.98),
    highlight: createArchitecturalGreyMaterial(mats.travertine, 0xd5d0c3, 317, 0.026, 0.96),
    weathered: createArchitecturalGreyMaterial(mats.travertine, 0x92958f, 319, 0.042, 0.99),
    riser: createArchitecturalGreyMaterial(mats.pale, 0xb5b5ac, 323, 0.032, 0.98)
  };
  const ellipse=(rx,rz,a,y)=>new THREE.Vector3(rx*Math.cos(a),y,rz*Math.sin(a));
  const addSectorSolid=(group,name,rx0,rz0,rx1,rz1,y0,y1,a0,a1,material,steps=20)=>{
    const verts=[],idx=[],stride=steps+1;
    for(const y of [y0,y1]) for(const [rx,rz] of [[rx0,rz0],[rx1,rz1]])
      for(let j=0;j<=steps;j++){const a=a0+(a1-a0)*j/steps;verts.push(rx*Math.cos(a),y,rz*Math.sin(a));}
    const face=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
    for(let j=0;j<steps;j++){const k=j+1;
      face(2*stride+j,2*stride+k,3*stride+k,3*stride+j);
      face(k,j,stride+j,stride+k);
      face(j,k,2*stride+k,2*stride+j);
      face(stride+k,stride+j,3*stride+j,3*stride+k);
    }
    face(0,stride,3*stride,2*stride);const e=steps;
    face(e,2*stride+e,3*stride+e,stride+e);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    return addMesh(group,g,material,name);
  };
  // Build each seating course as one efficient mesh, but divide it into
  // the 80 radial bay modules of the amphitheatre. Narrow construction joints
  // break the former uninterrupted concentric bands into actual stone units.
  const addBayCourse=(name,rxInner,ryInner,rxOuter,ryOuter,yBottom,yTop,intervals,material)=>{
    const verts=[],idx=[],steps=3,stride=steps+1;
    const face=(a,b,c,d,offset)=>idx.push(offset+a,offset+b,offset+c,offset+a,offset+c,offset+d);
    for(const [a0,a1] of intervals){
      const offset=verts.length/3;
      for(const y of [yBottom,yTop]) for(const [rx,ry] of [[rxInner,ryInner],[rxOuter,ryOuter]])
        for(let j=0;j<=steps;j++){
          const a=a0+(a1-a0)*j/steps;
          verts.push(rx*Math.cos(a),y,ry*Math.sin(a));
        }
      for(let j=0;j<steps;j++){
        const k=j+1;
        face(2*stride+j,2*stride+k,3*stride+k,3*stride+j,offset);
        face(k,j,stride+j,stride+k,offset);
        face(j,k,2*stride+k,2*stride+j,offset);
        face(stride+k,stride+j,3*stride+j,3*stride+k,offset);
      }
      face(0,stride,3*stride,2*stride,offset);
      const e=steps;
      face(e,2*stride+e,3*stride+e,stride+e,offset);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    return addMesh(caveaCourses,geometry,material,name);
  };
  for(let row=P.seatStart;row<P.seatEnd;row++){
    const seatIndex=row-P.seatStart;
    // Four distinct cavea registers: twelve rows per seating block,
    // separated by full 3.0 m praecinctiones. The row depth is compressed
    // slightly so all four blocks and all three aisles fit the same envelope.
    const aisleDepth=3.0,seatRowDepth=(P.seatRadialSpan-3*aisleDepth)/rows;
    const register=Math.floor(seatIndex/12);
    const t0=(seatRowDepth*seatIndex+aisleDepth*register)/P.seatRadialSpan;
    const t1=(seatRowDepth*(seatIndex+1)+aisleDepth*register)/P.seatRadialSpan;
    const innerRx=rx0+(rx1-rx0)*t0,innerRy=ry0+(ry1-ry0)*t0;
    const outerRx=rx0+(rx1-rx0)*t1,outerRy=ry0+(ry1-ry0)*t1;
    const topStart=P.seatStartSoffit+.26;
    const top=topStart+(P.seatEndTop-topStart)*seatIndex/(P.seatRows-1),bottom=top-.26;
    const damageT=row/Math.max(1,rows-1),wear=2.6*Math.sin(row*1.71)+1.4*Math.sin(row*.63+1.2);
    const collapseStart=THREE.MathUtils.degToRad(195);
    const collapseEnd=THREE.MathUtils.degToRad(345);
    const bayAngle=Math.PI*2/P.bays,jointGap=.0018,intervals=[];
    // Keep the three primary radial stair corridors open through every seating
    // course. Their doubled 8.64 m tread width and retaining-wall envelope
    // require a 9.8 m clear seating cut; compact secondary vomitoria retain
    // their independent 2.30 m width and geometry.
    const meanRadius=Math.sqrt(((innerRx+outerRx)*.5)*((innerRy+outerRy)*.5));
    const openingHalfAngle=Math.asin(4.90/meanRadius);
    // Each radial vomitorium must remain open through every seating course,
    // not merely at the three praecinctio bands. The same clear width is
    // maintained from the lower to upper cavea so the passage is continuous.
    const openingCenters=[-Math.PI*2,0,Math.PI/2,Math.PI,Math.PI*2];
    for(let bay=0;bay<P.bays;bay++){
      const a0=bay*bayAngle+jointGap,a1=(bay+1)*bayAngle-jointGap;
      const mid=(a0+a1)*.5;
      if(mid>collapseStart&&mid<collapseEnd)continue;
      let pieces=[[a0,a1]];
      for(const center of openingCenters){
        const cut0=center-openingHalfAngle,cut1=center+openingHalfAngle;
        pieces=pieces.flatMap(([lo,hi])=>{
          if(cut1<=lo||cut0>=hi)return [[lo,hi]];
          const remaining=[];
          if(cut0>lo)remaining.push([lo,cut0]);
          if(cut1<hi)remaining.push([cut1,hi]);
          return remaining;
        });
      }
      // Eight compact seating-block vomitoria: two openings in each of the
      // four cavea registers. Their cut-outs repeat through five adjacent
      // courses to form genuine short portals rather than surface decoration.
      // All eight openings share one seating-course datum, creating a
      // deliberate, continuous line across the upper northern seating arc.
      const smallDoorways = SMALL_VOMITORIA_DOORWAYS;
      for(const door of smallDoorways){
        if(row<door.rowStart||row>=door.rowStart+5)continue;
        const rowCenterRx=(innerRx+outerRx)*.5,rowCenterRy=(innerRy+outerRy)*.5;
        const doorMidRow=door.rowStart+2.5,doorRegister=Math.floor(door.rowStart/12);
        const doorMidT=(seatRowDepth*doorMidRow+aisleDepth*doorRegister)/P.seatRadialSpan;
        const doorMidRx=rx0+(rx1-rx0)*doorMidT,doorMidRy=ry0+(ry1-ry0)*doorMidT;
        const {tangent:doorTangent}=smallVomitoriumBasis(doorMidRx,doorMidRy,door.angle);
        const [halfDoorNegative,halfDoorPositive]=ellipseAngleBoundsForTangentWidth(rowCenterRx,rowCenterRy,door.angle,1.15,doorTangent);
        const cut0=door.angle-halfDoorNegative,cut1=door.angle+halfDoorPositive;
        pieces=pieces.flatMap(([lo,hi])=>{
          if(cut1<=lo||cut0>=hi)return [[lo,hi]];
          const remaining=[];
          if(cut0>lo)remaining.push([lo,cut0]);
          if(cut1<hi)remaining.push([cut1,hi]);
          return remaining;
        });
      }

      // Continue each small vomitorium as a real radial seating aisle from
      // its tunnel mouth to the next praecinctio (or the upper cavea edge).
      // This removes the seating courses along the complete stair flight;
      // otherwise the five-course tunnel would discharge into solid seats.
      for(const door of smallDoorways){
        if(row<door.rowStart+4||row>=door.rowStart+12)continue;
        const rowCenterRx=(innerRx+outerRx)*.5,rowCenterRy=(innerRy+outerRy)*.5;
        const doorMidRow=door.rowStart+2.5,doorRegister=Math.floor(door.rowStart/12);
        const doorMidT=(seatRowDepth*doorMidRow+aisleDepth*doorRegister)/P.seatRadialSpan;
        const doorMidRx=rx0+(rx1-rx0)*doorMidT,doorMidRy=ry0+(ry1-ry0)*doorMidT;
        const {tangent:doorTangent}=smallVomitoriumBasis(doorMidRx,doorMidRy,door.angle);
        const [halfAisleNegative,halfAislePositive]=ellipseAngleBoundsForTangentWidth(rowCenterRx,rowCenterRy,door.angle,1.15,doorTangent);
        const cut0=door.angle-halfAisleNegative,cut1=door.angle+halfAislePositive;
        pieces=pieces.flatMap(([lo,hi])=>{
          if(cut1<=lo||cut0>=hi)return [[lo,hi]];
          const remaining=[];
          if(cut0>lo)remaining.push([lo,cut0]);
          if(cut1<hi)remaining.push([cut1,hi]);
          return remaining;
        });
      }
      for(const piece of pieces){
        if(piece[1]-piece[0]>.002)intervals.push(piece);
      }
    }
    const seat=addBayCourse(
      'Cavea | row '+(row+1)+' | 80-bay dressed-stone tread course',
      innerRx,innerRy,outerRx,outerRy,bottom,top,intervals,
      row>rows-7?seatingStone.weathered:
        row%11===10?seatingStone.highlight:
          row%5===3?seatingStone.secondary:seatingStone.main
    );
    seat.castShadow=false;seat.receiveShadow=false;
    seat.userData={rowIndex:row,bayModules:intervals.length,innerRx,innerRy,outerRx,outerRy,treadBottom:bottom,treadTop:top,vomitoriumPortalBand:true};
    if(row>P.seatStart){
      const previousTop=topStart+(P.seatEndTop-topStart)*(seatIndex-1)/(P.seatRows-1);
      // A properly exposed vertical riser face at each bay front. The narrow
      // masonry return is interrupted at the same joints as the tread blocks.
      const riser=addBayCourse(
        'Cavea | row '+(row+1)+' | 80-bay vertical stone risers',
        innerRx-.025,innerRy-.025,innerRx+.105,innerRy+.105,
        previousTop,top,intervals,seatingStone.riser
      );
      riser.castShadow=false;riser.receiveShadow=false;
      riser.userData={rowIndex:row,bayModules:intervals.length,riserBottom:previousTop,riserTop:top,detail:"130 mm exposed stone riser faces with open bay joints"};
    }
  }
  // Build eight short branch passages inside the matching five-course
  // voids. Each passage begins at an annular landing datum and opens through
  // the seating block; two are repeated in each of the four registers.
  const doorwaySpecs = SMALL_VOMITORIA_DOORWAYS;
  const doorwayAisleDepth=3.0;
  const doorwayRowDepth=(P.seatRadialSpan-3*doorwayAisleDepth)/rows;
  for(let i=0;i<doorwaySpecs.length;i++){
    const door=doorwaySpecs[i],midRow=door.rowStart+2.5;
    const register=Math.floor(door.rowStart/12);
    const seatT=(doorwayRowDepth*midRow+doorwayAisleDepth*register)/P.seatRadialSpan;
    const rx=rx0+(rx1-rx0)*seatT,ry=ry0+(ry1-ry0)*seatT;
    // The vomitorium must meet the elliptical annular galleries at their
    // true surface normal. A circular radial/tangent basis is not orthogonal
    // to an ellipse and skews the passage, portal and connector at oblique bays.
    // Splay the left/right branches away from the central axis while
    // keeping the passage, portal, connector and seating cut registered.
    const {tangent,radial}=smallVomitoriumBasis(rx,ry,door.angle);
    // Match the annular praecinctio top exactly; the tunnel floor slab
    // rises 180 mm from this local datum to meet the walkway surface.
    const aisleTop=2.10+door.rowStart*.48;
    const center=new THREE.Vector3(rx*Math.cos(door.angle),aisleTop-.18,ry*Math.sin(door.angle));
    makeSmallSeatingDoorway(caveaCourses,
      'Cavea | small vomitoria doorway '+(i+1)+' | register '+(register+1),
      center,tangent,radial,mats.pale);

    // A short radial connector joins the inner mouth to the outer annular
    // ambulatory. Its inner end overlaps the branch threshold; its outer end
    // overlaps the gallery floor, so the route is physically continuous.
    const registerStartT=(doorwayRowDepth*door.rowStart+doorwayAisleDepth*register)/P.seatRadialSpan;
    // The upper-register branch must cross the inner corridor, the full
    // annular bearing wall and the outer corridor before meeting the stair.
    // The lower register instead begins at the outer edge of the inner
    // ambulatory, so it uses a shorter outward landing and never projects
    // into the arena.
    const connectorLength=register===0?5.20:9.20;
    const connectorStartT=register===0?registerStartT:registerStartT-4.60/P.seatRadialSpan;
    const connectorT=connectorStartT+(connectorLength/2)/P.seatRadialSpan;
    const connectorRx=rx0+(rx1-rx0)*connectorT;
    const connectorRy=ry0+(ry1-ry0)*connectorT;
    const connectorCenter=new THREE.Vector3(
      connectorRx*Math.cos(door.angle),aisleTop-.18,connectorRy*Math.sin(door.angle));
    const connector=new THREE.Mesh(getSharedBoxGeometry(2.30,.36,connectorLength),mats.pale);
    connector.name='Vomitoria network | annular gallery to branch connector '+(i+1);
    connector.position.copy(connectorCenter);
    connector.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      tangent,new THREE.Vector3(0,1,0),radial.clone().negate()));
    connector.castShadow=true;connector.receiveShadow=true;caveaAisles.add(connector);
    connector.userData={networkEdge:true,from:'outer annular gallery',to:'secondary vomitorium branch',
      clearWidth:2.30,continuousWalkingSurface:true,register:register+1};
  }
  // All four small-vomitorium registers descend from the BACK
  // (seating-side) portal into the matching ring-wall bearing floors.
  // The uppermost pair lands on the existing row-36 ring-wall level.
  for(let doorIndex=0;doorIndex<doorwaySpecs.length;doorIndex++){
    const door=doorwaySpecs[doorIndex];
    const register=Math.floor(door.rowStart/12);
    const midRow=door.rowStart+2.5;
    const seatRowDepth=(P.seatRadialSpan-3*3.0)/rows;
    const midT=(seatRowDepth*midRow+3.0*register)/P.seatRadialSpan;
    const midRx=rx0+(rx1-rx0)*midT,midRy=ry0+(ry1-ry0)*midT;
    const {radial}=smallVomitoriumBasis(midRx,midRy,door.angle);
    const inward=radial.clone().negate().normalize();
    const up=new THREE.Vector3(0,1,0);
    const localTangent=up.clone().cross(inward).normalize();
    const basis=new THREE.Matrix4().makeBasis(localTangent,up,inward);
    const aisleTop=2.10+door.rowStart*.48;
    const portalTop=aisleTop+1.92; // raised back/seating-side mouth of the stepped passage
    const floorTop=1.84+door.rowStart*.48;
    const center=new THREE.Vector3(midRx*Math.cos(door.angle),aisleTop-.18,midRy*Math.sin(door.angle));
    const stairGroup=new THREE.Group();
    stairGroup.name="Small vomitorium "+(doorIndex+1)+" | back-side stair descending into lower ring-wall floor";
    stairGroup.position.copy(center);
    stairGroup.quaternion.setFromRotationMatrix(basis);
    caveaAisles.add(stairGroup);

    // The bearing floors are the annular floors at rows 12, 24 and 36.
    // The uppermost vomitoria connect back to the row-36 floor, not to a
    // fictitious row-48 floor beyond the outer edge of the cavea.
    const targetRow=door.rowStart>=36?36:door.rowStart+12;
    const targetT=targetRow/P.caveaRows;
    const ringOffset=targetRow===12?-1.25:targetRow===36?1.25:0;
    const ringRx=P.arenaRx+3+(P.outerRx-8-(P.arenaRx+3))*targetT+ringOffset;
    const ringRy=P.arenaRy+3+(P.outerRy-8-(P.arenaRy+3))*targetT+ringOffset;
    const floorInnerRx=ringRx+.72-1.55;
    const floorInnerRy=ringRy+.72-1.55;
    const floorEdge=new THREE.Vector3(floorInnerRx*Math.cos(door.angle),floorTop,
      floorInnerRy*Math.sin(door.angle));
    const floorEdgeZ=floorEdge.clone().sub(center).dot(inward);
    const startZ=-1.92; // first tread begins flush with the raised back portal
    const endZ=floorEdgeZ-.35; // final tread overlaps the extended ring-wall floor
    const run=Math.abs(endZ-startZ);
    const stepCount=10;
    const treadDepth=run/stepCount;
    const rise=(portalTop-floorTop)/stepCount;
    const stairWidth=2.30;

    // Extend the bearing-floor deck outward at each receiving level,
    // including both sides of the uppermost small-vomitorium pair. The slab
    // overlaps the existing annular floor beneath the final stair treads.
    const extensionLength=3.65;
    const extension=new THREE.Mesh(
      getSharedBoxGeometry(3.10,1.06,extensionLength),mats.tufa);
    extension.name="Ring-wall level "+(register+1)+" | radial floor extension for small vomitorium "+(doorIndex+1);
    extension.position.copy(center).addScaledVector(inward,floorEdgeZ-extensionLength/2+.15);
    extension.position.y=floorTop-.53;
    extension.quaternion.setFromRotationMatrix(basis);
    extension.castShadow=true;extension.receiveShadow=true;
    structural.add(extension);
    extension.userData={walkingSurfaceY:floorTop,radialFloorExtension:true,
      ringWallLevel:register+1,doorwayIndex:doorIndex+1,overlapsAnnularBearingFloor:true};

    // The ten treads and twenty cheek blocks are repeated, dimension-identical
    // masonry units. Instance them per stair flight to cut draw calls while
    // preserving every block's exact position, dimensions and shadow casting.
    const treadInstances = new THREE.InstancedMesh(
      getSharedBoxGeometry(stairWidth, rise + .06, treadDepth + .06),
      mats.pale,
      stepCount
    );
    const cheekInstances = new THREE.InstancedMesh(
      getSharedBoxGeometry(.18, rise + .42, treadDepth + .06),
      mats.tufa,
      stepCount * 2
    );
    const stairDummy = new THREE.Object3D();
    const treadLabels = [];
    const cheekLabels = [];
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
      const top = portalTop - (stepIndex + 1) * rise;
      const z = startZ - (stepIndex + .5) * treadDepth;
      stairDummy.position.set(0, top - (rise + .06) / 2 - (aisleTop - .18), z);
      stairDummy.quaternion.identity();
      stairDummy.scale.set(1, 1, 1);
      stairDummy.updateMatrix();
      treadInstances.setMatrixAt(stepIndex, stairDummy.matrix);
      treadLabels.push("Small vomitorium " + (doorIndex + 1)
        + " | descending ring-wall stair tread " + (stepIndex + 1) + " of " + stepCount);

      for (const [sideIndex, side] of [-1, 1].entries()) {
        stairDummy.position.set(
          side * (stairWidth / 2 - .09),
          top + .21 - (aisleTop - .18),
          z
        );
        stairDummy.updateMatrix();
        const instanceIndex = stepIndex * 2 + sideIndex;
        cheekInstances.setMatrixAt(instanceIndex, stairDummy.matrix);
        cheekLabels.push("Small vomitorium " + (doorIndex + 1)
          + " | descending stair cheek " + (stepIndex + 1) + " | "
          + (side < 0 ? "left" : "right"));
      }
    }
    treadInstances.instanceMatrix.needsUpdate = true;
    cheekInstances.instanceMatrix.needsUpdate = true;
    treadInstances.castShadow = cheekInstances.castShadow = true;
    treadInstances.receiveShadow = cheekInstances.receiveShadow = true;
    treadInstances.name = "Small vomitorium " + (doorIndex + 1) + " | instanced descending stair treads";
    cheekInstances.name = "Small vomitorium " + (doorIndex + 1) + " | instanced descending stair cheeks";
    treadInstances.userData = { type: "descending stair treads", instanceLabels: treadLabels };
    cheekInstances.userData = { type: "descending stair cheeks", instanceLabels: cheekLabels };
    stairGroup.add(treadInstances, cheekInstances);
    stairGroup.userData={networkEdge:true,from:"small vomitorium back/seating-side portal",
      to:"extended lower ring-wall bearing floor",startElevation:portalTop,
      endElevation:floorTop,ringWallLevel:register+1,doorwayIndex:doorIndex+1,
      descendingFlight:true,continuousToExtendedFloor:true};
  }

  // Four radial vomitoria align with the 48 structural seating pitches.
  // The southern route is progressively lost in the collapsed seating sector;
  // the north, east and west flights remain continuous to the upper cavea.
  const aisleDepth=3.0,seatRowDepth=(P.seatRadialSpan-3*aisleDepth)/rows;
  // Each cardinal stair flight repeats the same full-rise tread geometry.
  // One instanced draw per flight preserves every tread transform and shadow
  // while replacing roughly 186 individual draw calls with four.
  const primaryStairFlights = Array.from({ length: 4 }, (_, lane) => {
    // Lane 3 is the southern cardinal stairway; leave its seating sector
    // collapsed and build only the north, east and west primary flights.
    if (lane === 3) return null;
    const count = rows;
    const flight = new THREE.InstancedMesh(
      getSharedBoxGeometry(8.64, .48, .98),
      stairMaterials.tread,
      count
    );
    flight.name = "Primary radial stair | lane " + (lane + 1) + " | instanced full-rise treads";
    flight.castShadow = true;
    flight.receiveShadow = true;
    flight.userData = {
      type: "primary radial stair treads",
      lane: lane + 1,
      instanceLabels: Array.from({ length: count }, (_, row) =>
        "Primary radial stair | lane " + (lane + 1) + " | full-rise tread " + (row + 1))
    };
    seating.add(flight);
    return flight;
  });
  const stairDummy = new THREE.Object3D();
  for(let row=0;row<rows;row++){
    // Stair treads follow the exact same compressed row-and-aisle mapping
    // as the seating courses. Uniform radial spacing made the stairs drift
    // out of their openings and appear to pierce the seating blocks.
    const register=Math.floor(row/12);
    const seatT=(seatRowDepth*(row+.5)+aisleDepth*register)/P.seatRadialSpan;
    const rx=rx0+(rx1-rx0)*seatT,ry=ry0+(ry1-ry0)*seatT;
    const treadTop=2.10+row*.48,stepY=treadTop-.24;
    for(let lane=0;lane<4;lane++){
      if (lane === 3) continue;
      const a=lane*Math.PI/2,p=ellipse(rx,ry,a,0);
      // The tread remains just inside the paired retaining-wall faces.
      stairDummy.position.set(p.x, stepY, p.z);
      stairDummy.rotation.set(0, -(a + Math.PI / 2), 0);
      stairDummy.scale.set(1, 1, 1);
      stairDummy.updateMatrix();
      primaryStairFlights[lane].setMatrixAt(row, stairDummy.matrix);
    }
  }
  for (const flight of primaryStairFlights) {
    if (flight) flight.instanceMatrix.needsUpdate = true;
  }
  // The four cardinal radial stairways are built as matching stepped
  // retaining-wall pairs. Each route follows the compressed cavea row datum;
  // each pair stops at the praecinctiones so the annular landings stay open.
  for(let lane=0;lane<4;lane++){
    if (lane === 3) continue; // remove the southern primary stairway entirely
    // Keep a clearly visible 0.20 m reveal between each 8.64 m tread
    // edge and its retaining wall. The side gap is continuous through every
    // flight register and remains open across the praecinctio landings.
    const stairAngle=lane*Math.PI/2,wallThickness=.42,wallOffset=4.73;
    const stairWalls=new THREE.Group();
    stairWalls.name='Primary radial stair | lane '+(lane+1)+' | stepped retaining-wall pair';
    stairWalls.rotation.y=-stairAngle;
    seating.add(stairWalls);
    // In each rotated stair group, local +X is the lane's radial axis.
    // East/west routes therefore use the ellipse X radius; north/south
    // routes must use its Y radius. Using rx for every lane displaced the
    // north/south retaining walls away from their actual tread centre-lines.
    const laneUsesXRadius=lane===0||lane===2;
    const radialStart=laneUsesXRadius?rx0:ry0;
    const radialEnd=laneUsesXRadius?rx1:ry1;
    for(let register=0;register<4;register++){
      if(lane===3&&register===3)continue;
      const firstRow=register*12,lastRow=firstRow+11;
      // Within one seating register, both radial tread centres and their
      // top elevations advance at a constant pitch. The intermediate profile
      // samples therefore lie on one straight line; feeding all twelve to
      // ShapeUtils creates zero-area triangles without changing the outline.
      // Keep only the exact first and last profile points so the extruded
      // retaining wall has the same silhouette and a clean triangulation.
      const firstProfileT=(seatRowDepth*(firstRow+.5)+aisleDepth*register)/P.seatRadialSpan;
      const lastProfileT=(seatRowDepth*(lastRow+.5)+aisleDepth*register)/P.seatRadialSpan;
      const firstProfileRadial=radialStart+(radialEnd-radialStart)*firstProfileT;
      const lastProfileRadial=radialStart+(radialEnd-radialStart)*lastProfileT;
      const firstProfileTop=2.10+firstRow*.48+.20;
      const lastProfileTop=2.10+lastRow*.48+.20;
      const firstT=(seatRowDepth*firstRow+aisleDepth*register)/P.seatRadialSpan;
      const lastT=(seatRowDepth*(lastRow+1)+aisleDepth*register)/P.seatRadialSpan;
      const x0=radialStart+(radialEnd-radialStart)*firstT;
      const x1=radialStart+(radialEnd-radialStart)*lastT;
      for(const side of [-1,1]){
        const shape=new THREE.Shape();
        shape.moveTo(x0,1.84);
        shape.lineTo(x1,1.84);
        shape.lineTo(lastProfileRadial,lastProfileTop);
        shape.lineTo(firstProfileRadial,firstProfileTop);
        shape.lineTo(x0,1.84);
        const geometry=new THREE.ExtrudeGeometry(shape,{depth:wallThickness,bevelEnabled:false,curveSegments:1});
        geometry.translate(0,0,-wallThickness/2);
        const wall=new THREE.Mesh(geometry,stairMaterials.edge);
        wall.name='Primary radial stair | lane '+(lane+1)+' | '+(side<0?'left':'right')+' continuous stepped retaining wall | register '+(register+1);
        wall.position.z=side*wallOffset;
        wall.castShadow=true;wall.receiveShadow=true;
        stairWalls.add(wall);
        wall.userData={primaryStair:true,axis:stairAngle,register:register+1,
          followsCaveaRowPitch:true,terminatesAtPraecinctio:true};
      }
    }
  }
  // Restore a continuous walking deck across each of the three radial
  // praecinctio crossings. The seating courses and retaining-wall flights
  // intentionally stop at these 3 m circulation bands; without these local
  // bridges the four primary stair routes have a visible break at every tier.
  // Each landing is registered to the same compressed radial datum and top
  // elevation as the adjoining stair treads and annular praecinctio floor.
  for (const [registerIndex, row] of [12, 24, 36].entries()) {
    const t = (seatRowDepth * row + aisleDepth * registerIndex) / P.seatRadialSpan
      + (aisleDepth / P.seatRadialSpan) * 0.5;
    const landingRx = rx0 + (rx1 - rx0) * t;
    const landingRy = ry0 + (ry1 - ry0) * t;
    const landingTop = 1.84 + .26 + row * .48;
    for (let lane = 0; lane < 4; lane++) {
      // No southern primary stairway or associated praecinctio landing decks.
      if (lane === 3) continue;
      const angle = lane * Math.PI / 2;
      const landing = new THREE.Mesh(
        getSharedBoxGeometry(8.64, .52, aisleDepth + .18), stairMaterials.landing
      );
      landing.name = 'Primary radial stair | lane ' + (lane + 1)
        + ' | praecinctio ' + registerIndex + ' continuous landing deck';
      landing.position.set(
        landingRx * Math.cos(angle),
        landingTop - .26,
        landingRy * Math.sin(angle)
      );
      // Match the doubled stair-tread basis: the 8.64 m side runs across the
      // stair (tangent), while the 3.18 m aisle depth runs radially.
      landing.rotation.y = -(angle + Math.PI / 2);
      landing.castShadow = true;
      landing.receiveShadow = true;
      landing.userData = {
        primaryStair: true, radialLanding: true,
        register: registerIndex + 1, walkingSurfaceY: landingTop,
        clearWidth: 8.64, bridgesPraecinctio: true
      };
      caveaAisles.add(landing);
    }
  }

  // Three full-depth praecinctiones separate the four 12-row seating
  // registers. They follow the surviving northern arc, retain the collapsed
  // southern void, and leave clear mouths at all three radial vomitoria.
  for(const [index,row] of [12,24,36].entries()){
    const aisleDepth=3.0,seatRowDepth=(P.seatRadialSpan-3*aisleDepth)/rows;
    const t0=(seatRowDepth*row+aisleDepth*index)/P.seatRadialSpan;
    const t1=t0+aisleDepth/P.seatRadialSpan;
    const rxi=rx0+(rx1-rx0)*t0,ryi=ry0+(ry1-ry0)*t0;
    const rxo=rx0+(rx1-rx0)*t1,ryo=ry0+(ry1-ry0)*t1;
    const y=1.84+.26+row*.48;
    const meanRadius=Math.sqrt(((rxi+rxo)*.5)*((ryi+ryo)*.5));
    const halfOpen=Math.asin(4.90/meanRadius);
    const collapseStart=THREE.MathUtils.degToRad(200-22*(row/rows));
    const collapseEnd=THREE.MathUtils.degToRad(340+22*(row/rows));
    let arcs=[[0.035,collapseStart],[collapseEnd,Math.PI*2-0.035]];
    // Keep the cardinal radial stair mouths open through each praecinctio.
    // The small vomitoria terminate at their seating-side portals.
    for(const center of [0,Math.PI/2,Math.PI]){
      arcs=arcs.flatMap(([lo,hi])=>{
        const a0=center-halfOpen,a1=center+halfOpen;
        if(a1<=lo||a0>=hi)return [[lo,hi]];
        const out=[];if(a0>lo)out.push([lo,a0]);if(a1<hi)out.push([a1,hi]);return out;
      });
    }
    for(const [a0,a1] of arcs){
      if(a1-a0>.01)addSectorSolid(caveaAisles,
        'Praecinctio | gallery '+(index+1)+' | continuous northern aisle',
        rxi,ryi,rxo,ryo,y-.28,y,a0,a1,mats.concrete,Math.max(24,Math.ceil((a1-a0)*64)));
    }
    // Lateral arched gallery entrances are built in circulation.js as real
    // openings through the passage cheek walls. Do not place a transverse
    // panel across the radial walking route at this landing.
  }

  // The uppermost vomitorium aisles discharge onto a surviving northern
  // perimeter promenade. It meets the radial stair heads at the same top
  // cavea datum, so the final register also has a continuous onward route.
  const upperCollapseStart=THREE.MathUtils.degToRad(200-22*(36/rows));
  const upperCollapseEnd=THREE.MathUtils.degToRad(340+22*(36/rows));
  for(const [a0,a1] of [[.035,upperCollapseStart],[upperCollapseEnd,Math.PI*2-.035]]){
    addSectorSolid(caveaAisles,
      'Upper cavea | perimeter landing linking secondary aisles to radial stair heads',
      rx1-.35,ry1-.35,rx1+2.65,ry1+2.65,
      P.seatEndTop-.26,P.seatEndTop,a0,a1,mats.concrete,Math.max(48,Math.ceil((a1-a0)*96)));
  }

}
async function yieldBuildStage(message) {
  if (visualCapture) {
    // Keep capture-mode progress visible and yield actual task turns between
    // procedural stages. A single animation-frame promise resumes as a
    // microtask and can immediately monopolise the page again; two timer
    // turns let Playwright and browser rendering tasks observe readiness.
    completedBuildStages = Math.min(completedBuildStages + 1, totalBuildStages);
    loadingTitle.textContent = message;
    loadingProgress.style.width = (completedBuildStages / totalBuildStages * 100) + "%";
    status.textContent = message;
    await new Promise(resolve => setTimeout(resolve, 0));
    await new Promise(resolve => setTimeout(resolve, 0));
    return;
  }
  completedBuildStages = Math.min(completedBuildStages + 1, totalBuildStages);
  loadingTitle.textContent = message;
  loadingProgress.style.width = (completedBuildStages / totalBuildStages * 100) + "%";
  status.textContent = message;
  // Avoid culling custom procedural meshes until the final bounds pass.
  scene.traverse(object => {
    if (object.isMesh) object.frustumCulled = false;
  });
  // Render each newly completed construction phase, then hold it on screen
  // long enough to read as a deliberate rise rather than a single flash.
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  await new Promise(resolve => setTimeout(resolve, 560));
  await new Promise(resolve => requestAnimationFrame(resolve));
}

async function site() {
  groundMesh = buildColosseumSetting(architecture, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Preparing inner galleries…");
  if (!quickCapture) {
    const innerStructureMaterials = {
      ...mats,
      // The annular arcades and upper rings are a separate masonry system
      // from the receiving wall. Give their stone roles independent mineral
      // grain and warm limestone/tufa values without touching cavea timber,
      // seating, arena or the rest of the scene palette.
      pale: createArchitecturalGreyMaterial(mats.pale, 0xd0d7d8, 263, 0.056, 0.96),
      tufa: createArchitecturalGreyMaterial(mats.tufa, 0xa1adb1, 277, 0.070, 0.985),
      brick: createArchitecturalGreyMaterial(mats.brick, 0x907b76, 293, 0.074, 0.99),
      concrete: createArchitecturalGreyMaterial(mats.concrete, 0x9aa6aa, 307, 0.044, 0.99)
    };
    buildInnerStructure(structuralVaults, innerStructureMaterials);
  await yieldBuildStage("Building radial support masonry…");
    // Keep the full radial-support and southern fragment systems in normal
    // previews; the quick evidence build only needs the concentric wall rings.
    buildRadialSupports(radialSupports, mats);
  await yieldBuildStage("Building the southern exposed structure…");
    buildSouthernInterior(southernInterior, mats);
  await yieldBuildStage("Building the inner receiving wall…");
  }
  buildInnerWallFoundation(innerWall, mats);
  await yieldBuildStage("Building the southern outer-wall fragments…");
  let southernTriangleEndAngleDegrees = 375;
  if (!quickCapture) {
    const southernOuterReturn = buildSouthernOuterTriangleFirstStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
    southernTriangleEndAngleDegrees = southernOuterReturn.userData.baseEndAngleDegrees;
    buildSouthernOuterTriangleSecondStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
    buildSouthernOuterTriangleThirdStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
    buildSouthernOuterTriangleFourthStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building the middle circulation arcade…");
  }
  middleWall = buildIntermediateArcade(outerFacade, mats, OUTER_RECEIVING_DATUM);
  buildSouthernInterwallGroundRemnants(architecture, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building upper northern circulation…");
  if (!quickCapture) {
    buildIntermediateArcadeSecondStorey(middleWall, mats, OUTER_RECEIVING_DATUM);
    buildNorthernThirdStoreyPaving(middleWall, mats, OUTER_RECEIVING_DATUM);
    buildNorthernUpperDeckPlatform(architecture, mats, OUTER_RECEIVING_DATUM);
    buildNorthernRoomOne(architecture, mats, OUTER_RECEIVING_DATUM);
    buildNorthernRoomTwo(architecture, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building annular corridors and radial vaults…");
  }
  // Storey 3 middle-wall masonry is intentionally omitted; Storeys 1 and 2 remain.
  // Keep both annular corridors open and complete their radial circulation
  // with continuous groin cross-vaults between inner-middle and middle-outer
  // walls. The vault builder matches each wall opening independently.
  buildFirstStoreyAnnularVaults(structuralVaults, mats, OUTER_RECEIVING_DATUM);
  middleOuterCrossVault = buildFirstStoreyRadialVaultWebs(structural, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building the outer façade · storey 1…");
  middleOuterCrossVault.name = "Storeys 1–2 | connected northern radial cross-vaults";
  if (!quickCapture) {
    const secondStoreyVaults = buildFirstStoreyRadialVaultWebs(structural, mats, OUTER_RECEIVING_DATUM, { storey: 2, verticalOffset: 12 });
    structural.remove(secondStoreyVaults);
    for (const mesh of [...secondStoreyVaults.children]) {
      mesh.position.y += secondStoreyVaults.position.y;
      middleOuterCrossVault.add(mesh);
    }
    middleOuterCrossVault.userData.secondStorey = secondStoreyVaults.userData;
  }
  // Storey 3 connecting cross-vaults and their top infill are intentionally omitted.
  const outerFirstStoreyWall = buildOuterFacadeFirstStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
  buildOuterWallBase(
    outerWall,
    mats,
    outerFirstStoreyWall.userData.terminalFootAngleDegrees,
    southernTriangleEndAngleDegrees
  );
  await yieldBuildStage("Building the outer façade · storey 2…");
  buildOuterFacadeSecondStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building the outer façade · storey 3…");
  // Storey 3 continues the established northern exterior order from the
  // Storey 2 bearing course; the southern surviving arc remains excluded.
  buildOuterFacadeThirdStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Building the attic and velarium details…");
  // Storey 4 is the solid north-only attic, carried directly by the Storey 3 crown.
  buildOuterFacadeFourthStorey(outerWall, mats, OUTER_RECEIVING_DATUM);
  await yieldBuildStage("Finishing the cavea and arena…");
  // The source 210° surviving arc faces -Z. The shared outerFacade parent
  // rotates it 180° so the complete outer and middle walls face project north (+Z).
  if (!quickCapture) {
    cavea();
    const arenaSystem=buildArenaSystem(architecture,mats);
    hypogeum=arenaSystem.hypogeum;
    arenaMesh=arenaSystem.deck;
  await yieldBuildStage("Finalising geometry and lighting…");
    podiumMesh=arenaSystem.podium;
  }
}
async function initializeScene() {
  await site();

// Compute bounds before the first render, then cull only meshes with finite
// spheres. Invalid custom geometry remains drawable without breaking rendering.
scene.traverse(object => {
  if (!object.isMesh) return;
  const geometry = object.geometry;
  object.frustumCulled = false;
  if (!geometry || typeof geometry.computeBoundingSphere !== "function") {
    return;
  }
  if (!geometry.boundingBox && typeof geometry.computeBoundingBox === "function") geometry.computeBoundingBox();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const bounds = geometry.boundingSphere;
  if (bounds
    && Number.isFinite(bounds.radius)
    && bounds.radius >= 0
    && Number.isFinite(bounds.center.x)
    && Number.isFinite(bounds.center.y)
    && Number.isFinite(bounds.center.z)) {
    object.frustumCulled = true;
  }
});

// Theme changes affect both the surrounding workspace and the rendered model.
// Dark remains the default; white mode uses a cool neutral studio background and
// lighter stone values so the architecture stays legible on phone screens.
const themePalettes = {
  dark: { background:"#aebbc1", ground:0x77766b, travertine:0xb89a6b, pale:0xd0b68a, tufa:0x766653, concrete:0x655744, brick:0x98583c, wood:0x65452b, sand:0xd0b68a, dark:0x30271d },
  light:{ background:"#e3e8e9", ground:0xc9c7be, travertine:0xc9b38e, pale:0xe2d2b5, tufa:0x93816a, concrete:0x8d806e, brick:0xb9785a, wood:0x896746, sand:0xe2d2b5, dark:0x62584d }
};
// Many architectural builders create their own material instances from the
// shared palette. Keep their original colours so both themes can be switched
// without flattening the material distinctions or permanently tinting them.
let themedMaterials = null;
const paletteMaterials = new Set(Object.values(mats));
function applyTheme(theme) {
  activeTheme = theme === "light" ? "light" : "dark";
  const palette = themePalettes[activeTheme];
  scene.background.set(palette.background);
  scene.fog.color.set(palette.background);
  for (const key of ["ground","travertine","pale","tufa","concrete","brick","wood","sand","dark"]) mats[key].color.setHex(palette[key]);
  // Do not render here: applyTheme("dark") runs before the scene bounds and
  // capture setup are normalised. The first frame is rendered after setup.
}
applyTheme("dark");

// Declare the demand-render scheduler before the initial time-of-day update
// calls requestRender(); keeping this above that call avoids the let TDZ.
let renderFrameId = 0;
const dayTimeInput=document.querySelector("#day-time");
const dayTimeLabel=document.querySelector("#day-time-label");
const timeInputStep = Number(dayTimeInput.step) || 1;
const timeLightingScratch = {
  sunPosition: new THREE.Vector3(),
  moonDirection: new THREE.Vector3(),
  sunColor: new THREE.Color(),
  warmSun: new THREE.Color(0xffd0ad),
  goldenSun: new THREE.Color(0xffad59),
  daylightNight: new THREE.Color(0x9db8e0),
  daylightGolden: new THREE.Color(0xffd4a1),
  groundNight: new THREE.Color(0x46505d),
  groundGolden: new THREE.Color(0xb98d69),
  fillNight: new THREE.Color(0x9aaccd),
  fillGolden: new THREE.Color(0xffc98c),
  zenith: new THREE.Color(),
  horizon: new THREE.Color(),
  zenithNight: new THREE.Color(0x081326),
  zenithTwilight: new THREE.Color(0x596b7a),
  zenithGolden: new THREE.Color(0x9a806d),
  horizonNight: new THREE.Color(0x26364b),
  horizonTwilight: new THREE.Color(0xd8b7a3),
  horizonGolden: new THREE.Color(0xf2b77f)
};

const formatClock=n=>{const wholeMinutes=Math.floor(n);return String(Math.floor(wholeMinutes/60)%24).padStart(2,"0")+":"+String(wholeMinutes%60).padStart(2,"0");};
function applyTimeOfDay(minutes,refreshShadows=true){
  const minuteOfDay=((minutes%1440)+1440)%1440,hour=minuteOfDay/60;
  const day=THREE.MathUtils.clamp(Math.sin((hour-6)/12*Math.PI),0,1),night=1-day;
  const sunriseGlow=Math.exp(-Math.pow((hour-6.65)/1.35,2));
  const sunsetGlow=Math.exp(-Math.pow((hour-17.15)/1.55,2));
  const twilight=Math.max(sunriseGlow,sunsetGlow);
  // A broad, continuous golden-hour envelope keeps the warm light gradual
  // instead of switching colour abruptly at a clock-time boundary.
  const goldenHour=Math.max(
    THREE.MathUtils.smoothstep(hour,15.0,16.4)*(1-THREE.MathUtils.smoothstep(hour,18.0,19.15)),
    THREE.MathUtils.smoothstep(hour,5.0,6.15)*(1-THREE.MathUtils.smoothstep(hour,7.35,8.5))
  );
  const angle=(hour-6)/12*Math.PI;
  const { sunPosition, moonDirection, sunColor } = timeLightingScratch;
  sunPosition.set(Math.cos(angle)*260,Math.sin(angle)*270,90);
  sun.position.copy(sunPosition);
  moon.position.copy(sunPosition).negate();
  moonDirection.copy(sunPosition).negate().normalize();
  sunColor.set(0xfffaf2)
    .lerp(timeLightingScratch.warmSun,twilight*.42)
    .lerp(timeLightingScratch.goldenSun,goldenHour*.72);
  sun.color.copy(sunColor);
  sun.intensity=2.15*Math.pow(day,.72)+.20*twilight;
  daylight.intensity=.42+day*1.18-goldenHour*.22;
  daylight.color.set(0xffffff)
    .lerp(timeLightingScratch.daylightNight,night*.62)
    .lerp(timeLightingScratch.daylightGolden,goldenHour*.38);
  daylight.groundColor.set(0x858b8e)
    .lerp(timeLightingScratch.groundNight,night*.72)
    .lerp(timeLightingScratch.groundGolden,goldenHour*.30);
  fill.color.set(0xeaf0f3).lerp(timeLightingScratch.fillNight,night)
    .lerp(timeLightingScratch.fillGolden,goldenHour*.42);
  fill.intensity=.18+day*.22;
  moon.intensity=.34*Math.pow(night,1.4);
  const { zenith, horizon } = timeLightingScratch;
  zenith.set(0x66869a)
    .lerp(timeLightingScratch.zenithNight,night*.94)
    .lerp(timeLightingScratch.zenithTwilight,twilight*.55)
    .lerp(timeLightingScratch.zenithGolden,goldenHour*.28);
  horizon.set(0xc5ced0)
    .lerp(timeLightingScratch.horizonNight,night*.86)
    .lerp(timeLightingScratch.horizonTwilight,twilight*.42)
    .lerp(timeLightingScratch.horizonGolden,goldenHour*.66);
  skyUniforms.uZenith.value.copy(zenith);skyUniforms.uHorizon.value.copy(horizon);
  skyUniforms.uSunDirection.value.copy(sunPosition).normalize();
  skyUniforms.uMoonDirection.value.copy(moonDirection);
  skyUniforms.uSunColor.value.copy(sunColor);
  // Keep the solar disc strictly within daylight; twilight colours remain, but the sun disappears at/below the horizon.
  skyUniforms.uSunGlow.value=day;
  skyUniforms.uMoonOpacity.value=THREE.MathUtils.smoothstep(night,0.12,0.82)*0.96;
  stars.material.opacity=THREE.MathUtils.smoothstep(night,.18,.88)*.92;
  scene.background.copy(horizon);scene.fog.color.copy(horizon);
  const sliderMinutes = String(
    Math.round(minuteOfDay / timeInputStep) * timeInputStep % 1440
  );
  if (dayTimeInput.value !== sliderMinutes) dayTimeInput.value = sliderMinutes;
  const period=hour<5||hour>=20?"Night":hour<7.5?"Sunrise":hour<11?"Morning":hour<15.5?"Midday":hour<18.5?"Golden hour":"Sunset";
  const label = period+" · "+formatClock(minuteOfDay);
  if (dayTimeLabel.textContent !== label) dayTimeLabel.textContent = label;
  if(refreshShadows&&renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
  requestRender();
}
const playbackButton=document.querySelector("#toggle-time-playback");
let timePlaybackFrame=0,lastPlaybackTimestamp=0,playbackMinutes=0,lastShadowRefresh=0;
function stopTimePlayback(){
  if(timePlaybackFrame)cancelAnimationFrame(timePlaybackFrame);
  timePlaybackFrame=0;lastPlaybackTimestamp=0;playbackMinutes=0;lastShadowRefresh=0;
  playbackButton.setAttribute("aria-pressed","false");
  playbackButton.setAttribute("aria-label","Play time of day");
  playbackButton.title="Play time of day";
}
function timePlaybackTick(timestamp){
  if(!timePlaybackFrame)return;
  if(!lastPlaybackTimestamp)lastPlaybackTimestamp=timestamp;
  const elapsed=Math.min((timestamp-lastPlaybackTimestamp)/1000,.1);
  lastPlaybackTimestamp=timestamp;
  playbackMinutes=(playbackMinutes+elapsed*12)%1440; // Continuous twelve-minute-per-second simulation.
  // Refresh the cached sun shadow at 20 Hz while the sun moves. This
  // keeps animated shadow edges fluid without forcing a costly shadow render
  // on every display frame, especially on mobile GPUs.
  const refreshShadows=timestamp-lastShadowRefresh>=50;
  if(refreshShadows)lastShadowRefresh=timestamp;
  applyTimeOfDay(playbackMinutes,refreshShadows);
  timePlaybackFrame=requestAnimationFrame(timePlaybackTick);
}
function startTimePlayback(){
  if(timePlaybackFrame||(visualCapture && !cameraStabilityCapture))return;
  playbackButton.setAttribute("aria-pressed","true");
  playbackButton.setAttribute("aria-label","Pause time of day");
  playbackButton.title="Pause time of day";
  lastPlaybackTimestamp=0;
  playbackMinutes=Number(dayTimeInput.value);
  lastShadowRefresh=0;
  timePlaybackFrame=requestAnimationFrame(timePlaybackTick);
}
playbackButton.addEventListener("click",()=>{
  if(timePlaybackFrame){stopTimePlayback();requestRender();return;}
  startTimePlayback();
});
dayTimeInput.addEventListener("input",()=>{
  if(timePlaybackFrame)stopTimePlayback();
  applyTimeOfDay(Number(dayTimeInput.value));
});
applyTimeOfDay(510);

const allMaterialSet = new Set();
scene.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(material=>allMaterialSet.add(material));}});
const allMaterials = [...allMaterialSet];
themedMaterials = allMaterials
  .filter(material => material.color && !paletteMaterials.has(material))
  .map(material => [material, material.color.clone()]);
// Re-apply the selected theme now that every builder-owned material is known.
applyTheme(activeTheme);
const sectionPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
let savedSectionView = null;
// Complete the capture API after the scene and clipping materials are built.
if (visualCapture) {
  Object.assign(window.__colosseumVisualCapture, { sectionPlane, allMaterials });
}
document.querySelector("#toggle-seating").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active)); seating.visible=active; if(visualCapture)renderer.render(scene,camera);
});
document.querySelector("#toggle-structure").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active)); structural.visible=active; if(visualCapture)renderer.render(scene,camera);
});
document.querySelector("#toggle-inner-wall").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active)); innerWall.visible=active; if(visualCapture)renderer.render(scene,camera);
});
document.querySelector("#toggle-middle-wall").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active));
  if(middleWall) middleWall.visible=active;
  if(visualCapture)renderer.render(scene,camera);
});
document.querySelector("#toggle-outer-wall").addEventListener("click",e=>{
  const active=e.currentTarget.getAttribute("aria-pressed")!=="true";
  e.currentTarget.setAttribute("aria-pressed",String(active));
  outerWall.visible=active;
  if(visualCapture)renderer.render(scene,camera);
});
const narrowViewport = () => viewport.clientWidth < 700;
const exteriorView = () => narrowViewport()
  ? { position: new THREE.Vector3(0, 180, -440), target: new THREE.Vector3(0, 18, 0) }
  : { position: new THREE.Vector3(0, 112, -245), target: new THREE.Vector3(0, 18, 0) };
const sectionView = () => narrowViewport()
  ? { position: new THREE.Vector3(205, 54, 0), target: new THREE.Vector3(0, 13, 0) }
  : { position: new THREE.Vector3(44, 42, -105), target: new THREE.Vector3(0, 13, 0) };
const structuralInspectionView = () => narrowViewport()
  ? { position: new THREE.Vector3(150, 112, -205), target: new THREE.Vector3(0, 14, -12) }
  : { position: new THREE.Vector3(132, 104, -178), target: new THREE.Vector3(0, 14, -12) };
// The Inside arena control is a visibility toggle, like the other layer
// controls. It exposes the hypogeum by hiding the site ground and arena deck;
// it deliberately leaves the user's current camera position and target alone.
let savedInteriorGroundVisibility = true;
let savedInteriorArenaVisibility = true;
let savedInteriorFoundationVisibility = true;
let savedInteriorCameraPosition = null;
let savedInteriorCameraTarget = null;
let interiorViewActive = false;
const interiorButton = document.querySelector("#view-arena-interior");
// Used by Exit, Reset and Section transitions so every route out of the
// interior view restores the exact layer visibility captured on entry.
function restoreInteriorLayers() {
  if (groundMesh) groundMesh.visible = savedInteriorGroundVisibility;
  if (arenaMesh) arenaMesh.visible = savedInteriorArenaVisibility;
  const foundation = hypogeum?.getObjectByName("Arena foundation | continuous elliptical bearing collar");
  if (foundation) foundation.visible = savedInteriorFoundationVisibility;
  savedInteriorCameraPosition = null;
  savedInteriorCameraTarget = null;
  savedInteriorGroundVisibility = true;
  savedInteriorArenaVisibility = true;
  savedInteriorFoundationVisibility = true;
  interiorViewActive = false;
  interiorButton.setAttribute("aria-pressed", "false");
}
// Used only by explicit view transitions; the Inside arena visibility
// toggle itself never changes the camera.
function applyCameraPose(position, target) {
  const wasDamping = controls.enableDamping;
  controls.enableDamping = false;
  camera.position.copy(position);
  controls.target.copy(target);
  controls.update();
  controls.enableDamping = wasDamping;
}
function setInteriorView(active) {
  if (active) {
    savedInteriorGroundVisibility = groundMesh ? groundMesh.visible : true;
    savedInteriorArenaVisibility = arenaMesh ? arenaMesh.visible : true;
    savedInteriorCameraPosition = camera.position.clone();
    savedInteriorCameraTarget = controls.target.clone();
    const foundation = hypogeum?.getObjectByName("Arena foundation | continuous elliptical bearing collar");
    savedInteriorFoundationVisibility = foundation ? foundation.visible : true;
    if (groundMesh) groundMesh.visible = false;
    if (arenaMesh) arenaMesh.visible = false;
    if (foundation) foundation.visible = false;
    interiorViewActive = true;
    interiorButton.setAttribute("aria-pressed", "true");
  } else {
    const restorePosition = savedInteriorCameraPosition?.clone() || null;
    const restoreTarget = savedInteriorCameraTarget?.clone() || null;
    restoreInteriorLayers();
    if (restorePosition && restoreTarget) {
      applyCameraPose(restorePosition, restoreTarget);
    }
  }
  if (visualCapture) renderer.render(scene, camera);
}
interiorButton.addEventListener("click", () => setInteriorView(!interiorViewActive));
const structuralInspectionButton = document.querySelector("#view-structural-inspection");
let structuralInspectionActive = false;
let inspectionRestore = null;
structuralInspectionButton.addEventListener("click", () => {
  if (interiorViewActive) setInteriorView(false);
  structuralInspectionActive = !structuralInspectionActive;
  structuralInspectionButton.setAttribute("aria-pressed", String(structuralInspectionActive));
  if (structuralInspectionActive) {
    inspectionRestore = { position: camera.position.clone(), target: controls.target.clone() };
    allMaterials.forEach(material => { material.clippingPlanes = [sectionPlane]; material.clipShadows = true; });
    if (groundMesh) groundMesh.visible = false;
    const view = structuralInspectionView();
    applyCameraPose(view.position, view.target);
    status.textContent = "Structural inspection · cutaway enabled";
  } else {
    allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    if (groundMesh) groundMesh.visible = true;
    if (inspectionRestore) applyCameraPose(inspectionRestore.position, inspectionRestore.target);
    inspectionRestore = null;
    status.textContent = "Structural inspection · cutaway disabled";
  }
  renderer.shadowMap.needsUpdate = true;
});
const initial=exteriorView();
camera.position.copy(initial.position);
controls.target.copy(initial.target);
controls.update();
// Demand-driven rendering: the complete scene is rendered at full quality when
// the camera, viewport, or UI state changes, but idle devices do not redraw it
// continuously. OrbitControls' change event schedules the next frame while
// damping is still moving, then the render loop naturally goes idle.
let perfHud = null;
if (captureParams.has("perf")) {
  perfHud = document.createElement("output");
  perfHud.setAttribute("aria-live", "off");
  Object.assign(perfHud.style, {
    position: "absolute", top: "10px", left: "10px", zIndex: "5",
    padding: "8px 10px", borderRadius: "6px",
    background: "rgba(0,0,0,.78)", color: "#f5f1e8",
    font: "11px/1.5 ui-monospace,monospace", whiteSpace: "pre",
    pointerEvents: "none"
  });
  perfHud.textContent = "Performance metrics initialising…";
  viewport.appendChild(perfHud);
}

function renderFrame() {
  renderFrameId = 0;
  const startedAt = performance.now();
  controls.update();
  renderer.render(scene, camera);
  if (perfHud) {
    const elapsed = performance.now() - startedAt;
    const info = renderer.info;
    perfHud.textContent = [
      "CPU submit: " + elapsed.toFixed(1) + " ms",
      "Draw calls: " + info.render.calls.toLocaleString(),
      "Triangles: " + info.render.triangles.toLocaleString(),
      "Geometries: " + info.memory.geometries.toLocaleString(),
      "Textures: " + info.memory.textures.toLocaleString(),
      "Pixel ratio: " + renderer.getPixelRatio().toFixed(2)
    ].join("\n");
  }
  // Auto-rotation keeps the demand-driven renderer active only while requested.
  if (controls.autoRotate && !renderFrameId) renderFrameId = requestAnimationFrame(renderFrame);
}

function requestRender() {
  if (visualCapture && !cameraStabilityCapture) {
    renderer.render(scene, camera);
    return;
  }
  if (renderFrameId) return;
  renderFrameId = requestAnimationFrame(renderFrame);
}

function resize(){
  const dock = document.querySelector(".bottom-dock");
  const layerControls = document.querySelector(".layer-controls");
  if (dock?.scrollLeft) dock.scrollLeft = 0;
  if (layerControls?.scrollLeft) layerControls.scrollLeft = 0;
  const w=viewport.clientWidth,h=viewport.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;
  const phoneViewport = isPhoneViewport(w, h);
  const tabletViewport = !phoneViewport && isTabletViewport(w);
  camera.fov=phoneViewport?52:42;
  camera.updateProjectionMatrix();
  const pixelRatio = visualCapture
    ? 1
    : Math.min(window.devicePixelRatio || 1, phoneViewport ? 1.0 : tabletViewport ? 1.6 : 1.8);
  if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w,h,false);
  requestRender();
}
new ResizeObserver(resize).observe(viewport);resize();
// Compile the full-quality material/shader variants before handing interaction
// to the user. Parallel shader compilation avoids first-orbit hitching on
// devices that expose KHR_parallel_shader_compile; the scene itself is unchanged.
loadingTitle.textContent = "Optimising masonry and arch details…";
status.textContent = "Combining static stonework for efficient rendering…";
await new Promise(resolve => requestAnimationFrame(resolve));
const batchStats = batchStaticMasonryMeshes([architecture, seating, structural, innerWall]);
if (visualCapture && window.__colosseumVisualCapture) {
  window.__colosseumVisualCapture.batchStats = batchStats;
} else {
  window.__colosseumRenderOptimizationStats = batchStats;
}
if (!visualCapture && typeof renderer.compileAsync === "function") {
  loadingTitle.textContent = "Polishing stone, light and shadow…";
  loadingProgress.style.width = "100%";
  status.textContent = "Preparing full-quality shaders…";
  try {
    await renderer.compileAsync(scene, camera);
  } catch (error) {
    console.warn("Asynchronous shader preparation was unavailable; rendering will compile on demand.", error);
  }
}
// Fade the full-screen veil away only after the final scene and shader
// variants are ready. Keep the DOM overlay mounted during the fade to avoid
// a one-frame flash of the controls or an unblurred intermediate frame.
loading.classList.add("is-complete");
document.body.classList.remove("is-loading");
await new Promise(resolve => setTimeout(resolve, 820));
loading.remove();
status.textContent="Colosseum model ready";
if(visualCapture && !cameraStabilityCapture){
  // Static screenshots do not need a permanent software-rendered animation loop.
  controls.addEventListener("change",()=>renderer.render(scene,camera));
  renderer.render(scene,camera);
}else{
  // A control change schedules a frame. If damping is active, controls.update()
  // emits another change and schedules the next frame until motion settles.
  controls.addEventListener("change", requestRender);
  // Suspend ambient camera rotation and animated sun-shadow refreshes while
  // the user is actively navigating. Their competing motion and shadow-map
  // work made manual orbit/zoom feel unstable on high-poly/mobile devices.
  let cameraInteractionActive = false;
  let cameraSettleFrame = 0;
  let resumeAutoRotate = false;
  let resumeTimePlayback = false;
  const finishCameraInteraction = () => {
    cameraSettleFrame = 0;
    cameraInteractionActive = false;
    if (resumeAutoRotate) setAutoRotate(true);
    if (resumeTimePlayback) startTimePlayback();
    resumeAutoRotate = false;
    resumeTimePlayback = false;
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  };
  const waitForCameraToSettle = () => {
    if (cameraSettleFrame) cancelAnimationFrame(cameraSettleFrame);
    let previousPosition = camera.position.clone();
    let previousTarget = controls.target.clone();
    let stableFrames = 0;
    let checkedFrames = 0;
    const requiredStableFrames = 6;
    const maximumSettleFrames = 180;
    const check = () => {
      cameraSettleFrame = 0;
      // renderFrame() is the single owner of controls.update(). Calling it
      // here as well would advance OrbitControls damping twice per display
      // frame, making inertia diverge from the camera motion actually rendered.
      // This observer samples the camera after the render loop has advanced it.
      const positionDelta = camera.position.distanceTo(previousPosition);
      const targetDelta = controls.target.distanceTo(previousTarget);
      if (positionDelta < 0.0005 && targetDelta < 0.0005) stableFrames++;
      else stableFrames = 0;
      previousPosition.copy(camera.position);
      previousTarget.copy(controls.target);
      checkedFrames++;
      if (stableFrames >= requiredStableFrames || checkedFrames >= maximumSettleFrames) {
        finishCameraInteraction();
        return;
      }
      cameraSettleFrame = requestAnimationFrame(check);
    };
    cameraSettleFrame = requestAnimationFrame(check);
  };
  controls.addEventListener("start", () => {
    if (cameraSettleFrame) cancelAnimationFrame(cameraSettleFrame);
    cameraSettleFrame = 0;
    if (!cameraInteractionActive) {
      cameraInteractionActive = true;
      resumeAutoRotate = controls.autoRotate;
      resumeTimePlayback = Boolean(timePlaybackFrame);
      if (resumeAutoRotate) setAutoRotate(false);
      if (resumeTimePlayback) stopTimePlayback();
    }
    requestRender();
  });
  controls.addEventListener("end", () => {
    requestRender();
    // Damping is frame-based, not time-based. Resume only after several
    // consecutive stable camera frames, even on devices with uneven frame rates.
    waitForCameraToSettle();
  });
  // Start both ambient presentation motions only after the scene is ready.
  setAutoRotate(true);
  startTimePlayback();
  // Expose read-only lifecycle state only in the dedicated browser test mode.
  // Automation can then verify pause/settle/resume behaviour, not just camera deltas.
  if (cameraStabilityCapture && window.__colosseumVisualCapture) {
    Object.defineProperty(window.__colosseumVisualCapture, "cameraStability", {
      configurable: true,
      get: () => ({
        dampingEnabled: controls.enableDamping,
        interactionActive: cameraInteractionActive,
        settling: Boolean(cameraSettleFrame),
        autoRotate: controls.autoRotate,
        timePlaybackActive: Boolean(timePlaybackFrame),
        timePlaybackMinutes: playbackMinutes
      })
    });
  }
  // Scene visibility, section, theme, and toolbar actions all mutate the scene
  // from UI events. Delegate invalidation rather than adding render calls to
  // every existing button handler.
  const shadowChangingControls = [
    "#toggle-seating", "#toggle-structure", "#toggle-inner-wall",
    "#toggle-middle-wall", "#toggle-outer-wall",
    "#view-arena-interior", "#view-structural-inspection"
  ].join(",");
  document.addEventListener("click", event => {
    // Refresh cached shadows only when scene visibility or clipping changes.
    if (event.target instanceof Element && event.target.closest(shadowChangingControls)) {
      renderer.shadowMap.needsUpdate = true;
    }
    requestRender();
  }, true);
  document.addEventListener("keydown", requestRender, true);
  renderer.domElement.addEventListener("wheel", requestRender, { passive: true });
  renderer.domElement.addEventListener("pointerdown", requestRender, { passive: true });
  requestRender();
}

// Native CSS interface; no external glass/lens renderer.

// Preview rebuild trigger: geometry unchanged.

// Build trigger: regenerate the Three.js preview for the reverted baseline.

}

initializeScene().catch(error => {
  console.error("Colosseum scene initialization failed:", error);
  status.textContent = "The Colosseum could not finish loading. Reload the page to try again.";
  loadingTitle.textContent = "The Colosseum could not finish loading";
  loading.querySelector(".loading-subtitle").textContent = "Reload the page to try again.";
  loading.querySelector(".loading-footnote").textContent = "SCENE INITIALISATION FAILED";
  loading.classList.add("has-error");
  loading.setAttribute("role", "alert");
  loading.setAttribute("aria-live", "assertive");
});
