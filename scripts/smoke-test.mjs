/**
 * Production-bundle browser smoke test.
 *
 * Starts Vite's preview server against the already-built dist/ directory,
 * opens the deployed base path in a real Chromium browser, and fails on
 * uncaught JavaScript exceptions, console errors, a missing WebGL canvas,
 * zero-sized rendering surface, or a missing favicon.
 */
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const host = '127.0.0.1';
const port = 4173;
const basePath = '/3d_colosseum/';
const origin = `http://${host}:${port}`;
const errors = [];
let server;

function recordError(message) {
  errors.push(message);
  console.error(`[browser-smoke] ${message}`);
}

async function waitForPreview() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${origin}${basePath}`);
      if (response.ok) return;
    } catch {
      // Vite has not bound the port yet; retry until the bounded deadline.
    }
    await delay(250);
  }
  throw new Error('Vite preview did not become ready within 30 seconds.');
}

try {
  server = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--host', host, '--port', String(port), '--strictPort'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );
  server.stdout.on('data', chunk => process.stdout.write(chunk));
  server.stderr.on('data', chunk => process.stderr.write(chunk));

  await waitForPreview();

  const browser = await chromium.launch({
    headless: true,
    // Force Chromium's supported software WebGL path on hosted CI machines.
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
    page.on('pageerror', error => recordError(`Uncaught page exception: ${error.stack || error.message}`));
    page.on('console', message => {
      if (message.type() === 'error') recordError(`Console error: ${message.text()}`);
    });

    const response = await page.goto(`${origin}${basePath}`, { waitUntil: 'networkidle', timeout: 30_000 });
    if (!response?.ok()) throw new Error(`Application returned HTTP ${response?.status() ?? 'no response'}.`);

    // Let module startup complete, then inspect the real DOM. A locator count
    // avoids polling page-side JavaScript while Three.js is compiling its first frame.
    await new Promise(resolve => setTimeout(resolve, 2_000));
    const canvasCount = await page.locator('#app canvas[data-engine^="three.js"]').count();
    if (canvasCount !== 1) {
      throw new Error(`Expected one Three.js canvas after startup, found ${canvasCount}. Captured browser errors: ${errors.join(' | ') || 'none'}`);
    }

    const faviconResponse = await page.request.get(`${origin}${basePath}favicon.svg`);
    if (!faviconResponse.ok()) recordError(`Favicon request failed with HTTP ${faviconResponse.status()}.`);

    // Allow a few animation frames to execute after scene construction.
    await page.waitForTimeout(1_000);

    const canvas = await page.locator('#app canvas').boundingBox();
    if (!canvas || canvas.width < 100 || canvas.height < 100) {
      recordError('WebGL canvas is present but its displayed dimensions are unexpectedly small.');
    }

    if (errors.length) {
      throw new Error(`Browser smoke test detected ${errors.length} error(s).`);
    }
    console.log('[browser-smoke] PASS: production page loaded, 3D canvas initialized, no browser errors, favicon returned successfully.');
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error('[browser-smoke] FAIL:', error);
  process.exitCode = 1;
} finally {
  if (server && !server.killed) {
    server.kill('SIGTERM');
  }
}
