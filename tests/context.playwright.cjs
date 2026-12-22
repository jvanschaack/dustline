const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:0,allies:0,enemies:1,scale:50});
      resize();requestCapture=()=>{};audioOn=()=>{};
      enterMatch();now=6;loop(last);
      keys.KeyW=mouse[0]=true;
    });
    const lose=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
      const time=now;
      window.loss=renderer.getContext().getExtension('WEBGL_lose_context');
      world.addEventListener('webglcontextlost',()=>resolve(),{once:true});
      loss.loseContext();
      // A queued frame may run before the browser dispatches webglcontextlost.
      loop(last+34);
      if(now!==time)reject(Error('Input slipped through before loss notification'));
    }));
    const restore=()=>page.evaluate(()=>new Promise(resolve=>{
      world.addEventListener('webglcontextrestored',()=>resolve(),{once:true});
      loss.restoreContext();
    }));
    await lose();
    await page.setViewportSize({width:640,height:360});
    await page.evaluate(()=>{
      if($('recovery').getBoundingClientRect().bottom>$('nav').getBoundingClientRect().top)
        throw Error('Notice covered navigation');
      const t=now,ammo=me.ammo[me.weapon];
      for(let i=0;i<60;i++)loop(last+17);
      if(!paused||now!==t||ammo!==me.ammo[me.weapon])throw Error('Match advanced without graphics');
      if(keys.KeyW||mouse[0]||$('menu').hidden||$('recovery').hidden)throw Error('Input or notice');
      enterMatch();if(!paused)throw Error('Resumed too early');
    });
    await restore();
    await page.evaluate(()=>{
      loop(last+17);
      if(!paused||!$('recovery').hidden||renderer.shadowMap.needsUpdate)throw Error('Restore redraw');
      enterMatch();loop(last+17);
      if(paused||now<=6||me.shot>0||renderer.getContext().getError())throw Error('Resume failed');
      quit();enterMatch(true);scoreTrigger(150);drill.retryAt=now+.3;
    });
    await lose();
    assert.ok(await page.evaluate(()=>paused&&!drill.retryAt&&me.score===150));
    await restore();
    await page.evaluate(()=>{enterMatch();loop(last+17);finishDrill()});
    await lose();
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(()=>finished&&playing&&!$('board').hidden&&me.score===150));
    await restore();
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(()=>!finished&&!paused&&drill&&me.score===0));
    assert.deepEqual(errors,[]);
    console.log('Graphics loss, held inputs, resume, drill retry and results passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
