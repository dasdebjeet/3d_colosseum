import { chromium } from "playwright";
import { mkdir, rm, writeFile } from "node:fs/promises";

const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:4173/";
const out = "visual-previews";
// Never allow a cancelled/older capture to leak stale screenshots into a new artifact.
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
    "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
});
const errors = [];
const results = [];
const requestedGroups = (process.env.CAPTURE_GROUPS || "reference-views")
  .split(",").map(group => group.trim()).filter(Boolean);
const captureGroups = {
  // Focused capture groups include a shared exterior view where applicable.
  "quick": ["01-exterior-front", "92-inner-middle-vault-oblique", "93-middle-outer-vault-oblique"],
  "camera-stability": [],
  "three-wall-plan": ["151-three-wall-plan"],
  "broken-side-closeup": ["152-broken-side-wall-closeup"],
  "upper-deck": ["161-northern-upper-deck-rooms", "162-northern-room-one-floor", "163-northern-room-two-floor", "164-northern-corbel-stone-supports"],
  "reference-views": ["146-reference-exterior-overview", "147-reference-high-angle-detail",
    "148-reference-interior-oblique", "149-reference-southern-terminal",
    "150-reference-southern-terminal-side", "159-reference-northern-interior",
    "160-reference-northern-structure-only", "161-northern-upper-deck-rooms",
    "162-northern-room-one-floor", "163-northern-room-two-floor",
    "164-northern-corbel-stone-supports", "165-site-travertine-apron"],
  "southern-terminal-side": ["150-reference-southern-terminal-side"],
  "integration": ["01-exterior-front", "02-section-cut", "03-section-oblique"],
  "inner-wall": ["153-southern-inner-wall-remnants", "154-southern-inner-wall-remnants-plan"],
  // Inspect the shortened, irregular southern ground patches at both surviving terminals.
  "interwall-remnants": ["155-southern-interwall-ground-patches-west", "156-southern-interwall-ground-patches-west-plan", "157-southern-interwall-ground-patches-east", "158-southern-interwall-ground-patches-east-plan"],
  "arena": ["27-hypogeum-plan", "28-hypogeum-side-section", "29-hypogeum-oblique",
    "30-arena-hypogeum-section", "31-arena-interior-view", "32-arena-interior-top",
    "33-arena-interior-side-section", "34-arena-axial-access-plan", "35-arena-ambulatory-cutaway"],
  "seating": ["07-cavea-tiers", "08-radial-vaults-circulation", "09-seating-substructure-detail",
    "12-reference14-annular-circulation", "13-reference14-seating-load",
    "14-reference12-northern-vomitorium-seating", "15-secondary-vomitoria-seating-exit",
    "16-secondary-vomitoria-gallery-junction", "17-secondary-vomitorium-inward-stair",
    "19-top-cardinal-stairs-both-layers", "20-top-cardinal-stairs-seating-only",
    "21-top-cardinal-stairs-structure-only", "22-top-cardinal-stairs-both-hidden",
    "23-cardinal-east-stair-junction", "24-cardinal-north-stair-junction",
    "25-cardinal-west-stair-junction", "26-cardinal-south-stair-junction"],
  "exterior": ["04-exterior-oblique", "37-south-exterior", "38-south-forecourt-oblique"],
  "outer-wall": ["46-outer-wall-north", "47-outer-wall-north-east", "48-outer-wall-east",
    "49-outer-wall-south-east", "50-outer-wall-south", "51-outer-wall-south-west",
    "52-outer-wall-west", "53-outer-wall-north-west", "54-outer-wall-aerial",
    "55-outer-wall-low", "56-outer-wall-top",
    "82-outer-wall-pier-bases-north", "83-outer-wall-pier-base-oblique",
    "84-outer-wall-pier-base-ground-closeup", "85-outer-wall-full-pier-plinth-front",
    "86-outer-wall-pier-plinth-side-junction", "87-outer-wall-pier-plinth-oblique-junction", "88-fourth-storey-attic-north", "89-fourth-storey-attic-oblique", "90-fourth-storey-attic-cornice"],
  "middle-wall": [
    "57-middle-wall-north", "58-middle-wall-north-east", "59-middle-wall-east",
    "60-middle-wall-south-east", "61-middle-wall-south", "62-middle-wall-south-west",
    "63-middle-wall-west", "64-middle-wall-north-west", "65-middle-wall-aerial",
    "66-middle-wall-low", "67-middle-wall-top",
    "68-middle-wall-circulation", "69-outer-middle-wall-junction",
    "70-outer-middle-wall-passage", "71-outer-middle-wall-oblique",
    "72-middle-wall-pier-bases-north", "73-middle-wall-pier-bases-east",
    "74-middle-wall-pier-bases-south", "75-middle-wall-pier-bases-west",
    "76-middle-wall-pier-base-oblique", "77-middle-wall-only-side",
    "78-middle-wall-first-storey-plan", "79-outer-middle-first-storey-web-junction",
    "80-middle-wall-pier-foot-no-plinths", "81-outer-middle-first-storey-entablature",
    "130-second-storey-middle-wall-north-close", "131-second-storey-pier-bearing-base",
    "132-second-storey-corridor-paving", "137-third-storey-middle-wall-north-close",
    "138-third-storey-corridor-paving", "139-third-storey-cross-vault-underpass",
    "104-middle-wall-open-annular-corridors",
    "111-small-vomitorium-east-end-on-underside", "112-small-vomitorium-west-end-on-underside",
    "113-small-vomitorium-east-top", "114-small-vomitorium-west-top",
    "115-small-vomitorium-east-side", "116-small-vomitorium-west-side"
  ],
  "cross-vaults": [
    "117-first-storey-cross-vaults-plan", "118-inner-middle-cross-vault-oblique",
    "119-middle-outer-cross-vault-oblique", "120-cross-vaults-integrated-oblique",
    "121-north-middle-outer-stair-cross-vault", "122-east-middle-outer-stair-cross-vault",
    "123-south-middle-outer-stair-cross-vault", "124-west-middle-outer-stair-cross-vault",
    "125-north-inner-middle-stair-cross-vault", "126-east-inner-middle-stair-cross-vault",
    "127-south-inner-middle-stair-cross-vault", "128-west-inner-middle-stair-cross-vault",
    "129-stair-cross-vault-flat-crown", "133-second-storey-cross-vaults-plan",
    "135-second-storey-inner-middle-vault-underpass",
    "136-second-storey-middle-outer-vault-underpass",
    "142-north-terminal-east-bearing", "143-north-terminal-west-bearing",
    "144-south-terminal-east-ruin", "145-south-terminal-west-ruin"
  ]
};
const fullCapture = requestedGroups.includes("full");
const cameraStabilityOnly = requestedGroups.length === 1 && requestedGroups[0] === "camera-stability";
const includeResponsiveChecks = !requestedGroups.includes("none") && !cameraStabilityOnly;
const responsiveViewports = [
  { label: "small-phone-320x640", width: 320, height: 640, file: "166-responsive-small-phone-320x640.png" },
  { label: "phone-390x844", width: 390, height: 844, file: "167-responsive-phone-390x844.png" },
  { label: "tablet-portrait-768x1024", width: 768, height: 1024, file: "168-responsive-tablet-portrait-768x1024.png" },
  { label: "tablet-landscape-1024x768", width: 1024, height: 768, file: "169-responsive-tablet-landscape-1024x768.png" },
  { label: "small-laptop-1280x720", width: 1280, height: 720, file: "170-responsive-small-laptop-1280x720.png" },
  { label: "laptop-1440x900", width: 1440, height: 900, file: "171-responsive-laptop-1440x900.png" }
];
const responsivePreviewCount = includeResponsiveChecks ? responsiveViewports.length : 0;
const expectedCaptureNames = fullCapture ? null : [...new Set([
  ...(!requestedGroups.includes("outer-wall") && !requestedGroups.includes("reference-views") &&
    !requestedGroups.includes("none") && !requestedGroups.includes("camera-stability") ? ["01-exterior-front"] : []),
  ...requestedGroups.flatMap(group => captureGroups[group] || [])
])];
if (!fullCapture && requestedGroups.some(group => !captureGroups[group] && group !== "none")) {
  throw new Error(`Unknown CAPTURE_GROUPS value: ${requestedGroups.join(",")}`);
}
console.log("Visual capture scope:", fullCapture ? "full (all 54 views)" : requestedGroups.join(", "));

function shouldCapture(name) {
  return fullCapture || expectedCaptureNames.includes(name);
}

async function openPreview(page) {
  const cameraOnlyMode = requestedGroups.includes("camera-stability");
  // The app exposes its deterministic capture API only in visual-capture mode.
  // Add the flag here so local and CI capture commands do not need a special URL.
  const previewURL = new URL(baseURL);
  previewURL.searchParams.set("visual-capture", "1");
  if (cameraOnlyMode) previewURL.searchParams.set("camera-stability", "1");
  // Do not make navigation wait for the heavy procedural module to finish evaluating.
  // The explicit canvas, capture-API, and loading-overlay gates below provide readiness.
  await page.goto(previewURL.toString(), { waitUntil: "commit", timeout: 45000 });
  try {
    // Use Playwright's locator-backed DOM wait here rather than polling from
    // the page context. During the procedural build the main thread can be
    // occupied for long stretches; a locator wait observes the attached
    // canvas as soon as the browser can service the automation channel.
    await page.locator("#viewport canvas").first().waitFor({
      state: "attached",
      timeout: 240000
    });
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      title: document.title,
      status: document.querySelector("#model-status")?.textContent || null,
      loadingText: document.querySelector("#loading")?.textContent || null,
      viewportFound: Boolean(document.querySelector("#viewport")),
      canvasCount: document.querySelectorAll("#viewport canvas").length,
      webgl: (() => {
        const canvas = document.createElement("canvas");
        return {
          webgl2: Boolean(canvas.getContext("webgl2")),
          webgl: Boolean(canvas.getContext("webgl"))
        };
      })(),
      captureApi: Boolean(window.__colosseumVisualCapture?.camera)
    }));
    await page.screenshot({ path: `${out}/capture-canvas-failure.png`, fullPage: false }).catch(() => {});
    await writeFile(`${out}/capture-canvas-diagnostics.json`, JSON.stringify({
      ...diagnostics, error: error.message, pageErrors: errors
    }, null, 2));
    console.error("VISUAL CAPTURE CANVAS DIAGNOSTICS", JSON.stringify({
      ...diagnostics, error: error.message, pageErrors: errors
    }));
    throw error;
  }
  // Heavy procedural geometry and static-mesh batching can temporarily occupy
  // Chromium's main thread. page.waitForFunction polls inside that same thread,
  // so it can time out even when the app becomes ready immediately afterward.
  // Poll from the Playwright process instead: each evaluate runs as soon as the
  // page can service it, and checks both prerequisites atomically.
  // Camera-only captures must not
  // spend the full-scene 15-minute allowance waiting on unrelated geometry.
  const readinessDeadline = Date.now() + (cameraOnlyMode ? 5 : 15) * 60 * 1000;
  let readiness = null;
  let lastReadinessLog = Date.now();
  while (Date.now() < readinessDeadline) {
    readiness = await page.evaluate(() => ({
      ready: document.querySelector("#model-status")?.textContent?.trim() === "Colosseum model ready",
      captureApi: Boolean(window.__colosseumVisualCapture?.camera &&
        window.__colosseumVisualCapture?.controls)
    }));
    if (readiness.ready && readiness.captureApi) break;
    if (Date.now() - lastReadinessLog >= 30000) {
      console.log("Waiting for Colosseum runtime readiness:", JSON.stringify(readiness));
      lastReadinessLog = Date.now();
    }
    await page.waitForTimeout(500);
  }
  if (!readiness?.ready || !readiness?.captureApi) {
    const diagnostics = await page.evaluate(() => ({
      title: document.title,
      status: document.querySelector("#model-status")?.textContent || null,
      loadingText: document.querySelector("#loading")?.textContent || null,
      canvas: [...document.querySelectorAll("#viewport canvas")].map(canvas => ({
        width: canvas.width, height: canvas.height,
        clientWidth: canvas.clientWidth, clientHeight: canvas.clientHeight
      })),
      captureApi: Boolean(window.__colosseumVisualCapture?.camera &&
        window.__colosseumVisualCapture?.controls),
      userAgent: navigator.userAgent
    }));
    await page.screenshot({ path: `${out}/capture-initialization-failure.png`, fullPage: false }).catch(() => {});
    await writeFile(`${out}/capture-initialization-diagnostics.json`, JSON.stringify({
      ...diagnostics, readiness, pageErrors: errors
    }, null, 2));
    throw new Error(`Preview did not become ready within 15 minutes: ${JSON.stringify(diagnostics)}`);
  }
  // Structural/vault handles are irrelevant to camera-only validation. All
  // other capture groups retain the full geometry readiness gate.
  if (!cameraOnlyMode) {
    await page.waitForFunction(() => {
      const v = window.__colosseumVisualCapture;
      return Boolean(v?.structural && v?.structuralVaults && v?.middleOuterCrossVault &&
        v?.middleOuterCrossVault.children.length > 0 && v?.allMaterials);
    }, null, { timeout: 120000 });
  }
  await page.waitForTimeout(200);
}

async function capture(page, name, description) {
  if (!shouldCapture(name)) return;
  const viewportOnly = name.startsWith("146-reference-") || name.startsWith("147-reference-") ||
    name.startsWith("148-reference-") || name.startsWith("149-reference-") ||
    name.startsWith("150-reference-") || name.startsWith("159-reference-") ||
    name.startsWith("160-reference-") || name.startsWith("161-northern-upper-deck-") ||
    name.startsWith("162-northern-room-one-") || name.startsWith("163-northern-room-two-") || name.startsWith("164-northern-corbel-") || name.startsWith("165-site-travertine-") ||
    name === "151-three-wall-plan" ||
    name === "153-southern-inner-wall-remnants" || name === "154-southern-inner-wall-remnants-plan" ||
    name === "155-southern-interwall-ground-patches" || name === "156-southern-interwall-ground-patches-plan" ||
    /^(02-section-cut|03-section-oblique|36-south-interior-structure|39-south-structural-inspection|40-north-structure-only|41-south-structure-only|07-cavea-tiers|08-radial-vaults-circulation|09-seating-substructure-detail|12-reference14-annular-circulation|13-reference14-seating-load|14-reference12-northern-vomitorium-seating|15-secondary-vomitoria-seating-exit|16-secondary-vomitoria-gallery-junction|17-secondary-vomitorium-inward-stair|10-plan-reference20|11-elevation-reference20|19-top-cardinal-stairs-both-layers|20-top-cardinal-stairs-seating-only|21-top-cardinal-stairs-structure-only|22-top-cardinal-stairs-both-hidden|23-cardinal-east-stair-junction|24-cardinal-north-stair-junction|25-cardinal-west-stair-junction|26-cardinal-south-stair-junction|27-hypogeum-plan|42-top-ring-base-junctions-structure-only|28-hypogeum-side-section|29-hypogeum-oblique|30-arena-hypogeum-section|31-arena-interior-view|43-inner-wall-north-elevation|44-inner-wall-interior-oblique|45-inner-wall-plan|5[7-9]-middle-wall-[a-z-]+|6[0-7]-middle-wall-[a-z-]+|78-middle-wall-first-storey-plan|79-outer-middle-first-storey-web-junction|80-middle-wall-pier-foot-no-plinths|81-outer-middle-first-storey-entablature|130-second-storey-middle-wall-north-close|131-second-storey-pier-bearing-base|132-second-storey-corridor-paving|137-third-storey-middle-wall-north-close|138-third-storey-corridor-paving|139-third-storey-cross-vault-underpass|69-outer-middle-wall-junction|70-outer-middle-wall-passage|71-outer-middle-wall-oblique|72-middle-wall-pier-bases-north|73-middle-wall-pier-bases-east|74-middle-wall-pier-bases-south|75-middle-wall-pier-bases-west|76-middle-wall-pier-base-oblique|77-middle-wall-only-side|82-outer-wall-pier-bases-north|83-outer-wall-pier-base-oblique|84-outer-wall-pier-base-ground-closeup|85-outer-wall-full-pier-plinth-front|86-outer-wall-pier-plinth-side-junction|87-outer-wall-pier-base-oblique-junction|88-three-ring-radial-vault-junction|89-annular-radial-circulation-plan|90-inner-middle-radial-vault-cutaway|91-middle-outer-radial-vault-cutaway|92-inner-middle-vault-oblique|93-middle-outer-vault-oblique|94-radial-vault-webs-only|95-radial-supports-only|96-three-ring-structural-overlay|97-inner-middle-radial-stair-section|98-middle-outer-radial-stair-section|99-three-ring-radial-circulation-plan|100-middle-outer-cross-vault-isolated|101-middle-outer-cross-vault-integrated|102-middle-outer-cross-vault-plan|103-middle-outer-cross-vault-oblique|104-middle-wall-open-annular-corridors|105-small-vomitorium-vault-west-north|106-small-vomitorium-vault-west-south|107-small-vomitorium-east-underside|108-small-vomitorium-west-underside|109-small-vomitorium-east-integrated-underside|110-small-vomitorium-west-integrated-underside|111-small-vomitorium-east-end-on-underside|112-small-vomitorium-west-end-on-underside|113-small-vomitorium-east-top|114-small-vomitorium-west-top|115-small-vomitorium-east-side|116-small-vomitorium-west-side|117-first-storey-cross-vaults-plan|118-inner-middle-cross-vault-oblique|119-middle-outer-cross-vault-oblique|120-cross-vaults-integrated-oblique|133-second-storey-cross-vaults-plan|135-second-storey-inner-middle-vault-underpass|136-second-storey-middle-outer-vault-underpass|142-north-terminal-east-bearing|143-north-terminal-west-bearing|144-south-terminal-east-ruin|145-south-terminal-west-ruin|140-southern-terminal-triangle-isolated|141-southern-terminal-triangle-integrated)$/.test(name);
  try {
    if (viewportOnly) {
      // Avoid locator.screenshot's auto-scroll/stability wait: the canvas
      // keeps repainting during orbit-control updates, and Playwright can time
      // out waiting for the viewport element to become "stable" even though
      // its CSS bounds are valid. Capture the current viewport bounds directly.
      const viewport = page.locator("#viewport");
      await viewport.evaluate(el => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
      await page.waitForTimeout(80);
      const bounds = await viewport.boundingBox();
      const size = page.viewportSize();
      if (!bounds || !size) throw new Error(`Cannot resolve viewport bounds for ${name}`);
      const x = Math.max(0, Math.floor(bounds.x));
      const y = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(size.width, Math.ceil(bounds.x + bounds.width));
      const bottom = Math.min(size.height, Math.ceil(bounds.y + bounds.height));
      if (right <= x || bottom <= y) throw new Error(`Viewport is outside the browser frame for ${name}`);
      await page.screenshot({
        path: `${out}/${name}.png`,
        clip: { x, y, width: right - x, height: bottom - y },
        animations: "disabled",
        timeout: 90000
      });
    } else {
      await page.screenshot({
        path: `${out}/${name}.png`,
        fullPage: false,
        animations: "disabled",
        timeout: 90000
      });
    }
  } catch (error) {
    errors.push({ type: "screenshot", name, message: error.message });
    console.error(`Screenshot capture failed for ${name}: ${error.message}`);
    return;
  }
  const status = await page.locator("#model-status").textContent().catch(() => "status unavailable");
  results.push({ file: `${name}.png`, description, status: status?.trim() });
}

// Capture the entire desktop browser viewport at Full HD so the model is easy to inspect.
const desktop = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
desktop.on("pageerror", error => errors.push({ type: "desktop-pageerror", message: error.message, stack: error.stack }));
desktop.on("console", message => {
  if (message.type() === "error") errors.push({ type: "desktop-console", message: message.text() });
});
desktop.on("requestfailed", request => {
  errors.push({ type: "requestfailed", url: request.url(), error: request.failure()?.errorText });
});

try {
  await openPreview(desktop);

  console.log("Starting recorded camera navigation stress test");
  // Record a repeatable interaction sequence. Unlike still captures, this
  // exercises the actual OrbitControls pointer and wheel handlers while
  // collecting camera invariants and frame pacing from the running page.
  await desktop.exposeFunction("__saveCameraRecording", async base64 => {
    await writeFile(`${out}/camera-navigation.webm`, Buffer.from(base64, "base64"));
  });
  const cameraNavigationAudit = await (async () => {
    const canvas = desktop.locator("#viewport canvas").first();
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error("Camera test cannot locate the WebGL canvas");
    const centre = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
    const measure = async label => desktop.evaluate(label => {
      const v = window.__colosseumVisualCapture;
      const camera = v.camera;
      const target = v.controls.target;
      const distance = camera.position.distanceTo(target);
      const values = [...camera.position.toArray(), ...target.toArray(), distance];
      return {
        label, position: camera.position.toArray(), target: target.toArray(),
        distance, finite: values.every(Number.isFinite),
        withinZoomLimits: distance >= v.controls.minDistance - 0.01 &&
          distance <= v.controls.maxDistance + 0.01,
        viewport: { width: innerWidth, height: innerHeight }
      };
    }, label);
    const recordingStarted = await desktop.evaluate(() => {
      const canvas = document.querySelector("#viewport canvas");
      if (!canvas?.captureStream || typeof MediaRecorder === "undefined") return false;
      const stream = canvas.captureStream(30);
      const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
        .find(type => MediaRecorder.isTypeSupported(type));
      if (!mimeType) return false;
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000 });
      const chunks = [];
      recorder.addEventListener("dataavailable", event => {
        if (event.data?.size) chunks.push(event.data);
      });
      window.__cameraTestRecorder = { recorder, stream, chunks };
      recorder.start(250);
      return true;
    });
    await desktop.evaluate(() => { window.__cameraFrameSamplingStart = performance.now(); });
    await desktop.evaluate(() => requestAnimationFrame(function sample() {
      if (!window.__cameraFrameSamplingStop) {
        (window.__cameraFrameTimes ||= []).push(performance.now());
        requestAnimationFrame(sample);
      }
    }));
    const stabilityInitial = await desktop.evaluate(() => window.__colosseumVisualCapture.cameraStability);
    // Confirm the simulated clock advances after startup; an active flag alone
    // can remain true even if the animation loop is stalled.
    await desktop.waitForTimeout(1200);
    const stabilityAfterClockAdvance = await desktop.evaluate(() => window.__colosseumVisualCapture.cameraStability);
    const timeProgressionMinutes = stabilityAfterClockAdvance.timePlaybackMinutes - stabilityInitial.timePlaybackMinutes;
    const samples = [];
    samples.push(await measure("initial"));
    await desktop.mouse.move(centre.x, centre.y);
    await desktop.mouse.down({ button: "left" });
    await desktop.waitForTimeout(50);
    const stabilityDuringOrbit = await desktop.evaluate(() => window.__colosseumVisualCapture.cameraStability);
    for (const [dx, dy] of [[260,0],[260,80],[0,170],[-260,100],[-260,-80],[0,-170]]) {
      await desktop.mouse.move(centre.x + dx, centre.y + dy, { steps: 12 });
      await desktop.waitForTimeout(80);
    }
    await desktop.mouse.up({ button: "left" });
    await desktop.waitForFunction(() => {
      const state = window.__colosseumVisualCapture?.cameraStability;
      return state && !state.interactionActive && !state.settling && state.autoRotate && state.timePlaybackActive;
    }, { timeout: 12000 });
    const stabilityAfterSettle = await desktop.evaluate(() => window.__colosseumVisualCapture.cameraStability);
    samples.push(await measure("orbit"));
    const orbitDelta = Math.hypot(
      samples[1].position[0] - samples[0].position[0],
      samples[1].position[1] - samples[0].position[1],
      samples[1].position[2] - samples[0].position[2]
    );
    await desktop.mouse.move(centre.x, centre.y);
    await desktop.mouse.down({ button: "right" });
    await desktop.mouse.move(centre.x + 150, centre.y + 90, { steps: 12 });
    await desktop.mouse.move(centre.x - 110, centre.y - 70, { steps: 12 });
    await desktop.mouse.up({ button: "right" });
    samples.push(await measure("pan"));
    const panDelta = Math.hypot(
      samples[2].target[0] - samples[1].target[0],
      samples[2].target[1] - samples[1].target[1],
      samples[2].target[2] - samples[1].target[2]
    );
    await desktop.mouse.move(centre.x, centre.y);
    for (const deltaY of [-480, -360, 240, 360, 480, -240]) {
      await desktop.mouse.wheel(0, deltaY);
      await desktop.waitForTimeout(100);
      samples.push(await measure(`zoom-${deltaY}`));
    }
    // Exercise a rapid reversal at close range, then pull back to the overview.
    await desktop.mouse.move(centre.x, centre.y);
    await desktop.mouse.down({ button: "left" });
    await desktop.mouse.move(centre.x + 190, centre.y - 95, { steps: 5 });
    await desktop.mouse.move(centre.x - 190, centre.y + 95, { steps: 5 });
    await desktop.mouse.up({ button: "left" });
    await desktop.mouse.wheel(0, 900);
    await desktop.waitForTimeout(350);
    samples.push(await measure("rapid-reversal-and-pullback"));
    const recordingSaved = await desktop.evaluate(async () => {
      const state = window.__cameraTestRecorder;
      if (!state) return false;
      const { recorder, stream, chunks } = state;
      const stopped = new Promise(resolve => recorder.addEventListener("stop", resolve, { once: true }));
      recorder.stop();
      await stopped;
      stream.getTracks().forEach(track => track.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
      }
      const base64 = btoa(binary);
      await window.__saveCameraRecording(base64);
      return { bytes: blob.size, mimeType: blob.type };
    });
    const frameStats = await desktop.evaluate(() => {
      window.__cameraFrameSamplingStop = true;
      const times = window.__cameraFrameTimes || [];
      const deltas = times.slice(1).map((time, index) => time - times[index]).filter(Number.isFinite).sort((a,b) => a-b);
      const percentile = p => deltas.length ? deltas[Math.min(deltas.length - 1, Math.floor((deltas.length - 1) * p))] : null;
      return {
        samples: deltas.length,
        averageFrameMs: deltas.length ? deltas.reduce((sum, value) => sum + value, 0) / deltas.length : null,
        p95FrameMs: percentile(0.95),
        framesOver50ms: deltas.filter(value => value > 50).length,
        framesOver100ms: deltas.filter(value => value > 100).length,
        maximumFrameMs: deltas.length ? deltas[deltas.length - 1] : null
      };
    });
    const invalid = samples.filter(sample => !sample.finite || !sample.withinZoomLimits);
    const zoomDistances = samples.slice(3, 9).map(sample => sample.distance);
    const zoomRange = zoomDistances.length
      ? Math.max(...zoomDistances) - Math.min(...zoomDistances) : 0;
    const failedAssertions = [];
    if (!stabilityInitial?.dampingEnabled || !stabilityInitial?.autoRotate || !stabilityInitial?.timePlaybackActive) {
      failedAssertions.push("live damping, auto-rotation, and time-lapse were not all active before interaction");
    }
    if (!Number.isFinite(timeProgressionMinutes) || timeProgressionMinutes < 0.5) {
      failedAssertions.push("time-lapse reported active but the simulated clock did not advance after startup");
    }
    if (!stabilityDuringOrbit?.interactionActive || stabilityDuringOrbit.autoRotate || stabilityDuringOrbit.timePlaybackActive) {
      failedAssertions.push("auto-rotation and time-lapse did not pause while the pointer gesture was active");
    }
    if (stabilityAfterSettle?.interactionActive || stabilityAfterSettle?.settling || !stabilityAfterSettle?.autoRotate || !stabilityAfterSettle?.timePlaybackActive) {
      failedAssertions.push("ambient motion did not resume after the camera settled");
    }
    if (orbitDelta < 0.5) failedAssertions.push("orbit did not materially change camera position");
    if (panDelta < 0.1) failedAssertions.push("pan did not materially change controls target");
    if (zoomRange < 0.5) failedAssertions.push("wheel zoom did not materially change camera distance");
    if (invalid.length) failedAssertions.push("camera produced non-finite values or exceeded zoom limits");
    if (!recordingStarted || !recordingSaved) failedAssertions.push("camera interaction recording was not saved");
    return {
      recording: "camera-navigation.webm",
      interactionDeltas: { orbitWorldUnits: orbitDelta, panWorldUnits: panDelta, zoomDistanceRange: zoomRange },
      timeProgressionMinutes,
      failedAssertions,
      recordingStarted,
      recordingSaved,
      recordingBytes: recordingSaved?.bytes || 0,
      sequence: ["six-direction orbit", "bidirectional pan", "six zoom steps", "rapid orbit reversal", "zoom pullback"],
      samples, frameStats, invalidSamples: invalid.length,
      passed: failedAssertions.length === 0
    };
  })();
  console.log("Camera navigation test result:", JSON.stringify(cameraNavigationAudit));
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.camera.position.set(0, 180, -440);
    v.controls.target.set(0, 18, 0);
    v.camera.up.set(0, 1, 0);
    v.camera.zoom = 1;
    v.camera.updateProjectionMatrix();
    v.controls.update();
    v.controls.dispatchEvent({ type: "change" });
  });
  await desktop.waitForTimeout(350);
  const initialRenderMetrics = await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    const info = v.renderer.info;
    const roots = [
      ["architecture", v.architecture], ["seating", v.seating],
      ["structural", v.structural], ["innerWall", v.innerWall]
    ];
    let meshCount = 0, instancedMeshCount = 0, instanceCount = 0;
    const materialUsage = new Map();
    const geometryUsage = new Map();
    const batchBuckets = new Map();
    const typeUsage = new Map();
    const prefixUsage = new Map();
    const meshSamples = [];
    for (const [rootName, root] of roots) {
      let rootSamples = 0;
      root.traverse(object => {
        if (!object.isMesh) return;
        meshCount++;
        if (object.isInstancedMesh) {
          instancedMeshCount++;
          instanceCount += object.count;
        }
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        const materialKey = materials.map(material => material?.uuid || "none").join(",");
        const materialLabel = materials.map(material => material?.name || material?.type || "none").join(", ");
        const materialEntry = materialUsage.get(materialKey) || {
          key: materialKey, label: materialLabel, count: 0
        };
        materialEntry.count++;
        materialUsage.set(materialKey, materialEntry);

        const geometry = object.geometry;
        const attributeSignature = Object.keys(geometry.attributes).sort().join(",");
        const indexed = Boolean(geometry.index);
        const geometryEntry = geometryUsage.get(geometry.uuid) || {
          name: geometry.name || "(unnamed geometry)",
          vertexCount: geometry.getAttribute("position")?.count || 0,
          indexed,
          count: 0
        };
        geometryEntry.count++;
        geometryUsage.set(geometry.uuid, geometryEntry);

        const bucketKey = `${materialKey}|${attributeSignature}|${indexed ? "indexed" : "non-indexed"}`;
        const bucket = batchBuckets.get(bucketKey) || {
          material: materialLabel,
          attributes: attributeSignature,
          indexed,
          count: 0,
          vertices: 0
        };
        bucket.count++;
        bucket.vertices += geometry.getAttribute("position")?.count || 0;
        batchBuckets.set(bucketKey, bucket);

        const type = object.userData?.type || "(no userData.type)";
        typeUsage.set(type, (typeUsage.get(type) || 0) + 1);
        const prefix = object.name?.split(" | ")[0] || "(unnamed)";
        prefixUsage.set(prefix, (prefixUsage.get(prefix) || 0) + 1);
        if (rootSamples < 8) {
          meshSamples.push({
            root: rootName,
            name: object.name || "(unnamed)",
            parent: object.parent?.name || "(unnamed parent)",
            type,
            material: materialLabel,
            vertices: geometry.getAttribute("position")?.count || 0,
            indexed,
            castShadow: object.castShadow,
            receiveShadow: object.receiveShadow
          });
          rootSamples++;
        }
      });
    }
    const top = map => [...map.values()].sort((a, b) => b.count - a.count).slice(0, 24);
    return {
      batchStats: v.batchStats || null,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      meshCount,
      instancedMeshCount,
      instanceCount,
      uniqueMaterials: materialUsage.size,
      uniqueGeometries: geometryUsage.size,
      topMaterials: top(materialUsage),
      topGeometryReuse: top(geometryUsage),
      topBatchBuckets: top(batchBuckets),
      topUserDataTypes: [...typeUsage].sort((a, b) => b[1] - a[1]).slice(0, 24),
      topNamePrefixes: [...prefixUsage].sort((a, b) => b[1] - a[1]).slice(0, 24),
      meshSamples,
      pixelRatio: v.renderer.getPixelRatio(),
      canvasWidth: v.renderer.domElement.width,
      canvasHeight: v.renderer.domElement.height
    };
  });

  if (requestedGroups.includes("quick")) {
    await capture(desktop, "01-exterior-front", "Quick capture: complete northern exterior overview");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = false;
      v.outerFacade.visible = true;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.enabled = false;
      v.controls.target.set(42, 6, 42);
      v.camera.position.set(105, 28, 103);
      v.camera.lookAt(42, 6, 42);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await capture(desktop, "92-inner-middle-vault-oblique",
      "Quick capture: first-storey inner-to-middle radial vault webs and bearing contact");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = false;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.outerFacade.visible = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.target.set(67, 6, 67);
      v.camera.position.set(135, 28, 128);
      v.camera.lookAt(67, 6, 67);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await capture(desktop, "93-middle-outer-vault-oblique",
      "Quick capture: first-storey middle-to-outer radial vault webs and bearing contact");
  } else {
  if (requestedGroups.includes("outer-wall")) {
    // Match the viewer's dedicated Outer wall capture mode: show only the
    // outer façade group and site ground, hiding all inner architectural systems.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      v.groundMesh.visible = true;
      for (const child of v.architecture.children) child.visible = child === v.outerFacade || child === v.groundMesh;
      v.outerFacade.visible = true;
      // The monumental façade and intermediate arcade are sibling children
      // inside the shared outerFacade assembly. Hide the middle wall here so
      // this scope tests only the outer wall and its own bearing base.
      for (const child of v.outerFacade.children) child.visible = child === v.outerWall;
      v.controls.enabled = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.camera.updateProjectionMatrix();
    });
    const views = [
      ["north", [0, 1], 190, 12, 18],
      ["north-east", [0.707, 0.707], 205, 92, 18],
      ["east", [1, 0], 205, 92, 18],
      ["south-east", [0.707, -0.707], 205, 92, 18],
      ["south", [0, -1], 190, 12, 18],
      ["south-west", [-0.707, -0.707], 205, 92, 18],
      ["west", [-1, 0], 205, 92, 18],
      ["north-west", [-0.707, 0.707], 205, 92, 18],
      ["aerial", [0.35, -0.45], 245, 190, 10],
      ["low", [0, -1], 190, 28, 18],
      ["top", [0.001, -0.001], 12, 390, 0]
    ];
    for (const [name, direction, radius, height, targetY] of views) {
      await desktop.evaluate(({ direction, radius, height, targetY }) => {
        const v = window.__colosseumVisualCapture;
        v.controls.target.set(0, targetY, 0);
        v.camera.position.set(direction[0] * radius, targetY + height, direction[1] * radius);
        v.camera.lookAt(0, targetY, 0);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { direction, radius, height, targetY });
      await desktop.waitForTimeout(300);
      const fileName = "outer-wall-" + name;
      await capture(desktop, ` ${String(46 + views.findIndex(view => view[0] === name)).padStart(2, "0")}-${fileName}`.trim(),
        `Isolated outer wall capture · ${name.replaceAll("-", " ")} view`);
    }
    // Dedicated close-ups of the monumental outer pier plinths. Keep only
    // the outer wall visible and frame the lower arcade at floor level.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 24;
      v.controls.target.set(10, 1.45, 82);
      v.camera.position.set(15, 4.2, 124);
      v.camera.lookAt(10, 1.45, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "82-outer-wall-pier-bases-north",
      "Close north-east elevation of the isolated outer wall stepped pier plinths");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.controls.target.set(28, 1.45, 78);
      v.camera.position.set(68, 5.2, 112);
      v.camera.lookAt(28, 1.45, 78);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "83-outer-wall-pier-base-oblique",
      "Oblique close-up of the outer wall pier base transition from plinth to shaft");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 24;
      v.controls.target.set(10, 1.55, 82);
      v.camera.position.set(13.5, 4.8, 104);
      v.camera.lookAt(10, 1.55, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "84-outer-wall-pier-base-ground-closeup",
      "Ground-level close-up verifying the outer pier shaft and engaged column bases meet the stepped plinth with no visible gap");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 34;
      v.controls.target.set(10, 1.45, 82);
      v.camera.position.set(10, 5.8, 119);
      v.camera.lookAt(10, 1.45, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "85-outer-wall-full-pier-plinth-front",
      "Wider straight-on ground-level view showing the full outer structural pier, its engaged column, and the complete stepped plinth connection");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 30;
      v.controls.target.set(10, 1.55, 82);
      v.camera.position.set(40, 6.5, 110);
      v.camera.lookAt(10, 1.55, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "86-outer-wall-pier-plinth-side-junction",
      "Side elevation close-up checking the masonry pier shaft overlaps the top plinth course without a gap");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 26;
      v.controls.target.set(10, 1.55, 82);
      v.camera.position.set(25, 5.0, 108);
      v.camera.lookAt(10, 1.55, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "87-outer-wall-pier-plinth-oblique-junction",
      "Oblique detail verifying the wider four-course travertine plinth remains visible around the full structural pier and engaged column");

    // Storey 4 attic acceptance views: inspect the solid north elevation,
    // alternating window/shield fields, pilaster rhythm and projecting cap.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 34;
      v.controls.target.set(0, 43.5, 0);
      v.camera.position.set(0, 53, 222);
      v.camera.lookAt(0, 43.5, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "88-fourth-storey-attic-north",
      "North elevation of the new solid fourth-storey attic above the three exterior arcades");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 28;
      v.controls.target.set(18, 43.8, 79);
      v.camera.position.set(52, 53, 145);
      v.camera.lookAt(18, 43.8, 79);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "89-fourth-storey-attic-oblique",
      "North-east oblique close-up of the solid attic, flat pilasters, alternating rectangular windows and shield panels");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 24;
      v.controls.target.set(12, 49.1, 79);
      v.camera.position.set(34, 56, 119);
      v.camera.lookAt(12, 49.1, 79);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "90-fourth-storey-attic-cornice",
      "Close-up of the attic projecting cornice and regularly spaced velarium mast sockets");
  }
  if (!requestedGroups.includes("outer-wall") || requestedGroups.includes("integration")) {
    await capture(desktop, "01-exterior-front", "Full-HD viewport exterior camera, desktop");
  }

  if (requestedGroups.includes("reference-views") || requestedGroups.includes("southern-terminal-side")) {
    await desktop.setViewportSize({ width: 1366, height: 768 });
    await desktop.addStyleTag({ content: `
      html, body { width: 100vw !important; height: 100vh !important; margin: 0 !important; overflow: hidden !important; }
      .viewport-wrap { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 9999 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
      #viewport { width: 100vw !important; height: 100vh !important; min-height: 0 !important; max-height: none !important; }
    ` });
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      // Wall-only inspection captures above this block isolate groups.
      // Restore every scene layer before the reference views so combined
      // captures cannot inherit hidden arena, seating, vault or support groups.
      for (const child of v.architecture.children) child.visible = true;
      for (const group of [
        v.architecture, v.seating, v.caveaCourses, v.caveaAisles, v.structural,
        v.structuralVaults, v.radialSupports, v.southernInterior,
        v.middleOuterCrossVault, v.innerWall, v.middleWall, v.outerWall,
        v.outerFacade, v.groundMesh, v.arena, v.podium, v.hypogeum
      ]) if (group) group.visible = true;
      v.controls.enabled = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 42;
      v.controls.target.set(0, 12, 0);
      v.camera.position.set(132, 112, -228);
      v.camera.lookAt(0, 12, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "146-reference-exterior-overview",
      "Reference view 1: complete exterior and open arena overview");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 44;
      v.controls.target.set(0, 8, -80);
      v.camera.position.set(0, 120, -175);
      v.camera.lookAt(0, 8, -80);
      v.controls.update();
      v.camera.updateProjectionMatrix();
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "147-reference-high-angle-detail",
      "Reference view 2: high-angle close view across the seating and outer rings");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 42;
      v.controls.target.set(108, 12, 0);
      v.camera.position.set(95, 70, -155);
      v.camera.lookAt(108, 12, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "148-reference-interior-oblique",
      "Reference view 3: close oblique view into the open arena and southern structure");

    // Mirror the oblique view from the complete north (+Z) side. The original
    // reference set only inspected the broken south-facing structure closely,
    // which made it impossible to compare the two halves during regression review.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 42;
      v.controls.target.set(0, 14, 66);
      v.camera.position.set(0, 52, 4);
      v.camera.lookAt(0, 14, 66);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      // Explicitly redraw even when OrbitControls sees no camera delta.
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "159-reference-northern-interior",
      "Reference view 4: close oblique inspection of the complete northern interior and radial supports");

    // Isolate the load-bearing fabric from the timber seating so protruding
    // seat geometry cannot conceal overlaps in the northern radial supports.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.seating.visible = false;
      v.architecture.visible = true;
      v.structural.visible = true;
      // The upper timber cavea is built inside the upper-storey structural
      // group, not the ordinary seating group. Hide that upper tier for this
      // diagnostic frame so the lower radial supports and vault junctions are
      // unobstructed; the full-scene north view above retains all architecture.
      if (!v.upperStoreys) throw new Error("Upper-storey structural group is unavailable for north inspection");
      v.upperStoreys.visible = false;
      v.outerFacade.visible = false;
      for (const group of [
        v.structuralVaults, v.radialSupports, v.southernInterior,
        v.middleOuterCrossVault, v.innerWall
      ]) if (group) group.visible = true;
      for (const group of [v.groundMesh, v.arena, v.podium, v.hypogeum]) {
        if (group) group.visible = false;
      }
      v.camera.fov = 42;
      v.controls.target.set(0, 14, 66);
      v.camera.position.set(0, 52, 4);
      v.camera.lookAt(0, 14, 66);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      // Visibility changes do not emit OrbitControls events. Force the
      // renderer to paint the isolated structural scene before screenshot.
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "160-reference-northern-structure-only",
      "Reference view 5: northern annular walls, radial supports and vaults isolated from seating");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      for (const child of v.architecture.children) {
        child.visible = child === v.outerFacade || child === v.groundMesh;
      }
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.groundMesh.visible = false;
      v.camera.fov = 36;
      v.controls.target.set(92, 10, -36);
      v.camera.position.set(40, 50, -105);
      v.camera.lookAt(92, 10, -36);
      v.controls.update();
      v.camera.updateProjectionMatrix();
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "149-reference-southern-terminal",
      "Reference view 4: close-up of the isolated middle wall and southern terminal");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 36;
      v.controls.target.set(92, 10, -36);
      v.camera.position.set(140, 32, -58);
      v.camera.lookAt(92, 10, -36);
      v.controls.update();
      v.camera.updateProjectionMatrix();
    });
    await desktop.waitForTimeout(300);
    await capture(desktop, "150-reference-southern-terminal-side",
      "Reference view 5: close side elevation isolating the middle and outer walls at the southern terminal");
  }



  if (requestedGroups.includes("cross-vaults")) {
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      // Isolate the vault shells for a real plan inspection. Leaving the
      // receiving wall rings visible made the previous overhead capture look
      // almost completely black because the walls occluded the vaults below.
      v.innerWall.visible = false;
      v.outerFacade.visible = false;
      v.middleWall.visible = false;
      v.outerWall.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      if (v.groundMesh) v.groundMesh.visible = false;
      v.structuralVaults.visible = false;
      for (const child of v.structural.children) {
        child.visible = child === v.middleOuterCrossVault;
      }
      if (v.middleOuterCrossVault) v.middleOuterCrossVault.visible = true;
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 38;
      v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    });
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      // Frame the surviving northern corridor rather than the arena
      // centre; the vaults occupy the north (+Z) annular band.
      v.camera.position.set(0, 112, 46);
      v.controls.target.set(0, 0, 46);
      v.camera.lookAt(0, 0, 46);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(400);
    await capture(desktop, "117-first-storey-cross-vaults-plan",
      "Top-down plan of both first-storey groin cross-vault bays, with cardinal and secondary passage openings retained");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.position.set(0, 4.2, 82);
      v.controls.target.set(0, 7.0, 77);
      v.camera.lookAt(0, 7.0, 77);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "118-inner-middle-cross-vault-oblique",
      "Low interior view of the inner-to-middle groin cross-vault underside and its recessed masonry joints");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.position.set(0, 4.2, 91);
      v.controls.target.set(0, 7.0, 86);
      v.camera.lookAt(0, 7.0, 86);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "119-middle-outer-cross-vault-oblique",
      "Low interior view of the middle-to-outer groin cross-vault underside and its recessed masonry joints");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = true;
      for (const child of v.outerFacade.children) child.visible = true;
      for (const child of v.structuralVaults.children) child.visible = true;
      for (const child of v.structural.children) child.visible = child === v.structuralVaults || child === v.middleOuterCrossVault;
      v.camera.position.set(72, 24, 118);
      v.controls.target.set(0, 5, 40);
      v.camera.lookAt(0, 5, 40);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(400);
    await capture(desktop, "120-cross-vaults-integrated-oblique",
      "Integrated oblique showing groin-vault bearings, all four cardinal stair cross-vaults, both wall rings and open passage throats");

    // Inspect each of the four principal stair vaults from below. These
    // views expose the doorway-matched arch profiles and verify that all
    // four radial stair routes receive their own cross-vault shell.
    const stairViews = [
      ["north", "middle-outer", [0, 4.2, 82], [0, 7.0, 77]],
      ["east", "middle-outer", [90, 4.2, 0], [85, 7.0, 0]],
      ["south", "middle-outer", [0, 4.2, -82], [0, 7.0, -77]],
      ["west", "middle-outer", [-90, 4.2, 0], [-85, 7.0, 0]],
      ["north", "inner-middle", [0, 4.2, 72], [0, 7.0, 67]],
      ["east", "inner-middle", [78, 4.2, 0], [73, 7.0, 0]],
      ["south", "inner-middle", [0, 4.2, -72], [0, 7.0, -67]],
      ["west", "inner-middle", [-78, 4.2, 0], [-73, 7.0, 0]]
    ];
    for (const [direction, span, position, target] of stairViews) {
      await desktop.evaluate(({ position, target }) => {
        const v = window.__colosseumVisualCapture;
        v.camera.position.set(...position);
        v.controls.target.set(...target);
        v.camera.lookAt(...target);
        v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
      }, { position, target });
      await desktop.waitForTimeout(350);
      const viewIndex = stairViews.findIndex(view => view[0] === direction && view[1] === span);
      await capture(desktop, `${121 + viewIndex}-${direction}-${span}-stair-cross-vault`,
        `Underside inspection of the ${direction} cardinal stairway groin cross-vault in the ${span} corridor, including its matched arched doorway bearings`);
    }
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.position.set(0, 38, 88);
      v.controls.target.set(0, 9, 88);
      v.camera.lookAt(0, 9, 88);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "129-stair-cross-vault-flat-crown",
      "Raised oblique view showing the flat masonry crown blocks above the curved stair cross-vault shells");

    // Repeat the vault inspections one storey higher. The second-storey vault
    // modules are merged into the same capture root, so raise the camera and
    // target by the exact 12 m storey offset rather than duplicating geometry.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.position.set(0, 124, 46);
      v.controls.target.set(0, 12, 46);
      v.camera.lookAt(0, 12, 46);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(400);
    await capture(desktop, "133-second-storey-cross-vaults-plan",
      "Top-down plan of the northern second-storey cross-vault modules, checking continuous coverage and clear stair and small-passage openings");

    // Inspect each annular corridor from inside the passage, below the
    // second-storey vault intrados. Keep only the two receiving walls for the
    // selected span visible so both springing edges can be checked together.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerFacade.visible = true;
      for (const child of v.outerFacade.children) child.visible = false;
      v.middleWall.visible = true;
      v.innerWall.visible = true;
      v.outerWall.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 48;
      v.camera.position.set(0, 15.5, 81);
      v.controls.target.set(20, 17.0, 79);
      v.camera.lookAt(20, 17.0, 79);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "135-second-storey-inner-middle-vault-underpass",
      "Under-vault oblique from inside the second-storey inner-to-middle annular passage, showing both receiving wall springers and the passage floor");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = false;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.camera.up.set(0, 1, 0);
      v.camera.position.set(0, 15.5, 90);
      v.controls.target.set(20, 17.0, 88);
      v.camera.lookAt(20, 17.0, 88);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "136-second-storey-middle-outer-vault-underpass",
      "Under-vault oblique from inside the second-storey middle-to-outer annular passage, showing both receiving wall springers and the passage floor");

    // Terminal acceptance pair: approach both ends of the surviving
    // northern cross-vault run from opposite oblique angles. Keep the same
    // isolated, welded vault assembly so the shell-to-bearing termination
    // remains visible without unrelated wall faces masking the junction.
    const northTerminalViews = [
      ["142-north-terminal-east-bearing", [48, 15, 105], [27, 7, 83]],
      ["143-north-terminal-west-bearing", [-48, 15, 105], [-27, 7, 83]]
    ];
    for (const [name, position, target] of northTerminalViews) {
      await desktop.evaluate(({ position, target }) => {
        const v = window.__colosseumVisualCapture;
        v.camera.up.set(0, 1, 0);
        v.camera.fov = 32;
        v.camera.position.set(...position);
        v.controls.target.set(...target);
        v.camera.lookAt(...target);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { position, target });
      await desktop.waitForTimeout(400);
      await capture(desktop, name,
        "Northern surviving cross-vault terminal: oblique inspection of the extended shell end and its wall-bearing junction");
    }

    // South-side views are documentation only. Hide the northern vault mesh
    // and show the existing southern ruin fabric as it stands; no southern
    // vault, wall, floor, or other geometry is created or modified here.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.structural.visible = false;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      for (const child of v.outerFacade.children) child.visible = true;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      if (v.groundMesh) v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 34;
    });
    const southTerminalViews = [
      ["144-south-terminal-east-ruin", [48, 15, -105], [27, 7, -83]],
      ["145-south-terminal-west-ruin", [-48, 15, -105], [-27, 7, -83]]
    ];
    for (const [name, position, target] of southTerminalViews) {
      await desktop.evaluate(({ position, target }) => {
        const v = window.__colosseumVisualCapture;
        v.camera.position.set(...position);
        v.controls.target.set(...target);
        v.camera.lookAt(...target);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { position, target });
      await desktop.waitForTimeout(400);
      await capture(desktop, name,
        "Southern terminal-area documentation view of the existing unfinished ruin; inspection only, with no southern cross-vault geometry");
    }
  }

  if (requestedGroups.includes("middle-wall")) {
    // Isolate the intermediate circulation arcade, including its own footing,
    // paired corridor faces and radial vault ribs, without the monumental
    // outer façade or the inner receiving wall masking its geometry.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = false;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = true;
      for (const child of v.architecture.children) child.visible = child === v.outerFacade || child === v.groundMesh;
      v.outerFacade.visible = true;
      for (const child of v.outerFacade.children) child.visible = child === v.middleWall;
      // The middle-wall assembly also owns the two annular corridor floors
      // and radial cross-partitions. Keep those circulation elements out of
      // the isolated arcade elevations so their radial ends do not mask the
      // paired engaged columns and arch openings being reviewed here.
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || (child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) {
          child.visible = false;
        }
      }
      v.controls.enabled = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.camera.updateProjectionMatrix();
    });
    const views = [
      ["north", [0, 1], 190, 12, 18],
      ["north-east", [0.707, 0.707], 205, 92, 18],
      ["east", [1, 0], 205, 92, 18],
      ["south-east", [0.707, -0.707], 205, 92, 18],
      ["south", [0, -1], 190, 12, 18],
      ["south-west", [-0.707, -0.707], 205, 92, 18],
      ["west", [-1, 0], 205, 92, 18],
      ["north-west", [-0.707, 0.707], 205, 92, 18],
      ["aerial", [0.35, -0.45], 245, 190, 10],
      ["low", [0, -1], 190, 28, 18],
      ["top", [0.001, -0.001], 12, 390, 0]
    ];
    for (const [name, direction, radius, height, targetY] of views) {
      await desktop.evaluate(({ direction, radius, height, targetY }) => {
        const v = window.__colosseumVisualCapture;
        v.controls.target.set(0, targetY, 0);
        v.camera.position.set(direction[0] * radius, targetY + height, direction[1] * radius);
        v.camera.lookAt(0, targetY, 0);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { direction, radius, height, targetY });
      await desktop.waitForTimeout(300);
      const fileName = "middle-wall-" + name;
      await capture(desktop, `${String(57 + views.findIndex(view => view[0] === name)).padStart(2, "0")}-${fileName}`,
        `Isolated middle wall capture · ${name.replaceAll("-", " ")} view`);
    }
    // Separate circulation evidence: restore the middle arcade's annular
    // paving and radial vault ribs after the clean wall elevations. This
    // checks that the two corridor faces are tied together without hiding
    // the paired columns or the continuous northern floor runs.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      // The terrain disk otherwise covers the low corridor paving from
      // this inspection angle. Hide only the site ground; keep the complete
      // middle-wall assembly and both annular floors visible.
      v.groundMesh.visible = false;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || (child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) {
          child.visible = true;
        }
      }
      // Look down across the northern surviving arc so the paving strips
      // and radial cross-walls can be inspected together, rather than
      // looking through the unfinished southern opening at the far wall.
      v.camera.position.set(0, 72, 150);
      v.controls.target.set(0, 4, 96);
      v.camera.lookAt(0, 4, 96);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "68-middle-wall-circulation",
      "Middle wall with both annular corridor floors and keyed radial vault ribs visible, viewed from the south-east");
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || (child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) {
          child.visible = false;
        }
      }
      // The site ground is hidden only for the corridor evidence frame.
      // Restore it before the arena-interior visibility assertions below.
      v.groundMesh.visible = true;
    });

    // Paired wall junction: show both concentric arcades and the radial
    // through-passages together. This verifies the partitions actually key
    // between the two wall faces, rather than relying on isolated elevations.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.groundMesh.visible = false;
      v.outerFacade.visible = true;
      for (const child of v.outerFacade.children) {
        child.visible = child === v.middleWall || child === v.outerWall;
      }
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || (child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) {
          child.visible = true;
        }
      }
      v.camera.position.set(0, 72, 150);
      v.controls.target.set(0, 4, 96);
      v.camera.lookAt(0, 4, 96);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "69-outer-middle-wall-junction",
      "Both concentric arcades with the two annular floors and radial through-passages visible together");
    // Lower, closer companion angle: look through the first-storey arcade
    // openings so the passage arches, paving level and wall-to-wall junctions
    // can be judged without the high-angle parapets masking the floors.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.position.set(0, 30, 138);
      v.controls.target.set(0, 5, 96);
      v.camera.lookAt(0, 5, 96);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "70-outer-middle-wall-passage",
      "Lower close view through both first-storey arcades showing radial passage arches and continuous annular paving");
    // Oblique inspection from the south-east: the offset camera exposes the
    // depth of the two concentric arcades and the radial passage walls between
    // them. Unlike the axial view, it makes the paving width and arch returns
    // readable along the curved corridor rather than hiding them behind the
    // near arcade piers.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 42;
      v.camera.position.set(78, 28, 132);
      v.controls.target.set(0, 5, 92);
      v.controls.update();
      v.camera.lookAt(0, 5, 92);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(400);
    await capture(desktop, "71-outer-middle-wall-oblique",
      "South-east oblique close inspection of both first-storey arcades, annular paving and radial passage arches");
    // Dedicated close inspection of the middle-wall pier feet. Four
    // cardinal views isolate the middle arcade and aim below the impost line
    // so projecting toe blocks cannot hide in a distant elevation.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerFacade.visible = true;
      for (const child of v.outerFacade.children) child.visible = child === v.middleWall;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor")) child.visible = true;
        if ((child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) child.visible = false;
      }
      v.camera.fov = 30;
      v.camera.up.set(0, 1, 0);
      v.controls.enabled = false;
      v.camera.updateProjectionMatrix();
    });
    const pierBaseViews = [
      ["north", [0, 1], 132, 8],
      ["east", [1, 0], 145, 8],
      ["south", [0, -1], 132, 8],
      ["west", [-1, 0], 145, 8]
    ];
    for (const [side, direction, radius, cameraY] of pierBaseViews) {
      await desktop.evaluate(({ direction, radius, cameraY }) => {
        const v = window.__colosseumVisualCapture;
        const targetX = direction[0] * (radius - 50);
        const targetZ = direction[1] * (radius - 50);
        v.controls.target.set(targetX, 2.2, targetZ);
        v.camera.position.set(direction[0] * radius, cameraY, direction[1] * radius);
        v.camera.lookAt(targetX, 2.2, targetZ);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { direction, radius, cameraY });
      await desktop.waitForTimeout(350);
      await capture(desktop, `${72 + pierBaseViews.findIndex(view => view[0] === side)}-middle-wall-pier-bases-${side}`,
        `Close ground-level inspection of middle-wall pier bases on the ${side} side; outer wall hidden`);
    }
    // A true close oblique view exposes the radial depth of one middle-wall
    // pier foot. The cardinal elevations can hide a long projection behind
    // the pier shaft, so this view looks diagonally across the floor junction.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.controls.target.set(71.8, 2.0, 60.5);
      v.camera.position.set(91.0, 5.2, 76.5);
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 28;
      v.camera.lookAt(71.8, 2.0, 60.5);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "76-middle-wall-pier-base-oblique",
      "Tight low oblique inspection across a middle-wall pier foot, showing its full radial depth and floor junction; outer wall hidden");
    // Reproduce the user's exact viewer workflow: turn every layer off,
    // then activate ONLY the actual "Middle wall" UI toggle. Keep the other
    // controls off and inspect a true side elevation at pier-foot height.
    await desktop.evaluate(() => {
      const layerIds = [
        "#toggle-seating", "#toggle-structure",
        "#toggle-inner-wall", "#toggle-outer-wall"
      ];
      for (const id of layerIds) {
        const button = document.querySelector(id);
        if (button?.getAttribute("aria-pressed") === "true") button.click();
      }
      const middleButton = document.querySelector("#toggle-middle-wall");
      if (middleButton?.getAttribute("aria-pressed") !== "true") middleButton?.click();
      const v = window.__colosseumVisualCapture;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 32;
      v.controls.enabled = false;
      v.controls.target.set(0, 3.0, 0);
      v.camera.position.set(188, 7.0, 0);
      v.camera.lookAt(0, 3.0, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(500);
    const middleOnlyState = await desktop.evaluate(() => ({
      middleWall: document.querySelector("#toggle-middle-wall")?.getAttribute("aria-pressed"),
      otherLayers: ["#toggle-seating", "#toggle-structure", "#toggle-inner-wall", "#toggle-outer-wall"]
        .map(id => [id, document.querySelector(id)?.getAttribute("aria-pressed")]),
      visibleWallChildren: window.__colosseumVisualCapture.middleWall.children
        .filter(child => child.visible).map(child => child.name),
      middleWallRadialPanelCount: (() => {
        let count = 0;
        window.__colosseumVisualCapture.middleWall.traverse(child => {
          if (/radial web|radial vault rib|radial corridor partition/i.test(child.name)) count++;
        });
        return count;
      })(),
      radialPassageOwnership: window.__colosseumVisualCapture.middleWall.userData.radialPassages?.status ?? "not declared",
      hasProjectingPierPlinths: (() => {
        let found = false;
        window.__colosseumVisualCapture.middleWall.traverse(child => {
          if (/pier base|pier plinth|foot plinth/i.test(child.name)) found = true;
        });
        return found;
      })(),
      hasSecondStorey: (() => {
        let found = false;
        window.__colosseumVisualCapture.middleWall.traverse(child => {
          if (/second.storey/i.test(child.name)) found = true;
        });
        return found;
      })()
    }));
    await writeFile(`${out}/77-middle-wall-only-side-state.json`, JSON.stringify(middleOnlyState, null, 2));
    await capture(desktop, "77-middle-wall-only-side",
      "Exact UI workflow: only the Middle wall toggle is on; all other model layers off; east side elevation to inspect the first-storey middle arcade with the annular corridors open");

    // Top-down first-storey plan: only the Middle wall is visible, so the
    // rebuilt radial vault rib spacing and the clear stair/vomitorium routes can
    // be checked without the seating or outer wall masking them.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 34;
      v.controls.enabled = false;
      v.controls.target.set(71.8, 1, 60.5);
      v.camera.position.set(71.8, 82, 60.5);
      v.camera.lookAt(71.8, 1, 60.5);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "78-middle-wall-first-storey-plan",
      "Top-down isolated first-storey middle wall showing open annular corridors, wall spacing and clear stair-route sectors");

    // Combined oblique first-storey junction: both wall rings on, all other
    // layers off. This view checks that each radial vault rib keys into both rings
    // and that no separate coping pads project above the crown bearing.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = false;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.outerFacade.visible = true;
      v.outerWall.visible = true;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 34;
      v.controls.target.set(71.8, 5, 60.5);
      v.camera.position.set(94, 20, 82);
      v.camera.lookAt(71.8, 5, 60.5);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "79-outer-middle-first-storey-web-junction",
      "Isolated outer and middle first-storey walls with corridor floors; seating and radial structure hidden so wall junctions and crown bearings are visible without duplicated cavea geometry");

    // Isolate the single middle-to-outer groin cross-vault independently of
    // the inner-ring vault tiers and radial support masonry.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = true;
      v.innerWall.visible = false;
      v.outerFacade.visible = false;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.controls.enabled = false;
      // Frame the surviving north radial passage itself. The previous
      // off-axis target sat between doorway axes, leaving this isolated
      // vault-only capture almost empty and unable to verify the shell.
      v.controls.target.set(0, 6.4, 90);
      v.camera.position.set(34, 25, 126);
      v.camera.lookAt(0, 6.4, 90);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(600);
    await capture(desktop, "100-middle-outer-cross-vault-isolated",
      "Isolated single groin cross-vault showing the shell, four groin arrises and perimeter archivolts");

    // Integrated view: show only the middle and outer receiving walls with
    // the single groin cross-vault to inspect its bearing engagement.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = true;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.enabled = false;
      // Keep the integrated capture centred on the same north passage
      // so the continuous web can be seen keying into all three wall rings.
      v.controls.target.set(0, 6.2, 90);
      v.camera.position.set(38, 28, 132);
      v.camera.lookAt(0, 6.2, 90);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(600);
    await capture(desktop, "101-middle-outer-cross-vault-integrated",
      "One groin cross-vault spanning the north passage between the middle and outer walls, with its two bearing ends visible");

    // Exact plan check: the single cross-vault should sit on the registered
    // northern passage axis between the middle and outer wall rings.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = true;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 48;
      v.controls.enabled = false;
      v.controls.target.set(0, 5.0, 0);
      v.camera.position.set(0, 235, 0);
      v.camera.lookAt(0, 5.0, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(600);
    await capture(desktop, "102-middle-outer-cross-vault-plan",
      "Top-down check of the single northern cross-vault footprint and its alignment between the middle and outer walls");

    // Oblique review angle: expose the cross-vault intrados, both wall
    // springings and the radial passage direction in one repeatable view.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = true;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 40;
      v.controls.enabled = false;
      v.controls.target.set(76, 6.2, 72);
      v.camera.position.set(126, 28, 116);
      v.camera.lookAt(76, 6.2, 72);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(700);
    await capture(desktop, "103-middle-outer-cross-vault-oblique",
      "Oblique side view of the single groin vault, showing its curved intrados, groin ribs and bearing against the middle and outer walls");

    // Confirm the middle-wall annular corridors remain open overhead after
    // removal of the old circumferential vault shells.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = false;
      v.middleOuterCrossVault.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.controls.enabled = false;
      v.controls.target.set(96, 6.4, 82);
      v.camera.position.set(132, 31, 116);
      v.camera.lookAt(96, 6.4, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "104-middle-wall-open-annular-corridors",
      "Middle-wall annular corridors shown open overhead; no circumferential vault shells are present");

    // Dedicated close views of each narrow vomitorium vault. The earlier
    // generic isolated capture framed the broad stair vault and left the two
    // small vaults as distant fragments, so it could not diagnose their
    // doorway corners or bearing edges.
    for (const [name, target, camera] of [
      ["105-small-vomitorium-vault-east-north", [66, 6.4, 48], [98, 24, 78]],
      ["106-small-vomitorium-vault-west-north", [-66, 6.4, 48], [-98, 24, 78]]
    ]) {
      await desktop.evaluate(({ target, camera }) => {
        const v = window.__colosseumVisualCapture;
        v.architecture.visible = true;
        v.seating.visible = false;
        v.structural.visible = true;
        v.structuralVaults.visible = false;
        v.radialSupports.visible = false;
        v.southernInterior.visible = false;
        v.middleOuterCrossVault.visible = true;
        v.innerWall.visible = false;
        v.outerFacade.visible = false;
        v.arena.visible = false;
        v.podium.visible = false;
        v.hypogeum.visible = false;
        v.groundMesh.visible = false;
        v.camera.up.set(0, 1, 0);
        v.camera.fov = 25;
        v.controls.enabled = false;
        v.controls.target.set(...target);
        v.camera.position.set(...camera);
        v.camera.lookAt(...target);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { target, camera });
      await desktop.waitForTimeout(550);
      await capture(desktop, name,
        "Dedicated close oblique view of one small middle-to-outer vomitorium vault, showing its four corners, arch bearings and shell-to-wall fit");
    }

    // Inspect each small vault from directly below. Hide the flat top infill
    // and the other two vaults so the intrados, groin line and doorway-edge
    // continuity can be checked without the top slab masking the shell.
    for (const [index, target] of [
      [1, [66, 6.4, 48]],
      [2, [-66, 6.4, 48]]
    ]) {
      await desktop.evaluate(({ index, target }) => {
        const v = window.__colosseumVisualCapture;
        v.architecture.visible = true;
        v.seating.visible = false;
        v.structural.visible = true;
        v.structuralVaults.visible = false;
        v.radialSupports.visible = false;
        v.southernInterior.visible = false;
        v.middleOuterCrossVault.visible = true;
        v.innerWall.visible = false;
        v.outerFacade.visible = false;
        v.arena.visible = false;
        v.podium.visible = false;
        v.hypogeum.visible = false;
        v.groundMesh.visible = false;
        for (const child of v.middleOuterCrossVault.children) {
          child.visible = child.name.includes("continuous northern cross-vault shell");
        }
        // Resolve the shell's actual world-space bounds after the parent
        // half-turn. Hard-coded local X/Z coordinates framed empty space.
        v.middleOuterCrossVault.updateMatrixWorld(true);
        const shell = v.middleOuterCrossVault.children.find(child =>
          child.name.includes("continuous northern cross-vault shell"));
        shell.geometry.computeBoundingBox();
        const localBounds = shell.geometry.boundingBox;
        const matrix = shell.matrixWorld.elements;
        const corners = [];
        for (const x of [localBounds.min.x, localBounds.max.x]) {
          for (const y of [localBounds.min.y, localBounds.max.y]) {
            for (const z of [localBounds.min.z, localBounds.max.z]) {
              corners.push({
                x: matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
                y: matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
                z: matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]
              });
            }
          }
        }
        const bounds = {
          min: { x: Math.min(...corners.map(p => p.x)), y: Math.min(...corners.map(p => p.y)), z: Math.min(...corners.map(p => p.z)) },
          max: { x: Math.max(...corners.map(p => p.x)), y: Math.max(...corners.map(p => p.y)), z: Math.max(...corners.map(p => p.z)) }
        };
        const centre = {
          x: (bounds.min.x + bounds.max.x) / 2,
          y: (bounds.min.y + bounds.max.y) / 2,
          z: (bounds.min.z + bounds.max.z) / 2
        };
        const below = bounds.min.y - 4.5;
        v.camera.up.set(0, 0, -1);
        v.camera.fov = 38;
        v.controls.enabled = false;
        v.controls.target.copy(centre);
        v.camera.position.set(centre.x + 3.5, below, centre.z + 6.5);
        v.camera.lookAt(centre);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { index, target });
      await desktop.waitForTimeout(600);
      await capture(desktop, index === 1 ? "107-small-vomitorium-east-underside" : "108-small-vomitorium-west-underside",
        "Direct underside inspection of the isolated small vomitorium groin-vault intrados; top infill and neighbouring vaults hidden");
    }

    // Repeat the underside view with both receiving walls visible. This checks
    // the shell-to-jamb and shell-to-springing transitions in their actual
    // architectural context, not just as a floating isolated surface.
    for (const [index, target] of [
      [1, [66, 6.4, 48]],
      [2, [-66, 6.4, 48]]
    ]) {
      await desktop.evaluate(({ index, target }) => {
        const v = window.__colosseumVisualCapture;
        v.architecture.visible = true;
        v.seating.visible = false;
        v.structural.visible = true;
        v.structuralVaults.visible = false;
        v.radialSupports.visible = false;
        v.southernInterior.visible = false;
        v.middleOuterCrossVault.visible = true;
        v.innerWall.visible = true;
        v.outerFacade.visible = true;
        v.middleWall.visible = true;
        v.outerWall.visible = true;
        v.arena.visible = false;
        v.podium.visible = false;
        v.hypogeum.visible = false;
        v.groundMesh.visible = false;
        for (const child of v.middleOuterCrossVault.children) {
          child.visible = child.name.includes("continuous northern cross-vault shell") ||
            child.name.includes("continuous northern masonry top");
        }
        // Frame the selected shell from its transformed world bounds so the
        // receiving-wall context and underside are centred on the true bay.
        v.middleOuterCrossVault.updateMatrixWorld(true);
        const shell = v.middleOuterCrossVault.children.find(child =>
          child.name.includes("continuous northern cross-vault shell"));
        shell.geometry.computeBoundingBox();
        const localBounds = shell.geometry.boundingBox;
        const matrix = shell.matrixWorld.elements;
        const corners = [];
        for (const x of [localBounds.min.x, localBounds.max.x]) {
          for (const y of [localBounds.min.y, localBounds.max.y]) {
            for (const z of [localBounds.min.z, localBounds.max.z]) {
              corners.push({
                x: matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
                y: matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
                z: matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]
              });
            }
          }
        }
        const bounds = {
          min: { x: Math.min(...corners.map(p => p.x)), y: Math.min(...corners.map(p => p.y)), z: Math.min(...corners.map(p => p.z)) }
        };
        const centre = {
          x: (Math.min(...corners.map(p => p.x)) + Math.max(...corners.map(p => p.x))) / 2,
          y: (Math.min(...corners.map(p => p.y)) + Math.max(...corners.map(p => p.y))) / 2,
          z: (Math.min(...corners.map(p => p.z)) + Math.max(...corners.map(p => p.z))) / 2
        };
        v.camera.up.set(0, 0, -1);
        v.camera.fov = 40;
        v.controls.enabled = false;
        v.controls.target.copy(centre);
        v.camera.position.set(centre.x + 4.5, bounds.min.y - 5.5, centre.z + 8);
        v.camera.lookAt(centre);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { index, target });
      await desktop.waitForTimeout(650);
      await capture(desktop, index === 1 ? "109-small-vomitorium-east-integrated-underside" : "110-small-vomitorium-west-integrated-underside",
        "Underside view of one small vomitorium vault integrated with both receiving walls, showing actual arch-bearing and jamb transitions");
    }

    // Proper orthographic-style plan and side elevations for each small vault.
    // These views use the transformed shell bounds and align the camera to the
    // actual passage axis, avoiding the distant/foreshortened framing of the
    // earlier generic oblique captures.
    for (const [index, sourceAxis] of [
      [1, 8 * Math.PI / 40 + Math.PI],
      [2, 32 * Math.PI / 40 + Math.PI]
    ]) {
      const frame = await desktop.evaluate(({ index, sourceAxis }) => {
        const v = window.__colosseumVisualCapture;
        v.architecture.visible = true;
        v.seating.visible = false;
        v.structural.visible = true;
        v.structuralVaults.visible = false;
        v.radialSupports.visible = false;
        v.southernInterior.visible = false;
        v.middleOuterCrossVault.visible = true;
        v.innerWall.visible = false;
        v.outerFacade.visible = false;
        v.middleWall.visible = false;
        v.outerWall.visible = false;
        v.arena.visible = false;
        v.podium.visible = false;
        v.hypogeum.visible = false;
        v.groundMesh.visible = false;
        for (const child of v.middleOuterCrossVault.children) {
          child.visible = child.name.includes("continuous northern cross-vault shell");
        }
        v.middleOuterCrossVault.updateMatrixWorld(true);
        const shell = v.middleOuterCrossVault.children.find(child =>
          child.name.includes("continuous northern cross-vault shell"));
        shell.geometry.computeBoundingBox();
        const b = shell.geometry.boundingBox, m = shell.matrixWorld.elements;
        const pts = [];
        for (const x of [b.min.x,b.max.x]) for (const y of [b.min.y,b.max.y]) for (const z of [b.min.z,b.max.z]) {
          pts.push({
            x:m[0]*x+m[4]*y+m[8]*z+m[12],
            y:m[1]*x+m[5]*y+m[9]*z+m[13],
            z:m[2]*x+m[6]*y+m[10]*z+m[14]
          });
        }
        const bounds = {
          min:{x:Math.min(...pts.map(p=>p.x)),y:Math.min(...pts.map(p=>p.y)),z:Math.min(...pts.map(p=>p.z))},
          max:{x:Math.max(...pts.map(p=>p.x)),y:Math.max(...pts.map(p=>p.y)),z:Math.max(...pts.map(p=>p.z))}
        };
        const centre = {
          x:(bounds.min.x+bounds.max.x)/2,
          y:(bounds.min.y+bounds.max.y)/2,
          z:(bounds.min.z+bounds.max.z)/2
        };
        const dx=Math.cos(sourceAxis+Math.PI), dz=Math.sin(sourceAxis+Math.PI);
        const span=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
        v.controls.enabled=false;
        v.controls.target.set(centre.x,centre.y,centre.z);
        v.camera.fov=30;
        v.camera.up.set(dx,0,dz);
        v.camera.position.set(centre.x, bounds.max.y+Math.max(14,span*1.1), centre.z);
        v.camera.lookAt(centre.x,centre.y,centre.z);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({type:"change"});
        return {centre,bounds,dx,dz,span};
      }, { index, sourceAxis });
      await desktop.waitForTimeout(500);
      await capture(desktop, index === 1 ? "113-small-vomitorium-east-top" : "114-small-vomitorium-west-top",
        "True overhead plan of the isolated small vomitorium vault, aligned to its passage axis and framed to the complete shell footprint");

      await desktop.evaluate(({ frame }) => {
        const v=window.__colosseumVisualCapture;
        const {centre,dx,dz,span,bounds}=frame;
        const px=-dz, pz=dx;
        v.camera.up.set(0,1,0);
        v.camera.fov=27;
        v.controls.target.set(centre.x,centre.y,centre.z);
        const sideDistance = Math.max(18, span * 1.5);
        // Use one shared perpendicular offset. Unequal X/Z offsets skewed
        // the supposed side elevation into a foreshortened oblique view.
        v.camera.position.set(
          centre.x + px * sideDistance,
          centre.y + 1.2,
          centre.z + pz * sideDistance
        );
        v.camera.lookAt(centre.x,centre.y,centre.z);
        v.controls.update();
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({type:"change"});
      }, { frame });
      await desktop.waitForTimeout(500);
      await capture(desktop, index === 1 ? "115-small-vomitorium-east-side" : "116-small-vomitorium-west-side",
        "True side elevation across the passage, showing the full vault rise, springing line and bearing against both annular walls");
    }

    // End-on underside views: look along each passage axis with a true vertical camera-up.
    // This separates the four-web profile from the foreshortened crescent seen in oblique views.
    for (const [index, sourceAxis] of [
      [1, 8 * Math.PI / 40 + Math.PI],
      [2, 32 * Math.PI / 40 + Math.PI]
    ]) {
      await desktop.evaluate(({ index, sourceAxis }) => {
        const v = window.__colosseumVisualCapture;
        v.architecture.visible = true;
        v.seating.visible = false;
        v.structural.visible = true;
        v.structuralVaults.visible = false;
        v.radialSupports.visible = false;
        v.southernInterior.visible = false;
        v.middleOuterCrossVault.visible = true;
        v.innerWall.visible = false;
        v.outerFacade.visible = false;
        v.arena.visible = false;
        v.podium.visible = false;
        v.hypogeum.visible = false;
        v.groundMesh.visible = false;
        for (const child of v.middleOuterCrossVault.children) {
          child.visible = child.name.includes("continuous northern cross-vault shell");
        }
        v.middleOuterCrossVault.updateMatrixWorld(true);
        const shell = v.middleOuterCrossVault.children.find(child =>
          child.name.includes("continuous northern cross-vault shell"));
        shell.geometry.computeBoundingBox();
        const b = shell.geometry.boundingBox;
        const m = shell.matrixWorld.elements;
        const pts = [];
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          pts.push({
            x: m[0]*x + m[4]*y + m[8]*z + m[12],
            y: m[1]*x + m[5]*y + m[9]*z + m[13],
            z: m[2]*x + m[6]*y + m[10]*z + m[14]
          });
        }
        const centre = {
          x: (Math.min(...pts.map(p=>p.x)) + Math.max(...pts.map(p=>p.x))) / 2,
          y: (Math.min(...pts.map(p=>p.y)) + Math.max(...pts.map(p=>p.y))) / 2,
          z: (Math.min(...pts.map(p=>p.z)) + Math.max(...pts.map(p=>p.z))) / 2
        };
        // Parent group rotates the source axes by 180 degrees into world space.
        const worldAxis = sourceAxis + Math.PI;
        const dx = Math.cos(worldAxis);
        const dz = Math.sin(worldAxis);
        v.camera.up.set(0, 1, 0);
        v.camera.fov = 34;
        v.controls.enabled = false;
        v.controls.target.set(centre.x, centre.y, centre.z);
        v.camera.position.set(centre.x + dx * 19, centre.y - 7, centre.z + dz * 19);
        v.camera.lookAt(centre.x, centre.y, centre.z);
        v.camera.updateProjectionMatrix();
        v.controls.dispatchEvent({ type: "change" });
      }, { index, sourceAxis });
      await desktop.waitForTimeout(600);
      await capture(desktop, index === 1 ? "111-small-vomitorium-east-end-on-underside" : "112-small-vomitorium-west-end-on-underside",
        "End-on underside inspection looking along the small vomitorium passage axis, with vertical camera-up to reveal the cross-vault webs");
    }

    // Isolate the middle arcade pier feet from the radial vault ribs. This proves
    // that the middle wall has no separate projecting base plinths while
    // keeping the outer wall hidden and the first storey in focus.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      for (const child of v.middleWall.children) {
        if (child.name.includes("radial vault rib")) child.visible = false;
      }
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 28;
      v.controls.enabled = false;
      v.controls.target.set(71.8, 2.0, 60.5);
      v.camera.position.set(91.0, 5.2, 76.5);
      v.camera.lookAt(71.8, 2.0, 60.5);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "80-middle-wall-pier-foot-no-plinths",
      "Close oblique middle-wall pier-foot inspection; verify flush shafts and no projecting base plinths");

    // Inspect the new first-storey entablatures at working height. Only the
    // two annular wall assemblies and their corridor floors remain visible.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = false;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.outerFacade.visible = true;
      v.outerWall.visible = true;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 30;
      v.controls.enabled = false;
      v.controls.target.set(71.8, 11.7, 60.5);
      v.camera.position.set(96, 25, 88);
      v.camera.lookAt(71.8, 11.7, 60.5);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "81-outer-middle-first-storey-entablature",
      "Close upper oblique inspection of the outer-wall and paired middle-wall first-storey entablatures, with other structural layers hidden");

    // Dedicated second-storey evidence: the general compass views frame both
    // levels together, so these close views isolate the upper arcade, its base
    // bearing pads and the paving at the Storey 2 floor datum (world Y=13 m).
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || child.name.includes("radial corridor partition") || child.name.includes("radial vault rib")) child.visible = false;
      }
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 30;
      v.controls.enabled = false;
      v.controls.target.set(0, 18, 91);
      v.camera.position.set(0, 28, 145);
      v.camera.lookAt(0, 18, 91);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "130-second-storey-middle-wall-north-close",
      "Close north elevation isolating the second-storey middle arcade, its paired faces, arch openings and continuous upper bearing course");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.fov = 24;
      v.controls.target.set(18, 13.8, 91);
      v.camera.position.set(36, 19.5, 124);
      v.camera.lookAt(18, 13.8, 91);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "131-second-storey-pier-bearing-base",
      "Close oblique detail of a second-storey pier foot, checking its travertine bearing pad, shaft contact and junction with the Storey 2 base paving");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor")) child.visible = true;
      }
      v.camera.fov = 34;
      v.controls.target.set(0, 13, 91);
      v.camera.position.set(0, 36, 122);
      v.camera.lookAt(0, 13, 91);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "132-second-storey-corridor-paving",
      "Elevated north view of the second-storey annular corridor paving at the base datum, with the upper arcade visible for alignment");

    // Dedicated Storey 3 evidence. The arcade and corridor paving sit at
    // +24 m and +25 m respectively; the connected groin webs spring from
    // the Storey 3 bearing crown at approximately +37 m. All views remain
    // on the northern surviving arc only.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      v.groundMesh.visible = false;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || child.name.includes("radial corridor partition") || child.name.includes("radial vault rib")) child.visible = false;
      }
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 30;
      v.controls.enabled = false;
      v.controls.target.set(0, 30.5, 91);
      v.camera.position.set(0, 40.5, 145);
      v.camera.lookAt(0, 30.5, 91);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "137-third-storey-middle-wall-north-close",
      "Close north elevation isolating the third-storey middle arcade at its +24 m base datum and continuous upper bearing course");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor")) child.visible = true;
      }
      v.camera.fov = 34;
      v.controls.target.set(0, 25.2, 91);
      v.camera.position.set(0, 38, 125);
      v.camera.lookAt(0, 25.2, 91);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "138-third-storey-corridor-paving",
      "Elevated north view checking Storey 3 annular corridor paving at world Y=25 m, below the arcade rather than on its top");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.structuralVaults.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.middleOuterCrossVault.visible = true;
      v.innerWall.visible = false;
      v.outerFacade.visible = false;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 42;
      v.controls.enabled = false;
      v.controls.target.set(0, 34.5, 90);
      v.camera.position.set(34, 53, 126);
      v.camera.lookAt(0, 34.5, 90);
      v.controls.update(); v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(550);
    await capture(desktop, "139-third-storey-cross-vault-underpass",
      "North-only oblique underside inspection of the Storey 3 groin vaults, showing the +37 m springing and bearing engagement against the upper arcade");

    // Combined three-ring structural junction: reveal the inner receiving
    // wall, middle arcade, outer façade and radial vault/support system together.
    // Seating, arena, podium, hypogeum and ground are hidden so the actual
    // annular/radial load path and passage openings can be inspected.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = true;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.outerWall.visible = true;
      v.middleWall.visible = true;
      v.arena.visible = false;
      v.podium.visible = false;
      v.hypogeum.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.controls.enabled = false;
      v.controls.target.set(0, 7, 58);
      v.camera.position.set(112, 38, 154);
      v.camera.lookAt(0, 7, 58);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "88-three-ring-radial-vault-junction",
      "Three-ring first-storey structural view: inner receiving wall, middle arcade, outer façade and radial vault/support system visible together; seating and ground hidden to inspect bearing junctions and open radial routes");

    // Plan view of the same assembly: this makes the intersecting annular
    // corridors and radial stair/vomitorium throats legible without seating.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 40;
      v.controls.target.set(0, 1, 0);
      v.camera.position.set(0, 185, 0);
      v.camera.lookAt(0, 1, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "89-annular-radial-circulation-plan",
      "Top-down structural plan showing the annular corridors and radial stair/vomitorium routes crossing the three concentric wall systems");

    // The all-rings view is partially occluded by the monumental outer wall.
    // Split the junction review into two controlled cutaways so each bearing
    // interface and its radial passage openings can be inspected independently.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.structural.visible = true;
      v.seating.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 34;
      v.controls.enabled = false;
      v.controls.target.set(0, 6, 66);
      v.camera.position.set(0, 23, 124);
      v.camera.lookAt(0, 6, 66);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "90-inner-middle-radial-vault-cutaway",
      "Cutaway with outer structural pier wall hidden: inspect inner receiving wall to middle arcade radial-vault bearings and keep radial passage throats visibly open");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = false;
      v.outerWall.visible = true;
      v.middleWall.visible = true;
      v.structural.visible = true;
      v.controls.target.set(0, 6, 91);
      v.camera.position.set(0, 23, 145);
      v.camera.lookAt(0, 6, 91);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "91-middle-outer-radial-vault-cutaway",
      "Cutaway with inner receiving wall hidden: inspect middle arcade to outer-wall radial-vault bearings and verify the radial passage openings are not blocked");

    // Oblique views are deliberately offset from the cardinal passage axes.
    // This exposes intact vault webs between the open radial route bays, so
    // the archway/corridor captures are not mistaken for vault-bearing proof.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = false;
      v.structural.visible = true;
      v.seating.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.enabled = false;
      v.controls.target.set(42, 6, 42);
      v.camera.position.set(105, 28, 103);
      v.camera.lookAt(42, 6, 42);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "92-inner-middle-vault-oblique",
      "Oblique view between cardinal route axes showing intact radial vault web panels and their bearing contact between the inner receiving wall and middle arcade");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = false;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.structural.visible = true;
      v.seating.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.target.set(67, 6, 67);
      v.camera.position.set(135, 28, 128);
      v.camera.lookAt(67, 6, 67);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "93-middle-outer-vault-oblique",
      "Oblique view between cardinal route axes showing intact radial vault web panels and bearing contact between the middle arcade and outer wall");

    // Isolate only first-storey geometry. The previous capture treated the
    // complete inner-structure builder as one group, so upper arcade stories
    // contaminated the supposed first-storey diagnostic views.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = false;
      v.structuralVaults.visible = true;
      v.firstStoreyArcades.visible = false;
      v.firstStoreyVaults.visible = true;
      v.upperStoreys.visible = false;
      v.radialSupports.visible = false;
      v.southernInterior.visible = false;
      v.seating.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.controls.enabled = false;
      v.controls.target.set(0, 5, 62);
      v.camera.position.set(84, 52, 112);
      v.camera.lookAt(0, 5, 62);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "94-radial-vault-webs-only",
      "First-storey radial vault webs and both annular springing courses isolated between the inner and middle bearing walls; all upper-storey construction hidden");

    // Inspect the cavea radial-support partitions independently of the
    // first-storey annular vault shells and upper levels.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.structuralVaults.visible = true;
      v.firstStoreyArcades.visible = false;
      v.firstStoreyVaults.visible = false;
      v.upperStoreys.visible = false;
      v.radialSupports.visible = true;
      v.southernInterior.visible = true;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.controls.target.set(0, 8, 58);
      v.camera.position.set(118, 48, 145);
      v.camera.lookAt(0, 8, 58);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "95-radial-supports-only",
      "Cavea radial-support masonry isolated with first-storey annular vaults and all upper arcade stories hidden; inspect piers and clear passage throats");

    // Combined first-storey view: three annular arcades, both radial vault
    // spans, middle/outer walls and cavea radial supports, with every upper
    // storey and seating course explicitly hidden.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.structuralVaults.visible = true;
      v.firstStoreyArcades.visible = true;
      v.firstStoreyVaults.visible = true;
      v.upperStoreys.visible = false;
      v.radialSupports.visible = true;
      v.southernInterior.visible = true;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.seating.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.controls.target.set(0, 7, 72);
      v.camera.position.set(145, 58, 170);
      v.camera.lookAt(0, 7, 72);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "96-three-ring-structural-overlay",
      "First-storey-only overlay of all three annular arcades, radial vault webs and cavea radial supports; all Level 4, Level 5 and seating construction hidden");

    // The existing radial stair treads and retaining walls are authored in
    // the seating group, while the annular vault panels intentionally leave
    // a throat at each cardinal route. Show those systems together so the
    // missing roof/landing geometry can be designed against real clearances.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = false;
      v.structuralVaults.visible = true;
      v.firstStoreyArcades.visible = true;
      v.firstStoreyVaults.visible = true;
      v.upperStoreys.visible = false;
      v.radialSupports.visible = true;
      v.southernInterior.visible = false;
      v.seating.visible = true;
      v.caveaCourses.visible = false;
      v.caveaAisles.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 34;
      v.controls.target.set(0, 9, 62);
      v.camera.position.set(0, 24, 138);
      v.camera.lookAt(0, 9, 62);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "97-inner-middle-radial-stair-section",
      "North radial stair lane between inner and middle walls; show stair treads, retaining walls, annular arcade openings and radial vault springing; seating courses hidden");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = false;
      v.middleWall.visible = true;
      v.outerWall.visible = false;
      v.firstStoreyArcades.visible = true;
      v.firstStoreyVaults.visible = true;
      v.radialSupports.visible = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 34;
      v.controls.target.set(0, 15, 82);
      v.camera.position.set(0, 30, 158);
      v.camera.lookAt(0, 15, 82);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "98-middle-outer-radial-stair-section",
      "North radial stair lane between middle and outer wall receiving lines; inspect wall openings, stair profile, vault web edge and bearing overlap");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.innerWall.visible = true;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.firstStoreyArcades.visible = true;
      v.firstStoreyVaults.visible = true;
      v.upperStoreys.visible = false;
      v.radialSupports.visible = true;
      v.seating.visible = true;
      v.caveaCourses.visible = false;
      v.caveaAisles.visible = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 48;
      v.controls.target.set(0, 5, 0);
      v.camera.position.set(0, 118, 0);
      v.camera.lookAt(0, 5, 0);
      v.controls.update();
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(650);
    await capture(desktop, "99-three-ring-radial-circulation-plan",
      "Top-down first-storey plan showing all three annular rings, cardinal radial stair routes, passage openings and radial-vault bay clearances");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.outerWall.visible = false;
      v.middleWall.visible = true;
      for (const child of v.middleWall.children) {
        if (child.name.includes("annular corridor") || (child.name.includes("radial corridor partition") || child.name.includes("radial vault rib"))) {
          child.visible = false;
        }
      }
      v.groundMesh.visible = true;
    });
  }

  const hasNonOuterCaptureGroups = fullCapture || requestedGroups.some(group => group !== "outer-wall");
  // The broad toolbar/arena acceptance suite below requires the full scene.
  // Focused quick captures (including cross-vaults) intentionally omit the
  // arena, podium and hypogeum; their dedicated capture groups have already
  // run above, so do not execute unrelated full-scene checks here.
  if (hasNonOuterCaptureGroups &&
      (fullCapture || requestedGroups.includes("arena") || requestedGroups.includes("integration"))) {
  // Dedicated arena-interior visibility control: verify it exposes the
  // hypogeum without changing the current camera viewpoint.
  const beforeInteriorState = await desktop.evaluate(() => ({
    position: window.__colosseumVisualCapture.camera.position.toArray(),
    target: window.__colosseumVisualCapture.controls.target.toArray()
  }));
  await desktop.locator("#view-arena-interior").click();
  await desktop.waitForTimeout(350);
  const insideState = await desktop.evaluate(() => ({
    pressed: document.querySelector("#view-arena-interior").getAttribute("aria-pressed"),
    groundVisible: window.__colosseumVisualCapture.groundMesh.visible,
    arenaDeckVisible: window.__colosseumVisualCapture.arena.visible,
    position: window.__colosseumVisualCapture.camera.position.toArray(),
    target: window.__colosseumVisualCapture.controls.target.toArray()
  }));
  const unchangedCamera = JSON.stringify(beforeInteriorState.position) === JSON.stringify(insideState.position) &&
    JSON.stringify(beforeInteriorState.target) === JSON.stringify(insideState.target);
  if (insideState.pressed !== "true" || insideState.groundVisible !== false ||
      insideState.arenaDeckVisible !== false || !unchangedCamera) {
    errors.push({type:"arena-interior-view",message:"Inside arena must hide the ground and deck while preserving the exact camera position and target",before:beforeInteriorState,state:insideState});
  }
  // Inspect the dedicated arena view with every other view toggle off,
  // matching the intended user workflow: only "Inside arena" remains active.
  // Keep the scene layers visible in their normal state until after entering,
  // then use the actual toolbar controls rather than mutating scene groups.
  for (const selector of ["#toggle-wireframe", "#toggle-seating", "#toggle-structure", "#toggle-section"]) {
    const pressed = await desktop.locator(selector).getAttribute("aria-pressed");
    if (pressed === "true") await desktop.locator(selector).click();
  }
  await desktop.waitForTimeout(350);
  const isolatedToolbarState = await desktop.evaluate(() => Object.fromEntries(
    ["#toggle-wireframe", "#toggle-seating", "#toggle-structure", "#toggle-section", "#view-arena-interior"]
      .map(selector => [selector, document.querySelector(selector).getAttribute("aria-pressed")])
  ));
  if (isolatedToolbarState["#view-arena-interior"] !== "true" ||
      ["#toggle-wireframe", "#toggle-seating", "#toggle-structure", "#toggle-section"]
        .some(selector => isolatedToolbarState[selector] !== "false")) {
    errors.push({type:"arena-interior-toolbar-state",message:"Only Inside arena should remain active for the isolated interior inspection",state:isolatedToolbarState});
  }
  // The UI toggle intentionally preserves the user's camera. For this
  // dedicated screenshot only, move closer so the complete exposed hypogeum
  // fills the viewport and the eight lift mechanisms can be inspected.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.controls.enabled=false;
    // Frame the underground system at a useful inspection scale rather
    // than showing the entire oval as a tiny distant silhouette.
    v.camera.fov=44;
    v.camera.position.set(0,15,82);
    v.controls.target.set(0,-2.5,0);
    v.controls.update();
    v.camera.lookAt(0,-2.5,0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("31-arena-interior-view")) await desktop.waitForTimeout(400);
  await capture(desktop, "31-arena-interior-view",
    "Inside arena button active; close inspection of the exposed hypogeum and all eight lift mechanisms");
  // Restore the normal layer state before exiting so the following capture
  // stages and camera-restoration assertions are independent of this test.
  for (const selector of ["#toggle-seating", "#toggle-structure"]) {
    const pressed = await desktop.locator(selector).getAttribute("aria-pressed");
    if (pressed === "false") await desktop.locator(selector).click();
  }
  await desktop.locator("#view-arena-interior").click();
  await desktop.waitForTimeout(250);
  const restoredState = await desktop.evaluate(() => ({
    pressed: document.querySelector("#view-arena-interior").getAttribute("aria-pressed"),
    groundVisible: window.__colosseumVisualCapture.groundMesh.visible,
    arenaDeckVisible: window.__colosseumVisualCapture.arena.visible,
    position: window.__colosseumVisualCapture.camera.position.toArray(),
    target: window.__colosseumVisualCapture.controls.target.toArray()
  }));
  const poseError = Math.max(
    ...restoredState.position.map((value, index) => Math.abs(value - beforeInteriorState.position[index])),
    ...restoredState.target.map((value, index) => Math.abs(value - beforeInteriorState.target[index]))
  );
  // The arena-view restoration assertion belongs to arena captures. Do not
  // fail focused wall/vault inspections on an unrelated arena UI state check.
  if ((requestedGroups.includes("arena") || fullCapture) &&
      (restoredState.pressed !== "false" || restoredState.groundVisible !== true ||
       restoredState.arenaDeckVisible !== true || poseError > 0.01)) {
    errors.push({type:"arena-interior-view",message:"Exit arena view did not restore the previous camera pose, site ground, and arena deck visibility",state:restoredState,poseError});
  }


  // Reference 20 (Gualtani, 1805): inspect the complete elliptical plan and
  // the principal façade elevation from stable, repeatable orthogonal-like views.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.controls.enabled=false;
    v.camera.up.set(0,0,-1);
    v.camera.position.set(0,245,0.01);
    v.camera.fov=34;
    v.controls.target.set(0,0,0);
    v.groundMesh.visible=false;
    v.architecture.visible=true;v.seating.visible=true;v.structural.visible=true;
    v.controls.update();
    v.camera.up.set(0,0,-1);
    v.camera.lookAt(0,0,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("10-plan-reference20")) await desktop.waitForTimeout(300);
  await capture(desktop, "10-plan-reference20", "Top-down elliptical plan, radial stair axes, concentric structure and southern collapse, checked against Gualtani 1805");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.camera.up.set(0,1,0);
    v.camera.position.set(0,22,245);
    v.camera.fov=30;
    v.controls.target.set(0,18,0);
    v.groundMesh.visible=false;
    v.controls.update();
    v.camera.lookAt(0,18,0);
  });
  if (shouldCapture("11-elevation-reference20")) await desktop.waitForTimeout(300);
  await capture(desktop, "11-elevation-reference20", "Straight-on principal façade elevation, arcade levels, attic and bay rhythm, checked against Gualtani 1805");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.controls.enabled=true;
    v.camera.fov=42;
    v.groundMesh.visible=true;
    v.camera.up.set(0,1,0);
    v.camera.position.set(0,112,245);
    v.controls.target.set(0,18,0);
    v.controls.update();
  });

  await desktop.locator("#reset-view").click();
  await desktop.locator("#toggle-section").click();
  if (shouldCapture("02-section-cut")) await desktop.waitForTimeout(350);
  await capture(desktop, "02-section-cut", "Full-HD viewport architectural section exposing facade, cavea and hypogeum");

  const canvas = desktop.locator("#viewport canvas");
  const bounds = await canvas.boundingBox();
  if (bounds) {
    await desktop.mouse.move(bounds.x + bounds.width * .58, bounds.y + bounds.height * .55);
    await desktop.mouse.down();
    await desktop.mouse.move(bounds.x + bounds.width * .58 + bounds.height * .055, bounds.y + bounds.height * .55, { steps: 8 });
    await desktop.mouse.up();
    if (shouldCapture("03-section-oblique")) await desktop.waitForTimeout(350);
  await capture(desktop, "03-section-oblique", "Full-HD viewport section after horizontal orbit to inspect depth and cut geometry");
  }

  // Return to the straight section camera before isolating either system.
  await desktop.locator("#reset-view").click();
  await desktop.waitForTimeout(200);
  // Focused structural previews are evidence for manual review only. Set
  // visibility directly so toolbar state cannot accidentally hide the system
  // that a particular inspection image is meant to document.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;
    v.structural.visible=false;
    v.architecture.visible=false;
    v.camera.fov=34;
    v.camera.position.set(0,30,-164);
    v.controls.target.set(0,13,0);
    v.controls.update();
    v.camera.lookAt(0,11.5,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("07-cavea-tiers")) await desktop.waitForTimeout(250);
  await capture(desktop, "07-cavea-tiers", "Complete cavea-only section showing lower, middle and upper stone seating tiers, praecinctiones and northern seating coverage");

  // Show the complete load-bearing and circulation system without the seat
  // surface masking the vaults, piers, annular galleries and passage shells.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=false;
    v.structural.visible=true;
    v.architecture.visible=true;
    v.camera.fov=38;
    v.camera.position.set(18,88,-164);
    v.controls.target.set(0,12,0);
    v.controls.update();
    v.camera.lookAt(0,12,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("08-radial-vaults-circulation")) await desktop.waitForTimeout(350);
  await capture(desktop, "08-radial-vaults-circulation", "Oblique structural section showing radial vaults, annular galleries, piers and vaulted circulation");

  // Restore every architectural system together for the critical bearing
  // junction: seating, radial support webs, annular structure and circulation.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;
    v.structural.visible=true;
    v.architecture.visible=true;
    // The inner receiving wall is a separate scene group, not a child of
    // architecture. Hide it explicitly so it cannot occlude the cavea/web
    // bearing junction in this close structural section.
    v.innerWall.visible=false;
    v.camera.fov=24;
    v.camera.position.set(28,30,-76);
    v.controls.target.set(0,12,0);
    v.controls.update();
    v.camera.lookAt(0,12,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("09-seating-substructure-detail")) await desktop.waitForTimeout(350);
  await capture(desktop, "09-seating-substructure-detail", "Close section showing stepped cavea bearing directly on radial masonry webs");

  // Reference 14 detail: isolate the radial and annular circulation fabric so
  // the walkable gallery bands, radial passage vaults, stair supports and
  // bearing piers can be inspected without the cavea seat surface masking them.
  // The inner ambulatory also receives the four axial arena thresholds:
  // two processional gates on the long axis and two podium approaches on
  // the short axis, as documented in the historical arena/podium plan.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=false;
    v.structural.visible=true;
    v.architecture.visible=false;
    // The receiving wall is mounted directly on the scene, independently
    // of architecture; hide it for this isolated radial/annular circulation pass.
    v.innerWall.visible=false;
    v.camera.fov=23;
    v.camera.position.set(0,52,-105);
    v.controls.target.set(0,8,0);
    v.controls.update();
    v.camera.lookAt(0,8,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("12-reference14-annular-circulation")) await desktop.waitForTimeout(350);
  await capture(desktop, "12-reference14-annular-circulation", "Isolated annular corridor floors, radial vaulted corridors, stair supports and bearing piers");

  // Show the seating load path with the outer façade and hypogeum removed:
  // seat treads -> raked radial masonry -> relieving arches/piers -> galleries.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;
    v.structural.visible=true;
    v.architecture.visible=false;
    // Keep the inner receiving wall from masking the actual seating load path.
    v.innerWall.visible=false;
    v.camera.fov=22;
    v.camera.position.set(22,52,-112);
    v.controls.target.set(0,8,0);
    v.controls.update();
    v.camera.lookAt(0,8,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("13-reference14-seating-load")) await desktop.waitForTimeout(350);
  await capture(desktop, "13-reference14-seating-load", "Isolated cavea seating load transfer into radial masonry webs, arches and piers");

  // Reference 12: show the complete north-facing seating section together
  // with the north vomitorium stair, cheek walls, radial passage vault and
  // the annular landing. Keep the southern collapse sector out of frame.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;
    v.structural.visible=true;
    v.architecture.visible=false;
    // This section is intended to expose the north vomitorium and its
    // seating/gallery connection, not the independent receiving-wall shell.
    v.innerWall.visible=false;
    v.camera.fov=26;
    v.camera.position.set(0,44,-138);
    v.controls.target.set(0,13,0);
    v.controls.update();
    v.camera.lookAt(0,13,0);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("14-reference12-northern-vomitorium-seating")) await desktop.waitForTimeout(350);
  await capture(desktop, "14-reference12-northern-vomitorium-seating", "Reference 12 north cavea section with full seating tiers, vomitorium stair flight, side cheeks and vaulted circulation");

  await desktop.locator("#toggle-section").click();
  await desktop.evaluate(() => { const v=window.__colosseumVisualCapture; v.camera.fov=42; v.camera.updateProjectionMatrix(); });
  await desktop.locator("#reset-view").click();

  // Dedicated Reference 12 inspection: approach a secondary vomitorium
  // along its radial axis with the section plane disabled. This makes the
  // real seating aperture, stepped branch and surrounding annular structure
  // visible together rather than relying on the distant north-section view.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    // Isolate the cavea group: hide all structural and architectural
    // geometry so the seating-course cuts can be checked without occlusion.
    v.seating.visible=true;v.structural.visible=false;v.architecture.visible=false;
    v.camera.up.set(0,1,0);v.camera.fov=34;
    // Derive the view from the actual first-register doorway geometry:
    // rx=47.875, ry=31.875 at angle .62, with the elliptical-normal
    // passage axis. The camera stands beyond the seating mouth, not inside
    // the cavea masonry, and looks back through the stepped branch.
    const a=.62,rx=47.875,ry=31.875;
    const nx=Math.cos(a)/rx,nz=Math.sin(a)/ry,nl=Math.hypot(nx,nz);
    const radial={x:nx/nl,z:nz/nl};
    const center={x:rx*Math.cos(a),z:ry*Math.sin(a)};
    const exit={x:center.x+radial.x*1.875,z:center.z+radial.z*1.875};
    const target={x:exit.x-radial.x*1.2,z:exit.z-radial.z*1.2};
    v.camera.position.set(exit.x+radial.x*7,8.2,exit.z+radial.z*7);
    v.controls.target.set(target.x,3.8,target.z);
    v.controls.update();v.camera.lookAt(target.x,3.8,target.z);v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("15-secondary-vomitoria-seating-exit")) await desktop.waitForTimeout(450);
  await capture(desktop, "15-secondary-vomitoria-seating-exit",
    "Close radial-axis view of the secondary vomitorium opening through seating, its stepped passage and annular circulation junction");

  // Reverse approach from the arena side to inspect the branch's lower
  // landing and the physical connector into the annular gallery.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    // Keep the reverse inspection equally isolated: seating only, with
    // structure and architecture hidden so the course edges remain readable.
    v.seating.visible=true;v.structural.visible=false;v.architecture.visible=false;
    // Reverse approach from the annular side, calculated from the same
    // true elliptical-normal axis used by the passage itself.
    const a=.62,rx=47.875,ry=31.875;
    const nx=Math.cos(a)/rx,nz=Math.sin(a)/ry,nl=Math.hypot(nx,nz);
    const radial={x:nx/nl,z:nz/nl};
    const center={x:rx*Math.cos(a),z:ry*Math.sin(a)};
    const inner={x:center.x-radial.x*1.875,z:center.z-radial.z*1.875};
    const target={x:inner.x+radial.x*3.2,z:inner.z+radial.z*3.2};
    v.camera.position.set(inner.x-radial.x*7,5.2,inner.z-radial.z*7);
    v.controls.target.set(target.x,3.0,target.z);
    v.controls.update();v.camera.lookAt(target.x,3.0,target.z);v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("16-secondary-vomitoria-gallery-junction")) await desktop.waitForTimeout(450);
  await capture(desktop, "16-secondary-vomitoria-gallery-junction",
    "Interior approach showing the vomitorium lower portal, connector floor and annular gallery junction");

  // Inspect the stair with the same layer combination users can enable:
  // all systems off except Seating and Structure. This is the acceptance view,
  // not an isolated seating-only beauty shot.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;v.structural.visible=true;v.architecture.visible=false;
    const a=.62,rx=47.875,ry=31.875;
    const nx=Math.cos(a)/rx,nz=Math.sin(a)/ry,nl=Math.hypot(nx,nz);
    const inward={x:-nx/nl,z:-nz/nl};
    const center={x:rx*Math.cos(a),z:ry*Math.sin(a)};
    const cameraPoint={x:center.x+inward.x*13,z:center.z+inward.z*13};
    const target={x:center.x+inward.x*4.4,z:center.z+inward.z*4.4};
    v.camera.up.set(0,1,0);v.camera.fov=38;
    v.camera.position.set(cameraPoint.x,5.6,cameraPoint.z);
    v.controls.target.set(target.x,1.45,target.z);
    v.controls.update();v.camera.lookAt(target.x,1.45,target.z);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("17-secondary-vomitorium-inward-stair")) await desktop.waitForTimeout(500);
  await capture(desktop, "17-secondary-vomitorium-inward-stair",
    "Acceptance view with Seating and Structure enabled, Architecture hidden, checking whether the stair remains exposed and visible");

  // Wider junction proof: keep the same two layers visible but pull the
  // camera back to include the portal, level threshold and annular floor.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    const a=.62,rx=47.875,ry=31.875;
    const nx=Math.cos(a)/rx,nz=Math.sin(a)/ry,nl=Math.hypot(nx,nz);
    const inward={x:-nx/nl,z:-nz/nl};
    const center={x:rx*Math.cos(a),z:ry*Math.sin(a)};
    const cameraPoint={x:center.x+inward.x*18,z:center.z+inward.z*18};
    const target={x:center.x-inward.x*1.0,z:center.z-inward.z*1.0};
    v.camera.position.set(cameraPoint.x,8.2,cameraPoint.z);
    v.controls.target.set(target.x,2.0,target.z);
    v.controls.update();v.camera.lookAt(target.x,2.0,target.z);
    v.camera.updateProjectionMatrix();
  });
  if (shouldCapture("18-secondary-vomitorium-gallery-connection")) await desktop.waitForTimeout(500);
  await capture(desktop, "18-secondary-vomitorium-gallery-connection",
    "Wider Seating plus Structure view showing the small vomitorium portal, connected level threshold and annular gallery floor");

  // Cardinal-stair acceptance: reproduce the user's exact layer test from
  // a true top-down view. Capture all four Seating/Structure combinations so
  // floor continuity and wall-edge intrusions can be distinguished by layer.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.camera.up.set(0,0,-1);
    v.camera.position.set(0,245,0.01);
    v.controls.target.set(0,0,0);
    v.camera.fov=34;
    v.controls.enabled=false;
    v.groundMesh.visible=false;
    v.architecture.visible=false;
    v.seating.visible=true;v.structural.visible=true;
    v.controls.update();v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
    // Visual-capture mode has no animation loop; explicitly redraw after each layer/camera change.
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("19-top-cardinal-stairs-both-layers")) await desktop.waitForTimeout(500);
  await capture(desktop, "19-top-cardinal-stairs-both-layers",
    "Top-down cardinal stair acceptance view with only Seating and Structure enabled");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=true;v.structural.visible=false;
    v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
    // Visual-capture mode has no animation loop; explicitly redraw after each layer/camera change.
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("20-top-cardinal-stairs-seating-only")) await desktop.waitForTimeout(350);
  await capture(desktop, "20-top-cardinal-stairs-seating-only",
    "Top-down cardinal stair plan with Seating only");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=false;v.structural.visible=true;
    v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
    // Visual-capture mode has no animation loop; explicitly redraw after each layer/camera change.
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("21-top-cardinal-stairs-structure-only")) await desktop.waitForTimeout(350);
  await capture(desktop, "21-top-cardinal-stairs-structure-only",
    "Top-down cardinal stair plan with Structure only");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    // Exact inspection state: Structure on; Seating, architecture and ground off.
    v.seating.visible=false;
    v.structural.visible=true;
    v.architecture.visible=false;
    v.groundMesh.visible=false;
    v.camera.up.set(0,0,-1);
    v.camera.fov=34;
    v.camera.position.set(0,245,0.01);
    v.controls.target.set(0,0,0);
    v.controls.update();
    v.camera.lookAt(0,0,0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("42-top-ring-base-junctions-structure-only")) await desktop.waitForTimeout(400);
  await capture(desktop, "42-top-ring-base-junctions-structure-only",
    "Top-down plan with only Structure visible; inspect east and west joints between northern continuous bases and southern remnant footings");

  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.seating.visible=false;v.structural.visible=false;
    v.camera.lookAt(0,0,0);v.camera.updateProjectionMatrix();
    // Visual-capture mode has no animation loop; explicitly redraw after each layer/camera change.
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("22-top-cardinal-stairs-both-hidden")) await desktop.waitForTimeout(350);
  await capture(desktop, "22-top-cardinal-stairs-both-hidden",
    "Top-down ring-wall floor plan with Seating and Structure both hidden");

  // Cardinal stair inspection views: use a local radial section cut instead
  // of distant exterior obliques. The vertical clipping plane follows each
  // stair centreline, removing one half of the surrounding cavea so the
  // stair/landing/floor junction can be inspected as actual geometry.
  const cardinalViews = [
    { name: "23-cardinal-east-stair-junction", angle: 0, label: "East" },
    { name: "24-cardinal-north-stair-junction", angle: Math.PI / 2, label: "North" },
    { name: "25-cardinal-west-stair-junction", angle: Math.PI, label: "West" },
    { name: "26-cardinal-south-stair-junction", angle: Math.PI * 1.5, label: "South" }
  ];
  for (const view of cardinalViews) {
    await desktop.evaluate(({ angle }) => {
      const v = window.__colosseumVisualCapture;
      v.seating.visible = true;
      v.structural.visible = true;
      v.architecture.visible = false;
      v.groundMesh.visible = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      const radial = { x: Math.cos(angle), z: Math.sin(angle) };
      const tangent = { x: -Math.sin(angle), z: Math.cos(angle) };
      // Clip on the radial centreline. Keeping the positive tangent half
      // exposes one complete cheek and the landing edges without hiding the
      // tread run behind the opposite half of the seating bowl.
      const localCut = v.sectionPlane.clone();
      localCut.normal.set(tangent.x, 0, tangent.z);
      localCut.constant = 0;
      v.allMaterials.forEach(material => {
        material.clippingPlanes = [localCut];
        material.clipShadows = true;
      });
      const targetRadius = 68;
      const cameraRadius = 52;
      const target = {
        x: radial.x * targetRadius,
        z: radial.z * targetRadius
      };
      const cameraPoint = {
        x: radial.x * cameraRadius + tangent.x * 26,
        z: radial.z * cameraRadius + tangent.z * 26
      };
      v.camera.position.set(cameraPoint.x, 24, cameraPoint.z);
      v.controls.target.set(target.x, 9, target.z);
      v.controls.update();
      v.camera.lookAt(target.x, 9, target.z);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    }, { angle: view.angle });
    if (shouldCapture(view.name)) await desktop.waitForTimeout(500);
    await capture(desktop, view.name,
      view.label + " cardinal stair local radial cutaway with Seating and Structure enabled; inspect the full stair flight, cheeks, annular floor junction and overhead clearance");
  }
  // Restore the application's normal clipping state before the exterior
  // and mobile captures that follow.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.allMaterials.forEach(material => {
      material.clippingPlanes = [];
      material.clipShadows = false;
    });
    v.controls.dispatchEvent({ type: "change" });
  });

  // Hypogeum review set for references 13, 14, 18 and 19. Isolate the
  // existing underground group through the normal architecture parent; no
  // inspection-only geometry or UI is introduced.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.architecture.visible = true;
    v.outerFacade.visible = false;
    v.groundMesh.visible = false;
    v.arena.visible = false;
    v.podium.visible = false;
    v.hypogeum.visible = true;
    const vaults = v.hypogeum.getObjectByName("Hypogeum | barrel vaults");
    if (vaults) vaults.visible = false;
    v.seating.visible = false;
    v.structural.visible = false;
    v.controls.enabled = false;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.camera.up.set(0, 0, -1);
    v.camera.fov = 38;
    v.camera.position.set(0, 88, 0.01);
    v.controls.target.set(0, -2.5, 0);
    v.controls.update();
    v.camera.lookAt(0, -2.5, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("27-hypogeum-plan")) await desktop.waitForTimeout(450);
  await capture(desktop, "27-hypogeum-plan",
    "Top view of the isolated underground service spine, fourteen lateral passages, perimeter route and eight arena-aligned lift shafts");

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    const vaults = v.hypogeum.getObjectByName("Hypogeum | barrel vaults");
    if (vaults) vaults.visible = true;
    const sideCut = v.sectionPlane.clone();
    sideCut.normal.set(0, 0, 1);
    sideCut.constant = 0;
    v.allMaterials.forEach(material => { material.clippingPlanes = [sideCut]; material.clipShadows = true; });
    v.camera.up.set(0, 1, 0);
    v.camera.position.set(0, 12, 96);
    v.controls.target.set(0, -2.4, 0);
    v.camera.lookAt(0, -2.4, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("28-hypogeum-side-section")) await desktop.waitForTimeout(450);
  await capture(desktop, "28-hypogeum-side-section",
    "Side elevation of underground passages, holding bays, lift shafts, timber gantries and movable cages");

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    const cut = v.sectionPlane.clone();
    cut.normal.set(1, 0, 0);
    cut.constant = 0;
    v.allMaterials.forEach(material => { material.clippingPlanes = [cut]; material.clipShadows = true; });
    v.camera.position.set(54, 24, 72);
    v.controls.target.set(0, -2.2, 0);
    v.camera.lookAt(0, -2.2, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("29-hypogeum-oblique")) await desktop.waitForTimeout(450);
  await capture(desktop, "29-hypogeum-oblique",
    "Oblique cutaway exposing the internal passage depth, lift cage travel and masonry relationship");

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    const combinedCut = v.sectionPlane.clone();
    combinedCut.normal.set(0, 0, 1);
    combinedCut.constant = 0;
    v.allMaterials.forEach(material => { material.clippingPlanes = [combinedCut]; material.clipShadows = true; });
    v.arena.visible = true;
    v.podium.visible = true;
    v.seating.visible = true;
    v.structural.visible = true;
    // Lower the section camera to the hypogeum datum so the cut exposes
    // the underground service spine and lift machinery beneath the arena,
    // rather than looking down across the cavea and masking the basement.
    v.camera.fov = 36;
    v.camera.position.set(0, 17, 112);
    v.controls.target.set(0, -2.4, 0);
    v.camera.lookAt(0, -2.4, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("30-arena-hypogeum-section")) await desktop.waitForTimeout(550);
  await capture(desktop, "30-arena-hypogeum-section",
    "Combined arena deck, seating tiers, supporting structure and hypogeum cutaway, checking the full vertical relationship");


  // Dedicated interior inspection views: keep the same visibility state as
  // the Inside arena control, but move only the capture camera so the whole
  // hypogeum can be checked from directly above and from a cut side elevation.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.architecture.visible = true;
    v.outerFacade.visible = false;
    v.groundMesh.visible = false;
    v.arena.visible = false;
    v.podium.visible = false;
    v.hypogeum.visible = true;
    v.seating.visible = false;
    v.structural.visible = false;
    v.controls.enabled = false;
    // Overhead inspection should reveal the passage and lift layout, not long
    // directional shadows cast by the tall timber gantry posts and passage walls.
    const previousShadowState = v.renderer.shadowMap.enabled;
    v.renderer.shadowMap.enabled = false;
    const vaults = v.hypogeum.getObjectByName("Hypogeum | barrel vaults");
    if (vaults) vaults.visible = false;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.camera.up.set(0, 0, -1);
    v.camera.fov = 34;
    v.camera.position.set(0, 76, 0.01);
    v.controls.target.set(0, -2.5, 0);
    v.controls.update();
    v.camera.lookAt(0, -2.5, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("32-arena-interior-top")) await desktop.waitForTimeout(450);
  await capture(desktop, "32-arena-interior-top",
    "Inside arena inspection from directly above, showing all eight lift positions and the fourteen lateral passage layout");
  await desktop.evaluate(() => { const v=window.__colosseumVisualCapture; v.renderer.shadowMap.enabled = true; v.controls.dispatchEvent({ type: "change" }); });

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    const vaults = v.hypogeum.getObjectByName("Hypogeum | barrel vaults");
    if (vaults) vaults.visible = true;
    // Remove the near half at the arena centreline to expose the passage
    // vaults, lift cages and their connection to the perimeter service route.
    const sideCut = v.sectionPlane.clone();
    sideCut.normal.set(0, 0, -1);
    sideCut.constant = 0;
    v.allMaterials.forEach(material => { material.clippingPlanes = [sideCut]; material.clipShadows = true; });
    v.camera.up.set(0, 1, 0);
    v.camera.fov = 38;
    v.camera.position.set(0, -0.8, 78);
    v.controls.target.set(0, -2.5, 0);
    v.controls.update();
    v.camera.lookAt(0, -2.5, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("33-arena-interior-side-section")) await desktop.waitForTimeout(450);
  await capture(desktop, "33-arena-interior-side-section",
    "Inside arena side cutaway exposing the eight lift mechanisms, vaulted passages, service spine and perimeter connections");

  // Arena-to-cavea circulation acceptance views. These expose the four
  // axial threshold ramps together with the continuous inner ambulatory,
  // arena deck, seating and supporting structure. No inspection geometry is
  // added; only visibility and camera state are changed.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.architecture.visible = true;
    v.outerFacade.visible = false;
    v.groundMesh.visible = false;
    v.arena.visible = true;
    v.podium.visible = true;
    v.hypogeum.visible = true;
    v.seating.visible = true;
    v.structural.visible = true;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.controls.enabled = false;
    // Keep the plan legible: the overhead view is for geometry relationships,
    // not directional shadow rendering from the gantry posts.
    v.renderer.shadowMap.enabled = false;
    v.camera.up.set(0, 0, -1);
    v.camera.fov = 38;
    v.camera.position.set(0, 220, 0.01);
    v.controls.target.set(0, 1.5, 0);
    v.camera.lookAt(0, 1.5, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("34-arena-axial-access-plan")) await desktop.waitForTimeout(500);
  await capture(desktop, "34-arena-axial-access-plan",
    "Top-down plan checking all four arena threshold ramps, continuous inner ambulatory, podium edge and connections to the seating circulation");
  await desktop.evaluate(() => { const v=window.__colosseumVisualCapture; v.renderer.shadowMap.enabled = true; v.controls.dispatchEvent({ type: "change" }); });

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    // Cut through the arena's long axis and frame the inner edge, rather
    // than looking across the full cavea slab. This exposes the actual deck,
    // threshold ramp, ambulatory bearing and lift-shaft junction together.
    const cut = v.sectionPlane.clone();
    cut.normal.set(0, 0, 1);
    cut.constant = 0;
    v.allMaterials.forEach(material => { material.clippingPlanes = [cut]; material.clipShadows = true; });
    v.camera.up.set(0, 1, 0);
    v.camera.fov = 27;
    v.camera.position.set(0, 10, 76);
    v.controls.target.set(0, -1.2, 0);
    v.camera.lookAt(0, -1.2, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("35-arena-ambulatory-cutaway")) await desktop.waitForTimeout(500);
  await capture(desktop, "35-arena-ambulatory-cutaway",
    "Cutaway through arena deck, axial threshold, inner annular ambulatory, cavea seating and supporting structure to verify connected walking levels");

  // Southern interior structural acceptance: isolate only the newly restored
  // annular wall fragments, their bearing piers and footings. This close
  // south-facing view makes wall-to-pier contact and ground connection
  // inspectable without the cavea or façade masking the masonry.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.architecture.visible = false;
    v.seating.visible = false;
    v.structural.visible = true;
    v.groundMesh.visible = false;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.structural.traverse(object => {
      if (object.isMesh) object.visible = object.name.startsWith("South interior |");
    });
    v.camera.up.set(0, 1, 0);
    v.camera.fov = 34;
    v.camera.position.set(0, 34, -116);
    v.controls.target.set(0, 10, -48);
    v.controls.update();
    v.camera.lookAt(0, 10, -48);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("36-south-interior-structure")) await desktop.waitForTimeout(450);
  await capture(desktop, "36-south-interior-structure",
    "Isolated southern annular wall fragments, foundation-connected bearing piers and footings; inspect wall contact and ground connection");


  const exteriorBounds = await canvas.boundingBox();
  if (exteriorBounds) {
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .5, exteriorBounds.y + exteriorBounds.height * .5);
    await desktop.mouse.down();
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .72, exteriorBounds.y + exteriorBounds.height * .58, { steps: 8 });
    await desktop.mouse.up();
  }
  await capture(desktop, "04-exterior-oblique", "Full-HD viewport exterior orbit angle, desktop");

  // The southern broken side is -Z. The normal front camera looks toward the
  // complete north (+Z), so this review turns to -Z for the ruined exterior.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.architecture.visible = true;
    v.outerFacade.visible = true;
    v.seating.visible = true;
    v.structural.visible = true;
    v.groundMesh.visible = true;
    v.arena.visible = true;
    v.controls.enabled = false;
    v.camera.up.set(0, 1, 0);
    v.camera.fov = 38;
    v.camera.position.set(0, 112, -252);
    v.controls.target.set(0, 15, 0);
    v.controls.update();
    v.camera.lookAt(0, 15, 0);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("37-south-exterior")) await desktop.waitForTimeout(450);
  await capture(desktop, "37-south-exterior", "South-facing exterior view showing the broken perimeter, both end buttresses and archaeological forecourt");

  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.camera.fov = 34;
    v.camera.position.set(132, 72, -205);
    v.controls.target.set(0, 12, -28);
    v.controls.update();
    v.camera.lookAt(0, 12, -28);
    v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({ type: "change" });
  });
  if (shouldCapture("38-south-forecourt-oblique")) await desktop.waitForTimeout(450);
  await capture(desktop, "38-south-forecourt-oblique", "Closer south-east oblique view checking the Stern buttress, modern paving bands and raised pier imprints");

  // User-facing structural inspection preset: reproduce the elevated
  // south-east oblique angle needed to judge whether radial members descend
  // toward the arena-side supports. Keep all principal layers visible.
  await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
    v.allMaterials.forEach(material => { material.clippingPlanes = []; material.clipShadows = false; });
    v.architecture.visible = true;
    v.outerFacade.visible = true;
    v.groundMesh.visible = true;
    v.seating.visible = true;
    v.structural.visible = true;
    v.arena.visible = true;
  });
  await desktop.locator("#view-structural-inspection").click();
  if (shouldCapture("39-south-structural-inspection")) await desktop.waitForTimeout(500);
  await capture(desktop, "39-south-structural-inspection",
    "User-facing elevated south-east oblique structural inspection camera, with façade, cavea, radial supports and arena visible together");

  // Paired north/south structural-only checks with the actual Structure
  // toolbar button as the sole active view toggle.
  for (const selector of ["#toggle-wireframe", "#toggle-seating", "#toggle-section"]) {
    if (await desktop.locator(selector).getAttribute("aria-pressed") === "true") await desktop.locator(selector).click();
  }
  if (await desktop.locator("#toggle-structure").getAttribute("aria-pressed") !== "true") await desktop.locator("#toggle-structure").click();
  const state = await desktop.evaluate(() => Object.fromEntries(
    ["#toggle-wireframe", "#toggle-seating", "#toggle-structure", "#toggle-section"]
      .map(s => [s, document.querySelector(s).getAttribute("aria-pressed")])
  ));
  if (Object.entries(state).some(([s,v]) => s === "#toggle-structure" ? v !== "true" : v !== "false"))
    errors.push({type:"structure-only-toolbar-state",message:"Only Structure must be active",state});
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.architecture.visible=false; v.seating.visible=false; v.structural.visible=true; v.groundMesh.visible=false;
    v.structural.traverse(o=>{if(o.isMesh)o.visible=o.name.startsWith("North interior |");});
    v.camera.up.set(0,1,0);v.camera.fov=34;v.camera.position.set(0,34,116);v.controls.target.set(0,10,48);
    v.controls.update();v.camera.lookAt(0,10,48);v.camera.updateProjectionMatrix();v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("40-north-structure-only")) await desktop.waitForTimeout(450);
  await capture(desktop, "40-north-structure-only","North annular walls, foundation-connected piers and footings; only Structure toolbar button active");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.structural.traverse(o=>{if(o.isMesh)o.visible=o.name.startsWith("South interior |");});
    v.camera.position.set(0,34,-116);v.controls.target.set(0,10,-48);v.controls.update();
    v.camera.lookAt(0,10,-48);v.camera.updateProjectionMatrix();v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("41-south-structure-only")) await desktop.waitForTimeout(450);
  await capture(desktop, "41-south-structure-only","South annular walls, foundation-connected piers and footings; only Structure toolbar button active");

  // Dedicated inner receiving-wall visual review. Hide every surrounding
  // system so its proportions, openings, courses and depth can be judged
  // without the façade, seating, radial supports or arena masking the wall.
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.architecture.visible=false; v.outerFacade.visible=false; v.seating.visible=false;
    v.structural.visible=false; v.arena.visible=false; v.innerWall.visible=true;
    v.groundMesh.visible=false;
    v.innerWall.traverse(o=>{if(o.isMesh)o.visible=true;});
    v.controls.enabled=false; v.camera.up.set(0,1,0); v.camera.fov=32;
    v.camera.position.set(0,25,154); v.controls.target.set(0,18,82);
    v.controls.update(); v.camera.lookAt(0,18,82); v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("43-inner-wall-north-elevation")) await desktop.waitForTimeout(400);
  await capture(desktop, "43-inner-wall-north-elevation","Isolated north-facing elevation of the inner receiving wall, all three levels visible");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.camera.fov=38; v.camera.position.set(0,23,35); v.controls.target.set(0,16,82);
    v.controls.update(); v.camera.lookAt(0,16,82); v.camera.updateProjectionMatrix();
    v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("44-inner-wall-interior-oblique")) await desktop.waitForTimeout(400);
  await capture(desktop, "44-inner-wall-interior-oblique","Isolated view from inside the arena toward the inner wall, checking arch reveals, piers and masonry depth");
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    v.camera.up.set(0,0,-1); v.camera.fov=32; v.camera.position.set(0,360,0.01);
    v.controls.target.set(0,0,0); v.controls.update(); v.camera.lookAt(0,0,0);
    v.camera.updateProjectionMatrix(); v.controls.dispatchEvent({type:"change"});
  });
  if (shouldCapture("45-inner-wall-plan")) await desktop.waitForTimeout(400);
  await capture(desktop, "45-inner-wall-plan","Top-down isolated elliptical plan of the inner receiving wall and its northern opening");

  // Full capture retains the dedicated mobile initialization and layout checks.
  // Selective architectural captures avoid paying for a second full model load.
  if (fullCapture) {
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true
    });
    mobile.on("pageerror", error => errors.push({ type: "mobile-pageerror", message: error.message, stack: error.stack }));
    await openPreview(mobile);
    await capture(mobile, "05-mobile-exterior", "Mobile viewport and touch layout");
    await mobile.locator("#toggle-section").click();
    await mobile.waitForTimeout(350);
    await capture(mobile, "06-mobile-section", "Mobile architectural section layout");
    await mobile.close();
  }



  }

  }

  if (requestedGroups.includes("inner-wall")) {
    // Focused southern exterior inspection of the inner-wall foundation and
    // its newly added broken masonry patches. All other model systems stay hidden.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = false;
      v.outerFacade.visible = false;
      v.seating.visible = false;
      v.structural.visible = false;
      v.arena.visible = false;
      v.innerWall.visible = true;
      v.groundMesh.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      v.innerWall.traverse(object => { if (object.isMesh) object.visible = true; });
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 36;
      v.camera.position.set(42, 18, -145);
      v.controls.target.set(15, 6, -80);
      v.controls.update();
      v.camera.lookAt(15, 6, -80);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "153-southern-inner-wall-remnants",
      "Southern exterior oblique isolating the inner wall and showing the low broken masonry patches attached to its outer face");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.renderer.shadowMap.enabled = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 38;
      v.camera.position.set(0, 300, -0.01);
      v.controls.target.set(0, 0, 0);
      v.controls.update();
      v.camera.lookAt(0, 0, 0);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "154-southern-inner-wall-remnants-plan",
      "Top-down isolated inner-wall plan showing the southern broken patch locations and the clear southern entrance");
  }

  if (requestedGroups.includes("interwall-remnants")) {
    // The terminal patches are on opposite sides of the southern arc. A
    // single wide camera centred between them made both patches too small
    // to inspect, so capture each terminal independently.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      const remnants = v.architecture.getObjectByName(
        "Southern collapse | continuous broken ground masonry between inner, middle and outer walls"
      );
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.groundMesh.visible = true;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      for (const child of v.architecture.children) {
        child.visible = child === v.outerFacade || child === remnants || child === v.groundMesh;
      }
      for (const child of v.outerFacade.children) {
        child.visible = child === v.middleWall || child === v.outerWall;
      }
      if (remnants) remnants.visible = true;
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.camera.position.set(-92, 65, -115);
      v.controls.target.set(-92, 0, -30);
      v.controls.update();
      v.camera.lookAt(-92, 0, -30);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "155-southern-interwall-ground-patches-west",
      "Oblique close-up of the western southern terminal, showing both inter-wall ground masonry patches against the surviving wall footings");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.renderer.shadowMap.enabled = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 36;
      v.camera.position.set(-92, 70, -30.01);
      v.controls.target.set(-92, 0, -30);
      v.controls.update();
      v.camera.lookAt(-92, 0, -30);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "156-southern-interwall-ground-patches-west-plan",
      "Overhead close-up of the western southern terminal, showing the connected inner-to-middle and middle-to-outer ground masonry patches");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.renderer.shadowMap.enabled = true;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.camera.position.set(92, 65, -115);
      v.controls.target.set(92, 0, -30);
      v.controls.update();
      v.camera.lookAt(92, 0, -30);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "157-southern-interwall-ground-patches-east",
      "Oblique close-up of the eastern southern terminal, showing both inter-wall ground masonry patches against the surviving wall footings");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.renderer.shadowMap.enabled = false;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 36;
      v.camera.position.set(92, 70, -30.01);
      v.controls.target.set(92, 0, -30);
      v.controls.update();
      v.camera.lookAt(92, 0, -30);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "158-southern-interwall-ground-patches-east-plan",
      "Overhead close-up of the eastern southern terminal, showing the connected inner-to-middle and middle-to-outer ground masonry patches");
  }

  if (requestedGroups.includes("three-wall-plan")) {
    // Combined top-down inspection of only the three concentric wall systems.
    // Keep the inner receiving wall and the middle/outer arcades visible;
    // hide ground, arena, seating, radial structure and every other assembly.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.groundMesh.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      for (const child of v.architecture.children) child.visible = child === v.outerFacade;
      for (const child of v.outerFacade.children) child.visible =
        child === v.middleWall || child === v.outerWall;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = false;
      // Make the wall masonry readable in the overhead inspection and frame
      // the complete oval larger within the full-screen viewport.
      v.renderer.toneMappingExposure = 1.8;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 32;
      v.camera.position.set(0, 390, 0.01);
      v.camera.far = 2000;
      v.controls.target.set(0, 0, 0);
      v.controls.update();
      v.camera.lookAt(0, 0, 0);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "151-three-wall-plan",
      "Directly overhead plan showing only the inner, middle and outer wall systems; all ground, seating, arena and radial structure hidden");
  }

  if (requestedGroups.includes("broken-side-closeup")) {
    // Reuse the three-wall plan visibility and lighting, rotate the plan
    // orientation by 180 degrees, and frame the broken southern terminal.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      v.seating.visible = false;
      v.structural.visible = false;
      v.innerWall.visible = true;
      v.outerFacade.visible = true;
      v.groundMesh.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      for (const child of v.architecture.children) child.visible = child === v.outerFacade;
      for (const child of v.outerFacade.children) child.visible =
        child === v.middleWall || child === v.outerWall;
      v.middleWall.visible = true;
      v.outerWall.visible = true;
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = false;
      v.renderer.toneMappingExposure = 1.8;
      // 180-degree plan rotation relative to capture 151.
      v.camera.up.set(0, 0, 1);
      v.camera.fov = 32;
      v.camera.position.set(92, 260, -36.01);
      v.camera.far = 2000;
      v.controls.target.set(92, 0, -36);
      v.controls.update();
      v.camera.lookAt(92, 0, -36);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "152-broken-side-wall-closeup",
      "180-degree rotated overhead close-up of the broken southern side wall, showing the inner, middle and outer wall systems only");
  }

  if (requestedGroups.includes("upper-deck") || requestedGroups.includes("reference-views")) {
    // The two upper rooms are siblings of the outer façade under architecture.
    const prepareUpperDeck = () => {
      const v = window.__colosseumVisualCapture;
      const rooms = v.architecture.children.filter(child =>
        child.name.startsWith("Northern upper deck | Room "));
      const platform = v.architecture.children.find(child =>
        child.name === "Northern upper deck | continuous corbel-supported stone platform");
      if (rooms.length !== 2) throw new Error(`Expected two upper-deck rooms; found ${rooms.length}`);
      if (!platform) throw new Error("Northern corbel-supported platform is missing");
      const deckItems = [platform, ...rooms];
      v.architecture.visible = true;
      for (const child of v.architecture.children) child.visible = deckItems.includes(child);
      v.innerWall.visible = false;
      v.seating.visible = false;
      v.structural.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.groundMesh) v.groundMesh.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      v.controls.enabled = false;
      v.renderer.shadowMap.enabled = true;
      v.renderer.toneMappingExposure = 1.35;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 38;
      v.camera.far = 1400;
      // The upper-deck sector is rotated 180 degrees into the northern (+Z) side.
      // View from the arena toward the actual deck rather than out through the south.
      v.controls.target.set(0, 34, 88);
      v.camera.position.set(0, 58, 32);
      v.controls.update();
      v.camera.lookAt(0, 34, 88);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    };
    await desktop.evaluate(prepareUpperDeck);
    await desktop.waitForTimeout(450);
    await capture(desktop, "161-northern-upper-deck-rooms",
      "Oblique arena-side inspection of both northern upper-deck rooms, openings, masonry and shared floor/roof relationship");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      const roomOne = v.architecture.children.find(child => child.name.startsWith("Northern upper deck | Room 1 |"));
      const roomTwo = v.architecture.children.find(child => child.name.startsWith("Northern upper deck | Room 2 |"));
      const platform = v.architecture.children.find(child =>
        child.name === "Northern upper deck | continuous corbel-supported stone platform");
      if (!roomOne || !roomTwo || !platform) throw new Error("Northern upper-deck groups are missing");
      platform.visible = true;
      roomTwo.visible = false;
      // Remove only the roof cap so the room's real floor surface is visible.
      roomOne.traverse(object => {
        if (object.isMesh && object.name.includes("roof slab")) object.visible = false;
      });
      v.architecture.updateMatrixWorld(true);
      const bounds = new v.THREE.Box3().setFromObject(platform);
      bounds.expandByObject(roomOne);
      const centre = bounds.getCenter(new v.THREE.Vector3());
      const floorY = roomOne.userData.floorDatum ?? 25;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 42;
      v.camera.position.set(centre.x, floorY + 85, centre.z);
      v.controls.target.set(centre.x, floorY, centre.z);
      v.controls.update();
      v.camera.lookAt(centre.x, floorY, centre.z);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "162-northern-room-one-floor",
      "High-angle isolated inspection of Room 1's thirteen-bay floor finish, slab perimeter and arched enclosure");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      const roomOne = v.architecture.children.find(child => child.name.startsWith("Northern upper deck | Room 1 |"));
      const roomTwo = v.architecture.children.find(child => child.name.startsWith("Northern upper deck | Room 2 |"));
      const platform = v.architecture.children.find(child =>
        child.name === "Northern upper deck | continuous corbel-supported stone platform");
      if (platform) platform.visible = false;
      // Room 2's floor is the continuous roof slab of Room 1. Keep that
      // structural slab visible as its shared subfloor while hiding Room 1's
      // walls, stairs, relief and separate roof-independent details.
      roomOne.visible = true;
      roomOne.traverse(object => {
        if (object === roomOne) return;
        if (object.isMesh || object.isLine) {
          object.visible = object.name === "Room 1 | one uninterrupted continuous roof slab";
        }
      });
      roomTwo.visible = true;
      roomTwo.traverse(object => {
        if (object.isMesh && object.name.includes("roof slab")) object.visible = false;
      });
      v.architecture.updateMatrixWorld(true);
      const bounds = new v.THREE.Box3().setFromObject(roomTwo);
      const centre = bounds.getCenter(new v.THREE.Vector3());
      const floorY = 37;
      v.camera.up.set(0, 0, -1);
      v.camera.fov = 36;
      v.camera.position.set(centre.x, floorY + 85, centre.z);
      v.controls.target.set(centre.x, floorY, centre.z);
      v.controls.update();
      v.camera.lookAt(centre.x, floorY, centre.z);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "163-northern-room-two-floor",
      "High-angle isolated inspection of Room 2's seven-bay floor/roof surface, wall joints and arched end entrances");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      const platform = v.architecture.children.find(child =>
        child.name === "Northern upper deck | continuous corbel-supported stone platform");
      const roomOne = v.architecture.children.find(child =>
        child.name.startsWith("Northern upper deck | Room 1 |"));
      if (!platform || !roomOne) throw new Error("Northern platform or Room 1 support wall is missing");
      // Isolate the platform itself: the independent inner-wall scene group
      // otherwise masks the underside from this low inspection position.
      for (const child of v.architecture.children) child.visible = child === platform;
      v.architecture.visible = true;
      v.innerWall.visible = false;
      v.seating.visible = false;
      v.structural.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.groundMesh) v.groundMesh.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      v.controls.enabled = false;
      v.architecture.updateMatrixWorld(true);
      const deckBounds = new v.THREE.Box3().setFromObject(platform);
      const deckCentre = deckBounds.getCenter(new v.THREE.Vector3());
      // Aim steeply upward from beneath the platform. The previous camera
      // was only ~9 degrees below the slab plane, reducing all supports to
      // an edge-on strip. This 50+ degree elevation exposes the soffit,
      // radial ribs and the stepped bearings on both long edges.
      const undersideY = deckBounds.min.y + 0.16;
      const target = new v.THREE.Vector3(deckCentre.x, undersideY, deckCentre.z);
      v.camera.position.set(deckCentre.x + 7, deckBounds.min.y - 18, deckCentre.z - 9);
      v.controls.target.copy(target);
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 52;
      v.controls.update();
      v.camera.lookAt(target);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(450);
    await capture(desktop, "164-northern-corbel-stone-supports",
      "Low interior-side inspection of the solid platform underside, radial stone ribs and stepped corbel bearings");

    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      v.architecture.visible = true;
      for (const child of v.architecture.children) child.visible = child === v.groundMesh;
      v.innerWall.visible = false;
      v.seating.visible = false;
      v.structural.visible = false;
      if (v.arena) v.arena.visible = false;
      if (v.podium) v.podium.visible = false;
      if (v.hypogeum) v.hypogeum.visible = false;
      v.renderer.shadowMap.enabled = false;
      v.controls.enabled = false;
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 44;
      v.camera.position.set(0, 22, -166);
      v.controls.target.set(0, 0, -112);
      v.camera.lookAt(0, 0, -112);
      v.camera.updateProjectionMatrix();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(350);
    await capture(desktop, "165-site-travertine-apron",
      "Close exterior view of the individually jointed travertine site apron and textured archaeological ground");
  }

  const responsiveAudit = [];
  if (includeResponsiveChecks) {
    // Restore the complete default model after the final isolated reference
    // view (the site-apron capture intentionally hides the monument). Without
    // this reset, responsive screenshots would validate the UI over an empty
    // scene rather than the actual Colosseum.
    await desktop.evaluate(() => {
      const v = window.__colosseumVisualCapture;
      for (const root of [v.architecture, v.seating, v.structural, v.innerWall]) {
        if (!root) continue;
        root.visible = true;
        root.traverse(object => { object.visible = true; });
      }
      for (const object of [
        v.outerFacade, v.outerWall, v.middleWall, v.middleOuterCrossVault,
        v.groundMesh, v.arena, v.podium, v.hypogeum, v.sky
      ]) {
        if (object) object.visible = true;
      }
      v.renderer.shadowMap.enabled = true;
      v.renderer.shadowMap.needsUpdate = true;
      v.controls.enabled = true;
      v.controls.autoRotate = false;
      v.camera.position.set(0, 180, -440);
      v.controls.target.set(0, 18, 0);
      v.camera.up.set(0, 1, 0);
      v.camera.fov = 42;
      v.camera.zoom = 1;
      v.camera.updateProjectionMatrix();
      v.controls.update();
      v.controls.dispatchEvent({ type: "change" });
    });
    await desktop.waitForTimeout(500);
    for (const spec of responsiveViewports) {
      await desktop.setViewportSize({ width: spec.width, height: spec.height });
      await desktop.waitForTimeout(120);
      const metrics = await desktop.evaluate(() => {
        const rect = element => {
          if (!element) return null;
          const r = element.getBoundingClientRect();
          return {
            left: r.left, top: r.top, right: r.right, bottom: r.bottom,
            width: r.width, height: r.height
          };
        };
        const inside = r => Boolean(r && r.left >= -1 && r.top >= -1 &&
          r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1);
        const overlaps = (a, b) => Boolean(a && b && a.left < b.right &&
          a.right > b.left && a.top < b.bottom && a.bottom > b.top);
        const v = window.__colosseumVisualCapture;
        let visibleMeshCount = 0;
        for (const root of [v.architecture, v.seating, v.structural, v.innerWall]) {
          root?.traverse(object => {
            if (object.isMesh && object.visible) visibleMeshCount++;
          });
        }
        const renderCalls = v.renderer.info.render.calls;
        const dock = rect(document.querySelector(".bottom-dock"));
        const compass = rect(document.querySelector(".orientation-compass"));
        const info = rect(document.querySelector(".info-panel"));
        const layerControls = document.querySelector(".layer-controls");
        const touchButtons = [...document.querySelectorAll(".layer-controls button,.world-time button")]
          .map(button => {
            const r = rect(button);
            return { label: button.id || button.textContent.trim(),
              width: Math.round(r?.width || 0), height: Math.round(r?.height || 0) };
          });
        const touchTargetFailures = innerWidth <= 1200
          ? touchButtons.filter(button => button.width < 40 || button.height < 44)
          : [];
        const timeSlider = rect(document.querySelector("#day-time"));
        const horizontalOverflow = document.documentElement.scrollWidth > innerWidth + 1 ||
          document.body.scrollWidth > innerWidth + 1;
        const dockCompassOverlap = overlaps(dock, compass);
        const dockInfoOverlap = overlaps(dock, info);
        const compassInfoOverlap = overlaps(compass, info);
        const issues = [];
        if (visibleMeshCount < 1000 || renderCalls < 1000) {
          issues.push("3D model did not render fully");
        }
        if (horizontalOverflow) issues.push("horizontal page overflow");
        if (!inside(dock)) issues.push("bottom dock outside viewport");
        if (!inside(compass)) issues.push("compass outside viewport");
        if (!inside(info)) issues.push("information panel outside viewport");
        if (dockCompassOverlap) issues.push("compass overlaps bottom dock");
        if (dockInfoOverlap) issues.push("information panel overlaps bottom dock");
        if (compassInfoOverlap) issues.push("compass overlaps information panel");
        if (touchTargetFailures.length) issues.push("undersized touch targets");
        if (innerWidth <= 1200 && (!timeSlider || timeSlider.height < 40)) {
          issues.push("time slider hit area is too small");
        }
        return {
          viewport: { width: innerWidth, height: innerHeight },
          visibleMeshCount, renderCalls,
          horizontalOverflow,
          dock, compass, info,
          dockCompassOverlap, dockInfoOverlap, compassInfoOverlap,
          layerControls: {
            clientWidth: layerControls?.clientWidth || 0,
            scrollWidth: layerControls?.scrollWidth || 0,
            scrollable: Boolean(layerControls && layerControls.scrollWidth > layerControls.clientWidth + 1)
          },
          touchButtons, touchTargetFailures, timeSlider,
          passed: issues.length === 0,
          issues
        };
      });
      responsiveAudit.push({ label: spec.label, ...metrics });
      await desktop.screenshot({
        path: `${out}/${spec.file}`,
        fullPage: false,
        animations: "disabled",
        timeout: 30000
      });
      results.push({
        file: spec.file,
        description: `Responsive layout verification at ${spec.width}×${spec.height}`,
        status: metrics.passed ? "responsive layout passed" : "responsive layout issues found"
      });
      if (!metrics.passed) {
        errors.push({ type: "responsive-layout", viewport: spec.label, issues: metrics.issues });
      }
    }
    await desktop.setViewportSize({ width: 1920, height: 1080 });
    await desktop.waitForTimeout(120);
  }

  const topologyAudit = await desktop.evaluate(() => {
    const v = window.__colosseumVisualCapture;
  function auditMeshTopology(root, rootName) {
    const findings = [];
    const totals = { meshes: 0, triangles: 0, degenerateTriangles: 0, boundaryEdges: 0, nonManifoldEdges: 0 };
    root.traverse(object => {
      if (!object.isMesh || !object.geometry?.getAttribute("position")) return;
      const position = object.geometry.getAttribute("position");
      const index = object.geometry.index;
      const vertexCount = index ? index.count : position.count;
      const edgeUse = new Map();
      let triangles = 0, degenerateTriangles = 0;
      const degenerateSamples = [];
      // Indexed geometry already defines vertex identity. Preserve that identity:
      // coordinate welding here incorrectly joins UV/normal seam vertices and can
      // manufacture false non-manifold edges. Non-indexed geometry has no shared
      // indices, so use quantized positions to recover its triangle adjacency.
      const vertexKey = i => {
        if (index) return "i:" + i;
        const x = Math.round(position.getX(i) * 10000);
        const y = Math.round(position.getY(i) * 10000);
        const z = Math.round(position.getZ(i) * 10000);
        return "p:" + x + "," + y + "," + z;
      };
      const addEdge = (a, b) => {
        if (a === b) return;
        const key = a < b ? a + "|" + b : b + "|" + a;
        edgeUse.set(key, (edgeUse.get(key) || 0) + 1);
      };
      for (let i = 0; i + 2 < vertexCount; i += 3) {
        const ia = index ? index.getX(i) : i;
        const ib = index ? index.getX(i + 1) : i + 1;
        const ic = index ? index.getX(i + 2) : i + 2;
        const ax = position.getX(ia), ay = position.getY(ia), az = position.getZ(ia);
        const bx = position.getX(ib), by = position.getY(ib), bz = position.getZ(ib);
        const cx = position.getX(ic), cy = position.getY(ic), cz = position.getZ(ic);
        const abx = bx - ax, aby = by - ay, abz = bz - az;
        const acx = cx - ax, acy = cy - ay, acz = cz - az;
        const area2 = (aby * acz - abz * acy) ** 2 +
          (abz * acx - abx * acz) ** 2 + (abx * acy - aby * acx) ** 2;
        if (area2 < 1e-16) {
          degenerateTriangles++;
          if (degenerateSamples.length < 3) {
            const point = (x, y, z) => [Number(x.toFixed(5)), Number(y.toFixed(5)), Number(z.toFixed(5))];
            degenerateSamples.push({
              triangle: triangles,
              vertices: [point(ax, ay, az), point(bx, by, bz), point(cx, cy, cz)],
              area2: Number(area2.toExponential(3))
            });
          }
        }
        addEdge(vertexKey(ia), vertexKey(ib));
        addEdge(vertexKey(ib), vertexKey(ic));
        addEdge(vertexKey(ic), vertexKey(ia));
        triangles++;
      }
      let boundaryEdges = 0, nonManifoldEdges = 0;
      const nonManifoldSamples = [];
      for (const [edge, uses] of edgeUse) {
        if (uses === 1) boundaryEdges++;
        else if (uses > 2) {
          nonManifoldEdges++;
          if (nonManifoldSamples.length < 6) {
            const vertices = edge.split("|").map(key => {
              if (key.startsWith("i:")) {
                const vertex = Number(key.slice(2));
                return [position.getX(vertex), position.getY(vertex), position.getZ(vertex)]
                  .map(value => Number(value.toFixed(5)));
              }
              return key.slice(2).split(",").map(value => Number(value) / 10000);
            });
            nonManifoldSamples.push({ vertices, uses });
          }
        }
      }
      totals.meshes++;
      totals.triangles += triangles;
      totals.degenerateTriangles += degenerateTriangles;
      totals.boundaryEdges += boundaryEdges;
      totals.nonManifoldEdges += nonManifoldEdges;
      if (degenerateTriangles || boundaryEdges || nonManifoldEdges) {
        const finding = {
          name: object.name || "(unnamed mesh)",
          type: object.userData?.type || null,
          triangles, degenerateTriangles, boundaryEdges, nonManifoldEdges,
          indexed: Boolean(index)
        };
        if (degenerateSamples.length) finding.degenerateSamples = degenerateSamples;
        if (nonManifoldSamples.length) finding.nonManifoldSamples = nonManifoldSamples;
        findings.push(finding);
      }
    });
    findings.sort((a, b) =>
      (b.degenerateTriangles - a.degenerateTriangles) ||
      (b.nonManifoldEdges - a.nonManifoldEdges) ||
      (b.boundaryEdges - a.boundaryEdges)
    );
    return { root: rootName, totals, flaggedMeshCount: findings.length, findings: findings.slice(0, 150) };
  }
    return [
    auditMeshTopology(v.structural, "structural"),
    auditMeshTopology(v.innerWall, "innerWall"),
    auditMeshTopology(v.outerFacade, "outerFacade"),
    auditMeshTopology(v.seating, "seating")
    ];
  });
  if (!cameraNavigationAudit.passed) {
    errors.push({ type: "camera-navigation", invalidSamples: cameraNavigationAudit.invalidSamples });
  }
  const expectedScreenshotCount = (fullCapture ? 54 : expectedCaptureNames.length) + responsivePreviewCount;
  const responsiveChecksPassed = responsiveAudit.length === responsivePreviewCount &&
    responsiveAudit.every(check => check.passed);
  const report = {
    url: baseURL,
    capturedAt: new Date().toISOString(),
    screenshots: results,
    initialRenderMetrics,
    cameraNavigationAudit,
    responsiveAudit,
    topologyAudit,
    errors,
    requestedGroups,
    expectedScreenshots: expectedScreenshotCount,
    capture_complete: results.length === expectedScreenshotCount && responsiveChecksPassed &&
      cameraNavigationAudit.passed &&
      !errors.some(e => e.type.endsWith("pageerror") || e.type === "responsive-layout" || e.type === "camera-navigation"),
    visual_acceptance: "manual screenshot inspection required"
  };
  await writeFile(`${out}/visual-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.capture_complete) process.exitCode = 1;
} finally {
  await browser.close();
}
