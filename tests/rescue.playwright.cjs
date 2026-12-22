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
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(){
        Object.assign(opt,{mode:1,hc:true,allies:1,enemies:1,slot:0,diff:1});
        start();resetKeys();paused=false;phase='live';now=10;ends=190;dt=1/60;
        const [,helper,enemy]=units;
        me.p.set(0,0,55);me.yaw=me.pitch=0;helper.p.set(.1,0,55);enemy.p.set(-52,0,-54);
        for(const a of units)a.nextThink=200;
        return [helper,enemy]
      }
      // A bot crouches during the hold. If the player gets up inside its
      // head, the first shot in any direction kills the helper in Hardcore.
      let [helper,enemy]=setup();
      me.stance=1;me.h=C.height[1];me.move.z=-6;
      damage(me,enemy,200,'Test');
      for(let i=0;i<241;i++)tick();
      check(!me.dead&&helper.revives===1&&me.safe>now,'missing rescue');
      check(me.move.length()===0&&me.p.distanceTo(helper.p)>=2*C.radius,'inside the rescuer or still sliding');
      check(!soldierHit(eye(me),look(me),helper),'rescuer at muzzle');
      dispatchEvent(new MouseEvent('mousedown',{button:0}));tick();
      dispatchEvent(new MouseEvent('mouseup',{button:0}));
      check(!helper.dead&&me.shot===now,'first shot killed the rescuer');

      // Probe a wall, an upstairs floor, and the sloping creek bank. No
      // shifting through a wall, off the floor, or away from a clear origin.
      for(const [x,y,z,dz] of [[0,0,48.88,.12],[-16.55,3.3,15,.1],[8,bank(8),8,.1],[0,0,54,1.4]]){
        [helper,enemy]=setup();
        me.p.set(x,y,z);helper.p.set(x,ground(x,z+dz),z+dz);
        if(y>0)helper.p.y=y;
        const from=me.p.clone();
        damage(me,enemy,200,'Test');interact(helper);now+=C.revive;interact(helper);
        check(!me.dead&&me.p.y===y&&Math.abs(floorAt(me.p.x,me.p.z,y)-y)<.001,'changed floor');
        check(me.p.distanceTo(from)<=.801&&mantleClear(from,me.p,me.h),'crossed cover');
        check(me.p.distanceTo(helper.p)>=2*C.radius,'crowded recovery');
        if(dz>1)check(me.p.equals(from),'unnecessary reposition')
      }

      // A bot that dies with a clear target must react again after recovery.
      [helper,enemy]=setup();me.p.x=2;enemy.p.set(0,0,51);
      helper.p.x=0;helper.yaw=0;helper.target=enemy;helper.nextThink=now+.1;
      helper.react=now+.2;helper.weapon=helper.kit.w=0;helper.ammo[0]=17;helper.reserve[0]=0;
      damage(helper,enemy,200,'Test');keys.KeyF=true;interact(me);now+=C.revive-dt;tick();
      check(!helper.dead&&helper.target===enemy&&helper.react>now&&helper.safe>now,'instant retaliation');
      check(helper.ammo[0]===17&&helper.reserve[0]===0,'changed ammunition');

      // One update crosses both the completion and bleed deadlines.
      for(const playerDown of [true,false])for(const reason of ['valid','late','away','round','release']){
        if(playerDown&&reason==='release')continue;
        [helper,enemy]=setup();
        const [victim,medic]=playerDown?[me,helper]:[helper,me];
        damage(victim,enemy,200,'Test');keys.KeyF=medic===me;
        const deadline=victim.dead+C.bleed;
        now=deadline-C.revive+(reason==='late'?.002:-.002);
        interact(medic);
        check(!!medic.action===(reason!=='late'),'incorrect rescue cutoff');
        if(reason==='away')medic.p.x+=4;
        if(reason==='round')ends=deadline-.2;
        if(reason==='release')keys.KeyF=false;
        now=deadline+.003-dt;tick();
        check(!victim.dead===(reason==='valid')&&medic.revives===+(reason==='valid'),'deadline '+reason);
        if(reason==='round'){newRound();check(!medic.action&&!victim.down,'rescue crossed rounds')}
        else check(!victim.down,'stale down marker')
      }
    });
    await page.evaluate(()=>{
      injure();const [,flint,echo,kit,red]=units;
      flint.p.set(35,0,40);kit.p.set(40,0,40);echo.p.set(0,0,20);
      emp.plannedAt=now;
      if(followAlly()!==flint||replay.focus)throw Error('early fallback locked');
      now+=dt;planRescues();
      const seesRunner=()=>{
        view();return labels.includes('Echo coming to help')&&labels.includes('12 m')
      };
      if(!seesRunner()||watch!==echo||rescuer(me))throw Error('no approach before first hold');
      followAlly(1);
      if(!seesRunner()||watch!==kit)throw Error('stole manual spectator choice');
      echo.target=red;
      if(seesRunner())throw Error('runner in combat');
      echo.target=null;echo.hide=now+1;
      if(seesRunner())throw Error('runner taking cover');
      echo.hide=0;emp.planted=true;emp.team=1;
      if(seesRunner())throw Error('defuse priority');
      emp.planted=false;echo.dead=now;
      if(seesRunner())throw Error('dead helper');
      echo.dead=0;phase='result';
      if(incomingRescue())throw Error('stale assignment on recap');
      phase='live';now=me.dead+C.bleed-C.revive-.25;
      if(incomingRescue())throw Error('not enough time to arrive');
      now=me.dead+4;ends=now+C.revive+.2;
      if(incomingRescue())throw Error('cannot reach before round ends');
      ends=184;now=me.dead+C.bleed-C.revive+.01;
      if(incomingRescue())throw Error('not enough time for a revive');
      now=me.dead+3;echo.p.set(0,0,7);interact(echo,me);
      if(view()[2]!=='Echo is reviving you'||labels.includes('Echo coming to help'))throw Error('duplicate notices');
      injure(0);if(incomingRescue())throw Error('Deathmatch notice');
      injure(2);if(incomingRescue())throw Error('Relay notice');
    });
    assert.deepEqual(errors,[]);
    console.log('Spectating, concurrent rescues, recovery spacing, reaction time, cover, bleed deadlines and defuse priority passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
