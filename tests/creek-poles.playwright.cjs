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
    const checked=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const near=(a,b)=>Math.abs(a-b)<.001;
      const posts=[];
      // Inspect the actual batched geometry, including the eight poles on land.
      for(const {mesh,source} of scenery)if(mesh.material===M.wood){
        for(let i=0;i<source.length;i+=16){
          const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().fromArray(source,i));
          const size=bounds.getSize(V());
          if(near(size.x,.25)&&near(size.z,.25)&&size.y>=8)posts.push(bounds)
        }
      }
      for(const x of [-8,42])for(let z=-48;z<=48;z+=24){
        const post=posts.find(b=>near(b.min.x,x-.125)&&near(b.min.z,z-.125));
        check(post&&near(post.min.y,ground(x,z))&&near(post.max.y,8),'pole support '+[x,z])
      }
      for(const x of [-8,42]){
        const y=ground(x,0),eyeLevel=V(x,y+1.62,-4),forward=V(0,0,1);
        check(!clear(x,y,0,1.8)&&!grid[node(x,0)],'walked under pole '+x);
        const hit=trace(eyeLevel,forward,8),through=trace(eyeLevel,forward,8,.7);
        check(hit.obj?.m==='wood'&&near(hit.t,3.875)&&!through.obj&&near(through.loss,.7),'wood impact '+x);
        check(!visible(eyeLevel,V(x,y+1.62,4)),'AI sees through pole '+x);
        for(const dx of [-.13,.13]){
          const a=eyeLevel.clone();a.x+=dx;
          check(visible(a,a.clone().addScaledVector(forward,8)),'unnecessary sight obstruction '+x)
        }
        // Both the cross-creek approach and the channel itself remain open.
        for(const [u,v] of [[4,0],[0,4]]){
          const end=V(x+u,y,v),path=route(V(x-u,y,-v),end);
          check(path.length&&path.length<=10&&dist(path[0],end)<.01,'creek detour '+x);
          check(path.every(p=>clear(p.x,y,p.z,1.8)),'blocked path '+x)
        }
      }
      Object.assign(opt,{mode:2,allies:9,enemies:10,volume:0});
      start();
      const spawns=[0,1].map(t=>units.filter(a=>a.team===t).sort((a,b)=>Math.abs(a.p.x)-Math.abs(b.p.x))[0].p);
      let checks=0;
      for(const list of [classicSites,creekSites]){
        relaySites=list;relay.index=-1;
        for(const [name] of list){
          moveRelay();
          check(relay.spots.length===19,'lost a Relay post at '+name);
          for(const p of spawns)for(const goal of relay.spots){
            const path=route(p,goal);
            check(path.length&&dist(path[0],goal)<.01,'unreachable '+name+' post '+[goal.x,goal.z]);
            checks++
          }
        }
      }
      return checks
    });
    assert.deepEqual(errors,[]);
    console.log('Pole supports, creek navigation, sight, penetration and Relay spawn routes passed',checked)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
