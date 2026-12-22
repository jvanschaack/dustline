const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const checks=await page.evaluate(()=>{
      function setup(allies=4){
        Object.assign(opt,{mode:1,hc:true,allies,enemies:1});
        start();paused=false;phase='live';now=5;ends=185;dt=1/60;
        me.p.set(0,0,6);emp.p.set(0,0,-21);
        units.slice(1,-1).forEach((a,i)=>a.p.set(...[[1.1,0,6.7],[-1.5,0,6],[-1,0,4.2],[2,0,5.2]][i]));
        units.at(-1).p.set(-45,0,-50);
        for(let a of units)a.nextThink=100;
        damage(me,null,200,'Fall');
      }
      const step=n=>{for(let i=0;i<n;i++)tick()};
      const reviving=()=>units.filter(a=>a.action?.name==='Revive');
      setup();step(50);
      let check={
        single:reviving().length===1&&reviving()[0].stance===1,
        guard:units.filter(a=>a.guard===me).length===1,
        advancing:units.filter(a=>!a.team&&a.p.z<2).length===2
      };
      const first=reviving()[0];damage(first,null,200,'Fall');step(4);
      check.backup=reviving().length===1&&reviving()[0].action.target===me;
      step(116); // Let a runner come back from the bridge for the second casualty.
      check.takeover=reviving().length===2&&new Set(reviving().map(a=>a.action.target)).size===2;
      step(245);
      check.reward=!me.dead&&!first.dead&&units.reduce((n,a)=>n+a.revives,0)===2;
      setup(2);emp.p.set(0,0,0);units[2].p.set(0,0,2.3);step(36);
      check.runner=emp.carrier===units[2]&&!units[2].guard&&reviving().length===1;
      setup(3);emp.p.set(0,0,0);units[2].p.set(0,0,2.3);units[3].p.set(0,0,55);step(36);
      check.nearest=emp.carrier===units[2]&&!units[2].guard;
      setup(2);emp.planted=true;emp.end=now+20;emp.team=1;step(3);
      check.defuse=units.slice(1,3).every(a=>!a.guard&&!a.aid&&orders(a)===emp.p);
      setup(1);ends=now+3;me.p.set(0,0,-37.6);emp.carrier=units[1];
      units[1].p.set(0,0,-38.9);units[1].kit.r=0;
      step(180);check.plant=emp.planted&&units[1].plants===1&&phase==='live';
      setup(2);step(12);units[1].target=units.at(-1);step(3);
      check.combat=!units[1].action&&units[2].action?.target===me;

      // An ally reports an exposed casualty before an attacker rounds the corner.
      // Only the medic moves. Compare a real smoke loadout with a flashbang.
      function setupRescue(change=()=>{}){
       Object.assign(opt,{mode:1,hc:true,allies:2,enemies:1,diff:1,volume:0});
       resetKeys();start();paused=false;phase='live';now=40;ends=190;dt=1/60;$('menu').hidden=true;
       const [,a,b,e]=units;
       me.p.set(8,0,58);me.yaw=angle(me.p,V(0,0,55));me.pitch=-.12;
       a.p.set(-11,0,55);a.yaw=pi/2;b.p.set(0,0,55);e.p.set(15,0,55);e.yaw=-pi/2;
       damage(b,e,200,'Test');
       Object.assign(a,{memory:e.p.clone(),memoryAt:now-.2,forget:now+2,nextThink:now,grenTime:0});
       e.p.set(15,0,-55);change(a,b,e);return [a,b,e]
      }
      function stepMedic(a){now+=dt;pathBudget=1;bot(a);equipment()}
      const [medic,casualty,enemy]=setupRescue();
      const lethals=medic.lethal;
      stepMedic(medic);
      check.screen=grenades.length===1&&grenades[0].a===medic&&grenades[0].i===3&&
        !medic.tactical&&medic.lethal===lethals&&medic.ready>now&&medic.grenTime>now&&
        Math.abs(grenades[0].end-now-grenadeFuses[3])<1e-6&&!smoke.length;
      for(let i=1;i<150;i++)stepMedic(medic);
      const hold=medic.action;
      enemy.p.set(15,0,55);
      check.covered=hold?.target===casualty&&smoke.length===1&&
        smoke[0].p.distanceTo(casualty.p)<3&&!visible(eye(medic),eye(enemy));
      while(now-hold.start<C.revive-.02)stepMedic(medic);
      check.timing=casualty.down&&medic.action===hold;
      for(let i=0;i<3;i++)stepMedic(medic);
      check.rescued=!casualty.dead&&medic.revives===1&&medic.score===100&&smoke.length===1;

      const [plain,down,foe]=setupRescue(a=>a.kit.t=0);
      for(let i=0;i<150;i++)stepMedic(plain);
      check.noDelay=plain.action?.start===hold.start&&plain.tactical===1&&!grenades.length&&!smoke.length;
      foe.p.set(15,0,55);
      for(let i=0;i<16;i++)stepMedic(plain);
      check.interrupted=down.down&&plain.target===foe&&!plain.action;

      const [close]=setupRescue(a=>a.p.x=-1);
      stepMedic(close);
      check.close=close.action?.name==='Revive'&&close.action.start===now&&close.tactical===1;
      for(const [reason,change] of Object.entries({
        quiet:a=>a.memory=null,stale:a=>a.forget=now,blocked:a=>a.memory.set(0,0,45),
        blind:a=>a.blind=now+1,cooldown:a=>a.grenTime=now+1,reloading:a=>a.reload=now+1,
        deadline:(a,b)=>b.dead=now-C.bleed+C.revive+.1,
        smokeInFlight:()=>launch(me,3,V()),hostile:(a,b,e)=>e.p.set(14,0,55),
        roof:()=>collider('wood',-9,1.94,55,.2,.1,2)
      })){
        const [a]=setupRescue(change);
        stepMedic(a);
        check[reason]=a.tactical===1&&!grenades.some(g=>g.a===a)
      }
      return check;
    });
    for(const [name,pass] of Object.entries(checks))assert.equal(pass,true,name);
    assert.deepEqual(errors,[]);
    console.log('Rescue assignment, smoke screens, hold timing, cover, combat handoff, EMP pickup, plant and defense passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
