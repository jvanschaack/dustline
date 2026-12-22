const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let n=42;
      window.reseed=()=>{n=42};
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await p.evaluate(()=>{
      window.setupOrder=(mode=0)=>{
        Object.assign(opt,{mode,hc:false,allies:2,enemies:1,diff:1});
        start();phase='live';paused=false;dt=1/60;now=12;
        me.p.set(0,0,15);me.yaw=me.pitch=0;
        units[1].p.set(-2,0,20);units[2].p.set(2,0,21);units[3].p.set(-30,0,-52);
        $('menu').hidden=true;resetKeys()
      };
      setupOrder();tryCanvasClick=true
    });
    const open=()=>p.keyboard.down('m'),close=()=>p.keyboard.up('m'),order=()=>p.keyboard.press('t');
    const point=async(x,z)=>{
      const view=await p.evaluate(()=>fieldLayout(innerWidth,innerHeight));
      await p.mouse.move(Math.round(view.x+x*view.s/120),Math.round(view.y+z*view.s/120))
    };
    const state=()=>p.evaluate(()=>[captured(),fieldMapOpen(),me.yaw,me.pitch,rally?.goals.size||0]);
    // Free cursor. An invalid mark never falls through to a rally at the player.
    await open();await p.mouse.move(1,1);await order();
    await point(0,-50);await order();
    await point(0,31);await order();
    assert.deepEqual(await state(),[false,true,0,0,0]);
    await point(0,-7);await order();
    assert.deepEqual(await state(),[false,true,0,0,2]);
    assert.deepEqual(await p.evaluate(()=>rally.p.toArray()),[0,0,-7]);
    await p.evaluate(()=>{now++});await order();
    assert.deepEqual(await state(),[false,true,0,0,0]);
    await p.evaluate(()=>{now++});await p.mouse.click(540,303);await order();
    assert.deepEqual(await state(),[false,false,0,0,0]);
    assert.ok(await p.evaluate(()=>!tap&&!mouse[0]&&!keys.KeyT&&tryCanvasClick));
    await close();await p.mouse.move(640,360);
    assert.deepEqual(await state(),[false,false,0,0,0]);
    // Use the browser's real relative input. M never releases lock or changes aim.
    await p.evaluate(async()=>{await world.requestPointerLock()});
    await p.waitForFunction(()=>captured(),null,{polling:20});
    await open();await p.mouse.move(640,360);await p.mouse.move(640,245,{steps:8});
    await order();await p.keyboard.down('w');
    assert.ok(await p.evaluate(()=>{
      const start=me.p.clone();
      for(let i=0;i<12;i++)tick();
      return rally?.p.z===-7&&dist(me.p,start)>.1&&dist(...rally.goals.values())>1.5
    }));
    await p.keyboard.up('w');assert.deepEqual(await state(),[true,true,0,0,2]);
    await close();assert.deepEqual(await state(),[true,false,0,0,2]);
    assert.ok(await p.evaluate(()=>{
      for(let i=0;i<540&&rally;i++){
        tick();
        if(rally?.goals.size===2&&[...rally.goals].every(([a,g])=>atRally(a,g)))return true
      }
      return false
    }),'both bots should cross the bridge');
    await order();assert.deepEqual(await state(),[true,false,0,0,0]);
    await p.evaluate(()=>document.exitPointerLock());
    await p.waitForFunction(()=>!captured()&&paused,null,{polling:20});
    await p.setViewportSize({width:320,height:300});
    await p.waitForFunction(()=>hud.width===320,null,{polling:20});
    await p.evaluate(()=>{setupOrder(1);opt.hc=true;emp.carrier=units[1]});
    await open();await point(0,0);await order();
    assert.ok(await p.evaluate(()=>{
      hudDraw();
      return rally?.goals.size===1&&!rally.goals.has(emp.carrier)&&rally.p.equals(V())
    }));
    await p.evaluate(()=>{now++;emp.planted=true;updateRally()});await order();
    assert.deepEqual(await state(),[false,true,0,0,0]);
    await close();await p.evaluate(()=>{
      setupOrder();units[1].p.set(40,0,53);units[2].p.set(-40,0,53)
    });
    await open();await point(0,-24);await order();
    assert.ok(await p.evaluate(()=>!rally&&fieldNote?.s==='No route in time'));
    await p.evaluate(()=>{now++;me.safe=0;damage(me,units[3],1,'Rift')});await order();
    assert.deepEqual(await state(),[false,false,0,0,0]);
    await close();
    // A first arrival can block a doorway or the last cell of the creek approach.
    await p.evaluate(()=>{
      for(const [sx,sz,x,z] of [[0,42,18,18],[39,-15,12,2],[39,-15,2,10],[-4,-16,-42,-12]]){
        window.reseed();setupOrder();me.p.set(sx,0,sz);
        for(let i=1;i<=2;i++){
          const a=units[i];a.p.copy(pos(closest(V(sx+(i===1?-2:2),0,sz+1))));a.nextThink=99
        }
        callSquad(V(x,ground(x,z),z));
        const ready=()=>rally?.goals.size===2&&[...rally.goals].every(([a,g])=>atRally(a,g));
        while(now+dt<rally.end&&!ready()){
          now+=dt;pathBudget=1;
          for(const a of rally.goals.keys())bot(a)
        }
        if(!ready())throw Error('blocked approach at '+[x,z])
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Forward rally, lock, free aim, bridge arrivals, compact map, EMP priorities and interruptions passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
