/**
 * Browser checks for the main application and the Blender-authored study page.
 * The study must load its generated GLB and render a Three.js canvas.
 */
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const host='127.0.0.1',port=4173,basePath=process.env.BASE_PATH || '/3d_colosseum/';
const origin='http://'+host+':'+port,errors=[];
let server;
function recordError(message){errors.push(message);console.error('[browser-smoke] '+message);}
async function waitForPreview(){
 const deadline=Date.now()+30000;
 while(Date.now()<deadline){try{const r=await fetch(origin+basePath);if(r.ok)return;}catch{} await delay(250);}
 throw new Error('Vite preview did not become ready within 30 seconds.');
}
try{
 server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host',host,'--port',String(port),'--strictPort','--base',basePath],{stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',c=>process.stdout.write(c));server.stderr.on('data',c=>process.stderr.write(c));
 await waitForPreview();
 const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>recordError('Uncaught exception: '+(e.stack||e.message)));
  page.on('console',m=>{if(m.type()==='error')recordError('Console error: '+m.text());});
  page.on('response',r=>{if(r.status()>=400)recordError('HTTP '+r.status()+' '+r.url());});
  page.on('requestfailed',r=>recordError('Request failed '+r.url()+' '+r.failure()?.errorText));
  const main=await page.goto(origin+basePath,{waitUntil:'networkidle',timeout:30000});
  if(!main||!main.ok())throw new Error('Main application failed to load.');
  await page.waitForTimeout(1800);
  if(await page.locator('#app canvas[data-engine^="three.js"]').count()!==1)throw new Error('Main Three.js canvas did not initialize.');
  const favicon=await page.request.get(origin+basePath+'favicon.svg');
  if(!favicon.ok())recordError('Favicon returned HTTP '+favicon.status());
  // Free the main scene's WebGL context before testing the second renderer.
  await page.close();
  const studyPage=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
  studyPage.on('pageerror',e=>recordError('Study uncaught exception: '+(e.stack||e.message)));
  studyPage.on('console',m=>{if(m.type()==='error')recordError('Study console error: '+m.text());});
  let caveaGlbStatus=null;
  studyPage.on('response',r=>{
    if(r.status()>=400)recordError('Study HTTP '+r.status()+' '+r.url());
    if(r.url().includes('/models/cavea-prototype.glb'))caveaGlbStatus=r.status();
  });
  studyPage.on('requestfailed',r=>recordError('Study request failed '+r.url()+' '+r.failure()?.errorText));
  const study=await studyPage.goto(origin+basePath+'architectural-study.html',{waitUntil:'commit',timeout:30000});
  if(!study||!study.ok())throw new Error('Architectural study page failed to load.');
  await studyPage.locator('#status').waitFor({state:'visible',timeout:10000});
  await studyPage.waitForFunction(
    () => performance.getEntriesByType('resource').some(entry=>entry.name.includes('/models/cavea-prototype.glb')),
    null,
    { timeout: 15000 }
  );
  console.log('[browser-smoke] GLB request status:',caveaGlbStatus);
  await studyPage.waitForFunction(
    () => {
      const node=document.querySelector('#status');
      return Boolean(node && node.textContent !== 'Loading model…');
    },
    null,
    { timeout: 30000 }
  );
  await mkdir('artifacts',{recursive:true});
  await studyPage.screenshot({path:'artifacts/browser-cavea-preview.png',fullPage:true});
  const studyState=await studyPage.locator('#status').textContent();
  const studyScripts=await studyPage.locator('script').evaluateAll(nodes=>nodes.map(node=>node.src||'[inline module]'));
  const studyResources=await studyPage.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name));
  console.log('[browser-smoke] Architectural viewer status:',studyState);
  console.log('[browser-smoke] Architectural viewer script tags:',studyScripts);
  console.log('[browser-smoke] Architectural viewer resources:',studyResources.filter(url=>url.includes('architecturalStudy')||url.includes('OrbitControls')||url.includes('cavea-prototype')));
  if(studyState!=='Model loaded · orbit to inspect')throw new Error('Blender GLB viewer did not reach loaded state; status was: '+studyState);
  const glbResource=studyResources.find(url=>url.includes('/models/cavea-prototype.glb'));
  if(!glbResource)throw new Error('The browser never requested the generated cavea GLB.');
  if(await studyPage.locator('#viewport canvas').count()!==1)throw new Error('Architectural study canvas did not initialize.');
  await studyPage.waitForTimeout(800);await mkdir('artifacts',{recursive:true});
  await studyPage.screenshot({path:'artifacts/browser-cavea-preview.png',fullPage:true});
  if(errors.length)throw new Error('Browser checks captured '+errors.length+' error(s).');
  console.log('[browser-smoke] PASS: main scene starts and Blender GLB loads in the study viewer.');
 }finally{await browser.close();}
}catch(error){console.error('[browser-smoke] FAIL:',error);process.exitCode=1;}
finally{if(server&&!server.killed)server.kill('SIGTERM');}
