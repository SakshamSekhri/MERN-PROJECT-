import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
await mkdir('artifacts/comparison', { recursive: true });
const snapshots = {};
try {
 for (const [name, origin] of [['previous','https://pixelverse-evaluation-2.vercel.app'],['current','http://127.0.0.1:5173']]) {
  snapshots[name] = {};
  for (const route of ['index.html','blank.html','image.html','gallery.html']) {
   const page = await browser.newPage({ viewport: { width:1366, height:900 } });
   const errors=[]; page.on('pageerror', e=>errors.push(e.message));
   await page.addInitScript(()=>['canvas-basics','canvas-explore','studio','reference-upload','reference-settings','image-editor','image-explore'].forEach(id=>localStorage.setItem('pixelverse-tour-v1:'+id,'done')));
   const response=await page.goto(origin+'/'+route,{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForTimeout(2000);
   const data=await page.evaluate(()=>({title:document.title, text:document.body.innerText,
    controls:[...document.querySelectorAll('button,a,input,select,canvas')].map(e=>({tag:e.tagName,id:e.id,text:e.innerText?.trim(),value:e.value,href:e.getAttribute('href'),hidden:!e.getClientRects().length,disabled:e.disabled,width:e.width,height:e.height})),
    ids:[...document.querySelectorAll('[id]')].map(e=>e.id)}));
   data.errors=errors; data.status=response.status();
   snapshots[name][route]=data;
   await page.screenshot({path:`artifacts/comparison/${name}-${route}.png`,fullPage:true});
   console.log(name,route,response.status(),'errors:',errors.join(' | '));
   await page.close();
  }
 }
 await writeFile('artifacts/comparison/snapshots.json',JSON.stringify(snapshots,null,2));
 for(const route of Object.keys(snapshots.previous)) {
  const a=snapshots.previous[route].controls,b=snapshots.current[route].controls;
  const oldIds=new Set(a.map(e=>e.id).filter(Boolean)),newIds=new Set(b.map(e=>e.id).filter(Boolean));
  console.log(route,'removed', [...oldIds].filter(id=>!newIds.has(id)),'added',[...newIds].filter(id=>!oldIds.has(id)));
  for(const prev of a.filter(e=>e.id)) {
   const curr=b.find(e=>e.id===prev.id); if(!curr)continue;
   const diff=Object.keys(prev).filter(k=>JSON.stringify(prev[k])!==JSON.stringify(curr[k]));
   if(diff.length)console.log(prev.id,JSON.stringify(Object.fromEntries(diff.map(k=>[k,[prev[k],curr[k]]]))));
  }
 }
} finally {await browser.close();}
