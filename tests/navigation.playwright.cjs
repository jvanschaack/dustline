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
    assert.deepEqual(errors,[]);
    console.log('Ground and upper edges, changing occupancy, diagonal corners and fresh searches passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
