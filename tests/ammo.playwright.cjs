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
