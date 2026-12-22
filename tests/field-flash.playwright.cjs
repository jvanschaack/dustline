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
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,allies:0,enemies:1,hc:false,volume:0});
      start();phase='live';now=6;dt=1/60;paused=false;
      me.p.set(0,0,6);me.yaw=0;me.pitch=-.16;
      const a=units[1];
      a.p.set(-.3,0,4);a.yaw=1.7;a.pitch=0;me.pitch=-.14;a.target=me;
      function shoot(i,attachment){
        now+=1;effects();
        a.weapon=a.kit.w=i;a.kit.a=attachment;a.ammo[i]=3;
        a.nextShot[i]=0;a.ready=0;a.reload=0;fire(a);
        check(a.shot===now,'shot');
        loop(last);
      }
      shoot(0,0);
      const pool=pools.flash,gl=renderer.getContext();
      check(pool.batch.visible&&pool.batch.count===1,'field flash');
      check(pool.mat.map===flashMaterial.map&&!pool.mat.depthWrite,'shared falloff texture');
      function pixels(){
        renderer.clear();renderer.render(scene,camera);
        const data=new Uint8Array(640*360*4);
        gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return data
      }
      let bright=pixels();
      opt.darkFlash=1;flushEffects();
      let dim=pixels();
      pool.batch.visible=false;
      let off=pixels();
      function energy(data){
        let gain=0;
        for(let i=0;i<data.length;i+=4)gain+=data[i]+data[i+1]+data[i+2]-off[i]-off[i+1]-off[i+2];
        return gain
      }
      check(energy(bright)>2000&&energy(dim)>0&&energy(dim)<energy(bright)*.6,'visual energy');
      opt.darkFlash=0;flushEffects();
      const first=pool.list[0],size=first.o.scale.x;
      const traceStart=a.shotLine.from.clone();
      now+=.04;effects();a.p.z-=.076;camera.rotation.set(.4,.9,.07);flushEffects();
      check(first.o.position.distanceTo(fieldOrigin(a,eye(a)))<1e-6,'strafe detached light');
      check(a.shotLine.from.equals(traceStart),'moved shot history');
      const normal=V(0,0,1).applyQuaternion(first.o.quaternion);
      check(normal.distanceTo(V(0,0,1).applyQuaternion(camera.quaternion))<1e-6,'flash orientation');
      check(first.o.scale.x<size*.6,'flash decay');
      now+=.02;effects();flushEffects();check(!pool.batch.visible,'flash expiry');
      const allocated=pool.list.length;
      shoot(3,2);check(!pool.batch.visible&&pools.smog.batch.visible,'suppressed');
      check(pool.list.length===allocated+1,'suppression changed pre-shot allocations');
      shoot(5,2);check(pool.batch.visible&&pool.batch.count===1,'pistol inherited suppressor');
      equipWeapon(a,0);flushEffects();check(!pool.batch.visible,'sidearm flash on rifle');
      shoot(0,0);
      me.dead=now;replay={duration:2,traceUntil:0};
      flushEffects();check(!pool.batch.visible,'live flash in replay');
      me.dead=0;replay=null;
      now+=1;effects();
      me.weapon=me.kit.w=0;me.kit.a=0;me.ammo[0]=30;me.ready=0;
      fire(me);viewModel();flushEffects();
      check(muzzle.visible&&!pool.batch.visible,'first person duplicate');
      let normalOpacity=flashMaterial.opacity;
      opt.darkFlash=1;viewModel();
      check(flashMaterial.opacity>0&&flashMaterial.opacity<normalOpacity*.5,'first person brightness');
      for(let n=0;n<70;n++)fx('flash',eye(a),V(),.054,.35);
      flushEffects();check(pool.batch.count===56&&pool.list.length===56,'pool overflow');
      check(!gl.getError(),'WebGL error');
      return {bright:energy(bright),dim:energy(dim)}
    });
    assert.deepEqual(errors,[]);
    console.log('Muzzle light, suppression, brightness, timing, replay and cap passed',stats)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
