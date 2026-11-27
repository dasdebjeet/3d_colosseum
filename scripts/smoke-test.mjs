/**
 * Browser checks for the production Three.js scene and Blender-authored GLB viewer.
 * The architectural study must request and render both generated Blender assets.
 */
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const host = '127.0.0.1';
const port = 4173;
const basePath = process.env.BASE_PATH || '/3d_colosseum/';
const origin = 'http://' + host + ':' + port;
const errors = [];
let server;

function recordError(message) {
  errors.push(message);
  console.error('[browser-smoke] ' + message);
}

async function waitForPreview() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(origin + basePath);
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error('Vite preview did not become ready within 30 seconds.');
}

try {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', host, '--port', String(port), '--strictPort', '--base', basePath], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', chunk => process.stdout.write(chunk));
  server.stderr.on('data', chunk => process.stderr.write(chunk));
  await waitForPreview();

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  });

  try {
    const mainPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    mainPage.on('pageerror', error => recordError('Main uncaught exception: ' + (error.stack || error.message)));
    mainPage.on('console', message => { if (message.type() === 'error') recordError('Main console error: ' + message.text()); });
    mainPage.on('response', response => { if (response.status() >= 400) recordError('HTTP ' + response.status() + ' ' + response.url()); });
    mainPage.on('requestfailed', request => recordError('Request failed ' + request.url() + ' ' + request.failure()?.errorText));

    const mainResponse = await mainPage.goto(origin + basePath, { waitUntil: 'networkidle', timeout: 30000 });
    if (!mainResponse?.ok()) throw new Error('Main application failed to load.');
    await mainPage.waitForTimeout(1500);
    if (await mainPage.locator('#app canvas[data-engine^="three.js"]').count() !== 1) {
      throw new Error('Main Three.js canvas did not initialize.');
    }
    const favicon = await mainPage.request.get(origin + basePath + 'favicon.svg');
    if (!favicon.ok()) recordError('Favicon returned HTTP ' + favicon.status());
    await mainPage.close();

    const studyPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    studyPage.on('pageerror', error => recordError('Study uncaught exception: ' + (error.stack || error.message)));
    studyPage.on('console', message => { if (message.type() === 'error') recordError('Study console error: ' + message.text()); });
    const glbStatuses = new Map();
    studyPage.on('response', response => {
      if (response.status() >= 400) recordError('Study HTTP ' + response.status() + ' ' + response.url());
      for (const modelName of ['radial-bay', 'ashby-39-circulation']) {
        if (response.url().includes('/models/' + modelName + '.glb')) glbStatuses.set(modelName, response.status());
      }
    });
    studyPage.on('requestfailed', request => recordError('Study request failed ' + request.url() + ' ' + request.failure()?.errorText));

    const studyResponse = await studyPage.goto(origin + basePath + 'architectural-study.html', { waitUntil: 'commit', timeout: 30000 });
    if (!studyResponse?.ok()) throw new Error('Blender architectural viewer page failed to load.');
    await studyPage.locator('#status').waitFor({ state: 'visible', timeout: 10000 });
    await studyPage.waitForFunction(
      () => performance.getEntriesByType('resource').some(entry => entry.name.includes('/models/radial-bay.glb')),
      null,
      { timeout: 20000 },
    );
    await studyPage.waitForFunction(
      () => document.querySelector('#status')?.textContent.includes('Blender radial bay loaded'),
      null,
      { timeout: 30000 },
    );

    const resources = await studyPage.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name));
    const radialResource = resources.find(url => url.includes('/models/radial-bay.glb'));
    if (!radialResource || glbStatuses.get('radial-bay') !== 200) {
      throw new Error('The generated radial-bay GLB was not successfully loaded (HTTP ' + glbStatuses.get('radial-bay') + ').');
    }
    if (await studyPage.locator('#viewport canvas').count() !== 1) {
      throw new Error('Blender viewer canvas did not initialize.');
    }

    const ashbyButton = studyPage.locator('[data-model="ashby-39-circulation"]');
    await ashbyButton.click();
    await studyPage.waitForFunction(() => document.querySelector('#status')?.textContent.includes('Blender Ashby 39 circulation study loaded'), null, { timeout: 30000 });
    await studyPage.waitForFunction(() => performance.getEntriesByType('resource').some(entry => entry.name.includes('/models/ashby-39-circulation.glb')), null, { timeout: 20000 });
    if (glbStatuses.get('ashby-39-circulation') !== 200) {
      throw new Error('The generated Ashby 39 GLB was not successfully loaded (HTTP ' + glbStatuses.get('ashby-39-circulation') + ').');
    }
    if (await ashbyButton.getAttribute('aria-pressed') !== 'true' || await studyPage.locator('#study-title').textContent() !== 'Ashby 39 circulation routes') {
      throw new Error('Ashby 39 model selection did not update the viewer.');
    }
    await studyPage.locator('[data-model="radial-bay"]').click();
    await studyPage.waitForFunction(() => document.querySelector('#status')?.textContent.includes('Blender radial bay loaded'), null, { timeout: 30000 });

    for (const view of ['plan', 'elevation', 'perspective']) {
      await studyPage.locator('[data-view="' + view + '"]').click();
      if (await studyPage.locator('[data-view="' + view + '"]').getAttribute('aria-pressed') !== 'true') {
        throw new Error('Camera preset did not activate: ' + view);
      }
    }

    const projection = studyPage.locator('[data-tool="projection"]');
    await projection.click();
    if (await projection.getAttribute('aria-pressed') !== 'true') throw new Error('Orthographic projection did not activate.');
    await projection.click();
    if (await projection.getAttribute('aria-pressed') !== 'false') throw new Error('Perspective projection did not restore.');

    const grid = studyPage.locator('[data-tool="grid"]');
    await grid.click();
    if (await grid.getAttribute('aria-pressed') !== 'false') throw new Error('Grid visibility did not turn off.');
    await grid.click();
    if (await grid.getAttribute('aria-pressed') !== 'true') throw new Error('Grid visibility did not turn on.');

    const wireframe = studyPage.locator('[data-tool="wireframe"]');
    await wireframe.click();
    if (await wireframe.getAttribute('aria-pressed') !== 'true') throw new Error('Wireframe mode did not activate.');
    await wireframe.click();
    if (await wireframe.getAttribute('aria-pressed') !== 'false') throw new Error('Wireframe mode did not restore.');

    const rotate = studyPage.locator('[data-tool="rotate"]');
    await rotate.click();
    if (await rotate.getAttribute('aria-pressed') !== 'true') throw new Error('Auto-rotate did not activate.');
    await rotate.click();
    if (await rotate.getAttribute('aria-pressed') !== 'false') throw new Error('Auto-rotate did not deactivate.');

    await mkdir('artifacts', { recursive: true });
    await studyPage.screenshot({ path: 'artifacts/browser-radial-bay-preview.png', fullPage: true });
    if (errors.length) throw new Error('Browser checks captured ' + errors.length + ' error(s).');
    console.log('[browser-smoke] PASS: production Three.js scene starts; radial-bay and Ashby 39 Blender GLBs load and switch; camera presets and inspection tools work.');
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error('[browser-smoke] FAIL:', error);
  process.exitCode = 1;
} finally {
  if (server && !server.killed) server.kill('SIGTERM');
}
