const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:400}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      window.reseed=()=>{n=42};
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:/Previous game mode/}).click();
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[opt.mode,opt.hc]),[2,false]);
    const checks=await page.evaluate(()=>{
      function setup(){
        Object.assign(opt,{allies:1,enemies:1});start();paused=false;$('menu').hidden=true;
        me.p.copy(relay.p);units[1].p.set(0,0,2);units[2].p.set(0,0,-20);
      }
      const advance=t=>{now+=t;roundLogic()};
      setup();advance(2);const ok={
        double:score[0]===2&&me.held===units[1].held&&me.score===30,
        bounds:!inZone({p:V(0,-2.4,0)})&&!inZone({p:V(0,3.3,0)})&&!inZone({p:V(3.6,0,0)})
      };
      units[2].p.set(0,0,-1);advance(5);
      ok.contest=relay.owner===2&&score[0]===2&&score[1]===0;
      damage(units[2],me,200,'Frag');ok.kills=score[0]===2&&!units[2].down;
      dt=1/60;now=units[2].dead+C.respawn;tick();ok.respawn=!units[2].dead;
      setup();advance(30.01);ok.warning=relay.warned;
      units[2].p.copy(relay.next);advance(10.01);
      ok.split=relay.index===1&&score[0]===40&&Math.abs(relay.held[1]-.02)<1e-6;
      ok.paths=true;let rings=new Set();
      for(let idx=0;idx<10;idx++){
        rings.add(relay.ring);
        if(!relay.spots.length||!relay.spots.every(p=>inZone({p})))ok.paths=false;
        moveRelay();
      }
      ok.reuse=rings.size===2&&[...rings].filter(m=>m.parent===dynamic).length===1;
      setup();ends=now+1;units[2].p.copy(relay.p);advance(1);
      ok.draw=finished&&winner==='Draw';
      $('board').hidden=true;
      setup();
      for(let i=0;i<3000&&!finished;i++){
        me.p.copy(relay.p);units[2].p.set(50,0,56);advance(1/30);
      }
      ok.cap=finished&&paused&&score[0]===90&&me.score===1350;
      return ok;
    });
    for(const [k,v] of Object.entries(checks))assert.ok(v,k);
    const board=page.locator('#board');
    assert.equal(await board.locator('.self td').last().textContent(),'1:30');
    assert.equal((await board.locator('.report b').allTextContents())[1],'1:30');
    await page.getByRole('button',{name:'Rematch'}).click();
    assert.deepEqual(await page.evaluate(()=>[score,relay.index,me.held,emp,phase]),[[0,0],0,0,null,'live']);
    assert.ok(await page.evaluate(()=>{
      dt=1/60;
      for(let i=0;i<1500;i++){tick();if(score[0]+score[1])return true}
      return false;
    }),'No bot reached and held the first point');
    assert.ok(await page.evaluate(()=>{
      quit();start(true);if(relay||!drill)return false;
      opt.mode=1;start();if(relay||!emp||phase!=='warm')return false;
      opt.mode=0;start();return !relay&&!emp&&phase==='live';
    }));
    // Let one squad at a time advance without combat hiding congestion at the point.
    await page.evaluate(()=>{
      for(const team of [0,1]){
        Object.assign(opt,{mode:2,hc:false,diff:1,allies:9,enemies:10});
        window.reseed();start();paused=false;dt=1/60;
        const active=units.filter(a=>a!==me&&a.team===team);
        for(const a of units){
          a.nextThink=300;
          if(!active.includes(a))a.p.set(50+a.id/4,0,50);
        }
        for(let i=0;i<5;i++){
          const assigned=units.slice(1).map(a=>orders(a));
          if(new Set(assigned.map(p=>node(p.x,p.z))).size!==19)throw Error(relay.name+' repeated post');
          for(let frame=0;frame<2400;frame++){
            now+=dt;pathBudget=1;
            for(const a of active){
              bot(a);
              if(frame>=1500&&(!inZone(a)||!a.grounded||a.speed>.1||a.stuck))
                throw Error(relay.name+' failed to settle '+a.name);
            }
          }
          moveRelay();
        }
      }
      // A stationary teammate blocks one bridge cell only for this route.
      for(const a of units)a.p.set(50+a.id/4,0,50);
      const [,a,b]=units;
      a.p.set(0,0,4);b.p.set(0,0,1);b.speed=0;
      const path=relayRoute(a,V(0,0,-1));
      if(!path.length||path.some(p=>p.equals(b.p))||!grid[node(0,1)])throw Error('occupied bridge path');
      a.stuck=.4;a.move.set(0,0,0);bot(a);
      if(!a.heldSpot)throw Error('failed to hold scoring ground');
      relay.scouts.push(a);bot(a);
      if(a.heldSpot||orders(a)!==relay.next)throw Error('stale hold blocked scout order');
    });
    assert.deepEqual(errors,[]);
    console.log('Relay save, contest, 5 sites, 10 rotations, split tick, match, respawns, full squads and occupied routes passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
