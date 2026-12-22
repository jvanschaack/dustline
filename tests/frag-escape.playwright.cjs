const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      window.reseed=x=>n=x;
      Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      const check=(ok,s)=>{if(!ok)throw Error(s)};
      function setup(seed,hz,mode,allies,enemies,hc=false){
        reseed(seed);resetKeys();
        Object.assign(opt,{mode,hc,allies,enemies,diff:1,volume:0,weather:0,slot:0});
        start();now=12;dt=1/hz;phase='live';paused=false;
        if(relay)relay.last=now;
        for(let a of units){a.safe=0;a.nextThink=now+rand()*.1;a.grenTime=now+8}
      }
      function bridge(hz,seed,x,kind){
        setup(seed,hz,2,0,6);
        const below=kind==='below',quick=kind==='cooked',guards=units.slice(1);
        me.p.copy(below?V(10.9,-2.4,x):V(x,0,-12.45));
        me.yaw=below?-pi/2:pi;me.pitch=below?-.4:-.3;me.kit.l=0;
        for(let a of guards){
          a.p.copy(relay.spots[a.id]);a.yaw=pi;
          a.p.x+=(rand()-.5)*.2;a.p.z+=(rand()-.5)*.2
        }
        prime('KeyG');
        if(quick){throwing.end=now+1.08;throwing.start=throwing.end-C.frag}
        releaseGrenade();
        let g=grenades[0],settled,threatened,first;
        const moved=new Set();
        while(now<g.end){
          tick();
          if(!settled&&g.stuck){
            settled=now;
            threatened=guards.filter(a=>blastDamage(g.p,a,grenadeRadius)>=a.hp).length
          }
          for(let a of guards){
            if(a.speed>.1&&a.escape?.goal){first??=now;moved.add(a)}
            if(!below&&!a.dead)check(inZone(a),'abandoned the relay')
          }
        }
        check(g.bounced&&settled,'missed the landing');
        if(below)check(!threatened&&!moved.size&&!me.kills,'reacted through the deck');
        else if(quick)check(threatened&&!moved.size&&me.kills,'escaped a short cook');
        else{
          check(threatened&&first-settled>=C.reaction[opt.diff]&&first-settled<.65,'reaction time');
          check(moved.size>=threatened&&moved.size<guards.length,'whole squad fled or ignored danger');
          check(!me.kills&&guards.some(a=>a.hp<100),'expected wounds but no deaths');
          for(let i=0;i<hz*2;i++)tick();
          check(guards.every(a=>!a.escape&&inZone(a)),'stale escape')
        }
        return [hz,kind,threatened,moved.size,me.kills]
      }
      const rows=[];
      for(let [hz,seed,x] of [[45,42,0],[60,111,1],[144,234,-.75]])
        for(let kind of ['normal','cooked','below'])rows.push(bridge(hz,seed,x,kind));

      // Roll the last few millimetres with the real bounce and impact cue.
      function settle(owner,p,i=0){
        launch(owner,i,V());let g=grenades[0];
        g.p.copy(p);g.p.y+=.081;now+=dt;moveGrenade(g);
        check(g.stuck,'fixture did not settle');return g
      }
      for(let kind of ['friendly','hardcore','own','safe','sticky','grab','quiet','combat']){
        setup(42,60,2,1,1,kind==='hardcore');
        let [,a,b]=units;
        me.p.set(0,0,1);a.p.copy(relay.spots[1]);a.yaw=0;b.p.set(54,0,54);
        const owner=kind==='own'?a:['friendly','hardcore'].includes(kind)?me:b;
        let g=settle(owner,V(),kind==='sticky'?1:0);
        if(kind==='safe')a.safe=g.end+1;
        if(kind==='quiet')now+=1;
        if(kind==='combat')b.p.set(0,0,-14);
        for(let j=0;j<45;j++){
          now+=dt;pathBudget=1;bot(a);
          if(kind==='grab'&&j===10){
            check(a.escape,'missed original bounce');
            handleExplosive();check(throwing?.frag===g,'failed pickup')
          }
        }
        check(!!a.escape?.goal===(kind==='own'||kind==='hardcore'),kind);
        if(kind==='combat')check((a.target===b||b.dead)&&a.shot>0,'interrupted firefight '+[a.shot,b.dead,a.target?.id])
      }
      setup(43,60,1,0,1);
      let a=units[1];me.p.set(0,0,50);a.p.set(-1,0,-42);
      Object.assign(emp,{planted:true,team:0,end:now+8,beep:now});emp.p.copy(sites[1]);
      settle(me,V(-2,0,-42));
      for(let i=0;i<48;i++){now+=dt;bot(a)}
      check(!a.escape&&a.action?.name==='Defuse'&&now-a.action.start>.75,'interrupted defuse');
      return rows
    });
    assert.deepEqual(errors,[]);
    console.log('Frag reaction, Relay, short fuse, cover, allies, pickup, combat and defuse passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
