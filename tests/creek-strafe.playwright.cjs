const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:/Creek run/}).click();
    const board=page.locator('#board');
    await page.evaluate(()=>{
      window.enterRing=()=>{me.p.copy(drill.ring.position);me.yaw=1.1};
      window.stepSide=s=>me.travel.copy(dir(me.yaw+pi/2)).multiplyScalar(s);
      for(let i=0;i<4;i++){
        enterRing();stepSide(2);scoreTrigger(150);scoreTrigger(100)
      }
    });
    assert.doesNotMatch(await board.innerText(),/Strafe hits/i);
    await page.keyboard.press('t');
    const result=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const motion=(k,n=9)=>{
        dt=1/60;keys[k]=true;
        for(let i=0;i<n;i++)tick();
        keys[k]=false;
      };
      check(drill.pace&&!drill.strafes,'first retry');
      enterRing();motion('KeyA');scoreTrigger(150);
      check(!drill.strafes,'first plate');
      scoreTrigger(0);check(!drill.strafes,'miss');
      scoreTrigger(100);check(drill.strafes===1&&pops[0].s.includes('STRAFE 1/4'),'left');
      scoreTrigger(100);check(drill.outside===1,'outside');
      enterRing();scoreTrigger(150);motion('KeyD');scoreTrigger(100);
      check(drill.strafes===2,'right');
      enterRing();motion('KeyD');scoreTrigger(150);
      motion('KeyW');scoreTrigger(100);
      check(drill.strafes===2,'forward');
      enterRing();scoreTrigger(150);motion('KeyD',1);scoreTrigger(100);
      return [drill.strafes,drill.hits,me.score-drill.bonus,profileData().records]
    });
    assert.deepEqual(result.slice(0,3),[2,8,1000]);
    assert.doesNotMatch(JSON.stringify(result[3]),/strafe/i);
    assert.match(await board.innerText(),/Strafe hits 2\/4/i);
    assert.deepEqual(await board.locator('.strafeHit').allTextContents(),['Road','Truck']);
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(()=>drill.pace&&drill.strafes===0));
    assert.equal(await page.evaluate(()=>{
      dt=1/60;me.stance=2;me.h=C.height[2];mouse[2]=true;ads=1;
      scoreTrigger(150);keys.KeyD=true;
      for(let i=0;i<12;i++)tick();
      scoreTrigger(150);return drill.strafes
    }),1,'prone ADS');
    await page.setViewportSize({width:320,height:300});
    assert.ok(await page.evaluate(()=>{
      resize();
      const rect=ctx.fillRect,print=ctx.fillText;
      let panel,unlimited=false;
      try{
        ctx.fillRect=function(x,y,w,h){
          if(h===30&&w>3)panel={x,y};
          return rect.call(this,x,y,w,h)
        };
        ctx.fillText=function(text,...args){
          if(String(text).includes('∞'))unlimited=true;
          return print.call(this,text,...args)
        };
        ammoPanel(me,320,300,true);
        // The scope meter ends at x=223. The central reload bar ends at y=231.
        return unlimited&&panel.x>223&&panel.y>231
      }finally{ctx.fillRect=rect;ctx.fillText=print}
    }),'small practice ammo');
    assert.deepEqual(errors,[]);
    console.log('Creek retry movement, second plates, misses, score, report and reset passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
