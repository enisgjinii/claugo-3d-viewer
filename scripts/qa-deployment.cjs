const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');const {createRequire}=require('node:module');
const {chromium,webkit}=createRequire(path.join(process.env.CLAUGO_QA_RUNTIME||process.cwd(),'package.json'))('playwright');
const urls=(process.env.CLAUGO_DEPLOYMENT_URLS||'https://claugo-3d-viewer.vercel.app/,https://claugo-3d-viewer-7juk.vercel.app/').split(',');
const report={tests:[],errors:[],limitation:'Iframe harness validates the section embed behavior; it is not live Shopify theme installation.'};
async function ready(p){await p.waitForSelector('.stage[data-opening="false"]',{timeout:120000});await p.waitForSelector('.loader.is-done',{timeout:120000});await p.waitForTimeout(1700);}
(async()=>{
 for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await type.launch({headless:true});
  for(const url of urls){
   const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});const models=[];
   p.on('pageerror',e=>report.errors.push({engine,url,error:e.message}));p.on('console',m=>{if(m.type()==='error')report.errors.push({engine,url,error:m.text()})});
   p.on('response',r=>{if(r.status()>=400)report.errors.push({engine,url,error:`HTTP ${r.status()} ${r.url()}`});if(/\.glb($|\?)/.test(r.url()))models.push({url:r.url(),status:r.status()});});
   const response=await p.goto(url+'?color=cognac&view=closed');assert.equal(response.status(),200);await ready(p);
   assert.equal(await p.locator('.stage').getAttribute('data-color'),'cognac');assert.equal(await p.locator('.stage').getAttribute('data-view'),'closed');assert.equal(await p.locator('canvas').count(),1);
   assert(models.some(m=>m.url.includes('/optimized/Qanta_Claugo.glb')&&m.status===200));assert(!models.some(m=>m.url.includes('/original/')));
   await p.getByRole('switch',{name:'Closed tote'}).click();await ready(p);await p.getByRole('button',{name:'Ink',exact:true}).click();await p.getByRole('button',{name:'Compare colors'}).click();await ready(p);assert.equal(await p.locator('canvas').count(),2);await p.getByRole('button',{name:'Exit comparison'}).click();assert.equal(await p.locator('canvas').count(),1);
   report.tests.push({engine,url,status:200,query:'cognac/closed',models,result:'PASS'});await p.close();
  }
  if(engine==='chromium'){
   // Render the actual scoped section CSS with concrete Theme Editor settings.
   const section=fs.readFileSync('shopify/sections/claugo-3d-viewer.liquid','utf8');
   const css=section.match(/{% style %}([\s\S]*?){% endstyle %}/)[1].replaceAll('{{ section.id }}','qa').replaceAll('{{ section.settings.desktop_height }}','760').replaceAll('{{ section.settings.mobile_height }}','660');
   for(const [width,height] of [[1440,900],[390,844]]){
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>report.errors.push({engine,error:e.message}));
    await p.setContent(`<style>body{margin:0}${css}</style><form><input name="quantity" value="2"></form><div id="ClaugoViewer-qa"><iframe src="${urls[0]}?color=ink&view=open" title="Interactive CLAUGO tote" width="100%" height="760" allow="fullscreen" allowfullscreen style="border:0"></iframe></div>`);
    const frame=p.frameLocator('iframe');await frame.locator('.stage[data-opening="false"]').waitFor({timeout:120000});await frame.locator('.loader.is-done').waitFor({timeout:120000});
    const bounds=await p.locator('iframe').boundingBox();assert(Math.abs(bounds.width-width)<1);assert.equal(bounds.height,width<750?660:760);
    assert.equal(await p.locator('input[name="quantity"]').inputValue(),'2');assert.equal(await frame.locator('canvas').count(),1);
    report.tests.push({test:'scoped Shopify section CSS + hosted iframe harness',width,height,frameHeight:bounds.height,result:'PASS'});await p.close();
   }
  }
  await browser.close();
 }
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));fs.writeFileSync(process.env.CLAUGO_QA_REPORT||'/tmp/claugo-deployment-browser.json',JSON.stringify(report,null,2)+'\n');console.log('PASS both production URLs in Chromium/WebKit and desktop/mobile embed harness');
})().catch(e=>{report.failure=e.stack;fs.writeFileSync(process.env.CLAUGO_QA_REPORT||'/tmp/claugo-deployment-browser.json',JSON.stringify(report,null,2)+'\n');console.error(e);process.exit(1)});
