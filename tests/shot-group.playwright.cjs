const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=55;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      opt.slot=opt.volume=0;
      window.roundOfSteel=(mode=true)=>{
        start(mode);paused=false;now=2;$('menu').hidden=$('board').hidden=true;
      };
      window.takeShot=(i,x,y)=>{
        now+=1;setPlate(i);posePlates();
        const {p,normal:n}=drill.plates[i];
        let aim=p.clone().addScaledVector(V(n.z,0,-n.x),x*plateRadius);
        aim.y-=y*plateRadius;ads=1;drift=kick=sway=0;
        me.yaw=angle(me.p,aim);me.pitch=Math.atan2(aim.y-eye(me).y,dist(me.p,aim));
        fire(me);
        let shot=drill.group.at(-1);
        if(Math.abs(x-shot.x)>1e-6||Math.abs(y-shot.y)>1e-6)throw Error('projection '+i)
      };
      roundOfSteel('swing');
      takeShot(1,0,0);takeShot(6,.26,-.41);
      takeShot(2,-1.25,.1);takeShot(2,-2.1,.03);takeShot(2,-1.38,-.04);
      for(let j=0;j<8;j++){now+=.12;posePlates()}
      if(drill.shots!==5||drill.group.length!==5||drill.hits!==2)throw Error('wrong sample');
      now=ends;tick()
    });
    const count=page.locator('#aimCount'),filter=page.locator('#aimRange');
    assert.equal(await count.innerText(),'2 / 5 on plate');
    assert.match(await page.locator('.practiceTip').innerText(),/3 misses started left/);
    assert.equal(await page.locator('#aimPlot circle').count(),4);
    assert.equal(await page.locator('#aimPlot path').count(),1);
    assert.ok(await page.locator('.drillActions button:last-child').evaluate(b=>b===document.activeElement));
    for(let [range,text] of [['8 m','1 / 1'],['20–24 m','1 / 1'],['33 m','0 / 3'],['All ranges','2 / 5']]){
      await filter.focus();await page.keyboard.press('Enter');
      assert.equal(await filter.textContent(),range);
      assert.equal(await count.textContent(),text+' on plate');
    }
    for(const [width,height] of [[1280,720],[960,540],[800,450],[640,360],[600,360],[480,800]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.locator('#board').evaluate(b=>b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight&&
        [...b.querySelectorAll('td,th,button,.aimReview')].every(e=>e.scrollWidth<=e.clientWidth)),width+' report overflow');
    }
    for(const [width,height] of [[568,320],[480,360],[540,320],[600,360]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{
        roundOfSteel();takeShot(1,0,0);takeShot(6,.6,-.2);takeShot(2,1.1,.4);
        now=ends;tick()
      });
      assert.ok(await page.locator('#board').evaluate(b=>{
        const btn=b.querySelector('.drillActions button:last-child');
        const r=btn.getBoundingClientRect(),box=b.getBoundingClientRect();
        return document.activeElement===btn&&r.bottom<=Math.min(innerHeight,box.bottom)+1&&r.top>=Math.max(0,box.top)-1&&b.scrollWidth<=b.clientWidth
      }),width+' retry hidden')
    }
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(()=>!finished&&!drill.group.length&&drill.range===0));
    await page.evaluate(()=>{
      opt.slot=4;roundOfSteel();takeShot(3,0,0);
      if(drill.group.length!==1)throw Error('recorded a shot per pellet');
      now=ends;tick()
    });
    assert.ok(await filter.isDisabled());
    await page.evaluate(()=>{
      opt.slot=0;roundOfSteel();me.yaw=pi;fire(me);now=ends;tick();
    });
    assert.equal(await count.innerText(),'Facing away');
    assert.equal(await page.locator('#aimPlot > *').count(),0);
    await page.evaluate(()=>{roundOfSteel('run');fire(me);now=ends;tick()});
    assert.equal(await page.locator('.aimReview').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Aim plot, offset and swinging plates, misses, filters, keyboard, pellets, retry and ten layouts passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
