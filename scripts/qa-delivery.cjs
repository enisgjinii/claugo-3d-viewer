const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createRequire} = require('node:module');
const requireRuntime = createRequire(path.join(process.env.CLAUGO_QA_RUNTIME || process.cwd(), 'package.json'));
const {chromium, webkit} = requireRuntime('playwright');
const base = process.env.CLAUGO_QA_URL || 'http://127.0.0.1:4173';
const sizes = process.env.CLAUGO_QA_SIZES ? process.env.CLAUGO_QA_SIZES.split(',').map(s=>s.split('x').map(Number)) : [[1440,900],[1280,800],[1024,768],[768,1024],[430,932],[390,844],[375,667]];
const report = process.env.CLAUGO_QA_RESUME ? JSON.parse(fs.readFileSync('delivery/qa/browser-qa.json','utf8')) : {base, engines:[], tests:[], limitations:['Google Chrome is not installed; Chromium (Chrome engine) and Playwright WebKit are tested.', 'Mobile touch is emulated; physical iPhone/Android GPU and gesture behavior require device acceptance.'], errors:[], warnings:[]};
if(report.failure){report.testHarnessCorrections=[...(report.testHarnessCorrections||[]),'Mobile WebKit wheel uses a zoom event; 100dvh can round by 0.016 CSS px, so full-viewport bounds allow <1 CSS px. Completed cases retained; failed/remaining cases rerun.'];delete report.failure;}
fs.mkdirSync('delivery/screenshots',{recursive:true});
async function ready(page) {
  await page.waitForSelector('.stage[data-opening="false"]',{timeout:60000});
  await page.waitForSelector('.loader.is-done',{timeout:60000});
  await page.waitForTimeout(1800);
}
async function chooseView(page,label) {
  await page.getByRole('button',{name:/Camera views:/}).click();
  await page.getByRole('button',{name:label,exact:true}).click();
  await page.waitForSelector('.loader.is-done');
  await page.waitForTimeout(1600);
}
async function screenshot(page,name) {await page.screenshot({path:'delivery/screenshots/'+name});}
(async()=>{
  for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]) {
    if(process.env.CLAUGO_QA_ENGINES&&!process.env.CLAUGO_QA_ENGINES.split(',').includes(engine))continue;
    const browser=await type.launch({headless:true});
    if(!report.engines.some(e=>e.engine===engine))report.engines.push({engine,version:browser.version()});
    for(const [width,height] of sizes) {
      const context=await browser.newContext({viewport:{width,height},hasTouch:width<=430,isMobile:width<=430,deviceScaleFactor:1});
      await context.addInitScript(()=>{
        window.__qaDraws=0;
        for(const type of [window.WebGLRenderingContext,window.WebGL2RenderingContext]) if(type) for(const method of ['drawElements','drawArrays']) {
          const original=type.prototype[method];type.prototype[method]=function(...args){window.__qaDraws++;return original.apply(this,args);};
        }
      });
      const page=await context.newPage();
      page.on('pageerror',e=>report.errors.push({engine,width,error:e.message}));
      page.on('console',m=>{if(m.type()==='error')report.errors.push({engine,width,error:m.text()});if(m.type()==='warning')report.warnings.push({engine,width,warning:m.text()});});
      page.on('response',r=>{if(r.status()>=400)report.errors.push({engine,width,error:`HTTP ${r.status()} ${r.url()}`});});
      await page.goto(base+'/?color=ink&view=open');await ready(page);
      const bounds=await page.evaluate(()=>({viewport:[innerWidth,innerHeight],host:document.querySelector('.canvas-host').getBoundingClientRect().toJSON(),overflow:document.documentElement.scrollWidth>innerWidth,canvases:document.querySelectorAll('canvas').length}));
      assert.equal(bounds.overflow,false);assert.equal(bounds.canvases,1);assert(Math.abs(bounds.host.width-bounds.viewport[0])<1);assert(Math.abs(bounds.host.height-bounds.viewport[1])<1);
      const draws=await page.evaluate(()=>window.__qaDraws);await page.waitForTimeout(400);const idleDraws=await page.evaluate(()=>window.__qaDraws)-draws;
      assert(idleDraws<5,`Idle rendering did not settle: ${engine} ${width} ${idleDraws}`);
      if(engine==='chromium'&&width===1440){await screenshot(page,'01-desktop-open-ink.png');await page.screenshot({path:'delivery/qa/optimized-open.png'});}
      if(engine==='chromium'&&width===390)await screenshot(page,'05-mobile-open.png');
      await chooseView(page,'Interior');
      if(engine==='chromium'&&width===1440)await screenshot(page,'02-desktop-interior.png');
      await chooseView(page,'Front');await chooseView(page,'Side');await chooseView(page,'Detail');
      await page.getByRole('button',{name:'Reset camera',exact:true}).click();await page.waitForTimeout(1400);
      const canvas=page.locator('canvas').first();const box=await canvas.boundingBox();
      await page.mouse.move(box.x+box.width*.45,box.y+box.height*.45);await page.mouse.down();await page.mouse.move(box.x+box.width*.58,box.y+box.height*.52,{steps:12});await page.mouse.up();
      if(width>430) await page.mouse.wheel(0,-100);
      else await canvas.evaluate((target)=>target.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true})));
      await page.waitForTimeout(500);
      if(width<=430){await page.touchscreen.tap(box.x+box.width*.5,box.y+box.height*.4);}
      let pinch='not tested';
      if(engine==='webkit'&&width<=430) pinch='WebKit multi-touch automation unavailable; touch tap and zoom event checked, physical pinch pending';
      if(engine==='chromium'&&width===390){const session=await context.newCDPSession(page);await session.send('Input.synthesizePinchGesture',{x:Math.round(width/2),y:Math.round(height/2),scaleFactor:1.2,gestureSourceType:'touch'});pinch='CDP touch pinch executed';}
      await page.getByRole('button',{name:'Reset camera',exact:true}).click();await page.waitForTimeout(1300);
      await page.getByRole('button',{name:'Cognac',exact:true}).click();await page.waitForTimeout(1700);
      if(engine==='chromium'&&width===1440)await screenshot(page,'03-desktop-cognac.png');
      await page.getByRole('button',{name:'Ink',exact:true}).click();await page.waitForTimeout(1700);
      await page.getByRole('switch',{name:'Closed tote'}).click();await ready(page);
      if(engine==='chromium'&&width===1440){await screenshot(page,'04-desktop-closed.png');await page.screenshot({path:'delivery/qa/optimized-closed.png'});}
      await page.getByRole('switch',{name:'Closed tote'}).click();await ready(page);
      await page.getByRole('button',{name:'Compare colors'}).click();await ready(page);
      assert.equal(await page.locator('canvas').count(),2);assert.equal(await page.locator('.color-bar,.compare-colors').count(),0);
      const right=await page.locator('canvas').nth(1).boundingBox();await page.mouse.move(right.x+right.width*.45,right.y+right.height*.45);await page.mouse.down();await page.mouse.move(right.x+right.width*.55,right.y+right.height*.50,{steps:8});await page.mouse.up();await page.waitForTimeout(700);
      await page.getByRole('button',{name:'Reset camera',exact:true}).click();await page.waitForTimeout(1300);
      if(engine==='chromium'&&width===1440)await screenshot(page,'06-color-comparison.png');
      await page.getByRole('button',{name:'Exit comparison'}).click();await page.waitForTimeout(1300);assert.equal(await page.locator('canvas').count(),1);assert.equal(await page.locator('.color-bar').count(),1);
      let fullscreen='unsupported';
      const full=page.getByRole('button',{name:'Enter fullscreen',exact:true});if(await full.count()){await full.click();await page.waitForTimeout(300);fullscreen=await page.evaluate(()=>!!document.fullscreenElement)?'entered':'request unavailable';if(fullscreen==='entered')await page.getByRole('button',{name:'Exit fullscreen',exact:true}).click();}
      await page.getByRole('button',{name:/Camera views:/}).focus();await page.keyboard.press('Tab');const focused=await page.evaluate(()=>document.activeElement?.tagName);assert.equal(focused,'BUTTON');
      await page.screenshot({path:`delivery/qa/${engine}-${width}x${height}.png`});
      report.tests.push({engine,width,height,result:'PASS',idleDraws,pinch,fullscreen,focus:focused});fs.writeFileSync('delivery/qa/browser-qa.json',JSON.stringify(report,null,2));console.log('PASS',engine,width,height,'idleDraws',idleDraws,pinch);
      await context.close();
    }
    const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const page=await reduced.newPage();await page.goto(base+'/?color=cognac&view=closed');await ready(page);assert.equal(await page.locator('.stage').getAttribute('data-color'),'cognac');assert.equal(await page.locator('.stage').getAttribute('data-view'),'closed');await page.getByRole('button',{name:'More viewer controls'}).click();assert(await page.getByRole('button',{name:'Rotate automatically'}).isDisabled());await page.goto(base+'/?color=javascript%3Aalert(1)&view=unknown&model=https%3A%2F%2Fevil.example');await ready(page);assert.equal(await page.locator('.stage').getAttribute('data-color'),'ink');assert.equal(await page.locator('.stage').getAttribute('data-view'),'open');report.tests.push({engine,test:'reduced motion and query allowlist',result:'PASS'});await reduced.close();await browser.close();
  }
  fs.writeFileSync('delivery/qa/browser-qa.json',JSON.stringify(report,null,2));if(report.errors.length)throw new Error(JSON.stringify(report.errors));console.log('ALL DELIVERY BROWSER CHECKS PASS');
})().catch(e=>{report.failure=e.stack;fs.writeFileSync('delivery/qa/browser-qa.json',JSON.stringify(report,null,2));console.error(e);process.exit(1)});
