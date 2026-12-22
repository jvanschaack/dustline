const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const key=(down=true,code='KeyE')=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}));
      const step=()=>{now+=dt;control();equipment()};
      let enemy;
      function setup(left=1,hz=60){
        resetKeys();
        Object.assign(opt,{mode:0,hc:false,slot:0,allies:1,enemies:1});
        start();$('menu').hidden=true;paused=false;phase='live';now=8;dt=1/hz;
        me.p.set(0,0,20);me.yaw=me.pitch=0;me.lethal=0;
        enemy=units[2];enemy.p.set(0,0,9.5);enemy.safe=0;
        launch(enemy,0,V(),now+left);
        const g=grenades[0];g.p.set(.3,.09,19);g.stuck=g.bounced=true;
        return g
      }
      for(const hz of [45,60,144]){
        const g=setup(.7,hz),end=g.end;
        me.reload=now+1;me.reloadQueued=true;
        key();step();
        check(throwing?.frag===g&&!me.reload&&!me.reloadQueued&&!grenadeThreat(),'capture');
        check(!g.o.visible&&g.p.equals(eye(me))&&g.end===end,'live in hand');
        key(true,'KeyG');key(true,'KeyQ');key(true,'Digit2');key(true,'KeyV');
        check(throwing.frag===g&&me.weapon===0&&!me.knife,'conflicting input');
        while(now<end-.52)step();
        key(false);step();
        check(g.a===me&&g.life===me.deaths&&g.end===end&&!throwing,'release');
        check(!me.lethal&&grenades.length===1&&g.p.equals(eye(me)),'no inventory or extra travel');
        while(now<end)step();
        check(!grenades.length&&!me.dead&&enemy.dead&&me.kills===1&&me.streak===1,'return kill '+hz);
      }
      const held=setup(.08);
      key();while(now<held.end)step();
      check(me.dead&&enemy.kills===1&&!grenades.length&&!throwing,'held past original fuse');
      const dropped=setup(.9);
      key();step();damage(me,enemy,150,'Rift 30');step();
      check(!throwing&&dropped.o.visible&&dropped.v.y<0&&dropped.a===enemy,'death kept an inert frag');
      while(now<dropped.end)step();
      check(!grenades.length&&!dynamic.children.includes(dropped.o),'drop cleanup');

      const g=setup();
      const reject=why=>{key();check(!throwing&&g.a!==me,why);key(false)};
      g.bounced=false;reject('airborne');g.bounced=true;
      for(let i=1;i<=3;i++){g.i=i;reject('wrong type '+i)}
      g.i=0;g.a=units[1];opt.hc=true;reject('friendly');opt.hc=false;g.a=enemy;
      g.p.z=18;reject('distance');
      me.p.set(-18.5,0,13);g.p.set(-18.5,.09,14);reject('through wall');
      me.p.x=g.p.x=-21;
      me.action={name:'Revive'};reject('interaction');me.action=null;
      me.mantle={};reject('mantle');me.mantle=null;
      me.blind=now+1;reject('flash');me.blind=0;
      tab=true;reject('scoreboard');tab=false;
      key();check(throwing?.frag===g,'open doorway');
      resetKeys();step();check(!throwing&&g.a===me,'focus recovery');
      key();check(!throwing,'own grenade');
      newRound();check(!grenades.length&&!throwing,'round cleanup');

      const paneFrag=setup();
      me.p.set(-16.58,0,13.96);paneFrag.p.set(-16.58,.081,12.33);
      key();check(throwing?.frag===paneFrag&&panes.some(p=>p.broken),'pickup through glass');

      // At 640×360 a second teammate can open a crate during a frag return.
      const hazard=setup(),draw=label,seen=[];
      label=(s,...args)=>{seen.push(String(s));draw(s,...args)};
      popup('AMMO FROM FLINT');
      hudDraw();
      check(seen.some(s=>s.includes('THROW BACK'))&&!seen.includes('AMMO FROM FLINT'),'pickup covered prompt');
      hazard.p.z=5;seen.length=0;hudDraw();
      check(seen.includes('AMMO FROM FLINT'),'lost fresh pickup after prompt');
      label=draw;

      const near=setup();
      near.p.set(.805,.081,20.62);
      fieldHeld=keys.KeyM=true;
      hudDraw();
      check(markerSpace.danger.v>=hud.height/2+87,'warning over countdown');
      launch(enemy,1,V(),now+.6);grenades[1].p.set(0,.3,16);
      check(grenadeThreat()===grenades[1],'sticky warning lost');
      key();check(throwing?.frag===near&&grenadeThreat()===grenades[1],'interrupted map or competing threat');
    });
    assert.deepEqual(errors,[]);
    console.log('Returned frag, live fuse, credit, inventory, death, cover, interactions and input guards passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
