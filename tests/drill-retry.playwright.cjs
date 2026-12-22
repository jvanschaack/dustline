const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
      window.requests=0;
      HTMLCanvasElement.prototype.requestPointerLock=()=>{window.requests++};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:1,hc:true,volume:0,slot:5,drillBest:100,swingBest:50});
      opt.kits[5].a=3;save();
      window.saved=localStorage.getItem('dustline2');
      window.advance=n=>{dt=1/60;for(let i=0;i<n&&!paused;i++)tick()};
      window.centerHit=()=>{
        const p=drill.plates[drill.active].p;
        ads=1;me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-eye(me).y,dist(me.p,p));
        fire(me);
        if(me.score!==150)throw Error('Missed setup shot');
      };
    });
    const step=n=>page.evaluate(n=>advance(n),n);
    const down=()=>page.keyboard.down('t'),up=()=>page.keyboard.up('t');
    const press=k=>page.keyboard.press(k);
    const board=page.locator('#board');
    await page.click('#range');
    // A press before shot one must never become a retry. Neither taps nor repeat events restart.
    await down();await page.evaluate(()=>centerHit());await down();await step(61);await up();
    await press('t');await step(60);
    await down();await step(41);await up();await step(20);
    assert.deepEqual(await page.evaluate(()=>[drill.shots,me.score,finished]),[1,150,false]);
    await down();await step(20);await press('Escape');
    await page.getByRole('button',{name:'Resume'}).click();
    await down();await step(60);await up();
    assert.deepEqual(await page.evaluate(()=>[me.score,drill.shots,!!drill.retryAt]),[150,1,false]);
    await down();await step(20);await page.evaluate(()=>dispatchEvent(new Event('blur')));
    await up();await page.getByRole('button',{name:'Resume'}).click();
    await step(61);
    assert.equal(await page.evaluate(()=>me.score),150);

    for(const moving of [false,true]){
      if(moving){await press('m');await page.evaluate(()=>centerHit())}
      await press('r');await down();await step(41);
      const before=await page.evaluate(()=>[!!me.reload,window.requests,drill.shots]);
      assert.ok(before[0]&&before[2]===1);
      // Queue a mouse press on the reset tick. The fresh run must still wait for its first shot.
      await page.mouse.down();
      await page.evaluate(()=>{
        const wheel=(timeStamp,deltaY)=>{
          const e=new WheelEvent('wheel',{deltaY});
          Object.defineProperty(e,'timeStamp',{value:timeStamp});
          dispatchEvent(e)
        };
        const t=Number.isFinite(wheelAt)?wheelAt+200:500;
        wheel(t,8);advance(1);wheel(t+15,5);
        if(me.weapon!==me.kit.w)throw Error('Old wheel gesture switched the new loadout');
      });
      await step(80);
      assert.deepEqual(await page.evaluate(()=>[
        playing,paused,finished,drill.moving,drill.shots,drill.hits,drill.centers,me.score,me.reload,
        me.ammo[me.weapon],drill.plates.length,drill.active,window.requests,
        saved===localStorage.getItem('dustline2'),JSON.stringify(opt)===saved
      ]),[true,false,false,moving,0,0,0,0,0,45,7,3,before[1],true,true]);
      await page.mouse.up();await up();
    }
    // The clock wins a tie with a retry. Holding T into the report must not dismiss it.
    await page.evaluate(()=>{centerHit();now=ends-.7});
    await down();await step(42);await down();
    assert.ok(await board.isVisible());
    assert.deepEqual(await page.evaluate(()=>[opt.drillBest,opt.swingBest]),[100,150]);
    await up();
    await page.setViewportSize({width:320,height:300});
    assert.ok(await board.locator('.drillActions button').evaluateAll(buttons=>
      buttons.length===3&&buttons.every(b=>b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight)));
    await press('t');
    assert.deepEqual(await page.evaluate(()=>[drill.moving,drill.shots,me.score,paused]),[true,0,0,false]);
    await page.evaluate(()=>{scoreTrigger(0);now=ends;tick()});
    await press('Enter');
    assert.deepEqual(await page.evaluate(()=>[drill.moving,drill.shots,me.score,paused]),[true,0,0,false]);
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[opt.mode,opt.hc,opt.slot,opt.kits[5].a,opt.drillBest,opt.swingBest]),[1,true,5,3,100,150]);
    assert.deepEqual(errors,[]);
    console.log('Drill retry hold, cancel, pause, focus, reload, score deadline and both plate sets passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
