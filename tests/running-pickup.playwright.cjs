const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=59;
      Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,label)=>{if(!ok)throw Error(label)};
      const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
      function setup(slot=0,side=1,hz=60,allies=0){
        resetKeys();Object.assign(opt,{mode:1,slot,hc:false,allies,enemies:1,volume:0});
        start(false,side);paused=false;$('menu').hidden=true;now=20;phase='live';ends=200;
        dt=1/(hz*Math.ceil(1/hz/.023));
        me.p.set(0,0,8*side);me.yaw=side===1?0:Math.PI;
        units.at(-1).p.set(50,0,-52*side)
      }
      // Cross the deck at sprint speed. A Runner covers over 1.5 m in
      // 0.18 s. At 45 Hz the ordinary sprint also crosses that threshold.
      for(const slot of [0,1])for(const side of [1,-1])for(const hz of [30,45,60,144]){
        setup(slot,side,hz);
        key('KeyW');key('ShiftLeft');key('KeyF');
        let first;
        while(!emp.carrier&&now<22){
          tick();if(me.action)first??=me.action.start
        }
        const tag=[slot,side,hz].join('/');
        check(emp.carrier===me&&me.review.pickups===1&&me.speed>7.8,'sprint pickup '+tag);
        check(now-first>=.18-1e-6&&now-first<.18+dt+1e-6,'hold duration '+tag)
      }
      // Releasing and pressing again between ticks still ends the hold.
      for(const reason of ['release','distance','wall']){
        setup();
        if(reason==='wall'){
          emp.p.set(-18.5,0,14);me.p.set(-18.5,0,14.8)
        }else me.p.set(0,0,1);
        const from=me.p.clone();
        key('KeyF');interact(me);now+=.15;
        check(me.action?.name==='Take EMP','start '+reason);
        if(reason==='release'){key('KeyF',false);key('KeyF')}
        if(reason==='distance')me.p.z=2.01;
        if(reason==='wall')me.p.z=13;
        interact(me);
        if(reason!=='release')check(!me.action,'held through '+reason);
        me.p.copy(from);now+=.05;interact(me);
        check(!emp.carrier&&me.action?.start>=now-.051,'stale hold '+reason);
        now+=.18;interact(me);check(emp.carrier===me,'fresh pickup '+reason)
      }
      // These longer actions still cancel on displacement within reach.
      for(const task of ['Plant','Defuse','Revive','Capture']){
        setup(0,1,60,1);
        emp.p.set(0,0,30);
        if(task==='Plant')emp.carrier=me;
        if(task==='Defuse')Object.assign(emp,{planted:true,team:1,p:sites[0].clone(),end:now+30});
        if(task==='Revive')Object.assign(units[1],{dead:now,down:true,p:V()});
        if(task==='Capture')packages.push({p:V()});
        me.p.set(-.9,0,task==='Plant'?-42:task==='Defuse'?42:0);
        key('KeyF');interact(me);check(me.action?.name===task,'start '+task);
        now+=.2;me.p.x=.9;
        check(interaction(me)?.[0]===task,'out of reach '+task);
        interact(me);check(!me.action,'moved during '+task)
      }
    });
    assert.deepEqual(errors,[]);
    console.log('EMP sprint pickups, hold duration, release, range, wall and stationary holds passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
