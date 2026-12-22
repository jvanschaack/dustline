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
    const counts=await page.evaluate(()=>{
      Object.assign(opt,{mode:0,hc:false,allies:0,enemies:1,scale:75,volume:0});
      start();paused=false;$('menu').hidden=true;now=5;
      me.p.set(1.73,0,34.7);me.stance=1;me.h=C.height[1];
      me.yaw=angle(me.p,V(.81,1,33.4));me.pitch=-.08;
      const gl=renderer.getContext(),seen=new Set();
      const keys=['fleet','dark','slate','ochre'];
      let checks=0;
      // Inspect the program at the actual draw. The material object alone
      // can have the right texture even when the sampler reads the wrong unit.
      for(const {mesh} of scenery){
        const name=keys.find(k=>M[k]===mesh.material);
        if(!name)continue;
        mesh.onAfterRender=(r,scene,cam,g,m)=>{
          if(cam!==camera||m!==mesh.material||seen.has(name))return;
          seen.add(name);
          const program=gl.getParameter(gl.CURRENT_PROGRAM);
          const lamps=gl.getUniformLocation(program,'lampPlan');
          const shadows=gl.getUniformLocation(program,'directionalShadowMap[0]');
          if(!!lamps!==[1,4,5].includes(opt.weather)||!!shadows!==!!opt.shadows)
            throw Error('unexpected lighting variant '+[name,opt.weather,opt.shadows]);
          if(!lamps||!shadows)return;
          if(gl.getUniform(program,lamps)===gl.getUniform(program,shadows))
            throw Error('lamp sampled shadow map '+[name,opt.weather]);
          checks++
        }
      }
      for(const [weather,shadows] of [[4,1],[4,0],[5,1],[0,1],[1,1],[4,1]]){
        Object.assign(opt,{weather,shadows});lighting();
        // The first frame can look correct. Draw the regular meshes and
        // the weapon before returning to instanced scenery a second time.
        loop(last);seen.clear();loop(last);
        if(!seen.has('fleet')||seen.size<2||gl.getError())throw Error('missing truck or scenery')
      }
      return checks
    });
    assert.deepEqual(errors,[]);
    console.log('Separate lamp and shadow samplers through repeated frames and weather changes',counts)
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
