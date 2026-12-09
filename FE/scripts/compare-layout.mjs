import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
const all={};
try {
 for(const width of [1366,1920,390]) {
  const height=width===1920?1080:width===390?844:900;
  all[width]={};
  for(const [name,origin] of [['previous','https://pixelverse-evaluation-2.vercel.app'],['current','http://127.0.0.1:5173']]) {
   const page=await browser.newPage({viewport:{width,height}});
   await page.addInitScript(()=>['canvas-basics','canvas-explore','studio'].forEach(id=>localStorage.setItem('pixelverse-tour-v1:'+id,'done')));
   await page.goto(origin+'/blank.html',{waitUntil:'domcontentloaded'});
   await page.locator('#palette > *').first().waitFor();
   await page.evaluate(()=>document.fonts.ready); await page.waitForTimeout(700);
   const measure=()=>page.evaluate(()=>Object.fromEntries(['#view-editor','#paint-canvas','.stage__row','#view-studio','.studio','#studio-canvas'].map(s=>{
    const e=document.querySelector(s),r=e.getBoundingClientRect(); return [s,{width:r.width,height:r.height}];
   })));
   const editor=await measure();
   await page.screenshot({path:`artifacts/comparison/${name}-editor-${width}.png`});
   await page.locator('#btn-studio').click(); await page.locator('#view-studio.is-active').waitFor(); await page.waitForTimeout(1300);
   const studio=await measure();
   await page.screenshot({path:`artifacts/comparison/${name}-studio-${width}.png`});
   all[width][name]={editor,studio};
   await page.close();
  }
  for(const [view,selector] of [['editor','#paint-canvas'],['studio','#studio-canvas']]) {
   const a=all[width].previous[view][selector],b=all[width].current[view][selector];
   console.log(width,view,'previous',a,'current',b);
   assert.ok(Math.abs(a.width-b.width)<3,`${view} width differs at ${width}`);
   assert.ok(Math.abs(a.height-b.height)<3,`${view} height differs at ${width}`);
  }
 }
 await writeFile('artifacts/comparison/layout.json',JSON.stringify(all,null,2));
 console.log('PASS: editor and Studio canvas sizes match at desktop and mobile sizes.');
}finally{await browser.close();}
