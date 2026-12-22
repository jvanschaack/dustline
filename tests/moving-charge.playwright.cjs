const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      function setup(hz=60,hc=false){
        Object.assign(opt,{mode:0,hc,allies:1,enemies:2,diff:1,volume:0});
        start();now=8;dt=1/hz;phase='live';paused=false;
        $('menu').hidden=true;resetKeys();
        for(const a of units){a.safe=0;a.p.set(-32,0,30);a.hp=hc?30:100}
        me.p.set(0,0,20);me.yaw=0;me.pitch=-.149;me.kit.l=1;
        return units[2]
      }
      const step=()=>{now+=dt;equipment()};
      function toss(a=me,i=1){
        launch(a,i,throwVelocity(a));return grenades.at(-1)
      }
      for(let hz of [30,45,60,144]){
        const b=setup(hz);b.p.set(1.2,0,13);b.yaw=Math.PI;
        const g=toss(),end=g.end;
        while(!g.host&&now<9){b.p.x-=3.6*dt;step()}
        check(g.host===b&&now<8.38,'missed crossing '+hz);
        check(g.o.visible&&g.o.children[0].geometry===heldGear[1].children[0].geometry,'lost charge model');
        for(const h of C.height){
          b.h=h;b.yaw+=.8;b.p.x-=.4;step();
          check(dist(g.p,b.p)<.35&&g.p.y>b.p.y&&g.p.y<=b.p.y+b.h,'lost carrier')
        }
        check(g.end===end&&g.a===me,'changed attribution or fuse');
        while(now<end)step();
        check(b.dead&&me.kills===1&&!grenades.length&&!g.o.parent,'missed or duplicated kill')
      }
      for(let i of [0,2,3]){
        let b=setup();b.p.set(0,0,13);let g=toss(me,i);
        for(let j=0;j<30;j++)step();
        check(!g.host&&g.p.z<12,'intercepted other equipment')
      }
      let b=setup();b.p.set(0,0,13);b.safe=now+3;let g=toss();
      for(let j=0;j<30;j++)step();
      check(!g.host&&g.p.z<12,'spawn protection');
      b=setup();b.p.set(0,0,13);units[1].p.set(0,0,16);units[3].p.set(0,0,15);g=toss();
      for(let j=0;j<25;j++)step();
      check(g.host===units[3],'nearest eligible target');
      let place=g.p.clone();units[3].dead=now;units[3].deaths++;step();
      units[3].p.z=-40;units[3].dead=0;step();
      check(!g.host&&g.p.distanceTo(place)<.1&&g.v.y<0,'followed respawn');
      b=setup();me.p.set(-18.5,0,13);me.yaw=Math.PI;me.pitch=0;
      b.p.set(-18.5,0,15);g=toss();
      for(let j=0;j<20;j++)step();
      check(!g.host&&g.stuck&&g.p.z<15,'stick through wall');
      // Real bot throw, late contact. The quick release keeps the clock and cannot attach again.
      for(const hc of [false,true])for(const hz of [45,60,90,144])for(const stance of [0,1,2]){
        b=setup(hz,hc);me.stance=stance;me.h=C.height[stance];me.p.set(0,0,-7);me.yaw=Math.PI;
        b.p.set(0,0,7);b.kit.l=1;b.lethal=1;
        check(botGrenade(b,0,14),'refused open lob');
        g=grenades[0];const end=g.end;
        while(!g.host&&now<10)step();
        check(g.host===me&&!g.o.visible&&end-now>.74,'no reaction window');
        for(let j=0;j<Math.round(.25*hz);j++)step();
        const draw=label,seen=[];
        label=(s,...args)=>{seen.push(String(s));draw(s,...args)};
        hudDraw();label=draw;
        const hint=seen.find(s=>s.includes('RIP OFF'));
        check(hint&&(hc?hint.startsWith('STUCK')&&!hint.endsWith('s'):hint.endsWith('s')),'contact prompt');
        if(hc)check(!markerSpace.danger,'Hardcore indicator');
        keys.KeyF=true;handleExplosive();
        check(g.host===me,'took over hands');keys.KeyF=false;
        if(!hc&&hz===90&&stance===0){
          me.kit.l=0;me.lethal=1;prime('KeyG');handleExplosive();
          seen.length=0;label=s=>seen.push(String(s));hudDraw();label=draw;
          check(g.host===me&&seen.some(s=>s.includes('FRAG'))&&seen.some(s=>s.includes('STUCK')),'hid cooked frag');
          throwing=null;
          const frag=toss(b,0);
          frag.p.copy(me.p);frag.p.y+=.1;frag.end=end-.15;frag.bounced=true;frag.stuck=true;
          check(grenadeThreat(true)===frag,'frag not in reach');
          handleExplosive();check(g.shed&&!throwing,'grabbed frag before shedding charge');
          handleExplosive();check(throwing?.frag===frag,'lost return after removing charge');
          continue
        }
        me.reload=now+2;
        if(stance===0)me.travel.set(0,0,-10); // just reversed at a sprint
        dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));
        check(g.shed&&!g.host&&!g.stuck&&!me.reload&&g.end===end&&g.a===b,'failed removal');
        while(now<end)step();
        check(!me.dead&&!grenades.length,'no escape at '+[hc,hz,stance])
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Moving charges, cover, shared geometry, attribution, respawn, open bot lobs and removal passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
