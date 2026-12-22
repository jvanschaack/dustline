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
      function dry(a){
        a.weapon=5;a.ammo[5]=a.reserve[5]=a.ammo[a.kit.w]=a.reserve[a.kit.w]=0
      }
      function reset(mode=0){
        Object.assign(opt,{mode,hc:mode===1,allies:1,enemies:1,diff:1});
        start();now=5;phase='live';dt=1/60;ends=200;
        const a=units[1],b=units[2];
        me.p.set(30,0,56);a.p.set(0,0,21);a.yaw=0;a.nextThink=0;
        b.p.set(50,0,-55);dry(a);
        return [a,b]
      }
      // Run one bot with scripted threats, real movement and the normal A* budget.
      function step(a,n=1){
        for(let i=0;i<n;i++){
          now+=dt;pathBudget=1;
          if(a.reload&&a.reload<=now)refill(a);
          bot(a);collectAmmo()
        }
      }
      function pouch(x,z,y=0,team=0){
        dropAmmo({p:V(x-.56,y,z),yaw:0},team);
        return pouches.at(-1)
      }
      let [a,b]=reset();
      animateUnit(a);
      check(!a.rifle.visible&&a.fists.every(f=>f.arm.visible),'missing knife stance');
      const memory=recordFrame();
      a.ammo[5]=1;animateUnit(a);
      check(a.rifle.visible&&a.fists.every(f=>!f.arm.visible),'knife remained after recovery');
      animateUnit(a,memory.s[a.id],memory.t);
      check(!a.rifle.visible,'replay used current ammo');
      a.ammo[5]=0;
      step(a,300);
      check(!a.ammo[5]&&!a.reserve[5]&&!a.reload,'free pistol ammo');
      // A distant hostile cannot pin a dry bot indefinitely on its own crate.
      for(const close of [false,true]){
        [a,b]=reset();a.awards=[1];activate(a,1);
        for(let i=0;i<500&&!packages.length;i++){now+=dt;air()}
        b.p.set(0,0,7);step(a,45);
        check(a.target===b&&a.action?.name==='Capture','stalled over supplies');
        if(close)b.p.set(0,0,19.5);
        step(a,close?30:145);
        if(close)check(b.dead&&!packages[0].taken,'ignored knife threat');
        else check(packages[0].taken&&!outOfAmmo(a),'never resupplied under fire');
      }
      [a,b]=reset();a.ammo[5]=1;b.p.set(0,0,17);
      step(a,12);
      check(a.ammo[5]===1&&!a.recoveryGoal&&!a.knife,'last live round ignored');
      step(a,20);
      check(!a.ammo[5]&&!a.reserve[5]&&a.shot>0,'last shot invented reserves');

      // The last few metres use the same swing as the player, including the firing delay.
      [a,b]=reset();b.p.set(0,0,19.5);a.nextShot[5]=now+.8;
      step(a,40);check(!a.knife&&!b.dead,'early knife');
      step(a,12);
      check(b.dead&&a.kills===1&&feed[0].weapon==='Knife'&&a.ready>now+.4,'missing knife or cooldown');
      animateUnit(a);
      check(!a.rifle.visible&&a.fists[1].elbow.rotation.x<.5,'no forward reach');
      const ready=a.ready;melee(a);check(a.ready===ready,'cooldown bypass');
      [a,b]=reset();a.p.set(-18.5,0,13);a.yaw=pi;b.p.set(-18.5,0,14);
      a.target=b;melee(a);check(!b.dead,'knife through wall');
      [a,b]=reset();b.p.set(0,0,19.5);a.target=b;
      smoke=[{p:V(0,1.6,20.25),r:1}];melee(a);check(!b.dead,'knife through smoke');
      [a,b]=reset();a.target=b;b.p.set(0,0,22);melee(a);check(!b.dead,'knife behind back');
      now+=1;b.p.set(0,0,18.7);melee(a);check(!b.dead,'knife beyond reach');

      // Both factions can close the gap and reload a real enemy drop.
      for(const mode of [0,1,2]){
        [a,b]=reset(mode);b.p.set(0,0,14);b.h=.52;b.stance=2;
        step(a,120);
        check(b.dead&&a.kills===1&&a.weapon===a.kit.w&&a.ammo[a.weapon]+a.reserve[a.weapon]===mag(a,a.weapon),'melee recovery in mode '+mode);
      }
      [a,b]=reset();me.p.set(0,0,21);a.p.set(40,0,55);b.p.set(0,0,14);b.yaw=pi;dry(b);
      for(let i=0;i<120&&!me.dead;i++)tick();
      check(me.dead&&score[1]===1&&feed[0].weapon==='Knife','enemy bot melee');

      [a,b]=reset();a.p.set(0,0,22);b.p.set(0,0,8);
      let f=pouch(6,20);
      step(a);check(a.recoveryGoal===f,'distant target distracted bot');
      step(a,80);check(!f.until&&a.weapon===a.kit.w&&a.reload>now,'pickup during engagement');
      [a]=reset();a.p.set(-44,0,-30);f=pouch(-42,-37);
      step(a,240);check(!f.until,'lost sight while rounding cover');
      [a]=reset();a.p.set(-18.5,0,13);pouch(-18.5,14);
      step(a);check(!a.recoveryGoal,'saw ammo through wall');
      [a]=reset();pouch(0,16,0,1);f=pouch(0,12);
      step(a);check(a.recoveryGoal===f,'wrong team pouch');
      f.until=0;step(a);check(!a.recoveryGoal,'consumed pouch still targeted');

      // Leave a stationary post, but never abandon an objective for ammo.
      [a]=reset();let point=windowsByTeam[0][0];a.p.copy(point);a.weapon=a.kit.w;
      a.post={point,holding:true,start:now,until:now+10};f=pouch(-19.05,18.4,3.3);
      step(a,100);check(!a.post&&!a.withdraw&&!f.until,'stranded at window');
      [a]=reset(2);a.p.copy(orders(a));pouch(0,10);
      step(a);check(!a.recoveryGoal&&inZone(a),'left Relay');
      f=pouch(-2,-3);step(a,80);check(!f.until&&inZone(a),'ignored ammo inside Relay');
      [a]=reset(1);a.p.set(0,0,-34);emp.carrier=a;f=pouch(-5,-34);
      step(a,220);check(a.plants&&f.until,'carrier abandoned plant');
      [a]=reset(1);a.p.set(0,0,15);emp.planted=true;emp.team=1;emp.p.set(0,0,22);emp.end=now+15;
      f=pouch(6,15);step(a,260);check(a.defuses&&f.until,'abandoned defuse');
      [a]=reset(1);me.p.set(0,0,14);damage(me,null,200,'Test');f=pouch(5,20);
      step(a,310);check(a.revives&&f.until,'abandoned revive');
    });
    assert.deepEqual(errors,[]);
    console.log('Finite pistol, melee, cover, resupply, overwatch, Relay and Cyber priorities passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
