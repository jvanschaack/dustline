const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      Object.assign(opt,{mode:1,allies:2,enemies:1,reduceMotion:1,volume:0});
      start();now=15;phase='live';paused=false;dt=1/60;
      const [,ally,observer,enemy]=units;
      me.p.set(0,0,2);me.yaw=pi;me.pitch=0;me.safe=0;
      ally.p.set(-1.1,0,2);enemy.p.set(1,0,-17);
      observer.p.set(-1.55,0,13.5);observer.yaw=.195;observer.pitch=0;
      emp.carrier=null;emp.p.set(0,0,-41);
      damage(me,enemy,999,'Frag');
      ally.tactical=1;launch(ally,3,V(),now);
      const g=grenades.at(-1);
      g.stuck=true;g.p.set(0,.08,1.65);equipment();
      interact(ally,me);now+=ally.action.time-.30;equipment();replay.focus=observer;

      // Freeze the camera and compare actual scene pixels with each
      // transparent material present and absent, independent of the HUD.
      const gl=renderer.getContext(),cloud=smoke[0].o;
      function view(){pov();fieldWind();prepareInstances();flushEffects()}
      function render(without,playback=false){
        if(without)without.visible=false;
        if(playback)loop(last);
        else{renderer.clear();renderer.render(scene,camera)}
        if(without)without.visible=true;
        const w=world.width,h=world.height,rgba=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        return new Uint32Array(rgba.buffer)
      }
      function diff(item,playback=false){
        const base=render(null,playback),other=render(item,playback);
        return base.some((v,i)=>v!==other[i])
      }
      function changes(){
        const base=render();
        return [M.glass,M.shade,contactMat].map(mat=>{
          const other=render(mat);
          let n=0;
          for(let i=0;i<base.length;i++)if(base[i]!==other[i])n++;
          return n
        })
      }
      // Neither the downed soldier nor the helper can be located by
      // their shadow from the teammate's live spectator camera.
      view();
      const watching=diff(contactMat);
      now+=.31;equipment();interact(ally,me);
      if(me.dead||!ally.revives)throw Error('expected a revive on the bridge');
      enemy.p.set(1,0,11);
      view();
      cloud.visible=false;
      const clear=changes();
      cloud.visible=true;
      const inside=changes();

      // Back out of the very same cloud. A pane between the player and
      // its opaque centre must still tint the view after leaving the core.
      me.p.z=-10;ally.p.set(1.2,0,-5);
      const pane=new T.Mesh(cube,M.glass);
      pane.position.set(0,1.62,-8);pane.scale.set(1,1,.04);scene.add(pane);
      view();
      const center=Math.floor(world.height/2)*world.width+Math.floor(world.width/2);
      const tint=render()[center]!==render(pane)[center];
      const foreground=diff(ally.shadow);
      scene.remove(pane);

      // Rewind from a clear lethal shot to when the smoke was still full.
      me.p.set(0,0,2);me.hp=1;me.safe=0;
      ally.p.set(-1.1,0,2);observer.p.set(-7,0,16);
      enemy.p.set(0,0,13.5);
      Object.assign(enemy,{target:me,weapon:0,ready:0,yaw:0,pitch:-.048});
      enemy.ammo[0]=30;enemy.kit.a=2;
      const end=smoke[0].end;
      now=end-1.9;equipment();historyFrames.push(recordFrame());
      now=end+.1;equipment();fire(enemy);
      if(!killcamActive()||smoke.length)throw Error('expected replay without live smoke');
      now+=.4;
      const playback=diff(contactMat,true);
      return {clear,inside,watching,tint,foreground,playback,error:gl.getError()}
    });
    assert.ok(result.clear.every(n=>n>0),'missing visible glass, truck or player shadow in control');
    assert.deepEqual(result.inside,[0,0,0],'transparent scenery leaked through the opaque core');
    assert.ok(result.tint,'exiting the cloud hid foreground glass');
    assert.ok(result.foreground,'exiting the cloud hid a nearby contact shadow');
    assert.ok(!result.watching&&!result.playback,'contact shadow exposed the hidden soldiers');
    assert.equal(result.error,0);
    assert.deepEqual(errors,[]);
    console.log('Revive in smoke, transparent scenery and foreground glass passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
