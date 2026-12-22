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
      window.requestAnimationFrame=()=>0;
      let seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      let checks=0,steps=0;
      const checkLayer=(cells,edges,y)=>{
        edges.fill(0);
        for(let n=0;n<cells.length;n++)if(cells[n]){
          for(let i=0;i<8;i++){
            let m=n+steps8[i];if(!cells[m]||Math.abs(m%N-n%N)>1)continue;
            const a=pos(n),b=pos(m),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
            const pass=Math.abs(ground(a.x,a.z)-ground(b.x,b.z))<=.7&&clear(x,y??ground(x,z),z,1.8,.33);
            const bit=1<<i;
            check(!!edgeOpen(edges,n,m,bit)===pass,'edge '+[n,m,y]);
            checks++;
          }
        }
      };
      checkLayer(grid,streetEdges);checkLayer(upstairs,upperEdges,3.3);
      // Occupied cells can be masked after paths have warmed. Force two
      // short alternatives and then isolate the destination completely.
      let n=grid.findIndex((v,n)=>v&&n%N<N-1&&grid[n+1]&&grid[n+N]&&grid[n+N+1]&&
        (streetEdges[n]&21)===21&&(streetEdges[n+1]&4)&&(streetEdges[n+N]&1)&&pos(n).z>12);
      check(n>=0,'open four-cell test area');
      const free=new Uint8Array(grid.length),a=pos(n),b=pos(n+N+1);
      for(let i of [n,n+1,n+N,n+N+1])free[i]=1;
      const real=clear;
      try{
        clear=()=>{throw Error('retested static collision')};
        for(const [cells,edges] of [[grid,streetEdges],[upstairs,upperEdges]]){
          for(let i=0;i<cells.length;i++)if(cells[i])for(let j=0;j<8;j++){
            const m=i+steps8[j];
            if(cells[m]&&Math.abs(m%N-i%N)<=1)edgeOpen(edges,i,m,1<<j);
          }
        }
        for(let i=0;i<40;i++){
          check(floorRoute(a,b,free).length===1,'open diagonal');
          for(let k of [1,N]){
            free[n+k]=0;
            let path=floorRoute(a,b,free);
            check(path.length===2&&node(path[1].x,path[1].z)===n+1+N-k,'cut a masked corner');
            free[n+N+1-k]=0;
            check(!floorRoute(a,b,free).length,'isolated destination');
            free[n+1]=free[n+N]=1;steps++;
          }
        }
      }finally{clear=real}
      const x=bridges[0],entry=V(x+6,-2.4,0),exit=V(x-6,-2.4,0);
      for(let i=0;i<5;i++){
        check(floorRoute(entry,exit).length===12,'lost underpass');
        const route=floorRoute(V(-48,0,-48),V(48,0,48));
        check(route.length>90,'lost long route');
        check(!floorRoute(a,a).length,'leftover frontier');
      }
      return {checks,steps}
    });
    // Recreate three stalled routes from live matches. Keep the destinations
    // fixed and remove opponents so a firefight cannot break up the jam.
    const trips=await page.evaluate(()=>{
      Object.assign(opt,{mode:0,allies:9,enemies:10,diff:1,hc:false,volume:0});
      start();paused=false;
      const roster=units;
      let trips=0;
      function run(hz,...routes){
        dt=1/hz;now=5;
        units=routes.map(([id])=>roster[id]);
        for(const [id,x,z,gx,gz] of routes){
          const a=roster[id];
          if(a!==me)spawn(a);
          a.p.set(x,0,z);
          if(!clear(x,0,z,1.8))throw Error('blocked initial pose');
          if(a===me)continue;
          a.memory=V(gx,0,gz);a.forget=now+10;
          a.path=route(a.p,a.memory);a.nextPath=now+.75;
          a.yaw=angle(a.p,a.path.at(-1)||a.memory);
        }
        const reached=a=>a===me||a.p.distanceTo(a.memory)<1.45;
        for(let i=0;i<4*hz&&!units.every(reached);i++){
          now+=dt;pathBudget=1;
          for(const a of units)if(a!==me){
            bot(a);
            if(!a.grounded||a.vy||!clear(a.p.x,a.p.y,a.p.z,a.h))
              throw Error('jumped or clipped through cover '+a.id);
          }
          if(units.length>1&&dist(units[0].p,units[1].p)<.61)throw Error('passed through a teammate');
        }
        if(!units.every(reached))throw Error('blocked route at '+hz+' Hz '+JSON.stringify(routes));
        trips++
      }
      for(const hz of [45,60,90,144]){
        // Opposite directions on the east side of the north truck, then
        // crossing at its nose. Both pairs formerly sidestepped into contact.
        run(hz,[3,2.0178,-29.7265,-4.964,-32.748],[5,2.2799,-30.27795,-6.479,-26.564]);
        run(hz,[10,1.47967,-27.99726,11.878,-35.053],[12,2.07922,-28.11587,5.374,-25.909]);
        // The truck leaves too little space to squeeze past a stationary ally on the right.
        run(hz,[3,-2,-29.72,-2,-36],[0,-2,-30.331]);
        // Outside the barn the rounded cell falls inside its south wall.
        // A route starting on the far side directs the bot into a crate.
        run(hz,[4,12.68208,-13.54663,9.2595,-12.29837]);
      }
      return trips
    });
    assert.deepEqual(errors,[]);
    console.log('Ground and upper edges, occupancy, corners, teammate passing and wall starts passed',{...stats,trips});
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
