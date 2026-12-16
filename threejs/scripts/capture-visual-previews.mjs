import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:4173/";
const out = "visual-previews";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
    "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
});
const errors = [];
const results = [];

async function openPreview(page) {
  await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#viewport canvas").waitFor({ state: "visible", timeout: 20000 });
  // Give WebGL a short, bounded window to render; do not wait for network-idle
  // because animation frames and external font/CDN requests can keep it busy.
  await page.waitForTimeout(1800);
}

async function capture(page, name, description) {
  const viewportOnly = /^(02-section-cut|03-section-oblique|07-cavea-tiers|08-radial-vaults-circulation|09-seating-substructure-detail|10-plan-reference20|11-elevation-reference20)$/.test(name);
  if (viewportOnly) {
    await page.locator("#viewport").screenshot({
      path: `${out}/${name}.png`,
      animations: "disabled",
      timeout: 45000
    });
  } else {
    await page.screenshot({
      path: `${out}/${name}.png`,
      fullPage: false,
      animations: "disabled",
      timeout: 45000
    });
  }
  const status = await page.locator("#model-status").textContent().catch(() => "status unavailable");
  results.push({ file: `${name}.png`, description, status: status?.trim() });
}

// Capture the entire desktop browser viewport at Full HD so the model is easy to inspect.
const desktop = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
desktop.on("pageerror", error => errors.push({ type: "desktop-pageerror", message: error.message }));
desktop.on("console", message => {
  if (message.type() === "error") errors.push({ type: "desktop-console", message: message.text() });
});
desktop.on("requestfailed", request => {
  errors.push({ type: "requestfailed", url: request.url(), error: request.failure()?.errorText });
});

try {
  await openPreview(desktop);
  await capture(desktop, "01-exterior-front", "Full-HD viewport exterior camera, desktop");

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
  await desktop.waitForTimeout(300);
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
  await desktop.waitForTimeout(300);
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
  await desktop.waitForTimeout(350);
  await capture(desktop, "02-section-cut", "Full-HD viewport architectural section exposing facade, cavea and hypogeum");

  const canvas = desktop.locator("#viewport canvas");
  const bounds = await canvas.boundingBox();
  if (bounds) {
    await desktop.mouse.move(bounds.x + bounds.width * .58, bounds.y + bounds.height * .55);
    await desktop.mouse.down();
    await desktop.mouse.move(bounds.x + bounds.width * .58 + bounds.height * .055, bounds.y + bounds.height * .55, { steps: 8 });
    await desktop.mouse.up();
    await desktop.waitForTimeout(350);
    await capture(desktop, "03-section-oblique", "Full-HD viewport section after horizontal orbit to inspect depth and cut geometry");
  }

  // Return to the straight section camera before isolating either system.
  await desktop.locator("#reset-view").click();
  await desktop.waitForTimeout(200);
  // Focused structural previews are evidence for manual review only. The
  // script captures them; it does not score or approve their appearance.
  await desktop.locator("#toggle-structure").click();
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    // Low, close section angle: prioritize the vertical seat fronts and
    // individual tread depth rather than compressing all 24 rows into stripes.
    v.camera.fov=34;
    v.camera.position.set(0,20,-132);
    v.controls.target.set(0,11.5,0);
    v.controls.update();
    v.camera.lookAt(0,11.5,0);
    v.camera.updateProjectionMatrix();
  });
  await desktop.waitForTimeout(250);
  await capture(desktop, "07-cavea-tiers", "Low close section focused on individual tread and riser profiles");
  await desktop.locator("#toggle-seating").click();
  await desktop.locator("#toggle-structure").click();
  // A modest oblique orbit reveals radial span and rib depth that disappear
  // in a perfectly frontal section. Zoom slightly for a closer manual check.
  const structuralBounds = await canvas.boundingBox();
  if (structuralBounds) {
    const cx = structuralBounds.x + structuralBounds.width * .5;
    const cy = structuralBounds.y + structuralBounds.height * .5;
    await desktop.mouse.move(cx, cy);
    await desktop.mouse.down();
    await desktop.mouse.move(cx + structuralBounds.height * .045, cy, { steps: 6 });
    await desktop.mouse.up();
    await desktop.mouse.wheel(0, -120);
  }
  await desktop.waitForTimeout(350);
  await capture(desktop, "08-radial-vaults-circulation", "Oblique section with seating hidden to inspect radial vault ribs, webs and covered circulation");
  await desktop.locator("#toggle-seating").click();

  // Close section inspection of the historic seating/substructure relationship.
  await desktop.locator("#reset-view").click();
  await desktop.evaluate(() => {
    const v=window.__colosseumVisualCapture;
    // A deterministic close section aimed at the cavea bearing interface.
    // The cut plane retains z >= 0, so the camera looks in from the cut face.
    v.camera.fov=32;
    v.camera.position.set(28,30,-76);
    v.controls.target.set(0,12,0);
    v.controls.update();
    v.camera.lookAt(0,12,0);
    v.camera.updateProjectionMatrix();
  });
  await desktop.waitForTimeout(350);
  await capture(desktop, "09-seating-substructure-detail", "Close section showing stepped cavea bearing directly on radial masonry webs");

  await desktop.locator("#toggle-section").click();
  await desktop.evaluate(() => { const v=window.__colosseumVisualCapture; v.camera.fov=42; v.camera.updateProjectionMatrix(); });
  await desktop.locator("#reset-view").click();
  const exteriorBounds = await canvas.boundingBox();
  if (exteriorBounds) {
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .5, exteriorBounds.y + exteriorBounds.height * .5);
    await desktop.mouse.down();
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .72, exteriorBounds.y + exteriorBounds.height * .58, { steps: 8 });
    await desktop.mouse.up();
  }
  await capture(desktop, "04-exterior-oblique", "Full-HD viewport exterior orbit angle, desktop");

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  mobile.on("pageerror", error => errors.push({ type: "mobile-pageerror", message: error.message }));
  await openPreview(mobile);
  await capture(mobile, "05-mobile-exterior", "Mobile viewport and touch layout");
  await mobile.locator("#toggle-section").click();
  await mobile.waitForTimeout(350);
  await capture(mobile, "06-mobile-section", "Mobile architectural section layout");
  await mobile.close();

  const report = {
    url: baseURL,
    capturedAt: new Date().toISOString(),
    screenshots: results,
    errors,
    capture_complete: results.length === 11 && !errors.some(e => e.type.endsWith("pageerror")),
    visual_acceptance: "manual screenshot inspection required"
  };
  await writeFile(`${out}/visual-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.capture_complete) process.exitCode = 1;
} finally {
  await browser.close();
}
