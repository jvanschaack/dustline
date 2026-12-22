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
      let n=42;window.draws=0;
      Math.random=()=>{window.draws++;return (n=Math.imul(n,1664525)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const gl=renderer.getContext();
      Object.assign(opt,{mode:0,shadows:0,reduceMotion:0});lighting();
      let tested=0,maxError=0,visible=[];
      for(let i=0;i<5;i++){
        opt.slot=i;opt.kits[i].a=i===3?0:1;opt.fov=82;opt.reduceMotion=0;
        start(true);paused=false;now=6;dt=1/60;
        const plate=drill.plates[drill.active];
        me.yaw=angle(me.p,plate.p);me.pitch=Math.atan2(plate.p.y-eye(me).y,dist(me.p,plate.p));
        ads=.875;
        // Hiding the bull should change the rendered pixels through the
        // rear lens, even before the magnified view takes over.
        function patch(show){
          plate.bull.visible=show;loop(last);
          const pixels=new Uint8Array(16*16*4);
          gl.readPixels(472,262,16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        }
        const hidden=patch(false),shown=patch(true);
        let count=0;
        for(let j=1;j<shown.length;j+=4)if(hidden[j]-shown[j]>25)count++;
        check(count>50&&!scopeVisible(),'eyepiece blocked bull '+[i,count]);
        check(ctx.getImageData(480,270,1,1).data[3]>100,'blank reticle at handoff');
        visible.push(count);
        ads=1;damage(me,null,25,'Frag',false,false,null,V(5,0,5));
        loop(last);
        check(scopeVisible()&&Math.abs(camera.rotation.z)>0,'missing hit impulse');
        check(ctx.getImageData(480,270,1,1).data[0]>180,'missing scope dot');
        const before=me.ammo[i],spread=coneSize(me);
        fire(me);
        check(me.ammo[i]===before-1&&kick>0&&coneSize(me)===spread,'changed shot');
        if(i!==4)check(drill.centers===1,'round missed the center '+i);
        // A scoped redraw skips the hand scene. Simulate carried-over sprint
        // bob, recoil, breathing, direct hits and a strong blast.
        for(const fov of [60,82,110])for(const zoom of [.881,.95,1])
        for(const stance of [0,1,2])for(const reduced of [0,1])for(const impulse of [.034,.16]){
          opt.fov=fov;opt.reduceMotion=reduced;ads=zoom;
          me.stance=stance;me.h=C.height[stance];me.pitch=[-1.36,0,1.37][stance];me.yaw=1.8;
          me.speed=2.5;me.walk=stance*1.5;weaponBob=1.4;shake=impulse;sway=.008;
          const ray=look(me),origin=eye(me),start=window.draws;
          pov();camera.updateMatrixWorld();
          check(window.draws===start+2,'camera RNG');
          check(Math.abs(camera.rotation.z)<=(reduced?0:.026),'unbounded roll');
          check(ray.equals(look(me))&&origin.equals(camera.position),'changed aim or eye height');
          for(const d of [2,8,33,100]){
            const point=origin.clone().addScaledVector(ray,d).project(camera);
            const error=Math.hypot(point.x*480,point.y*270);
            check(error<1e-6,'scope drift '+[i,zoom,fov,d,error]);
            maxError=Math.max(maxError,error);tested++;
          }
        }
      }
      check(gl.getError()===0,'WebGL error');
      return {tested,maxError,visible};
    });
    assert.deepEqual(errors,[]);
    console.log('4x scope precision and lens visibility passed',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
