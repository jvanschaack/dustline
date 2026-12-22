const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.simSeed=42;
      Math.random=()=>((window.simSeed=Math.imul(1664525,window.simSeed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      // The game captured rand at load. Give Three.js IDs a separate random stream.
      let renderSeed=1;
      Math.random=()=>((renderSeed=Math.imul(1664525,renderSeed)+1013904223>>>0)/4294967296);
      window.simSeed=42;
      dt=1/60;paused=false;
      let arrivals=new Set(),shots=0,exits=0;
      for(let run=0;run<4;run++){
        start();
        for(let i=0;i<60*90;i++){
          tick();
          const active=[0,0];
          for(const a of units){
            if(a.withdraw)exits++;
            if(!a.post)continue;
            if(++active[a.team]>1||a===me||a.dead)throw Error('Invalid guard assignment');
            if(a.post.holding){
              if(a.p.y<3.2||a.stance||a.p.distanceTo(a.post.point)>1.2)throw Error('Guard drift');
              arrivals.add(a.team);
              if(a.shot===now)shots++;
            }
          }
        }
      }
      return [arrivals.size,shots>0,exits>0];
    });
    assert.deepEqual(stats,[2,true,true]);
    const checks=await page.evaluate(()=>{
      const ok=[];
      for(const [allies,enemies,mode,practice] of [[1,2,0,false],[5,6,1,false],[5,6,0,true]]){
        Object.assign(opt,{allies,enemies,mode});
        start(practice);phase='live';tick();
        ok.push(units.every(a=>!a.post&&!a.withdraw));
      }
      Object.assign(opt,{allies:2,enemies:3});
      start();
      for(const a of units.slice(1)){
        a.kit.w=a.weapon=0;a.ammo[0]=30;a.reserve[0]=90;
      }
      tick();
      ok.push(!me.post&&units.filter(a=>a.post).length===2);
      const guard=units.find(a=>a.post&&!a.team),enemy=units.at(-1);
      const point=guard.post.point;
      guard.p.copy(point);guard.target=null;
      ok.push(holdPost(guard));
      now=guard.post.until;
      ok.push(!holdPost(guard)&&!guard.post&&orders(guard)===upperFloor(point).foot);
      enemy.p.copy(point).x+=4;guard.target=enemy;
      holdPost(guard);
      ok.push(!guard.withdraw);
      for(const reason of ['close','hurt','rally']){
        guard.post={point,start:now,until:now+10,holding:true};
        guard.lastHit=reason==='hurt'?now:-9;
        guard.target=reason==='close'?enemy:null;
        if(reason==='rally')rally={goals:new Map([[guard,me.p]])};
        ok.push(!holdPost(guard)&&!guard.post);
        if(reason==='rally')ok.push(orders(guard)===me.p);
      }
      return ok;
    });
    assert.ok(checks.every(Boolean),JSON.stringify(checks));
    assert.deepEqual(errors,[]);
    console.log('Window arrivals, firing, rotation, interruptions, small squads and mode resets passed');
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
