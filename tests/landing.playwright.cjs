const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
  const stats=await page.evaluate(()=>{
   const check=(v,msg)=>{if(!v)throw Error(msg)};
   let landings=0,climbs=0;
   bot=()=>{};
   function setup(hz,mode=1){
    Object.assign(opt,{mode,hc:false,allies:1,enemies:1});
    start();paused=false;now=10;phase='live';dt=1/hz;ends=now+100;
    units[2].p.set(1,0,-53);units[1].p.set(12,0,55);me.p.set(0,0,55);
   }
   for(let hz of [30,60,144]){
    for(let [x,y,z] of [[0,0,0],[0,-2.4,0],[0,0,15],[3,1.52,46]]){
     for(let mode of [0,1,2]){
      setup(hz,mode);
      let ally=units[1],killer=units[2];
      ally.p.set(x,y+.15,z);ally.grounded=false;ally.vy=C.jump*.6;
      check(clear(x,ally.p.y,z,ally.h),'bad landing fixture '+[x,y,z]);
      damage(ally,killer,200,'Rift 30');
      const fatal=recordFrame().s[1];
      for(let i=0;i<hz;i++)tick();
      check(ally.grounded&&ally.vy===0&&Math.abs(ally.p.y-y)<1e-6,'floor '+[hz,mode,x,y,z,ally.p.y]);
      check(ally.deaths===1&&killer.kills===1&&ally.down===(mode===1),'duplicate event');
      check(fatal.p.y===y+.15&&!fatal.grounded,'rewrote history');
      animateUnit(ally);
      check(ally.shadow.visible,'missing contact shadow');
      landings++;
     }
    }
    for(let f of [.1,.35,.55,.8,.95]){
     setup(hz);me.p.set(3,0,47.1);me.yaw=0;jump();
     const m=me.mantle;check(m,'missed crate');
     now+=m.time*f;movement(me,V(),0);const start=me.p.clone();
     damage(me,units[2],200,'Rift 30');
     for(let i=0;i<hz;i++)tick();
     check(!me.mantle&&me.grounded&&dist(me.p,start)<1e-6&&clear(me.p.x,me.p.y,me.p.z,me.h),'interrupted climb '+[hz,f,me.p.toArray()]);
     let helper=units[1];helper.p.copy(me.p);helper.p.x+=.85;
     interact(helper);check(helper.action?.name==='Revive','unreachable casualty');
     now+=C.revive+.001;interact(helper);const revived=me.p.clone();
     movement(me,V(),0);
     check(!me.dead&&!me.down&&!me.mantle&&me.p.distanceTo(revived)<1e-5,'resumed old mantle');
     climbs++;
    }
   }
   // A stuck bot can queue a jump before another soldier downs it in the same tick.
   setup(60);let patient=units[1];patient.p.set(1,0,55);patient.vy=C.jump;
   damage(patient,units[2],200,'Rift 30');keys.KeyF=true;interact(me);
   now+=C.revive+.001;interact(me);keys.KeyF=false;movement(patient,V(),0);
   check(!patient.dead&&patient.grounded&&patient.p.y===0,'revive launched a queued jump');
   setup(60);let foe=units[2];foe.p.set(0,2,15);foe.grounded=false;
   damage(foe,me,200,'Rift 30');for(let i=0;i<60;i++)tick();
   check(phase==='result'&&foe.grounded&&foe.p.y===0,'recap suspended body');
   return {landings,climbs}
  });
  assert.deepEqual(errors,[]);console.log('Falling casualties, surface contacts, history, interrupted climbs and revives passed',stats);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
