const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let n=37;
      Math.random=()=>(n=Math.imul(n,1664525)+1013904223>>>0)/4294967296;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,shadows:0,reduceMotion:0,toggleAim:0});
      const gl=renderer.getContext();
      // Compare the visible front post or dot to the actual center of the
      // firing cone. The two cameras have different projection matrices.
      let worst=0,poses=0,rendered=0;
      function pose(sight,render=false){
        const origin=eye(me),ray=look(me),spread=coneSize(me);
        pov();camera.updateMatrixWorld();viewModel();hands.updateMatrixWorld();
        check(look(me).equals(ray)&&spread===coneSize(me),'changed aim or dispersion');
        const aim=origin.addScaledVector(ray,8).project(camera);
        const dot=sight.getWorldPosition(V()).project(handCam);
        const error=Math.hypot((dot.x-aim.x)*480,(dot.y-aim.y)*270);
        check(error<.14,'misaligned '+[me.weapon,me.kit.a,ads,now,shake,error]);
        worst=Math.max(worst,error);poses++;
        if(!render)return;
        const patch=visible=>{
          sight.visible=visible;renderer.clear();renderer.render(hands,handCam);
          const data=new Uint8Array(10*10*4);
          gl.readPixels(Math.round(480*(aim.x+1))-5,Math.round(270*(aim.y+1))-5,10,10,gl.RGBA,gl.UNSIGNED_BYTE,data);
          return data;
        };
        const hidden=patch(false),shown=patch(true);
        check(shown.some((c,i)=>i%4===0&&c>hidden[i]+40),'obstructed sight '+[me.weapon,me.kit.a]);
        rendered++;
      }
      for(let i=0;i<6;i++)for(const k of i===3||i===5?[0]:[0,2]){
        opt.slot=i===5?0:i;opt.kits[opt.slot].a=k;
        start(true);paused=false;now=6;if(i===5){swap(i);now++}
        const sight=gun.children.find(o=>o.material===M.dot||o.material===M.lamp);
        if(i===3){
          ads=1;pov();check(scopeVisible()&&!sight,'built-in scope');continue;
        }
        check(sight,'missing sight');
        mouse[2]=true;
        for(const hz of [45,60,120,240]){
          now+=2;ads=0;dt=1/hz;opt.reduceMotion=0;me.lower=1;
          for(let frame=0;frame<hz&&ads<1;frame++){now+=dt;control();if(ads>=.86)pose(sight)}
          check(ads===1,'aim never settled');
          // Fire a real round. Include recoil, pump travel and the frame
          // where the initial kick ends around 110 ms into the cycle.
          const ammo=me.ammo[i],interval=60/W[i].rpm;
          fire(me);
          check(me.ammo[i]===ammo-1&&Math.abs(weaponReadyAt(me)-now-interval)<1e-6,'fire timing');
          for(let frame=0;frame<hz*Math.max(interval,.2);frame++){
            now+=dt;control();pose(sight);
          }
        }
        for(const fov of [60,82,110])for(const stance of [0,1,2])for(const reduced of [0,1]){
          opt.fov=fov;opt.reduceMotion=reduced;me.h=C.height[stance];me.stance=stance;
          me.speed=2.6;me.walk=stance*1.47;weaponBob=1;me.yaw=2.15;me.pitch=[.04,-1.45,1.46][stance];
          kick=.03;drift=.024;shake=.09;sway=.0015;aim=.032;
          pose(sight,!reduced&&stance===0&&fov===60);
          if(reduced)check(camera.getWorldDirection(V()).distanceTo(look(me))<1e-7,'reduced motion');
        }
      }
      check(!gl.getError(),'WebGL error');
      return {poses,rendered,worst};
    });
    assert.deepEqual(errors,[]);
    console.log('Iron and reflex sights at 8m, maximum pixel error',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
