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

async function enterFullscreen(page) {
  await page.locator("#fullscreen").click();
  await page.waitForFunction(() => Boolean(document.fullscreenElement), null, { timeout: 5000 });
  await page.waitForTimeout(500);
}

async function exitFullscreen(page) {
  if (await page.evaluate(() => Boolean(document.fullscreenElement))) {
    // Escape exits the browser fullscreen state without clicking through the WebGL canvas.
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 5000 });
    await page.waitForTimeout(250);
  }
}

async function capture(page, name, description) {
  await page.screenshot({
    path: `${out}/${name}.png`,
    fullPage: false,
    animations: "disabled",
    timeout: 45000
  });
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
  await enterFullscreen(desktop);
  await capture(desktop, "01-exterior-front", "Full-screen exterior camera, desktop");
  await exitFullscreen(desktop);

  await desktop.locator("#reset-view").click();
  await desktop.locator("#toggle-section").click();
  await desktop.waitForTimeout(350);
  await enterFullscreen(desktop);
  await capture(desktop, "02-section-cut", "Full-screen architectural section exposing facade, cavea and hypogeum");

  const canvas = desktop.locator("#viewport canvas");
  const bounds = await canvas.boundingBox();
  if (bounds) {
    await desktop.mouse.move(bounds.x + bounds.width * .58, bounds.y + bounds.height * .55);
    await desktop.mouse.down();
    await desktop.mouse.move(bounds.x + bounds.width * .78, bounds.y + bounds.height * .55, { steps: 8 });
    await desktop.mouse.up();
    await desktop.waitForTimeout(350);
    await capture(desktop, "03-section-oblique", "Full-screen section after horizontal orbit to inspect depth and cut geometry");
  }
  await exitFullscreen(desktop);

  await desktop.locator("#toggle-section").click();
  await desktop.locator("#reset-view").click();
  const exteriorBounds = await canvas.boundingBox();
  if (exteriorBounds) {
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .5, exteriorBounds.y + exteriorBounds.height * .5);
    await desktop.mouse.down();
    await desktop.mouse.move(exteriorBounds.x + exteriorBounds.width * .72, exteriorBounds.y + exteriorBounds.height * .58, { steps: 8 });
    await desktop.mouse.up();
  }
  await enterFullscreen(desktop);
  await capture(desktop, "04-exterior-oblique", "Full-screen exterior orbit angle, desktop");
  await exitFullscreen(desktop);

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
    passed: results.length === 6 && !errors.some(e => e.type.endsWith("pageerror"))
  };
  await writeFile(`${out}/visual-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) process.exitCode = 1;
} finally {
  await browser.close();
}
