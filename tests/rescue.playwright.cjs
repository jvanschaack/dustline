const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:400}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      window.injure=(mode=1,allies=3)=>{
        Object.assign(opt,{mode,hc:true,allies,enemies:1});
        start();paused=false;phase='live';$('menu').hidden=true;now=5;dt=1/60;
        me.p.set(0,0,8);
        units.at(-1).p.set(-42,0,-51);
        if(emp)emp.p.set(0,0,0);
        damage(me,units.at(-1),100,'Frag');
      };
      injure();
      units[2].p.set(1,0,8);interact(units[2]);now+=1;
      units[1].p.set(-1,0,8);interact(units[1]);now+=1;
      const text=label;
      label=(s,...rest)=>{window.labels.push(s);text(s,...rest)};
      window.view=()=>{
        window.labels=[];loop(last);
        return [watch.id,rescuer(me)?.id??null,labels.find(s=>String(s).includes('reviving you'))??null];
      };
    });
    const view=()=>page.evaluate(()=>view());
    assert.deepEqual(await view(),[2,2,'Echo is reviving you']);
    for(const [key,id] of [['ArrowRight',3],['ArrowRight',1],['ArrowLeft',3]]){
      await page.keyboard.press(key);
      assert.deepEqual(await view(),[id,2,'Echo is reviving you']);
    }
    await page.evaluate(()=>{
      damage(units[3],null,200,'Fall');
      units[2].target=units[4];interact(units[2]);
    });
    assert.deepEqual(await view(),[1,1,'Flint is reviving you']);
    await page.evaluate(()=>{units[1].p.z=16;interact(units[1])});
    assert.deepEqual(await view(),[1,null,null]);
    assert.deepEqual(await page.evaluate(()=>{
      units[1].p.z=8;interact(units[1]);now+=C.revive;interact(units[1]);
      return [...view(),me.hp,me.dead,units[1].revives,replay];
    }),[0,null,null,30,0,1,null]);
    assert.deepEqual(await page.evaluate(()=>{
      injure();const ally=units[1];ally.p.set(1,0,8);
      now=me.dead+C.bleed-C.revive+.1;
      const late=interaction(ally);
      now=me.dead+C.bleed-C.revive;interact(ally);
      for(let i=0;i<240;i++){now+=dt;interact(ally)}
      return [late,me.dead,ally.revives];
    }),[null,0,1]);
    assert.deepEqual(await page.evaluate(()=>{
      newRound();phase='live';now=5;me.p.set(0,0,6);keys.KeyF=true;
      let [flint,echo]=units.slice(1,3);
      flint.p.set(1,0,6);echo.p.set(-1.2,0,6);damage(echo,null,200,'Fall');
      now=30;interact(me);now=33.9;damage(flint,null,200,'Fall');interact(me);
      now=34;interact(me);keys.KeyF=false;
      return [echo.dead,flint.down,me.revives];
    }),[0,true,1]);
    assert.ok(await page.evaluate(()=>{
      me.p.set(0,0,8);me.yaw=0;me.pitch=-.08;
      units[1].p.set(2,0,2);emp.p.set(0,0,-2);
      view();
      const [objective,rescue]=markerBoxes;
      return !!rescue&&Math.abs(objective.x-rescue.x)>objective.half+rescue.half;
    }),'The EMP and rescue captions overlap at 640×400');
    await page.evaluate(()=>injure(0,0));
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await view(),[0,null,null]);
    await page.evaluate(()=>injure(0));
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await view(),[2,null,null]);
    await page.setViewportSize({width:800,height:450});
    await page.waitForFunction(()=>hud.width===800,null,{polling:20});
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(){
        Object.assign(opt,{mode:1,hc:true,allies:3,enemies:1});
        start();now=10;ends=170;paused=false;phase='live';keys.KeyF=false;
        const [,flint,echo,kit,enemy]=units;
        me.p.set(0,0,9);me.yaw=0;me.pitch=.06;
        flint.p.set(-.76,0,7.34);echo.p.set(1.23,0,7.05);kit.p.set(-1.68,0,6.88);
        enemy.p.set(-45,0,-55);damage(flint,null,200,'Fall');now=16;
        return [flint,echo,kit]
      }
      let [flint,echo,kit]=setup();
      interact(kit,flint);keys.KeyF=true;interact(me);
      check(!me.action&&!actionHint,'offered a duplicate revive');
      damage(echo,null,200,'Fall');keys.KeyF=false;interact(me);
      check(actionHint.includes('ECHO'),'missing unattended target');
      keys.KeyF=true;interact(me);now+=1.5;interact(me);view();
      check(me.action?.target===echo&&rescuer(flint)===kit,'double booking');
      check(labels.includes('Reviving Echo')&&labels.includes('2.5s')&&
        labels.some(s=>String(s).includes('Kit reviving Flint  2.5s')),'missing live progress');
      const clearHold=()=>markerBoxes.length===3&&markerBoxes.every(b=>Math.abs(b.x-400)>b.half+136||
        b.y<225+42||b.y-32>225+86);
      check(clearHold(),'marker obscured the hold');
      // The EMP pushes the second rescue caption sideways over our progress bar.
      me.yaw=-1.4;me.pitch=.7;view();
      check(clearHold()&&labels.some(s=>String(s).includes('Kit reviving Flint  2.5s')),
        'displaced rescue caption obscured the hold or disappeared');
      kit.target=units.at(-1);interact(kit,flint);now+=2.5;interact(me);
      check(!echo.dead&&flint.down&&me.revives===1&&me.score===100&&!actionHint&&
        messages[0].s.includes('Echo'),'interruption redirected hold or lost credit');
      interact(me);check(me.action?.target===flint,'did not pick up abandoned rescue');
      // The defending player must be able to drop a rescue and defuse immediately.
      Object.assign(emp,{planted:true,team:1,p:me.p.clone(),end:now+10});
      interact(me);check(me.action?.name==='Defuse'&&!rescuer(flint),'rescue blocked defuse');
      [flint]=setup();
      me.p.set(-18.5,0,13);flint.p.set(-18.5,0,14);keys.KeyF=true;interact(me);view();
      check(!me.action&&!actionHint&&labels.some(s=>String(s).includes('BLOCKED')),'wall prompt');
      me.p.x=flint.p.x=-21;smoke=[{p:V(-21,1,13.5),r:1}];interact(me);
      check(me.action?.target===flint,'smoke prevented physical reach');
      keys.KeyF=false;interact(me);check(!me.action&&!rescuer(flint),'stale rescue after release');
    });
    assert.deepEqual(errors,[]);
    console.log('Spectating, concurrent rescues, progress, defuse priority, cover, bleed deadline and solo fallback passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
