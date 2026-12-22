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
      return check;
    });
    for(const [name,pass] of Object.entries(checks))assert.equal(pass,true,name);
    assert.deepEqual(errors,[]);
    console.log('Rescue assignment, cover, two casualties, combat handoff, EMP pickup, plant and defense passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
