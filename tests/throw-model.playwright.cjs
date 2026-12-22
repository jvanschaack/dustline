const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,message)=>{if(!ok)throw Error(message)};
      Object.assign(opt,{mode:0,slot:0,hc:false,allies:0,enemies:0,shadows:0});
      lighting();$('menu').hidden=true;
      const drawn=[],meshes=heldGear.map(o=>o.children[0]);
      for(const [i,m] of meshes.entries())m.onBeforeRender=()=>drawn.push(i);
      check(new Set(meshes.map(m=>m.geometry)).size===4,'equipment shared one shape');
      function setup(i=0,slot=0){
        resetKeys();opt.slot=slot;opt.reduceMotion=false;
        start();paused=false;now=6;dt=1/60;phase='live';
        me.p.set(-21,0,11.3);me.yaw=pi;me.pitch=.01;
        me.kit.l=me.kit.t=i%2;
      }
      function step(n){for(let j=0;j<n;j++)tick()}
      function draw(){drawn.length=0;loop(last);return drawn.join()}
      function press(key){window.dispatchEvent(new KeyboardEvent('keydown',{code:key}))}
      function lift(key){window.dispatchEvent(new KeyboardEvent('keyup',{code:key}))}
      for(let i=0;i<4;i++){
        setup(i,i===2?3:0);
        if(i===2)ads=1;
        const key=i<2?'KeyG':'KeyQ',stock=i<2?'lethal':'tactical',count=me[stock],ready=me.ready;
        press(key);step(24);
        check(draw()===String(i)&&!arms.visible&&throwArm.visible,'draw wrong held item '+i);
        check(throwing.i===i&&me[stock]===count&&!grenades.length&&arc.some(o=>o.visible),'preview or stock '+i);
        const m=meshes[i],attr=m.geometry.attributes.position;
        for(let j=0;j<attr.count;j++){
          const p=V().fromBufferAttribute(attr,j).applyMatrix4(m.matrixWorld).project(handCam);
          check(p.x>-.98&&p.x<-.22&&p.y>-.98&&p.y<.5,'offscreen or obstructed aim '+i);
        }
        const end=throwing.end,origin=eye(me),velocity=throwVelocity(me);
        lift(key);step(1);
        const g=grenades[0];
        check(!draw()&&throwArm.visible&&!arms.visible,'item lingered at release '+i);
        check(g.i===i&&g.p.equals(origin)&&g.v.equals(velocity)&&!g.o.visible,'release altered '+i);
        check(g.end===(i===0?end:now+grenadeFuses[i])&&me[stock]===count-1&&me.ready===ready,'timing or stock '+i);
        const grip=throwGrip.rotation.y,z=throwPalm.position.z;
        step(5);viewModel();
        check(throwGrip.rotation.y>grip&&throwPalm.position.z<z,'missing reach '+i);
        step(10);viewModel();
        check(!throwArm.visible&&arms.visible&&!throwing&&grenades.length===1,'stale arm '+i);
      }
      setup(3);opt.reduceMotion=true;press('KeyQ');step(1);
      check(draw()==='3','reduced motion omitted smoke');
      const still=throwPalm.position.clone();
      step(10);viewModel();check(throwPalm.position.equals(still),'motion while primed');
      lift('KeyQ');step(1);viewModel();
      check(!throwArm.visible&&arms.visible&&grenades.length===1,'reduced follow-through');

      for(const action of ['fire','aim','reload','swap','melee']){
        setup();me.ammo[0]--;press('KeyG');lift('KeyG');step(1);viewModel();
        check(throwArm.visible&&grenades.length===1,'quick tap');
        if(action==='fire')tap=true;
        if(action==='aim')mouse[2]=true;
        if(action==='reload')press('KeyR');
        if(action==='swap')press('Digit2');
        if(action==='melee')press('KeyV');
        step(1);viewModel();
        check(!throwArm.visible&&arms.visible,'blocked '+action);
        check(({fire:me.shot===now,aim:ads>0,reload:me.reload>now,swap:me.weapon===5,melee:blade.visible})[action],'missed '+action);
        mouse[2]=false;step(2);viewModel();
        check(!throwArm.visible,'resumed cancelled throw '+action);
      }
      setup();press('KeyG');step(10);viewModel();
      throwing.end=now+dt*.5;step(1);
      check(me.dead&&!throwing&&!draw(),'held model in death view');
      spawn(me);viewModel();
      check(arms.visible&&!throwArm.visible&&meshes.every((m,i)=>heldGear[i].children[0]===m),'respawn or reuse');
    });
    assert.deepEqual(errors,[]);
    console.log('Rendered held equipment, clear aim, launch, follow-through, interruptions, reduced motion and respawn passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
