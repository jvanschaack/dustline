const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const counts=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const versions=()=>grassCells.map(c=>c.mesh.instanceMatrix.version).join();
      const total=grassCells.reduce((n,c)=>n+c.source.length/16,0);
      // Each working buffer is an ordered subset of the original field. Even the
      // last fading tuft must stay present until the shader has shrunk it to zero.
      function verify(){
        let count=0;
        for(const {mesh,source} of grassCells){
          const data=mesh.instanceMatrix.array;
          check(mesh.visible===(mesh.count>0),'cell visibility');
          let j=0;
          for(let i=0;i<source.length;i+=16){
            if(j<mesh.count*16&&source[i+12]===data[j+12]&&source[i+14]===data[j+14]){
              for(let k=0;k<16;k++)check(data[j+k]===source[i+k],'changed grass transform');
              j+=16;
            }else{
              const d=Math.hypot(source[i+12]-camera.position.x,source[i+14]-camera.position.z);
              check(d>=grassRange.value,'culled before fade completed');
            }
          }
          check(j===mesh.count*16,'invalid instance count');
          count+=mesh.count;
        }
        return count
      }
      check(total>6000&&verify()===total,'initial lobby');
      Object.assign(opt,{slot:3,mode:0,fov:82,allies:1,enemies:1});
      start();paused=false;now=6;me.p.set(-2.8,0,52);me.yaw=0;
      loop(last);
      const spawn=verify(),version=versions(),wind=windTime.value;
      check(spawn<total*.6,'distant field still submitted');
      loop(last+20);
      check(versions()===version&&windTime.value>wind,'wind needs no buffer rewrite');

      // Moving and zooming within the refresh threshold must consume the padding safely.
      camera.position.z-=1.99;
      camera.fov=Math.atan(50/(grassRange.value+1.99))*360/pi;
      updateGrass();verify();
      check(versions()===version,'redundant upload');
      camera.position.z-=.02;updateGrass();verify();
      check(versions()!==version,'stale movement threshold');
      for(const adsStep of [.1,.25,.5,.75,1,.7,.3,0]){
        ads=adsStep;loop(last);const count=verify();
        if(adsStep===1)check(count===total,'scope lost distant grass');
      }
      me.p.set(45,0,-50);loop(last);
      check(verify()<total*.6,'teleport');
      const frozen=versions(),time=windTime.value;
      paused=true;menuDirty=true;loop(last+100);
      for(let i=0;i<100;i++)loop(last+17);
      check(versions()===frozen&&windTime.value===time,'paused uploads');

      // Capture a real replay frame and move the live shooter far away.
      paused=false;
      const [,ally,killer]=units;
      killer.p.set(-40,0,45);ally.p.set(40,0,45);
      killer.shot=now;killer.shotLine={weapon:0,from:eye(killer),to:eye(me)};
      damage(me,killer,200,W[0].name);
      killer.p.set(50,0,-50);
      loop(last);
      check(killcamActive()&&camera.position.x===-40,'replay viewpoint');
      verify();now+=replay.duration+.01;loop(last);
      check(watch===ally&&camera.position.x===40,'spectator viewpoint');
      verify();
      quit();menu(1);loop(last);
      check(verify()===total,'armory retained a partial field');
      menu();loop(last);
      check(verify()===total&&!renderer.getContext().getError(),'lobby restore');
      return {total,spawn}
    });
    assert.deepEqual(errors,[]);
    console.log('Grass matrices, fade margin, wind, zoom, pause, replay and lobby passed',counts);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
