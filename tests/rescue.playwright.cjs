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
    assert.deepEqual(errors,[]);
    console.log('Spectator switching, rescuer priority, interruptions, bleed deadline, revival and solo fallback passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
