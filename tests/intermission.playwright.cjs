const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
      HTMLCanvasElement.prototype.requestPointerLock=undefined;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:1,allies:0,enemies:1,hc:true});
      first=false;enterMatch();dt=1/60;
      window.breakText=()=>{
        const draw=ctx.fillText,rows=[];
        ctx.fillText=function(s,x,y,max){
          rows.push(String(s));
          draw.call(ctx,s,x,y,max);
        };
        try{hudDraw()}finally{ctx.fillText=draw}
        return rows.join('|')
      };
      window.advancePhase=()=>{
        const old=phase;
        for(let i=0;i<1000&&phase===old;i++)tick();
        if(phase===old)throw Error('Phase stuck at '+old);
      };
      window.originPoint=me.p.clone();
    });
    const press=k=>page.keyboard.press(k);
    const text=()=>page.evaluate(()=>breakText());
    assert.match(await text(),/STARTS IN 15.*VANGUARD/);
    await page.evaluate(()=>{me.pitch=.7});
    await press('Home');
    assert.equal(await page.evaluate(()=>me.pitch),0);
    await press('BracketLeft');
    assert.match(await text(),/CUSTOM 05/);
    await press('BracketRight');
    await page.keyboard.down('Tab');
    await page.evaluate(()=>hudDraw());
    assert.ok(await page.locator('#board').isVisible());
    await press('BracketRight');
    await page.keyboard.up('Tab');
    assert.equal(await page.evaluate(()=>opt.slot),0);
    await press('Escape');
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    await page.getByLabel('Active class').selectOption('5');
    await page.getByRole('combobox',{name:'Primary'}).selectOption('3');
    await page.getByRole('combobox',{name:'Attachment'}).selectOption('3');
    await page.getByRole('button',{name:'Equip class'}).click();
    await page.getByRole('button',{name:'Resume'}).click();
    assert.deepEqual(await page.evaluate(()=>[
      opt.slot,me.weapon,me.ammo[3],me.reserve[3],me.lethal,me.p.equals(originPoint),phase
    ]),[5,3,8,24,2,true,'warm']);
    await page.evaluate(()=>advancePhase());
    await press('BracketRight');
    await page.mouse.move(780,200);
    await page.mouse.move(959,200);
    await page.evaluate(()=>{
      if(!edgeX)throw Error('Expected a free cursor at the turning edge');
      damage(units[1],me,200,'Test');tick();
    });
    const yaw=await page.evaluate(()=>me.yaw);
    await page.mouse.move(0,200);
    await page.mouse.move(1,200);
    await page.evaluate(()=>{for(let i=0;i<60;i++)tick()});
    assert.equal(await page.evaluate(()=>me.yaw),yaw);
    assert.equal(await page.evaluate(()=>opt.slot),5);
    assert.match(await text(),/ROUND WON.*1\|KILLS.*100\|YOUR SCORE.*ROUND 2 SETUP/);
    const wait=await page.evaluate(()=>{
      const from=ends-C.result;advancePhase();
      const heading=me.yaw;advancePhase();
      if(me.yaw!==heading)throw Error('Free cursor turned the next spawn');
      return now-from
    });
    assert.ok(wait>=10-1e-6&&wait<10.04);
    // A last-player death can have a replay. Skip to a recap of this round only.
    await page.evaluate(()=>{
      const a=units[1];me.p.set(0,0,6);me.hp=1;
      Object.assign(a,{target:me,weapon:0,ammo:{0:10},ready:0,yaw:pi,pitch:-.1});
      a.p.set(0,0,3);historyFrames.push(recordFrame());now+=.05;fire(a);tick();
    });
    assert.match(await text(),/KILLCAM/);
    await press('Space');
    assert.match(await text(),/ROUND LOST.*0\|KILLS.*0\|YOUR SCORE.*SWITCHING SIDES/);
    await page.setViewportSize({width:360,height:300});
    assert.deepEqual(await page.evaluate(()=>{
      resize();advancePhase();
      return [round,score,side(0),Math.sign(me.p.z),me.score];
    }),[3,[1,1],-1,-1,100]);
    assert.match(await text(),/STARTS IN 5.*SIDES SWITCHED.*CUSTOM 01/);
    await page.evaluate(()=>{advancePhase();now=ends;tick()});
    assert.match(await text(),/DRAW.*TIME EXPIRED/);
    await page.evaluate(()=>{score[0]=5;advancePhase()});
    assert.match(await text(),/MATCH POINT/);
    await page.evaluate(()=>{advancePhase();damage(units[1],me,200,'Test');tick()});
    assert.match(await text(),/FINAL.*MATCH WON.*MATCH REPORT/);
    await page.evaluate(()=>advancePhase());
    assert.match(await page.locator('#board').textContent(),/Blue victory/);
    await page.evaluate(()=>rematch());
    assert.deepEqual(await page.evaluate(()=>[round,score,me.score,phase]),[1,[0,0],0,'warm']);
    assert.deepEqual(errors,[]);
    console.log('Cyber setup, equipment, replay, per-round score, side swap, draw, final and rematch passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
