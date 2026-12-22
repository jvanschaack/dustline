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
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const original=label;
      let labels=[];
      label=(s,...args)=>{if(s.startsWith?.('HULL'))labels.push(s);original(s,...args)};
      const read=()=>{labels=[];hudDraw();return labels.join()};
      function setup(slot=3,hc=false,friendly=false,mode=0){
        Object.assign(opt,{mode,hc,allies:0,enemies:1,slot,weather:0});
        start();now=5;phase='live';paused=false;dt=1/60;
        me.p.set(0,0,0);me.safe=now+10;units[1].p.set(0,0,40);
        const owner=friendly?me:units[1];
        owner.awards=[3];activate(owner,3);air();
        const f=aircraft[0];
        f.next=now+60;
        return f
      }
      function shoot(f){
        let d=f.p.clone().sub(eye(me));
        me.yaw=angle(me.p,f.p);me.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
        ads=1;drift=kick=sway=0;fire(me)
      }

      let f=setup();
      check(!read(),'unearned hull readout');
      shoot(f);
      check(f.hp===534&&!me.score&&read()==='HULL  87%','first scoped hit '+read());
      me.yaw+=1;check(!read(),'looking away');me.yaw-=1;
      smoke.push({p:eye(me).lerp(f.p,.5),r:2});check(!read(),'revealed through smoke');smoke=[];
      tab=true;check(!read(),'scoreboard');tab=false;
      me.dead=now;check(!read(),'death');me.dead=0;
      now+=.86;check(!read(),'stale hull readout');
      now+=1;shoot(f);check(read()==='HULL  73%','repeat hit');
      newRound();check(!read(),'stale readout next round');

      // A second patrol crosses the reticle before the first readout fades.
      f=setup(0);shoot(f);
      check(read().startsWith('HULL'),'missing first patrol');
      now+=.2;units[1].awards=[3];activate(units[1],3);
      let other=aircraft[1];other.next=now+60;air();
      other.p.copy(eye(me)).lerp(f.p,.8);other.hp=1;shoot(other);
      check(!other.hp&&f.hp&&!read(),'previous hull remained after takedown');
      air();check(!read(),'previous hull returned after cleanup');

      for(const mode of [0,1,2]){
        f=setup(3,false,false,mode);f.hp=86;me.streak=2;shoot(f);
        check(f.hp===0&&me.score===100&&!read(),'lethal hit');
        check(!me.kills&&me.streak===2&&!me.awards.length&&!score[0],'kill or streak for equipment');
        check(pops.length===1&&pops[0].s==='+100  GUNSHIP DOWN','missing confirmation');
        now+=2;shoot(f);air();
        check(me.score===100&&!aircraft.length&&pops.length===1,'duplicate payment');
      }
      f=setup(4);f.hp=1;
      const spread=coneSize;
      coneSize=()=>0;shoot(f);coneSize=spread;
      check(me.score===100&&pops.length===1&&me.review.hits===1,'shotgun overkill');
      f=setup(3,true);shoot(f);check(!read()&&f.hp===534,'Hardcore hull information');
      f=setup(3,true,true);shoot(f);check(!read()&&f.hp===620&&!me.score,'friendly fire');
      f=setup();now=f.start+C.heli;f.hp=1;shoot(f);
      check(me.score===100,'lost last valid shot');
      f=setup();now=f.start+C.heli+.001;f.hp=1;shoot(f);air();
      check(f.hp===1&&!me.score&&!pops.length&&!aircraft.length,'expired ship took damage');
      f=setup();collider('brick',6,5,0,1,10,10);shoot(f);
      check(f.hp===620&&!read()&&!me.score,'solid cover');
      check(!renderer.getContext().getError(),'WebGL error');
    });
    assert.deepEqual(errors,[]);
    console.log('Gunship hull, cover, Hardcore, lifetime, personal points and shotgun overkill passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
