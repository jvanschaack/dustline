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
    const turn=async dy=>{
      await p.evaluate(()=>{wheelAt=-Infinity});
      await p.mouse.wheel(0,dy);
      await p.waitForFunction(()=>Number.isFinite(wheelAt),null,{polling:20})
    };
    await p.evaluate(()=>{
      window.stage=(i,hz=60)=>{
        reseed();setupOrder();dt=1/hz;nextCall=0;
        const site=stairs[i],x=site?.x??bridges[i-4],z=site?.z??0;
        me.p.set(site?0:x,0,site?Math.sign(z)*22:17);
        for(let a of units.slice(1,3)){
          a.p.copy(site?site.foot:V(x,0,15));a.p.x+=a.id===1?0:1;
          a.nextThink=999
        }
        return V(x,site?3.3:-2.4,z)
      };
      window.arrive=()=>{
        if(rally?.goals.size!==2)throw Error('rejected '+messages[0]?.s);
        const ready=()=>[...rally.goals].every(([a,g])=>atRally(a,g));
        while(!ready()&&now+dt<rally.end){
          now+=dt;pathBudget=1;
          for(let a of rally.goals.keys())bot(a)
        }
        if(!ready())throw Error('blocked at '+rally.p.toArray()+' from '+[...rally.goals].map(([a])=>a.p.toArray()))
      }
    });
    // The same pixel can address two floors. Plain orders still use the street or deck.
    for(let i=0;i<6;i++){
      const [x,y,z]=await p.evaluate(i=>stage(i).toArray(),i);
      await open();await point(x,z);
      assert.equal(await p.evaluate(()=>fieldMark().point?.y+0),0);
      const dy=i<4?-120:120;
      await turn(dy);assert.equal(await p.evaluate(()=>fieldMark().point?.y+0),y);
      await turn(-dy);assert.equal(await p.evaluate(()=>fieldMark().point?.y+0),0);
      await turn(dy);await order();await close();
      assert.ok(await p.evaluate(([x,y,z])=>rally?.p.equals(V(x,y,z)),[x,y,z]));
      await p.evaluate(()=>{hudDraw();arrive()})
    }
    // Horizontal gestures, slight drift, leaving the building and closing M reset safely.
    await p.evaluate(()=>stage(0));await open();await point(19,-24);
    assert.deepEqual(await p.evaluate(()=>{
      const scroll=(x,y)=>{dispatchEvent(new WheelEvent('wheel',{deltaX:x,deltaY:y}));return fieldMark().point?.y+0};
      wheelAt=-Infinity;let result=[scroll(70,-15)];wheelAt=-Infinity;
      result.push(scroll(0,-5),scroll(0,-7));return result
    }),[0,0,3.3]);
    await point(0,-14);await point(19,-24);
    assert.equal(await p.evaluate(()=>fieldMark().point?.y+0),0);
    await turn(-120);await close();
    assert.ok(await p.evaluate(()=>{
      const w=me.weapon;wheelAt=performance.now();
      dispatchEvent(new WheelEvent('wheel',{deltaY:-30}));
      return me.weapon===w
    }));
    await open();await point(18,-24);await point(19,-24);
    assert.equal(await p.evaluate(()=>fieldMark().point?.y+0),0);
    await close();
    await p.evaluate(()=>{
      for(let i=0;i<4;i++){
        // Never send an ally back down a flight they have already started.
        let g=stage(i),s=stairs[i],a=units[1];
        a.p.set(s.foot.x,2.475,s.z-1);units[2].dead=1;callSquad(g);
        if(!rally||a.path.at(-1)!==s.top)throw Error('turned back on stairs '+i)
      }
      for(let [i,x,z] of [[1,-27,16],[2,-27,-31]]){
        stage(i);units[2].dead=1;callSquad(V(x,3.3,z));
        if(!rally)throw Error('rejected a post at the top landing')
      }
      // A teammate holding below the deck must block the correct navigation cell.
      for(let i of [4,5])for(let sign of [1,-1])for(let z of [3,-3]){
        const g=stage(i);g.z=z;me.p.z=z+14*Math.sign(z);
        units[1].p.set(g.x-1,0,15*sign);units[2].p.set(g.x+1,0,15*sign);
        callSquad(g);arrive()
      }
      for(let hz of [30,45,60])for(let [x,z] of [[-38,22],[-22,8]]){
        let g=stage(1,hz);units[1].p.set(x,bank(z),z);units[2].p.set(x+2,bank(z),z);
        callSquad(g);arrive()
      }
    });
    // A squad holding the Relay deck can still be ordered into the creek directly below.
    await p.evaluate(()=>{
      setupOrder(2);me.p.set(0,0,17);
      if(relay.index!==0)throw Error('expected bridge start');
      for(let a of units.slice(1,3)){
        a.p.set(a.id===1?-1:1,0,0);a.nextThink=999
      }
      callSquad(V(0,-2.4,0));arrive()
    });
    // With the pointer captured, select the floor under the player without rotating the camera.
    await p.evaluate(async()=>{
      stage(0);opt.hc=true;me.p.set(19,0,-24);await world.requestPointerLock()
    });
    await p.waitForFunction(()=>captured(),null,{polling:20});
    await open();await turn(-120);await order();
    assert.ok(await p.evaluate(()=>{
      fieldMap(innerWidth,innerHeight);
      return rally?.p.y===3.3&&me.yaw===0&&me.pitch===0&&captured()
    }));
    await close();await p.evaluate(()=>document.exitPointerLock());
    assert.deepEqual(errors,[]);
    console.log('Map wheel, weapon guard, six destinations, stair landings and paired arrivals passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
