const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');const {createRequire}=require('node:module');
const {chromium,webkit}=createRequire(path.join(process.env.CLAUGO_QA_RUNTIME||process.cwd(),'package.json'))('playwright');
const base=process.env.CLAUGO_QA_URL||'http://127.0.0.1:4173';
const sizes=[[1440,900],[1280,800],[1024,768],[768,1024],[430,932],[390,844],[375,667],[360,638],[740,390]];
const report={base,tests:[],errors:[],limitations:['Mobile gestures and GPU memory use are emulated, not physical-device acceptance. Native Safari remains untested.']};
async function ready(p){await p.waitForSelector('.stage[data-opening="false"]',{timeout:90000});await p.waitForSelector('.loader.is-done',{timeout:90000});await p.waitForTimeout(1700);}
async function save(p,name){await p.mouse.move(0,0);await p.screenshot({path:name});}
(async()=>{
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch({headless:true});
 for(const [width,height] of sizes){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=820,isMobile:width<=820,reducedMotion:'reduce'});p.on('pageerror',e=>report.errors.push({engine,width,error:e.message}));p.on('console',m=>{if(m.type()==='error')report.errors.push({engine,width,error:m.text()})});
  await p.goto(base);await ready(p);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const host=await p.locator('.canvas-host').boundingBox();assert(Math.abs(host.height-height)<1);assert.equal(host.width,width);
  if(engine==='chromium'&&width===390)await save(p,'delivery/screenshots/05-mobile-open.png');
  await save(p,`delivery/qa/mobile-layout-${engine}-${width}x${height}.png`);
  if(width<=820){
   const colors=await p.locator('.color-bar').boundingBox(),tools=await p.locator('.side-tools').boundingBox();assert(colors.x+colors.width+12<=tools.x);assert(Math.abs(colors.y-tools.y)<1);
   assert.equal(await p.getByRole('button',{name:'Zoom in',exact:true}).count(),0);
   await p.getByRole('button',{name:'More viewer controls'}).click();await p.getByRole('button',{name:'Zoom in',exact:true}).waitFor();
   await p.keyboard.press('Escape');assert.equal(await p.getByRole('button',{name:'More viewer controls'}).getAttribute('aria-expanded'),'false');
  }
  await p.getByRole('button',{name:/Camera views:/}).click();await p.waitForTimeout(300);await save(p,`delivery/qa/mobile-menu-${engine}-${width}x${height}.png`);
  await p.getByRole('button',{name:'Interior',exact:true}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'Reset camera',exact:true}).click();await p.waitForTimeout(300);
  await p.getByRole('button',{name:'Cognac',exact:true}).click();await p.getByRole('switch',{name:'Closed tote'}).click();await ready(p);assert.equal(await p.locator('.stage').getAttribute('data-color'),'cognac');
  await p.getByRole('button',{name:'Ink',exact:true}).click();await p.getByRole('switch',{name:'Closed tote'}).click();await ready(p);
  await p.getByRole('button',{name:'Compare colors'}).click();await ready(p);assert.equal(await p.locator('canvas').count(),2);assert.equal(await p.locator('.color-bar').count(),0);
  await save(p,`delivery/qa/mobile-compare-${engine}-${width}x${height}.png`);await p.getByRole('button',{name:'Exit comparison'}).click();await p.waitForTimeout(250);assert.equal(await p.locator('canvas').count(),1);
  report.tests.push({engine,width,height,result:'PASS',checks:['full canvas','no overflow','toolbar clearance','More/Escape','camera menu/interior/reset','color/open/closed','comparison']});fs.writeFileSync('delivery/qa/mobile-layout-qa.json',JSON.stringify(report,null,2)+'\n');console.log('PASS layout',engine,width,height);await p.close();
 }
 await browser.close();
}
assert.equal(report.errors.length,0,JSON.stringify(report.errors));console.log('ALL MOBILE LAYOUT REGRESSIONS PASS');
})().catch(e=>{report.failure=e.stack;fs.writeFileSync('delivery/qa/mobile-layout-qa.json',JSON.stringify(report,null,2)+'\n');console.error(e);process.exit(1)});
