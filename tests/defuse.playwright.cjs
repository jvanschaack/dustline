const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const results=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const holds=()=>units.filter(a=>a.action?.name==='Defuse');
      const advance=n=>{
        for(let i=0;i<n;i++){
          tick();
          check(holds().length<=1,'duplicate defuse');
        }
      };
      function setup(n=1,friendly=false,hc=false,opening=1){
        resetKeys();
        Object.assign(opt,{mode:1,hc,diff:1,allies:friendly?n:0,enemies:friendly?1:n});
        start(false,opening);now=50;phase='live';ends=170;dt=1/60;
        Object.assign(emp,{planted:true,team:+friendly,end:now+8,beep:now});
        emp.p.copy(sites[+!friendly]);me.p.set(0,0,50);me.yaw=0;me.kit.r=0;
        if(friendly)units.at(-1).p.set(-50,0,-50);
        const bots=units.slice(1,n+1);
        for(const a of bots){a.kit.r=0;a.nextThink=0}
        return bots
      }
      // With only 1.2 s of travel time, the runner must advance while shooting.
      const totals=[0,0];
      for(const hc of [true,false])for(const technician of [0,1])for(const seen of [0,1]){
        for(let i=0;i<15;i++){
          const [a]=setup(1,false,hc);
          a.kit.r=technician;emp.end=now+(technician?1.92:3)+1.2;
          me.p.z=seen?-34:50;a.p.set(-5,0,-42);a.yaw=angle(a.p,me.p);
          check(visible(eye(a),eye(me))===!!seen,'pressure setup');
          for(let j=0;j<350&&phase==='live'&&!a.defuses;j++)tick();
          totals[seen]+=a.defuses;
        }
      }
      const bots=setup(6);me.p.z=-34;
      for(const [i,a] of bots.entries()){
        a.p.copy(emp.p).addScaledVector(dir(TAU*i/6),1.6);a.yaw=angle(a.p,me.p)
      }
      advance(100);
      check(holds().length===1&&bots.some(a=>a!==emp.defuser&&a.shot>0),'no covering fire');

      // A reachable Technician can win when a closer regular cannot.
      let [a,b]=setup(2);
      a.p.set(-1,0,-42);b.p.set(4,0,-42);b.kit.r=1;emp.end=now+2.6;
      advance(155);
      check(b.defuses===1&&!a.defuses&&emp.carrier===b,'technician deadline');
      // A Technician behind the spawn wall cannot beat a defender already in reach.
      [a,b]=setup(2);
      a.p.set(-1,0,-42);b.p.set(0,0,-49);b.kit.r=1;emp.end=now+3.35;
      advance(1);check(holds()[0]===a,'relied on a route through the wall');
      advance(201);check(a.defuses===1&&emp.carrier===a,'missed guaranteed finish');
      // Both defenders are still outside the ring. The same seven-metre run
      // beats a nearby regular on open ground but loses behind the site wall.
      for(const side of [1,-1])for(const blocked of [true,false])for(const visibleAttack of [false,true]){
        const [tech,regular]=setup(2,false,false,side);
        tech.kit.r=1;emp.end=now+3.43;
        tech.p.set(blocked?0:-7*side,0,(blocked?-49:-42)*side);
        regular.p.set(3.4*side,0,-42*side);
        me.p.set(0,0,(visibleAttack?-39:50)*side);
        regular.yaw=angle(regular.p,emp.p);
        check(inReach(tech,emp.p)!==blocked&&inReach(regular,emp.p),'site wall setup');
        check(visible(eye(regular),eye(me))===visibleAttack,'attacker sightline');
        const runner=blocked?regular:tech;
        advance(1);
        check(emp.defuser===runner&&!holds().length,'wrong approach at '+emp.p.z);
        if(visibleAttack)check(regular.target===me,'attacker never seen');
        advance(206);
        check(runner.defuses===1&&!emp.planted,'lost urgent run at '+emp.p.z);
      }
      // Reconsider the runners every tick without searching again from
      // the same cell. A fresh plant needs no route estimates yet.
      [a,b]=setup(2);
      a.p.set(0,0,-49);a.kit.r=1;b.p.set(3.4,0,-42);
      const findRoute=route;
      let searches=0;
      route=(...args)=>{searches++;return findRoute(...args)};
      planDefuse();
      check(!searches,'early route estimate');
      emp.end=now+3.43;
      for(let j=0;j<12;j++){now+=dt;planDefuse()}
      route=findRoute;
      check(emp.defuser===b&&searches===1,'repeated detour searches');
      [a,b]=setup(2);
      a.p.set(1,0,-42);b.p.set(-15,0,-42);b.kit.r=1;
      advance(165);
      check(holds()[0]===a,'closer defender passed over');
      b.p.set(-1,0,-42);b.move.set(0,0,0);advance(20);
      check(a.defuses===1&&!b.defuses&&!emp.planted,'late technician interrupted valid hold');

      // A backup starts a fresh hold after a casualty, without inheriting progress.
      [a,b]=setup(2);
      a.p.set(1,0,-42);b.p.set(-2,0,-42);
      advance(60);check(holds()[0]===a,'wrong first responder');
      damage(a,me,200,'Test');advance(1);
      check(holds()[0]===b&&b.action.start===now,'no handoff');
      advance(160);check(emp.planted,'inherited progress');
      advance(25);check(b.defuses===1&&b.score===150,'backup did not finish');

      [a]=setup(1,true);a.p.set(1,0,42);a.kit.r=1;
      me.p.set(-1,0,42);keys.KeyF=true;advance(150);
      check(holds()[0]===me,'bot stole player defuse');
      keys.KeyF=false;advance(1);
      check(holds()[0]===a,'bot ignored cancellation');
      keys.KeyF=true;advance(110);
      check(holds()[0]===a&&actionHint.includes('DEFUSING'),'active hold reset');
      check(a.h<1.3&&a.pitch<-.4&&Math.abs(wrap(a.yaw-angle(a.p,emp.p)))<.1,'defuser pose');
      const original=marker;
      let instruction='';
      marker=(p,text)=>{instruction=text};
      empMarker();check(instruction==='COVER','teammate marker');
      advance(8);check(a.defuses===1&&!me.defuses,'late player reset hold');
      setup(0,true);me.p.set(1,0,42);emp.end=now+1;
      advance(1);empMarker();marker=original;
      check(actionHint==='NOT ENOUGH TIME'&&instruction==='EMP','impossible defuse prompt');

      [a]=setup(1,true);me.p.set(-1,0,42);a.p.set(1,0,42);a.kit.r=1;
      emp.end=now+2.4;keys.KeyF=true;advance(135);
      check(a.defuses===1,'impossible player hold blocked technician');
      newRound();
      check(!emp.defuser&&!holds().length&&!emp.planted,'stale assignment');

      // At 30 and 60 Hz the hold and fuse can end between the same two ticks.
      function beginHold(player,fps){
        const [bot]=setup(1,player);
        const actor=player?me:bot;
        actor.kit.r=1;actor.p.copy(emp.p);actor.p.x=2;
        dt=1/fps;emp.end=now+1.93;keys.KeyF=true;
        interact(actor);
        check(holds()[0]===actor&&actor.action.time===1.92,'missing Technician hold');
        return actor
      }
      for(const fps of [30,60,144])for(const player of [true,false]){
        const actor=beginHold(player,fps);
        advance(Math.ceil(1.93*fps)+1);
        check(actor.defuses===1&&actor.score===150&&emp.carrier===actor&&phase==='live',
              'valid hold lost or scored twice at '+fps+' Hz');
      }
      for(const reason of ['release','movement','range','death','tie']){
        beginHold(true,60);
        advance(115);
        check(holds()[0]===me&&now<emp.end&&now+dt>=emp.end,'expected final tick');
        if(reason==='release')keys.KeyF=false;
        if(reason==='movement')me.p.x=0;
        if(reason==='range')me.p.x=3;
        if(reason==='death')damage(me,units.at(-1),200,'Test');
        if(reason==='tie')emp.end=me.action.start+me.action.time;
        advance(1);
        check(!me.defuses&&phase==='result'&&score[1]===1,'invalid hold counted after '+reason);
      }
      return totals
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(results,[60,60]);
    console.log('Cyber defuse with hidden and visible attacker, covering fire, timing and handoffs passed',results);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
