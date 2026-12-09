import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true });
try {
 const page=await browser.newPage();
 await page.addInitScript(()=>['canvas-basics','canvas-explore','studio'].forEach(id=>localStorage.setItem('pixelverse-tour-v1:'+id,'done')));
 await page.goto('http://127.0.0.1:5173/blank.html',{waitUntil:'domcontentloaded'});
 await page.locator('#palette > *').first().waitFor();
 await page.locator('#btn-save').waitFor({state:'visible'});
 await page.evaluate(async()=>{
  const {createOnboarding}=await import('/js/views/onboarding.js');
  window.testGuide=createOnboarding([{id:'modal-race-test',title:'Test guide',steps:[{target:'#paint-canvas',title:'Canvas',text:'Draw here.'}]}]);
  window.testGuide.maybeStart('modal-race-test');
  document.getElementById('btn-save').click();
 });
 await page.waitForTimeout(800);
 assert.equal(await page.locator('.pv-tour-layer:not([hidden])').count(),0);
 assert.equal(await page.locator('#save-modal').isVisible(),true);
 await page.locator('#save-modal-close').click();
 await page.waitForTimeout(700);
 assert.equal(await page.locator('.pv-tour-layer:not([hidden])').count(),1);
 await page.locator('.pv-tour-layer:not([hidden]) button').filter({hasText:'Skip'}).click();
 assert.equal(await page.locator('.pv-tour-layer:not([hidden])').count(),0);
 console.log('PASS: delayed guides wait for modals, open afterward, and dismiss normally.');
}finally{await browser.close();}
