const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:0,sens:1,allies:0,enemies:1});
      start();paused=false;phase='live';$('menu').hidden=true;
      now=6;dt=1/60;me.yaw=me.pitch=ads=0;resetKeys()
    });
    const orientation=()=>page.evaluate(()=>[me.yaw,me.pitch]);
    const dwell=()=>page.evaluate(()=>{for(let i=0;i<60;i++)freeLook()});
    const neutral=async()=>assert.ok((await orientation()).every(x=>Math.abs(x)<1e-6));
    for(const [edge,inward] of [[1,1],[1279,-1]]){
      await page.mouse.move(edge,360);await page.keyboard.press('Home');
      await page.mouse.move(edge,360);await page.mouse.move(edge,330,{steps:4});
      const initial=await orientation();
      assert.ok(Math.abs(initial[1]-.06)<1e-6);
      await dwell();assert.deepEqual(await orientation(),initial,'vertical aim started a spin');
      await page.mouse.move(edge+inward*10,330);
      const returning=await orientation();
      await dwell();assert.deepEqual(await orientation(),returning,'inward motion started a spin');
      await page.mouse.move(edge,330);await page.mouse.move(edge,340);
      const pushed=await orientation();await dwell();
      assert.ok(((await orientation())[0]-pushed[0])*inward< -3,'outward push did not sustain turning');
      await page.mouse.move(edge+inward*4,340);
      await page.waitForTimeout(150);
      await page.mouse.move(edge+inward*4,360);
      const stopped=await orientation();await dwell();
      assert.deepEqual(await orientation(),stopped,'vertical aim restarted a cancelled turn');
      await page.evaluate(()=>{me.yaw=me.pitch=0;resetCursor()});
    }
    for(const edge of [2,718]){
      await page.mouse.move(640,360);
      await page.mouse.move(640,edge,{steps:16});
      const before=await orientation();
      assert.ok(Math.abs(before[1]-(360-edge)*.002)<1e-6);
      await dwell();assert.deepEqual(await orientation(),before);
      await page.mouse.move(640,360,{steps:18});await neutral();
    }
    await page.mouse.move(640,130);await page.mouse.down();
    const before=await orientation();
    await page.mouse.move(640,-30);await page.mouse.move(640,-90);await page.mouse.up();
    await dwell();await page.mouse.move(640,360);
    assert.deepEqual(await orientation(),before);
    await page.keyboard.press('Home');await neutral();
    await page.keyboard.down('Tab');await page.evaluate(()=>loop(last));
    await page.mouse.move(640,10);await page.mouse.move(640,710);
    await page.keyboard.up('Tab');await page.mouse.move(300,300);await neutral();
    await page.setViewportSize({width:800,height:480});
    await page.waitForFunction(()=>hud.width===800,null,{polling:20});
    await page.mouse.move(410,2);await neutral();
    await page.mouse.move(798,2);await dwell();
    assert.ok((await orientation())[0]>4,'horizontal edge turning lost');
    await page.mouse.move(400,240);await page.keyboard.press('Home');
    const heading=(await orientation())[0];
    await page.keyboard.down('x');await page.mouse.move(680,100);await dwell();
    await page.keyboard.up('x');await page.mouse.move(400,240);
    assert.deepEqual(await orientation(),[heading,0]);
    for(const [height,sens] of [[720,3],[1080,2],[2160,1],[2160,3]]){
      await page.setViewportSize({width:800,height});
      await page.waitForFunction(h=>hud.height===h,height,{polling:20});
      await page.evaluate(s=>{opt.sens=s;me.pitch=me.yaw=0;resetCursor()},sens);
      await page.mouse.move(400,height/2);
      for(const edge of [0,height-1]){
        await page.mouse.move(400,edge,{steps:12});
        const peak=(await orientation())[1];
        assert.ok(Math.abs(peak)>1.48&&Math.abs(peak)<=1.51);
        await page.mouse.move(400,edge+(edge<10?5:-5));
        assert.ok(Math.abs((await orientation())[1])<Math.abs(peak),'edge reversal stalled');
        await page.mouse.move(400,height/2,{steps:7});
        await neutral();
      }
    }
    await page.evaluate(()=>{
      for(const zoom of [0,.5,1])for(const pitch of [-.9,0,.8]){
        ads=zoom;me.pitch=pitch;me.yaw=0;resetCursor();
        freeCursor(400,375);freeCursor(410,392);
        const k=.006*(1-.33*zoom);
        if(Math.abs(me.pitch-pitch+17*k)>1e-6||Math.abs(me.yaw-10*k)>1e-6)throw Error('fine movement');
        freeCursor(400,1);freeCursor(400,2159);freeCursor(400,375);
        if(Math.abs(me.pitch-pitch)>1e-6)throw Error('off-center return');
      }
      ads=0;
      function edgeGain(zoom){
        resetCursor();me.pitch=0;ads=zoom;
        freeCursor(400,1080);freeCursor(400,90);
        const before=me.pitch;
        freeCursor(400,80);return me.pitch-before;
      }
      if(Math.abs(edgeGain(1)/edgeGain(0)-.67)>1e-6)throw Error('aim gain near edge');
      for(const sign of [-1,1]){
        resetCursor();me.pitch=sign*1.51;
        const y=sign>0?10:innerHeight-10;
        freeCursor(400,innerHeight-y);freeCursor(400,y);
        freeCursor(400,y+sign*20);
        if(Math.abs(me.pitch-sign*1.39)>1e-6)throw Error('dead zone after reentry');
        freeCursor(400,innerHeight-y);
        if(me.pitch*sign<0||Math.abs(me.pitch)>.1)throw Error('opposite stop on pullback');
        for(const margin of [Number.EPSILON,.003]){
          resetCursor();me.pitch=sign*(1.51-margin);
          freeCursor(400,innerHeight-y);freeCursor(400,y);freeCursor(400,y+sign*20);
          if(Math.abs(me.pitch-sign*1.39)>1e-6)throw Error('subpixel movement at limit');
        }
      }
      // Replay both signs at each sensitivity without relying on host pointer-lock permissions.
      for(const sens of [.2,1,3])for(const side of [-1,1]){
        opt.sens=sens;resetCursor();me.pitch=me.yaw=0;
        lockedLook(4,-3,1);lockedLook(2,side*1080,2);lockedLook(0,2,3);
        if(Math.abs(me.pitch-.002*sens)>1e-6||Math.abs(me.yaw-.012*sens)>1e-6)
          throw Error('spike affected aim or swallowed orthogonal motion');
        lockedLook(-1920,side*900,90);
        if(Math.abs(me.pitch-.002*sens)>1e-6||Math.abs(me.yaw-.012*sens)>1e-6)
          throw Error('screen-sized displacement');
      }
      opt.sens=1;me.yaw=me.pitch=0;resetCursor();
      for(let i=0;i<12;i++)lockedLook(140,12,100+i*4);
      if(Math.abs(me.yaw-3.36)>1e-6||Math.abs(me.pitch+.288)>1e-6)throw Error('fast sustained turn');
      resetCursor();lockedLook(0,-900,200);
      if(Math.abs(me.pitch+.288)>1e-6)throw Error('lock transition');
    });
    // Re-enter with a steep pitch after a map, scoreboard, free cursor move or window exit.
    for(const [height,sens,up] of [[720,3,134],[720,1,68],[1080,1,134]]){
      await page.setViewportSize({width:1280,height});
      await page.waitForFunction(h=>hud.height===h,height,{polling:20});
      for(const sign of [1,-1])for(const key of ['x','m','Tab','exit']){
        const y=v=>sign>0?v:height-1-v;
        await page.evaluate(s=>{opt.sens=s;me.pitch=me.yaw=ads=0;resetKeys()},sens);
        await page.mouse.move(640,y(height-20));
        await page.mouse.move(640,y(up));
        if(key==='exit'){
          await page.mouse.move(-9,y(up));await page.mouse.move(640,y(height-40));
        }else{
          await page.keyboard.down(key);await page.mouse.move(640,y(height-40));
          await page.evaluate(()=>freeLook());await page.keyboard.up(key)
        }
        await page.mouse.move(640,y(height-41));
        const [heading,pitch]=await orientation();
        assert.ok(pitch*sign>1.21&&pitch*sign<1.5,'steep setup '+key);
        for(const edge of [2,0]){
          await page.mouse.move(640,y(edge),{steps:3});
          assert.ok((await orientation())[1]*sign>pitch*sign,'stalled '+key);
          await page.mouse.move(640,y(height-41),{steps:3});
          const [yaw,end]=await orientation();
          assert.ok(yaw===heading&&Math.abs(end-pitch)<1e-6,[height,sens,key,sign,pitch,end].join(' '));
        }
      }
    }
    await page.evaluate(()=>{
      opt.sens=3;me.weapon=3;
      for(const sign of [1,-1]){
        const y=v=>sign>0?v:innerHeight-1-v;
        resetKeys();me.pitch=me.yaw=ads=0;
        freeCursor(640,540);freeCursor(640,y(2));
        ads=1;freeCursor(640,y(1077));ads=0;
        const start=me.pitch;
        if(start*sign<.6)throw Error('lost scope gain');
        freeCursor(640,y(134));freeCursor(640,y(1077));
        if(Math.abs(me.pitch-start)>1e-6)throw Error('return after scope');
        me.pitch=sign*1.35;
        freeCursor(640,y(0));freeCursor(640,y(1077));
        if(Math.abs(me.pitch-sign*1.35)>1e-6)throw Error('return after keyboard aim');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Mouse edge dwell, full return, drag, resize, Tab, level view, locked jumps and fast turns passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
