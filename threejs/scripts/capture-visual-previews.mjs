import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const baseURL = process.env.PREVIEW_URL || "http://127.0.0.1:4173/threejs/";
const out = "visual-previews";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
    "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
});
const errors = [];
const results = [];
const page = await browser.newPage({
  viewport: { width: 1600, height: 1000 },
  deviceScaleFactor: 1
});
page.on("pageerror", error => errors.push({ type: "pageerror", message: error.message }));
page.on("console", message => {
  if (message.type() === "error") errors.push({ type: "console", message: message.text() });
});
page.on("requestfailed", request => {
  errors.push({ type: "requestfailed", url: request.url(), error: request.failure()?.errorText });
});

async function capture(name, description) {
  await page.waitForTimeout(1200);
  const status = await page.locator("#model-status").textContent().catch(() => "status unavailable");
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true, animations: "disabled" });
  results.push({ file: `${name}.png`, description, status: status?.trim() });
}

try {
  await page.goto(baseURL, { waitUntil: "networkidle", timeout: 90000 });
  await page.locator("#viewport canvas").waitFor({ state: "visible", timeout: 90000 });
  await page.waitForFunction(() => {
    const s = document.querySelector("#model-status")?.textContent || "";
    return !/initialis|building|loading/i.test(s);
  }, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(3500);
  await capture("01-exterior-front", "Default exterior camera, desktop");

  const reset = page.locator("#reset-view");
  await reset.click();
  await page.locator("#toggle-section").click();
  await page.waitForTimeout(1800);
  await capture("02-section-cut", "Central architectural section exposing facade, cavea and hypogeum");

  const canvas = page.locator("#viewport canvas");
  const bounds = await canvas.boundingBox();
  if (bounds) {
    await page.mouse.move(bounds.x + bounds.width * .58, bounds.y + bounds.height * .55);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width * .78, bounds.y + bounds.height * .55, { steps: 18 });
    await page.mouse.up();
    await page.waitForTimeout(1000);
    await capture("03-section-oblique", "Section after horizontal orbit to inspect depth and cut geometry");
  }

  await page.locator("#toggle-section").click();
  await reset.click();
  const b2 = await canvas.boundingBox();
  if (b2) {
    await page.mouse.move(b2.x + b2.width * .5, b2.y + b2.height * .5);
    await page.mouse.down();
    await page.mouse.move(b2.x + b2.width * .72, b2.y + b2.height * .58, { steps: 18 });
    await page.mouse.up();
  }
  await capture("04-exterior-oblique", "Exterior orbit angle, desktop");

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  mobile.on("pageerror", error => errors.push({ type: "mobile-pageerror", message: error.message }));
  await mobile.goto(baseURL, { waitUntil: "networkidle", timeout: 90000 });
  await mobile.locator("#viewport canvas").waitFor({ state: "visible", timeout: 90000 });
  await mobile.waitForTimeout(3500);
  await mobile.screenshot({ path: `${out}/05-mobile-exterior.png`, fullPage: true, animations: "disabled" });
  results.push({ file: "05-mobile-exterior.png", description: "Mobile viewport and touch layout" });
  await mobile.locator("#toggle-section").click();
  await mobile.waitForTimeout(1200);
  await mobile.screenshot({ path: `${out}/06-mobile-section.png`, fullPage: true, animations: "disabled" });
  results.push({ file: "06-mobile-section.png", description: "Mobile architectural section layout" });
  await mobile.close();

  const report = {
    url: baseURL,
    capturedAt: new Date().toISOString(),
    screenshots: results,
    errors,
    passed: results.length >= 5 && !errors.some(e => e.type === "pageerror")
  };
  await writeFile(`${out}/visual-report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) process.exitCode = 1;
} finally {
  await browser.close();
}
