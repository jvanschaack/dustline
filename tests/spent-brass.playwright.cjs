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
      window.requestAnimationFrame=()=>0;
      window.seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:90000});
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,weather:0,slot:0,allies:0,enemies:1,volume:0,scale:100,reduceMotion:false});
      start();phase='live';now=5;dt=1/60;paused=false;bot=()=>{};
      me.p.set(1,0,19);me.yaw=-.075;me.pitch=-.019;
      const enemy=units[1],gl=renderer.getContext(),m=new T.Matrix4();
      const center=()=>{spent.getMatrixAt(0,m);return V().setFromMatrixPosition(m)};
      function shoot(i,raise=0,sight=0){
        now+=2;effects();ads=raise;mouse[2]=!!raise;me.aiming=!!raise;
        me.kit.w=i===5?0:i;me.kit.a=sight;me.weapon=i;
        me.ready=me.cycle=me.reload=me.nextShot[i]=0;me.ammo[i]=20;
        kick=drift=sway=shake=0;makeGun();fire(me);
        check(me.ammo[i]===19,'failed shot '+i);
      }
      function draw(){
        pov();flushEffects();const before=window.seed;
        if(!me.dead&&!scopeVisible())viewModel();
        check(window.seed===before,'ejection consumed RNG');
      }
      function pixels(show){
        spent.visible=show;renderer.clear();renderer.render(hands,handCam);
        const data=new Uint8Array(world.width*world.height*4);
        gl.readPixels(0,0,world.width,world.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return {data,calls:renderer.info.render.calls};
      }
      const counts=[];
      for(let i=0;i<6;i++){
        const manual=i===3||i===4;
        shoot(i,+(i!==3));draw();
        check(spent.visible!==manual&&!pools.brass.batch.visible,'early cycle or duplicate casing');
        if(manual){
          for(let j=0;j<21;j++)tick();
          draw();check(me.cycle&&!spent.visible,'ejected before pump or bolt');
          tick();draw();check(!me.cycle&&spent.visible,'missed cycle');
        }
        check(spent.count===1&&spent.geometry===(i===4?spentShell:spentRifle),'wrong case');
        const start=now,first=center();
        now=start+.05;draw();const next=center();
        now=start+.10;draw();const last=center();
        check(first.x<next.x&&next.x<last.x&&Math.abs(last.y-2*next.y+first.y+.03)<1e-5,'trajectory');
        const off=pixels(false),on=pixels(true);
        check(on.calls===off.calls+1,'extra draw calls');
        let area=0,red=0;
        for(let k=0;k<on.data.length;k+=4){
          if(Math.abs(on.data[k]-off.data[k])+Math.abs(on.data[k+1]-off.data[k+1])<12)continue;
          check((k/4)%world.width>world.width*.56,'obscured reticle');
          area++;if(on.data[k]>2.5*on.data[k+1])red++;
        }
        check(area>35&&area<2500,'invisible or oversized '+[i,area]);
        if(i===4)check(red>area*.35,'missing red hull');
        counts.push(area);
      }
      shoot(3,1);now+=.37;draw();check(!spent.visible,'in scope');
      ads=0;draw();check(!spent.visible,'late case when unscoping');
      shoot(4);swap(5);now+=.38;draw();check(!spent.visible,'inherited pump');
      opt.reduceMotion=true;shoot(0);draw();opt.reduceMotion=false;draw();
      check(!spent.visible&&!pools.brass.batch.visible,'reduced motion leak');
      shoot(0);draw();me.dead=now;replay={duration:1,traceUntil:0};flushEffects();
      check(!spent.visible&&!pools.brass.batch.visible,'replay leak');me.dead=0;replay=null;
      // Keep the original world pool for other soldiers, even when reusing local slots.
      shoot(1,1);
      let peak=0;
      for(let j=0;j<32;j++){
        now+=1/15;effects();fire(me);draw();peak=Math.max(peak,spent.count);
      }
      check(peak>=3&&peak<=4&&spent.instanceMatrix.count===4,'unbounded automatic fire');
      enemy.weapon=0;enemy.target=me;enemy.ammo[0]=10;enemy.ready=enemy.nextShot[0]=0;
      fire(enemy);draw();check(pools.brass.batch.count===1,'missing external casing');
      shoot(4);
      for(let j=0;j<100;j++)fx('brass',eye(me),V(),.58,.04);
      now+=.37;effects();draw();
      check(pools.brass.batch.count===55&&spent.visible&&spent.count===1,'pending hull evicted');
      swap(5);
      for(let j=0;j<100;j++)fx('brass',eye(me),V(),.58,.04);
      draw();check(pools.brass.batch.count===56&&!spent.visible,'pool retained local tags');
      check(!gl.getError(),'graphics error');return {counts,peak};
    });
    assert.deepEqual(errors,[]);
    console.log('Ejection pixels, timing, gravity, scope, swap, replay and pooling passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
