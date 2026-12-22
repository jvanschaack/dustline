const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{mode:0,allies:1,enemies:1,volume:0});
      start();paused=false;phase='live';dt=1/60;now=5;
      const ally=units[1];units[2].dead=now;
      for(const [type,x,z,w,d] of layout){
        const west=x-w/2;
        const check=(ok,msg)=>{if(!ok)throw Error(type+' '+msg)};
        const flight=stairs.find(s=>s.x===x&&s.z===z);
        if(!flight){
          check(clear(west,0,z,1.8),'shed lost center door');
          continue
        }
        const entry=z+d*.33;
        check(!clear(west,0,z,1.8)&&!visible(V(west-1,2.3,z),V(west+.3,2.3,z)),'old door still open');
        check(!panes.some(b=>Math.abs(b.p.x-west)<.1&&b.p.y<3&&Math.abs(b.p.z-entry)<1.3),'glass in doorway');
        check(panes.filter(b=>Math.abs(b.p.x-west)<.1&&b.p.y>3).length===6,'upstairs glass changed');
        // Cross standing, at both jambs and down the center. No mantle or jump.
        for(const dir of [-1,1])for(const offset of [-.86,0,.86]){
          me.p.set(west-dir*2,0,entry+offset);
          me.yaw=dir*pi/2;me.travel.set(0,0,0);keys.KeyW=true;
          for(let n=0;n<50;n++){now+=dt;control()}
          keys.KeyW=false;
          check((me.p.x-west)*dir>1.5&&me.p.y===0&&me.grounded,'blocked crossing '+[dir,offset,me.p.x])
        }
        // A real rally from outside must go straight through the door, then
        // up the west steps. Walking around to the south entrance is a detour.
        const goal=flight.top,outside=V(west-3,0,entry);
        me.p.copy(goal);ally.p.copy(outside);ally.path=[];ally.nextPath=0;
        rally={p:goal,goals:new Map([[ally,goal]]),end:now+rallyDuration};
        let crossed=false;
        for(let n=0;n<360&&!atRally(ally,goal);n++){
          now+=dt;pathBudget=1;bot(ally);
          if(Math.abs(ally.p.x-west)<.2&&Math.abs(ally.p.z-entry)<1)crossed=true
        }
        check(crossed&&atRally(ally,goal)&&ally.p.y>=3.29,'failed stair route '+ally.p.toArray());
        endRally()
      }
    });
    assert.deepEqual(errors,[]);
    console.log('West doors, 24 standing crossings, four upstairs rallies and window layout passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
