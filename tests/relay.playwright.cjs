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
    for(let i=0;i<2;i++)await page.getByRole('button',{name:/Previous game mode/}).click();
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
    await page.evaluate(()=>{
      Object.assign(opt,{mode:2,hc:false,allies:5,enemies:6});
      function setup(held){
        start();paused=false;
        for(const a of units)a.p.set(48,0,48);
        now=relay.until-8;relay.last=now-.01;
        relay.held[1]=held;score[1]=Math.floor(held);
        units[6].p.copy(relay.p);roundLogic();
      }
      function labels(draw){
        const out=[],print=ctx.fillText;
        try{
          ctx.fillText=(s,x,y)=>out.push([s,y]);
          draw();return out;
        }finally{ctx.fillText=print}
      }
      setup(84.2);
      if(relay.winIn!==6||relay.warned||relay.scouts.length)throw Error('rotating away from deciding hold');
      const row=labels(hudDraw).filter(([,y])=>y===107).map(([s])=>s);
      if(row.join()!=='ENEMY WINS IN,0:06')throw Error('unclear win countdown '+row);
      for(const width of [640,1080]){
        const text=labels(()=>fieldMap(width,608)).map(([s])=>String(s)).join(' ');
        if(!text.includes('ENEMY WINS IN')||text.includes('NEXT'))throw Error('stale map preview');
      }
      const held=relay.held[1],personal=units[6].held;
      me.p.copy(relay.p);now+=.5;roundLogic();
      if(relay.winIn||relay.owner!==2||relay.held[1]!==held||units[6].held!==personal||
          !relay.warned||relay.scouts.length)throw Error('contest failed to interrupt deciding hold');
      me.p.set(48,0,48);now+=.5;roundLogic();
      if(relay.winIn!==6||relay.warned||relay.scouts.length)throw Error('countdown failed to resume');
      me.p.copy(relay.p);units[6].p.set(48,0,48);relay.held[0]=89;now+=.2;roundLogic();
      if(!labels(hudDraw).some(([s])=>s==='HOLD TO WIN'))throw Error('missing friendly countdown');
      // Eight seconds left. The fractional score decides whether a win is possible before rotation.
      setup(81.99);
      if(relay.winIn!==8||relay.warned)throw Error('win on exact boundary');
      now=relay.until;roundLogic();
      if(!finished||score[1]!==90||relay.index!==0)throw Error('wrong result on boundary');
      setup(81.98);
      if(relay.winIn||!relay.warned||relay.scouts.length!==2)throw Error('premature countdown');
      now=relay.until;roundLogic();
      if(finished||score[1]!==89||relay.index!==1)throw Error('missed rotation');
      start();
      for(let i=0;i<5;i++){
        for(let u of units)u.p.set(48,0,48);
        now=relay.until-13.1;relay.last=now-.01;roundLogic();
        if(relay.warned)throw Error('early warning');
        now=relay.until-13;roundLogic();
        if(relay.warned!==(relay.name==='Windmill'))throw Error('wrong warning for '+relay.name);
        if(relay.warned){
          if(relay.spots.length!==19||!relay.spots.every(p=>inZone({p})&&grid[node(p.x,p.z)]))throw Error('reserved post in hay');
          const rows=labels(()=>fieldMap(1080,608));
          if(!rows.some(([text])=>String(text).includes('NEXT   SILOS')))throw Error('missing long crossing');
          let a=V(-32,1.6,16),b=V(-25,1.6,-14),t=trace(a,b.clone().sub(a).normalize(),a.distanceTo(b));
          if(!t.obj||t.obj.m!=='hay')throw Error('lost sight break '+t.obj?.m);
        }
        now=relay.until-10;roundLogic();
        if(!relay.warned)throw Error('standard warning');
        moveRelay()
      }
      start();now=ends-9;roundLogic();
      if(!relay.final||relay.warned||relay.scouts.length)throw Error('rotation at match timeout');
      if(!labels(()=>fieldMap(1080,608)).some(([s])=>s==='FINAL ZONE'))throw Error('missing final zone');
    });
    await page.evaluate(()=>{
      Object.assign(opt,{mode:2,allies:4,enemies:4});
      const soundFn=sound;
      let alerts=0;
      sound=(f,...args)=>{if(f===1070)alerts++;soundFn(f,...args)};
      const advance=left=>{now=relay.until-left;roundLogic()};
      function setup(){
        start();paused=false;alerts=0;
        for(let a of units){
          a.p.set(12+a.id,0,20);
          if(!a.team)a.target=units[5]
        }
        advance(10);
        if(relay.scouts.length!==1||!relay.scouts[0].team)throw Error('busy squad sent early scout');
      }
      setup();
      let first=relay.scouts[0],late=units[2];
      units[1].target=late.target=null;
      rally={p:units[1].p.clone(),goals:new Map([[units[1],units[1].p.clone()]]),end:now+14};
      advance(7.6);
      if(relay.scouts.length!==1)throw Error('premature retry');
      advance(7.5);advance(6);
      if(alerts!==1||relay.scouts.length!==2||relay.scouts[0]!==first||relay.scouts[1]!==late||
          orders(late)!==relay.next||orders(units[1])!==rally.goals.get(units[1]))throw Error('scout duplicated or rally disrupted');
      const mark=scoutMark,print=ctx.fillText;
      let arrows=[],names=[];
      scoutMark=(...args)=>arrows.push(args);
      ctx.fillText=(text,x,y)=>{if(String(text).startsWith('Scout'))names.push([text,y])};
      me.contact={p:V(),until:now+3};
      function verify(show){
        arrows=[];names=[];fieldMap(640,360);
        if(show){
          if(arrows.length!==2||arrows[0][3]!==angle(late.p,relay.next)||
              names[0]?.[0]!=='Scout   /   '+late.name||names[0][1]>=300)throw Error('missing scout bearing or label');
        }else if(arrows.length||names.length)throw Error('revealed inactive or hidden scout');
      }
      verify(true);opt.hc=true;verify(false);opt.hc=false;
      late.dead=now;verify(false);late.dead=0;
      rally.goals.set(late,me.p);verify(false);rally.goals.delete(late);
      relay.warned=false;verify(false);relay.warned=true;
      scoutMark=mark;ctx.fillText=print;
      advance(0);
      if(relay.scouts.length||relay.rechecked||relay.alerted)throw Error('scout state carried to next site');
      setup();advance(7.5);units[1].target=null;advance(4);
      if(relay.scouts.length!==1)throw Error('third dispatch');
      setup();units[1].target=null;units[2].dead=units[3].dead=now;advance(7.5);
      if(relay.scouts.length!==1)throw Error('split small squad');
      setup();units[1].target=null;relay.held[1]=84;advance(7.5);
      if(relay.scouts.length!==1)throw Error('abandoned deciding contest');
      sound=soundFn;
    });
    // Let one squad at a time advance without combat hiding congestion at the point.
    for(const creek of [false,true])await page.evaluate(creek=>{
      creekRoute=creek;
      for(const team of [0,1]){
        Object.assign(opt,{mode:2,hc:false,diff:1,allies:9,enemies:10});
        window.reseed();start();paused=false;dt=1/60;
        const active=units.filter(a=>a!==me&&a.team===team);
        for(const a of units){
          a.nextThink=300;
          if(!active.includes(a))a.p.set(50+a.id/4,0,50);
        }
        for(let i=0;i<relaySites.length;i++){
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
    },creek);
    assert.deepEqual(errors,[]);
    console.log('Relay save, contest, win countdown, final zone, both routes, 10 rotations, split tick, match, respawns, full squads and occupied routes passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
