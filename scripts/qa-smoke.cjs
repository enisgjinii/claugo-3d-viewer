const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const {chromium,webkit}=createRequire(path.join(process.env.CLAUGO_QA_RUNTIME||process.cwd(),'package.json'))('playwright');
const base=process.env.CLAUGO_QA_URL||'http://127.0.0.1:4173';
const report={base,tests:[],errors:[]};
async function ready(p){await p.waitForSelector('.stage[data-opening="false"]',{timeout:90000});await p.waitForSelector('.loader.is-done',{timeout:90000});await p.waitForTimeout(1700);}
(async()=>{
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});const p=await browser.newPage({viewport:{width:1440,height:900}});
 p.on('pageerror',e=>report.errors.push({engine,error:e.message}));
 await p.goto(base);await ready(p);
 const picker=p.getByRole('button',{name:/Camera views:/});await picker.focus();await p.keyboard.press('Enter');await p.getByRole('button',{name:'Overview',exact:true}).waitFor();
 assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'Overview');await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),'Front');
 await p.keyboard.press('Escape');assert((await p.evaluate(()=>document.activeElement.getAttribute('aria-label'))).startsWith('Camera views:'));
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('role')),'switch');
 report.tests.push({engine,test:'keyboard menu, arrows, Escape focus restoration and Tab',result:'PASS'});
 const canvas=p.locator('canvas').first();const original=await canvas.screenshot();
 await p.getByRole('button',{name:'Zoom in',exact:true}).click();await p.mouse.move(720,60);await p.waitForTimeout(800);
 assert(!original.equals(await canvas.screenshot()),'Zoom must change rendered pixels');
 await p.getByRole('button',{name:'Reset camera',exact:true}).click();await p.waitForTimeout(1300);
 const stationary=await canvas.screenshot();await p.getByRole('button',{name:'Rotate automatically',exact:true}).click();await p.mouse.move(720,60);await p.waitForTimeout(1200);
 assert(!stationary.equals(await canvas.screenshot()),'Demand rendering must continue while turntable is active');
 await p.getByRole('button',{name:'Reset camera',exact:true}).click();await p.waitForTimeout(1300);
 for(let i=0;i<4;i++){await p.getByRole('button',{name:'Cognac',exact:true}).click();await p.waitForTimeout(120);await p.getByRole('button',{name:'Ink',exact:true}).click();await p.waitForTimeout(1500);}
 assert.equal(await p.locator('.stage').getAttribute('data-color'),'ink');
 const reset=await canvas.screenshot();
 // Compare pixels in an inset crop so hover/focus controls cannot affect the result.
 const box=await canvas.boundingBox();const inset={x:box.x+box.width*.25,y:box.y+box.height*.2,width:box.width*.5,height:box.height*.55};
 const left=await p.screenshot({clip:inset});await p.getByRole('button',{name:'Cognac',exact:true}).click();await p.waitForTimeout(1500);await p.mouse.move(720,60);const brown=await p.screenshot({clip:inset});assert(!left.equals(brown));
 if(engine==='chromium')await p.screenshot({path:'delivery/screenshots/03-desktop-cognac.png'});
 await p.getByRole('button',{name:'Ink',exact:true}).click();await p.waitForTimeout(1500);await p.mouse.move(720,60);assert(left.equals(await p.screenshot({clip:inset})),'Ink must return to the same rendered pixels after Cognac');
 assert(reset.length>0);
 report.tests.push({engine,test:'rendered zoom, demand turntable, rapid reversible color',result:'PASS'});
 if(engine==='chromium')await p.screenshot({path:'delivery/screenshots/01-desktop-open-ink.png'});
 await p.close();
 const context=await browser.newContext();await context.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:get.call(this,type,...args)}});
 const fallback=await context.newPage();await fallback.goto(base);await fallback.waitForSelector('.stage[data-opening="false"]');await fallback.getByRole('alert').waitFor();assert.equal(await fallback.locator('canvas').count(),0);report.tests.push({engine,test:'WebGL fallback',result:'PASS'});await context.close();
 await browser.close();
}
assert.equal(report.errors.length,0,JSON.stringify(report.errors));fs.writeFileSync(process.env.CLAUGO_QA_REPORT||'delivery/qa/smoke-qa.json',JSON.stringify(report,null,2)+'\n');console.log('PASS rendered interaction and WebGL fallback smoke');
})().catch(e=>{report.failure=e.stack;fs.writeFileSync(process.env.CLAUGO_QA_REPORT||'delivery/qa/smoke-qa.json',JSON.stringify(report,null,2)+'\n');console.error(e);process.exit(1)});
