const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=42;window.draws=0;
      Math.random=()=>{window.draws++;return (n=Math.imul(n,1664525)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      const press=(down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyF'}));
      function setup(hz=60){
        resetKeys();Object.assign(opt,{mode:1,allies:2,enemies:1,slot:0,hc:false,volume:0});
        start();phase='live';paused=false;now=5;dt=1/hz;ends=185;
        const [,b,ally,red]=units;
        me.p.set(0,0,10);me.yaw=0;me.pitch=-.09;b.p.set(.5,0,7.9);b.yaw=0;
        ally.p.set(35,0,35);red.p.set(-50,0,-45);red.nextThink=now+10;
        emp.carrier=b;updateCase();
        return [b,ally,red]
      }
      // Both runners cross the bridge. The case never appears on the ground.
      for(const hz of [30,60,144]){
        const [b,,red]=setup(hz),before=recordFrame();
        keys.KeyW=true;press();
        tick();
        check(me.action?.target===b&&actionHint.includes('TAKE EMP FROM FLINT'),'moving hint');
        const startAt=me.action.start;
        while(now+dt<startAt+.35-1e-6)tick();
        check(emp.carrier===b&&!me.review.pickups,'early transfer');
        tick();
        const after=recordFrame();
        check(emp.carrier===me&&emp.p.equals(me.p)&&!emp.o.visible&&!actionHint,'moving handoff '+hz);
        check(before.s[b.id].carrying&&!before.s[0].carrying&&!after.s[b.id].carrying&&after.s[0].carrying,'replay');
        for(let j=0;j<10;j++)tick();
        check(me.review.pickups===1&&!me.score&&!me.streak&&!me.plants,'duplicated reward');
        check(orders(b).distanceTo(me.p)<9,'former runner did not escort');
        damage(me,red,200,'Test');updateCase();
        check(!emp.carrier&&emp.o.visible,'missing dropped case');
      }
      let [b,ally,red]=setup();
      press();interact(me);now+=.3;me.yaw=pi;interact(me);
      check(!me.action&&!actionHint,'lost sight');
      me.yaw=0;now+=.1;interact(me);
      check(!me.action&&emp.carrier===b,'resumed old hold');
      press(false);press();interact(me);
      check(me.action?.start===now,'fresh hold');
      now+=.25;press(false);press();interact(me);
      check(me.action?.start===now,'repress inherited prior timer');
      resetKeys();check(!me.action&&!emp.takeFrom,'stale handoff on blur');
      press(false);interact(me);
      const reject=msg=>check(interaction(me)?.[0]!=='Handoff',msg);
      tab=true;reject('scoreboard');tab=false;
      keys.KeyM=true;reject('map');keys.KeyM=false;
      me.blind=now+1;reject('flash');me.blind=0;
      throwing={i:1};reject('throwing');throwing=null;
      b.action={name:'Revive'};reject('busy carrier');b.action=null;
      b.p.z=6;reject('distance');b.p.z=8;
      emp.carrier=red;red.p.copy(b.p);reject('stealing from red');
      emp.carrier=b;emp.planted=true;emp.team=me.team;reject('live plant');emp.planted=false;
      b.p.copy(sites[1]);me.p.copy(b.p).add(V(0,0,2));reject('near site');
      b.p.set(-18.5,0,13);me.p.set(-18.5,0,15);reject('wall');
      me.p.x=b.p.x=-21;
      check(interaction(me)?.[0]==='Handoff','doorway');
      me.p.x=b.p.x=-16.58;reject('intact pane');
      breakAlong(eye(me),dir(0),2);
      check(interaction(me)?.[0]==='Handoff','open pane');
      [b,ally,red]=setup();
      ally.p.copy(me.p).add(V(-1,0,0));damage(ally,red,200,'Test');
      check(interaction(me)?.[0]==='Revive','overrode rescue');
      ally.p.z=32;
      packages.push({p:me.p.clone()});check(interaction(me)?.[0]==='Capture','overrode crate');
      packages.pop();press();interact(me);now+=.25;damage(b,red,200,'Test');interact(me);
      check(!emp.carrier&&!me.review.pickups&&me.action?.name!=='Handoff','dead carrier');
      newRound();check(!emp.carrier&&!me.action,'round cleanup');
      [b,ally,red]=setup();
      b.p.z=4;press();b.p.z=8;interact(me);now+=.5;interact(me);
      check(!me.action&&emp.carrier===b,'held F before arrival');
      press(false);ally.p.copy(me.p).add(V(-1,0,0));damage(ally,red,200,'Test');
      press();interact(me);now+=C.revive;interact(me);interact(me);now+=.5;interact(me);
      check(!ally.dead&&!me.action&&emp.carrier===b,'stole case after rescue');
      [b]=setup();emp.carrier=null;emp.p.copy(me.p);
      press();interact(me);emp.carrier=b;interact(me);now+=.5;interact(me);
      check(!me.action&&emp.carrier===b,'pickup race');
    });
    assert.deepEqual(errors,[]);
    console.log('EMP handoffs, running, replay, cover, interrupt, death and interaction priority passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
