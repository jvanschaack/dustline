const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({deviceScaleFactor:2}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const gl=renderer.getContext(),render=renderer.render.bind(renderer);
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      let box;
      renderer.render=(s,c,...args)=>{
        if(s===scene)box=gl.isEnabled(gl.SCISSOR_TEST)?gl.getParameter(gl.SCISSOR_BOX):null;
        return render(s,c,...args);
      };
      window.frameArea=clipped=>{
        box=undefined;loop(last);
        check(box!==undefined&&!!box===clipped,'unexpected scissor '+[box,clipped,phase,paused,ads]);
        check(!gl.isEnabled(gl.SCISSOR_TEST)&&!gl.getError(),'scissor left enabled');
        if(!clipped){
          const full=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
          check(full.planes.every((p,i)=>p.equals(sceneView.planes[i])),'cropped culling persisted after scope');
        }
        return box?box[2]*box[3]/(world.width*world.height):1;
      };
      // Compare the composited frame against a second, unscissored world draw.
      window.compareScope=()=>{
        const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
        canvas.width=hud.width;canvas.height=hud.height;
        function pixels(){
          g.drawImage(world,0,0,hud.width,hud.height);g.drawImage(hud,0,0);
          return g.getImageData(0,0,hud.width,hud.height).data;
        }
        const area=frameArea(true),a=pixels(),cropped=renderer.info.render.triangles;
        // Rebuild both scenery and soldiers with the entire camera frustum.
        // Removing only the scissor would leave missing instances undetected.
        prepareInstances();renderer.clear();renderer.render(scene,camera);
        check(!box,'reference draw was clipped');
        const b=pixels();
        for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1)throw Error('visible crop at '+i);
        return {area,cropped,full:renderer.info.render.triangles};
      };
      Object.assign(opt,{slot:3,allies:1,enemies:1,reduceMotion:1});
      start();paused=false;now=6;$('menu').hidden=true;
      me.p.set(0,0,6);me.yaw=0;me.pitch=0;ads=1;
      units[2].p.set(0,0,-10);units[2].yaw=pi;
    });
    const areas=[];
    for(const [width,height,scale,fov,yaw] of [[960,540,100,82,0],[641,361,50,60,.43],[1281,721,150,110,-.25],[390,844,75,70,1.2],[801,603,125,92,-1.6]]){
      await page.setViewportSize({width,height});
      const {area}=await page.evaluate(([scale,fov,yaw])=>{
        opt.fov=fov;me.yaw=yaw;
        opt.scale=scale;resize();
        if(world.width!==Math.round(innerWidth*scale/100)||world.height!==Math.round(innerHeight*scale/100))
          throw Error('incorrect render size');
        return compareScope();
      },[scale,fov,yaw]);
      assert.ok(area< (width/height>1.7?.46:.90));
      areas.push(Math.round(100*area));
    }
    await page.evaluate(()=>{
      me.yaw=0;
      const enemy=units[2];
      me.hp=18;me.lastHit=now;me.blind=now+.45;compareScope();
      me.blind=0;me.awards=[2];activate(me,2);
      if(!targetingActive())throw Error('missing strike map');
      compareScope();targeting=-1;
      menu();frameArea(false);menu(1);frameArea(false);
      paused=false;$('menu').hidden=true;frameArea(true);
      ads=.88;frameArea(false);ads=.881;frameArea(true);
      opt.weather=1;opt.shadows=1;lighting();frameArea(false);frameArea(true);
      // A hostile scope must never clip our killcam or spectator view.
      enemy.p.set(0,0,3);enemy.pitch=-.1;enemy.yaw=pi;enemy.ammo[3]=5;
      Object.assign(enemy,{weapon:3,scoped:true,target:me,ready:0});
      opt.diff=2;me.safe=0;me.hp=1;
      historyFrames.push(recordFrame());now+=.08;fire(enemy);
      if(!killcamActive())throw Error('missing killcam');
      frameArea(false);now+=replay.duration+.1;frameArea(false);
      opt.mode=1;opt.slot=0;opt.kits[0].a=1;
      start();paused=false;ads=1;frameArea(false);
      phase='live';frameArea(true);
      result(0,'Defused');frameArea(false);
    });
    await page.setViewportSize({width:960,height:540});
    const costs=await page.evaluate(()=>{
      Object.assign(opt,{mode:0,slot:3,hc:false,fov:82,allies:9,enemies:10,scale:100,weather:4});
      resize();lighting();start();paused=false;phase='live';ads=1;
      me.p.set(0,0,28);me.yaw=0;me.pitch=-.02;
      // At ~20 m the inner columns straddle the round mask. The outer
      // columns sit inside the full camera and behind the black border.
      for(const a of units.slice(1)){
        const j=a.id-1,row=Math.floor(j/5),x=(j%5-2)*3.5+.4*row,z=17-row*3.3;
        a.p.set(x,ground(x,z),z);
      }
      frameArea(false);frameArea(true);
      const samples=[];
      for(const yaw of [0,.31,-.23]){
        me.yaw=yaw;
        const {full,cropped}=compareScope();
        if(!(cropped<full))throw Error('scope geometry '+[yaw,cropped,full]);
        samples.push([full,cropped]);
      }
      ads=0;frameArea(false);
      return samples;
    });
    assert.deepEqual(errors,[]);
    console.log('Scope composite, scaling, injury, map, pause, ADS, replay and round transitions passed',areas,costs);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
