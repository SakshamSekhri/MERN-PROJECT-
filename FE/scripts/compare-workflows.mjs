import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
const results={};
try {
 for(const [name,origin] of [['previous','https://pixelverse-evaluation-2.vercel.app'],['current','http://127.0.0.1:5173']]) {
  const page=await browser.newPage({viewport:{width:1366,height:900}}), out={};
  page.setDefaultTimeout(12000);
  await page.addInitScript(()=>['canvas-basics','canvas-explore','studio','reference-upload','reference-settings','image-editor','image-explore'].forEach(id=>localStorage.setItem('pixelverse-tour-v1:'+id,'done')));
  await page.goto(origin+'/blank.html',{waitUntil:'domcontentloaded'});
  await page.locator('#palette > *').first().waitFor();
  await page.waitForTimeout(1000);
  const filled=async()=>Number((await page.locator('#stat-filled').innerText()).replace(/[^\d]/g,''));
  const paint=async()=>{ const c=page.locator('#paint-canvas'),r=await c.boundingBox(); await c.click({position:{x:r.width*.4,y:r.height*.4}}); };
  await paint(); out.paint=await filled();
  await page.locator('#btn-undo').click(); out.undo=await filled();
  await page.locator('#btn-redo').click(); out.redo=await filled();
  await page.locator('#toolset [data-tool=eraser]').click(); await paint(); out.erase=await filled();
  await page.locator('#btn-undo').click();
  await page.locator('#btn-frame-dupe').click(); out.duplicate=await filled();
  out.frameCount=await page.locator('#timeline .frame-item').count();
  await page.locator('#btn-save').click(); out.saveDialog=await page.locator('#save-modal').isVisible(); await page.locator('#save-modal-close').click();
  await page.locator('#btn-studio').click(); await page.locator('#view-studio.is-active').waitFor();
  await page.waitForTimeout(1000);
  out.studioFrame=await page.locator('#studio-frame-no').innerText();
  await page.locator('#btn-studio-dupe').click(); out.studioDuplicate=await page.locator('#studio-frame-no').innerText();
  await page.locator('#btn-play').click(); await page.waitForTimeout(150); out.playing=(await page.locator('#btn-play').innerText()).includes('Pause');
  await page.locator('#btn-play').click(); await page.locator('#btn-studio-back').click();
  out.returnedToEditor=await page.locator('#view-editor').evaluate(el=>el.classList.contains('is-active'));
  await page.waitForTimeout(1600); await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#btn-resume-continue').click(); out.restore=await filled();
  await page.goto(origin+'/image.html',{waitUntil:'domcontentloaded'});
  await page.locator('#ref-file').waitFor({state:'attached'});
  await page.waitForTimeout(1000);
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=80;c.height=40;const x=c.getContext('2d');x.fillStyle='#e88d30';x.fillRect(0,0,40,40);x.fillStyle='#22d3ee';x.fillRect(40,0,40,40);return c.toDataURL().split(',')[1];});
  await page.locator('#ref-file').setInputFiles({name:'reference.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.locator('#btn-ref-convert').click(); await page.locator('#btn-ref-use:not(:disabled)').waitFor();
  out.convert=true;
  await page.locator('#ref-fit').selectOption('contain'); out.settingsStale=await page.locator('#btn-ref-use').isDisabled();
  await page.locator('#btn-ref-convert').click(); await page.locator('#btn-ref-use:not(:disabled)').waitFor();
  await page.locator('#btn-ref-use').click(); out.imageEditor=await page.locator('#view-editor').evaluate(el=>el.classList.contains('is-active'));
  results[name]=out; console.log(name,JSON.stringify(out)); await page.close();
 }
 await writeFile('artifacts/comparison/workflows.json',JSON.stringify(results,null,2));
 assert.deepEqual(results.current,results.previous);
 console.log('PASS: previous and current existing workflows match.');
}finally{await browser.close();}
