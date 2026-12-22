const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      function setup(mode=0,slot=0){
        resetKeys();
        Object.assign(opt,{mode,slot,hc:mode===1,allies:1,enemies:2});
        start();now=5;phase='live';dt=1/60;
        me.p.set(0,0,20);
        units[2].p.set(0,0,16.5);units[2].yaw=0;
        return units.slice(1)
      }
      // Same team, no shared streak. A teammate gets at most a magazine
      // for each gun without changing the weapon in hand or finishing a reload.
      for(const mode of [0,1,2])for(const lead of [true,false]){
        const [ally,red]=setup(mode);
        const [caller,mate]=lead?[me,ally]:[ally,me];
        ally.p.copy(me.p).add(V(1,0,0));ally.target=null;
        for(const u of [me,ally,red]){
          for(const i of [u.kit.w,5])u.ammo[i]=u.reserve[i]=0;
        }
        caller.awards=[1];activate(caller,1);
        for(let i=0;i<540&&!packages.length;i++){now+=dt;air()}
        const drop=packages[0];check(drop,'missing supply crate');
        const w=mate.kit.w;
        caller.p.copy(drop.p).setY(0).add(V(.9,0,0));
        mate.p.copy(drop.p).setY(0).add(V(0,0,4));
        red.p.copy(drop.p).setY(0).add(V(0,0,1));
        mate.weapon=5;mate.reserve[5]=reserveCap(mate,5)-1;
        keys.KeyF=true;interact(caller);
        if(lead){
          check(actionHint.includes('+1 ALLY'),'missing teammate preview');
          mate.p.z+=4;interact(caller);
          check(!actionHint.includes('+1 ALLY'),'preview stayed after teammate left');
          mate.p.z-=4;
        }
        const duration=caller.kit.r===1?1.92:C.capture;
        check(caller.action?.time===duration,'wrong hold time');
        now+=duration-.05;interact(caller);
        check(!mate.reserve[w]&&!drop.taken,'early gift');
        now+=.06;interact(caller);
        check(!lead||!actionHint,'stale capture hint');
        check(drop.taken&&caller.awards.length===1&&!mate.awards.length&&!red.awards.length,'wrong award');
        check(mate.reserve[w]===mag(mate,w)&&mate.reserve[5]===reserveCap(mate,5),'magazine size or cap');
        check(!mate.ammo[5]&&!mate.ammo[w]&&mate.weapon===5&&!mate.reload&&!red.reserve[5],'auto-load or hostile gift');
        check(pops[0].s===(lead?'1 ALLY RESUPPLIED':'AMMO FROM FLINT'),'missing resupply message');
        interact(caller);interact(red);
        check(mate.reserve[w]===mag(mate,w)&&!red.awards.length,'crate repeated');
      }
      {
        const [ally]=setup(0),w=ally.kit.w;
        ally.reserve[w]=ally.reserve[5]=0;
        let p=V(-18.5,.56,15);
        for(let pos of [[-18.5,0,13],[-18.5,3.3,15],[-18.5,0,21.1]]){
          ally.p.set(...pos);shareAmmo(me,p);
          check(!ally.reserve[w]&&!ally.reserve[5],'through wall, wrong floor, or too far');
        }
        p=V(0,.56,10);ally.p.set(0,0,16);ally.dead=now;shareAmmo(me,p);
        check(!ally.reserve[w],'dead ally');
        ally.dead=0;shareAmmo(me,p);
        check(ally.reserve[w]===mag(ally,w),'six metre boundary');
      }
      const active=()=>pouches.filter(f=>f.until>now);
      const kill=(b,a=me)=>damage(b,a,200,'Test');
      for(const mode of [0,1,2]){
        // A walking pickup must leave the pistol selected and fill reserves only.
        let [,victim]=setup(mode,4);
        const w=me.kit.w;
        swap(5);me.ammo[w]=me.reserve[w]=0;
        kill(victim);
        let f=active()[0];
        check(f.o.visible&&f.o.parent===dynamic&&f.p.y===0,'missing ground pouch');
        me.p.copy(f.p).add(V(0,0,1.8));me.yaw=0;keys.KeyW=true;
        for(let i=0;i<12;i++)tick();
        check(me.weapon===5&&me.ammo[5]===12&&me.ammo[w]===0&&me.reserve[w]===9&&!me.reload,'extended mag pickup');
        check(!f.o.visible&&!active().length&&pops[0].s.includes('BRACKEN'),'pickup feedback');
        me.reserve[w]=0;tick();check(!me.reserve[w],'pouch consumed twice');

        // Fly in a real crate and hold F. The streak reward survives resupply.
        setup(mode);me.ammo[0]=me.reserve[0]=me.ammo[5]=me.reserve[5]=0;
        me.awards=[1];activate(me,1);
        for(let i=0;i<500&&!packages.length;i++){now+=dt;air()}
        check(interaction(me)?.[0]==='Capture','crate did not land in reach');
        keys.KeyF=true;interact(me);
        now+=C.capture-.1;interact(me);
        check(!me.reserve[0]&&!me.reserve[5],'early resupply');
        now+=.11;interact(me);
        check(packages[0].taken&&me.awards.length===1&&me.reserve[0]===90&&me.reserve[5]===48,'supply reward');
        air();check(!packages.length,'captured crate retained');
        check(!me.ammo[0]&&!me.ammo[5]&&!me.reload,'supply loaded a magazine');
        reload(me,true);now=me.reload;refill(me);
        check(me.ammo[0]===30&&me.reserve[0]===60,'normal reload after capture');

        // A bot already securing a crate should resume combat if it sees an enemy.
        let [ally,enemy]=setup(mode);
        ally.p.set(0,0,21);ally.yaw=0;ally.awards=[1];activate(ally,1);
        for(let i=0;i<500&&!packages.length;i++){now+=dt;air()}
        ally.nextThink=now+1;bot(ally);
        check(ally.action?.name==='Capture','bot did not start capture');
        enemy.p.set(0,0,14);ally.nextThink=0;me.p.set(6,0,22);
        for(let i=0;i<40&&ally.shot<0;i++){now+=dt;bot(ally)}
        check(ally.shot>0&&!ally.action&&!packages[0].taken,'bot chose crate over combat');
      }

      // Align each descent with the selected ground position at different tick rates.
      for(const rate of [30,60,144]){
        setup();dt=1/rate;me.yaw=0;
        me.awards=[1,1];activate(me,1);activate(me,1);
        const [first,second]=aircraft.map(f=>f.center.clone());
        check(dist(first,second)>=2.5,'two incoming drops overlap');
        for(let i=0;i<rate*4;i++){now+=dt;air()}
        check(bombs.length===2&&bombs[0].chute.scale.y===1,'canopy did not open');
        const chute=bombs[0].chute;
        check(dist(first,bombs[0].o.position)<.001,'release drifted');
        for(let i=0;i<rate*4;i++){now+=dt;air()}
        check(packages.length===2&&!chute.parent&&!bombs.length&&!aircraft.length,'parachute cleanup');
        check(dist(first,packages[0].p)<.001&&Math.abs(packages[0].p.y-.56)<.001,'landing mismatch');
      }
      setup();
      for(const {x,z} of [...buildings,{x:44,z:18},{x:0,z:31},{x:3.55,z:0},{x:59,z:59}]){
        me.p.set(x,0,z);me.yaw=0;
        const p=supplyLanding(me);
        check(p&&dist(me.p,p)<16&&grid[node(p.x,p.z)]&&clear(p.x,p.y,p.z,26,.6),'blocked drop at '+[x,z]);
        check(!buildings.some(b=>Math.abs(b.x-p.x)<b.w/2&&Math.abs(b.z-p.z)<b.d/2),'inside roof');
      }
      for(const [x,z,yaw] of [[0,49.1,0],[2.88,7,pi/2],[-2.88,-7,-pi/2]]){
        me.p.set(x,0,z);me.yaw=yaw;
        const p=supplyLanding(me);
        check(p&&p.y===0&&inReach(me,p)&&dist(me.p,p)<2.65,'dropped beyond cover');
      }
      me.p.set(9.1,0,21.4);me.yaw=pi;
      const trees=supplyLanding(me);
      check(trees&&treeCrowns.every(t=>dist(t,trees)>t.r+1),'hidden by foliage');
      me.p.set(100,0,100);me.awards=[1];activate(me,1);
      check(!aircraft.length&&me.awards.length===1,'consumed streak without a landing');
      for(const b of buildings)for(const y of (b.w>13?[0,3.3]:[0])){
        const [runner]=setup();
        units=[runner];runner.p.set(b.x,y,b.z);runner.yaw=0;
        runner.awards=[1];activate(runner,1);
        for(let i=0;i<480&&!packages.length;i++){now+=dt;air()}
        const box=packages[0];
        for(let i=0;i<900&&!box.taken;i++){now+=dt;pathBudget=1;bot(runner)}
        check(box.taken,'missed a detour from '+[b.x,y,b.z]);
      }

      let [ally,victim,other]=setup();
      const labels=[],draw=label;
      label=(text,...args)=>{labels.push(text);draw(text,...args)};
      me.reserve[0]=me.ammo[0]=0;
      weaponHint(me,200,200);
      check(labels.includes('[2]  SKIFF')&&labels.includes('Walk over pouches'),'empty weapon hint');
      label=draw;
      me.reserve[0]=90;
      victim.p.y=1;
      kill(victim);
      let f=active()[0];me.p.copy(f.p);other.p.copy(f.p);other.reserve[other.kit.w]=0;
      check(f.p.y===0,'airborne kill left floating ammo');
      collectAmmo();
      check(f.o.visible&&!other.reserve[other.kit.w],'full reserves or victim teammate consumed pouch');
      me.reserve[0]=89;collectAmmo();
      check(me.reserve[0]===90&&!f.o.visible,'reserve cap');
      spawn(victim);victim.safe=0;victim.p.set(0,0,20);kill(victim);
      check(active()[0]===f,'fresh life did not reuse slot');
      ally.p.copy(f.p);ally.ammo[ally.kit.w]=ally.reserve[ally.kit.w]=0;
      equipWeapon(ally,5);collectAmmo();
      check(ally.reserve[ally.kit.w]===mag(ally,ally.kit.w),'bot did not scavenge');
      ally.nextThink=now+10;bot(ally);
      check(ally.weapon===ally.kit.w&&ally.reload>now&&!ally.ammo[ally.weapon],'bot did not reload primary');
      equipWeapon(ally,5);ally.ammo[5]=ally.reserve[5]=0;ally.target=other;
      bot(ally);
      check(ally.weapon===ally.kit.w&&!ally.reserve[5]&&ally.reload>now,'engaged bot ignored recovered ammo');

      // An off-axis pouch is useful when low. Keep labels off the crosshair and scope.
      [,victim]=setup(0,3);
      victim.p.set(-.56,0,10.5);kill(victim);f=active()[0];
      me.reserve[3]=0;me.yaw=0;me.pitch=Math.atan2(.55-eye(me).y,9.5);
      label=(text,...args)=>{labels.push(text);draw(text,...args)};
      const count=()=>{
        labels.length=0;pov();camera.updateMatrixWorld();hudDraw();
        return labels.filter(s=>s==='AMMO').length
      };
      check(count()===0,'ammo over reticle');
      f.p.x=3.5;check(count()===1,'missing nearby ammo label');
      ads=1;f.p.x=1;check(count()===0,'ammo inside scope');
      label=draw;

      // No pickup through a farmhouse wall or between floors.
      [,victim]=setup();
      victim.p.set(-18.5,0,14);kill(victim);f=active()[0];
      me.reserve[0]=0;me.p.set(f.p.x,0,13);
      check(me.p.distanceTo(f.p)<1.45,'wall test geometry');
      collectAmmo();check(!me.reserve[0],'wall bypass');
      me.p.copy(f.p).setY(3.3);collectAmmo();check(!me.reserve[0],'floor bypass');
      me.p.copy(f.p);collectAmmo();check(me.reserve[0]===30,'accessible pouch');

      [ally,victim,other]=setup(1);
      kill(ally);kill(other,other);
      check(!active().length,'friendly fire or self farming');
      spawn(other);other.p.copy(victim.p).add(V(0,0,.8));kill(victim);
      check(active().length===1,'missing Cyber drop');
      interact(other,victim);now+=C.revive;interact(other,victim);
      check(!victim.dead&&other.revives===1,'Cyber revive');
      now+=1.1;kill(victim);
      check(active().length===1,'Cyber revive duplicated pouch');
      const old=active()[0].o;newRound();
      check(!pouches.length&&!old.parent,'round reset');

      [,victim]=setup(2);
      for(let i=0;i<40;i++){
        spawn(victim);victim.safe=0;kill(victim);now+=dt;
      }
      check(pouches.length===pouchLimit&&active().length===pouchLimit,'unbounded pool');
      now+=pouchLife;collectAmmo();
      check(pouches.every(f=>!f.o.visible&&!f.until),'stale pouch');
      start(true);tick();
      check(!pouches.length&&me.reserve[0]===mag(me,0),'drill isolation');
      [,victim]=setup();kill(victim);quit();
      check(!pouches.length,'quit cleanup');
    });
    assert.deepEqual(errors,[]);
    console.log('Ammo scavenging, supply capture, bot combat, walls, revives and cleanup passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
